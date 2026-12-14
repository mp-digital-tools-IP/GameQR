// Alternate transport for networks that block a direct data channel.
// No retained messages or durable subscriptions. The six-digit code is for pairing only.
import {id} from './link.js';
const broker='wss://broker.emqx.io:8084/mqtt';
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
function transport(code,sub,onLive,onPacket,onLoss){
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
  client=new Paho.Client(broker,'pg'+id().slice(0,20));
  client.onConnectionLost=lost;
  client.onMessageArrived=m=>{
   if(!live||m.retained||m.destinationName!==topic||m.payloadBytes.length>2048)return;
   received=received.then(async()=>{
    const data=await cryptoBox.parse(topic,m.payloadString);
    if(live&&data&&Math.abs(Date.now()-data.at)<120000)onPacket(data);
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
  client.connect({timeout:8,mqttVersion:4,useSSL:true,cleanSession:true,keepAliveInterval:20,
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
export function hostRelay(code,incoming,available){
 let stop,retry,running=true,publish,tries=0;
 const users=new Map();
 function handle({session,link,msg}){
  if(!valid(session)||!valid(link)||!msg)return;
  let c=users.get(link);
  if(msg.kind==='hello'){
   if(!c){
    if(users.size>=26)return;
    c=channel(session,data=>publish('out/'+link,{msg:data}),()=>users.delete(link));
    users.set(link,c);incoming(c);c.accept();
   }else c.send({kind:'pong'});
  }else if(c&&c.metadata.session===session)c.receive(msg);
 }
 function reset(){stop?.();for(const c of [...users.values()])c.close()}
 function join(){
  stop=transport(code,'in',fn=>{publish=fn;tries=0;available(true)},handle,()=>{
   reset();available(false);
   if(running)retry=setTimeout(join,Math.min(30000,2000*2**tries++));
  });
 }
 join();
 return ()=>{running=false;clearTimeout(retry);reset()};
}
export function joinRelay(code,session){
 const link=id();
 let publish,repeat,stop;
 const c=channel(session,msg=>publish('in',{session,link,msg}),()=>{clearInterval(repeat);stop?.()});
 function hello(){publish('in',{session,link,msg:{kind:'hello'}})}
 stop=transport(code,'out/'+link,fn=>{publish=fn;hello();repeat=setInterval(hello,1500)},({msg})=>{
   if(!msg)return;
   clearInterval(repeat);c.accept();c.receive(msg);
 },()=>c.close());
 return c;
}
