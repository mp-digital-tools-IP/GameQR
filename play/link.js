import {depthLimit} from './logic.js?v=aim3';
// The screen owns the queue and game state. Only gamepad input crosses the channel.
export const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
export const newCode=()=>String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
export const address=code=>'polygrab-mp-v2-'+code;
export function padUrl(page,code){
 const root=new URL('./',page);
 if(root.protocol==='file:'||/\/play\/PolyGrab\.html$/.test(new URL(page).pathname)){
   return 'https://mp-digital-tools-ip.github.io/GameQR/play/pad.html?v=net5#'+code;
 }
 const url=new URL('play/pad.html?v=net5',root);
 if(new URL(page).searchParams.get('via')==='https')url.searchParams.set('via','https');
 url.hash=code;return url.href;
}
export function validInput(msg,turn,prev){
 return !!msg && msg.kind==='control' && msg.turn===turn &&
  Number.isSafeInteger(msg.seq)&&msg.seq>prev&&Number.isFinite(msg.x)&&Math.abs(msg.x)<=1&&Number.isFinite(msg.z)&&Math.abs(msg.z)<=depthLimit&&
  [msg.pause,msg.fire].every(n=>Number.isSafeInteger(n)&&n>=0)&&typeof msg.start==='boolean';
}
export function send(conn,msg){
 if(!conn?.open||conn.dataChannel?.bufferedAmount>32768)return false;
 try{conn.send(msg);return true}catch{return false}
}
export function openPeer(name,onReady,onLink,onStatus){
 let peer=null,retry=null,deadline=null,attempts=0,stopped=false,registered=false;
 function retrySoon(p,why){
   if(stopped||p!==peer||retry)return;
   clearTimeout(deadline);
   onStatus(why);
   retry=setTimeout(()=>{
     retry=null;
     if(stopped||p!==peer)return;
     if(p&&!p.destroyed&&p.disconnected&&registered){
        try{p.reconnect();arm(p);return}catch{}
     }
     install();
   },Math.min(12000,1200*2**Math.min(4,attempts++)));
 }
 function arm(p){clearTimeout(deadline);deadline=setTimeout(()=>retrySoon(p,'offline'),11000)}
 function install(){
   if(stopped)return;
   const old=peer;peer=null;old?.destroy();registered=false;
   if(!window.Peer||!window.RTCPeerConnection){onStatus('unsupported');return}
   let p;
   try{p=new window.Peer(name,{secure:true,debug:0,pingInterval:5000})}catch{onStatus('unsupported');return}
   peer=p;arm(p);
   p.on('open',()=>{
     if(stopped||peer!==p)return;
     clearTimeout(deadline);clearTimeout(retry);retry=null;
     registered=true;attempts=0;onReady(p);
   });
   p.on('connection',conn=>{if(!stopped&&p===peer)onLink(conn);else conn.close()});
   p.on('call',call=>call.close());
   p.on('disconnected',()=>retrySoon(p,'offline'));
   p.on('close',()=>retrySoon(p,'offline'));
   p.on('error',e=>{
     if(stopped||peer!==p)return;
     if(e.type==='unavailable-id'){onStatus('busy');return}
     if(e.type==='peer-unavailable'){onStatus('missing');return}
     if(e.type==='webrtc'||e.type==='invalid-id')return;
     retrySoon(p,'offline');
   });
 }
 function stop(){stopped=true;clearTimeout(retry);clearTimeout(deadline);peer?.destroy()}
 queueMicrotask(install);
 return stop;
}
