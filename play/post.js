// HTTPS fallback for networks without WebRTC and WebSocket support.
// This is a publishable browser key. Only the scoped exchange RPC is public.
const endpoint='https://sususcdaxyfebjeozxzu.supabase.co/rest/v1/rpc/grab_exchange';
const apiKey='sb_publishable_JAiA2zNJ1KQ4ytPMklw8bw_3w6HcC8z';
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
export async function exchangeAddress(topic){
 const inbox=await hash('grab/inbox/'+topic);
 return {inbox,to:await hash(inbox)};
}

// Serialize responses and retain receipts until the server confirms the next
// exchange. No clock comparison: expiry is enforced by one server clock.
export function postTransport(box,sub,onLive,onPacket,onLoss){
 const topic=box.base+sub,host=sub==='in',outgoing=[],known=new Set(),routes=new Map();
 let active=true,live=false,running=false,timer,ctrl,errors=0,send=Promise.resolve();
 let receipts=[],inbox,lastTraffic=performance.now(),lastCall=0;
 function dispose(){
   active=false;clearTimeout(timer);ctrl?.abort();outgoing.length=0;
 }
 function fail(){if(active){dispose();onLoss()}}
 function schedule(delay){
   if(!active||running)return;
   clearTimeout(timer);
   timer=setTimeout(run,Math.max(delay,105-(performance.now()-lastCall)));
 }
 function publish(to,obj){
   if(!active)return;
   send=send.then(async()=>{
     if(!active)return;
     const dest=box.base+to;
     if(!routes.has(dest)){
       if(routes.size>=64)routes.delete(routes.keys().next().value);
       routes.set(dest,(await exchangeAddress(dest)).to);
     }
     const b=await box.seal(dest,obj);
     if(!active)return;
     if(outgoing.length>=96){fail();return}
     outgoing.push({to:routes.get(dest),n:nonce(),b});
     lastTraffic=performance.now();schedule(0);
   }).catch(fail);
 }
 async function run(){
   if(!active||running)return;
   running=true;lastCall=performance.now();
   ctrl=new AbortController();
   const timeout=setTimeout(()=>ctrl.abort(),4300);
   const packets=outgoing.slice(0,16);
   try{
     const res=await fetch(endpoint,{
       method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
       signal:ctrl.signal,headers:{apikey:apiKey,'Content-Type':'application/json'},
       body:JSON.stringify({inbox,receipts,packets})
     });
     if(!res.ok)throw Error('HTTP '+res.status);
     const items=await res.json();
     if(!Array.isArray(items))throw Error('Invalid response');
     if(!active)return;
     outgoing.splice(0,packets.length);
     receipts=[];errors=0;
     if(!live){live=true;onLive(publish)}
     for(const [tag,cipher] of items){
       if(!active)return;
       receipts.push(tag);if(known.has(tag))continue;
       known.add(tag);if(known.size>256)known.delete(known.values().next().value);
       try{
         const msg=await box.parse(topic,cipher);
         if(active&&msg){lastTraffic=performance.now();onPacket(msg)}
       }catch{/* Ignore foreign or damaged frames. */}
     }
   }catch{
     if(active&&++errors>=2)fail();
   }finally{
     clearTimeout(timeout);running=false;
     const recent=performance.now()-lastTraffic<3200;
     schedule(errors?550:outgoing.length?0:recent?85:host?1600:350);
   }
 }
 exchangeAddress(topic).then(r=>{inbox=r.inbox;schedule(0)}).catch(fail);
 return dispose;
}
