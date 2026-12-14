// Alternate transport for networks that block a direct data channel.
// No retained messages or durable subscriptions. The six-digit code is for pairing only.
import {postTransport} from './post.js?v=net5';
import {id} from './link.js?v=net5';
// Public demo brokers. The second endpoint uses the published demo login
// https://www.shiftr.io/try/ . Never put a private credential in this file.
export const mqttBrokers=[
 {name:'EMQX',url:'wss://broker.emqx.io:8084/mqtt'},
 {name:'shiftr.io',url:'wss://public.cloud.shiftr.io:443/',options:{userName:'public',password:'public'}}
];
const brokers=[...mqttBrokers,{name:'HTTPS',http:true}];
const utf=new TextEncoder(),read=new TextDecoder();
const valid=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const digest=s=>crypto.subtle.digest('SHA-256',utf.encode(s));
async function codec(code){
 const room=Array.from(new Uint8Array(await digest('pg-room:'+code)).slice(0,16),b=>b.toString(16).padStart(2,'0')).join('');
 const key=await crypto.subtle.importKey('raw',await digest('pg-commands:'+code),'AES-GCM',false,['encrypt','decrypt']);
 const opts=(iv,topic)=>({name:'AES-GCM',iv,additionalData:utf.encode(topic)});
 return {
  base:'polygrab/v2/'+room+'/',
  async seal(topic,data){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=await crypto.subtle.encrypt(opts(iv,topic),key,utf.encode(JSON.stringify(data)));
   return btoa(String.fromCharCode(...iv,...new Uint8Array(bytes)));
  },
  async parse(topic,packet){
   if(packet.length<40||packet.length>2048)throw Error();
   const bytes=Uint8Array.from(atob(packet),ch=>ch.charCodeAt(0));
   return JSON.parse(read.decode(await crypto.subtle.decrypt(opts(bytes.slice(0,12),topic),key,bytes.slice(12))));
  }
 };
}
function transport(broker,code,sub,onLive,onPacket,onLoss){
 if(broker.http){
   let disposed=false,stop;
   codec(code).then(box=>{
     if(!disposed)stop=postTransport(box,sub,onLive,onPacket,onLoss);
   }).catch(()=>{if(!disposed)onLoss()});
   return ()=>{disposed=true;stop?.()};
 }
 let active=true,live=false,client,errors=0,sent=Promise.resolve(),received=Promise.resolve();
 function dispose(){
  if(!active)return;
  active=live=false;
  try{client?.disconnect()}catch{}
 }
 function lost(){
  if(!active)return;
  dispose();onLoss();
 }
 async function start(){
  const cryptoBox=await codec(code);
  if(!active)return;
  const topic=cryptoBox.base+sub;
  client=new Paho.Client(broker.url,'pg'+id().slice(0,20));
  client.onConnectionLost=lost;
  client.onMessageArrived=m=>{
   if(!live||m.retained||m.destinationName!==topic||m.payloadBytes.length>2048)return;
   received=received.then(async()=>{
    const data=await cryptoBox.parse(topic,m.payloadString);
    if(live&&data)onPacket(data);
   }).catch(()=>{});
  };
  function publish(to,obj){
   if(!live)return;
   const dest=cryptoBox.base+to;
   sent=sent.then(async()=>{
    const payload=await cryptoBox.seal(dest,{...obj,at:Date.now()});
    if(live)client.send(dest,payload,0,false);
    errors=0;
   }).catch(()=>{if(++errors>2)lost()});
  }
  client.connect({...broker.options,timeout:7,mqttVersion:4,useSSL:true,cleanSession:true,keepAliveInterval:20,
   onFailure:lost,onSuccess(){
    if(!active){try{client.disconnect()}catch{}return}
    client.subscribe(topic,{qos:0,timeout:6,onFailure:lost,onSuccess(){if(active){live=true;onLive(publish)}}});
   }
  });
 }
 start().catch(lost);
 return dispose;
}
function channel(session,write,done){
 const events={};let closed=false;
 const c={relay:true,open:false,metadata:{session,game:'grab2'},
  on(name,fn){events[name]=fn},
  send(msg){if(c.open)write(msg)},
  accept(){if(!closed&&!c.open){c.open=true;events.open?.()}},
  receive(msg){if(c.open)events.data?.(msg)},
  close(){if(closed)return;closed=true;c.open=false;done();events.close?.()}
 };
 return c;
}
function listen(broker,code,incoming,available){
 let stop,retry,running=true,publish,tries=0;
 const users=new Map();let epoch;
 function handle({session,link,msg,proof,at}){
  if(!valid(session)||!valid(link)||!msg)return;
  // A probe never adds a player to the screen or resets an existing turn.
  if(msg.kind==='probe'){
   publish('out/'+link,{msg:{kind:'available',proof:epoch}});return;
  }
  // A fresh screen nonce permits devices with different wall clocks.
  // Old MQTT clients without a nonce still need a recent timestamp.
  if(proof!==epoch&&(proof!==undefined||!Number.isFinite(at)||Math.abs(Date.now()-at)>=120000))return;
  let c=users.get(link);
  if(msg.kind==='hello'){
   if(!c){
    if(users.size>=26)return;
    c=channel(session,data=>publish('out/'+link,{msg:data}),()=>users.delete(link));
    c.route=broker.name;users.set(link,c);incoming(c);c.accept();
   }else c.send({kind:'pong'});
  }else if(c&&c.metadata.session===session)c.receive(msg);
 }
 function reset(){stop?.();for(const c of [...users.values()])c.close()}
 function join(){
  epoch=id();
  stop=transport(broker,code,'in',fn=>{publish=fn;tries=0;available(true)},handle,()=>{
   reset();available(false);
   if(running)retry=setTimeout(join,Math.min(30000,2000*2**tries++));
  });
 }
 join();
 return ()=>{running=false;clearTimeout(retry);reset()};
}
export function hostRelay(code,incoming,available,enabled=brokers){
 const live=new Set(),pending=new Set(enabled);
 let running=true;
 const listeners=enabled.map(broker=>listen(broker,code,incoming,up=>{
   if(!running)return;
   pending.delete(broker);
   if(up)live.add(broker);else live.delete(broker);
   if(live.size||!pending.size)available(live.size>0,[...live].map(b=>b.name));
 }));
 return ()=>{running=false;for(const stop of listeners)stop()};
}

// A successful socket connection says nothing about reachability of the screen.
// Only commit to a route after the screen has answered our random link ID.
// Release every other subscription before sending a hello, so the player
// occupies a single place even when both services respond at the same time.
export function joinRelay(code,session,onReachable=()=>{},avoid='',enabled=brokers){
 const link=id(),routes=new Set();
 let selected,stopped=false,prefer,legacy;
 const c=channel(session,msg=>selected.send(msg),()=>{
   stopped=true;clearTimeout(prefer);clearTimeout(legacy);
   for(const r of routes)r.close();
   routes.clear();
 });
 function select(r){
   if(stopped||selected||!routes.has(r))return;
   selected=r;c.route=r.broker.name;
   for(const other of routes)if(other!==r){other.close();routes.delete(other)}
   clearTimeout(prefer);clearTimeout(legacy);
   r.ask();
 }
 for(const broker of enabled){
   const r={broker,timer:0,close(){clearInterval(r.timer);r.stop?.()}};
   routes.add(r);
   r.stop=transport(broker,code,'out/'+link,fn=>{
     if(!routes.has(r))return;
     r.send=msg=>fn('in',{session,link,msg,proof:r.proof});
     r.ask=()=>r.send({kind:selected===r?'hello':'probe'});
     onReachable(broker.name);
     r.ask();r.timer=setInterval(r.ask,1550);
     // Older screens on EMQX predate probe support.
     if(broker.name==='EMQX')legacy=setTimeout(()=>select(r),5200);
   },({msg})=>{
     if(!msg||stopped||!routes.has(r))return;
     if(msg.kind==='available'){
       if(valid(msg.proof))r.proof=msg.proof;
       if(!selected){
         if(broker.name===avoid)prefer??=setTimeout(()=>select(r),550);
         else select(r);
       }
       return;
     }
     if(selected!==r)return;
     // A heartbeat alone does not confirm the room or reset a join timeout.
     if(!c.open&&!['state','queue','full','end'].includes(msg.kind))return;
     clearInterval(r.timer);c.accept();c.receive(msg);
   },()=>{
     if(stopped||!routes.delete(r))return;
     r.close();
     if(selected===r||!routes.size)c.close();
   });
 }
 return c;
}
