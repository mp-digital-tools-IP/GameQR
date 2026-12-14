import {hostRelay,joinRelay} from './relay.js?v=net5';
import {makeUI,drawQR,roundInfo,roundResults,common,joystick,icon,$,value,toast,beep,chord} from './ui.js?v=net5';
import {machine} from './machine.js?v=net5';
import {advance,clamp,duration,startZ} from './logic.js?v=aim3';
import {id,newCode,address,padUrl,validInput,openPeer,send} from './link.js?v=net5';
const params=new URLSearchParams(location.search);
// The explicit HTTPS link also works on networks without any WebSocket route.
const viaHTTPS=params.get('via')==='https',routes=viaHTTPS?[{name:'HTTPS',http:true}]:undefined;
const number=window.polyGrabCode||(/^#\d{6}$/.test(location.hash)?location.hash.slice(1):params.get('pad')),phone=/^\d{6}$/.test(number||'');
const portable=location.protocol==='file:'||document.documentElement.hasAttribute('data-portable');
const gameURL=portable?location.href.split('#')[0]:new URL('./',document.baseURI).href;
const entry=portable?gameURL:new URL('play/pad.html?v=net5'+(viaHTTPS?'&via=https':''),document.baseURI).href;
makeUI(phone);common(code=>{
 if(portable){
   if(location.hash==='#'+code)location.reload();else location.hash=code;
 }else location.href=padUrl(location.href,code);
});
if(!portable)$('padLink').href=entry;
if(portable)$('padLink').hidden=$('lanpack').hidden=$('portable').hidden=true;
window.addEventListener('hashchange',()=>{if(phone||/^#\d{6}$/.test(location.hash))location.reload()});
const vel={x:0,z:0};let last=performance.now(),wake;
function drive(x,z){vel.x=x;vel.z=z}
function stop(){drive(0,0)}
async function stayAwake(){
 try{if(navigator.wakeLock&&(!wake||wake.released))wake=await navigator.wakeLock.request('screen')}catch{}
}
document.addEventListener('pointerdown',stayAwake,{passive:true});
function onFrame(fn){
 function animate(ts){const dt=clamp((ts-last)/1000,0,.12);last=ts;fn(ts,dt);requestAnimationFrame(animate)}requestAnimationFrame(animate);
}
const touch=matchMedia('(pointer:coarse),(max-width:760px)').matches;
function display(){
 let code=newCode(),url='',online=false,local=false,status='connecting',closePeer,closeRelay;
 let current=null,queue=[],pausedAt=0,finished=0,seq=0,lastSent='',lastTimer=0;
 const game=machine(changed,home,()=>start(true));
 const active=()=>game.phase==='aim'||game.phase==='drop';
 const now=()=>Date.now();
 function ticket(){
   $('pad').hidden=!local;$('ticket').hidden=local;if(local)return;
   const count=queue.length-(current?1:0);
   const idle=!current,ready=game.phase==='idle';
   const headline=idle?'Играй с телефона':!current.conn?'Пульт отключён':ready?'Пульт подключён':game.phase==='result'?'Итоги раунда':game.paused?'Пауза':'Игра идёт';
   value('invite',headline);
   const line=idle?'Наведи камеру на QR-код':!current.conn?'Ждём повторного подключения':ready?'Нажми «Начать» на телефоне':'Сканируй QR для следующего хода';
   value('tagline',online?line:status==='connecting'?'Создаём комнату…':'Нет связи. Открой «Как играть»');
   const label=current?'Отключить пульт':'Играть здесь';
   if($('local').textContent.trim()!==label)$('local').innerHTML=icon(current?'close':'pad')+' '+label;
   value('support',current?'В очереди: '+count:touch?'Управляй касанием':'Клавиатура или сенсорный экран');
 }
 function broadcast(){
   const snap={kind:'state',seq:++seq,...game.status()};
   queue.forEach((p,i)=>{
     if(p===current)send(p.conn,{...snap,turn:p.turn,x:game.pos.x,z:game.pos.z,ack:p.last});
     else if(p.place!==i+(current?0:1)||p.notified!==p.conn||now()-p.updated>4500){
       p.notified=p.conn;p.place=i+(current?0:1);p.updated=now();send(p.conn,{kind:'queue',place:p.place});
     }
   });
   ticket();
 }
 function changed(){
   if(game.phase==='result'&&!finished)finished=now();
   if(game.paused&&!pausedAt)pausedAt=now();if(!game.paused)pausedAt=0;
   if(local){
     $('fire').disabled=game.phase!=='aim'||game.paused;
     $('pause').disabled=game.phase==='result';
     $('pause').innerHTML=icon(game.paused?'play':'pause');
     $('pause').ariaLabel=game.paused?'Продолжить':'Пауза';
     value('padTitle',game.phase==='result'?'Итоги':game.paused?'Пауза':'Управление');
   }
   broadcast();
 }
 function next(){
   if(!current&&!local){
     const idx=queue.findIndex(p=>p.conn?.open);
     if(idx!==-1){
       current=queue.splice(idx,1)[0];queue.unshift(current);
       current.turn=id();current.ready=now();beep(900);stayAwake();
     }
   }
   broadcast();
 }
 function start(here){
   local=here;finished=0;stop();game.reset(here?'local':'remote');stayAwake();
   if(here){value('tip',touch?'Наведи точку пальцем или джойстиком':'Стрелки для движения, пробел для захвата');$('local').blur()}
 }
 function remove(p){
   if(!p||!queue.includes(p))return;
   queue=queue.filter(q=>q!==p);
   const c=p.conn;p.conn=null;send(c,{kind:'end'});
   if(c)setTimeout(()=>c.close(),c.route==='HTTPS'?1650:350);
   if(p===current){current=null;local=false;finished=0;stop();game.reset('none')}
   next();
 }
 function home(){
   if(current){remove(current);return}
   local=false;finished=0;stop();game.reset('none');next();
 }
 function packet(p,m){
   if(p!==current||local||!validInput(m,p.turn,p.last))return;
   p.last=m.seq;
   if(game.phase==='idle'&&m.start)start(false);
   if(!active())return;
   if(m.pause>p.pause){p.pause=m.pause;game.pause()}
   game.aim(m.x,m.z);
   if(m.fire>p.fire){p.fire=m.fire;game.grab()}
 }
 function incoming(c){
   if(c.metadata?.game!=='grab2'||!/^[a-f0-9]{32}$/.test(c.metadata?.session||'')){c.close();return}
   const session=c.metadata.session;
   let p=null;
   const disconnect=()=>{
     if(!p||p.conn!==c)return;
     p.conn=null;p.gone=now();
     if(p===current&&active()&&!game.paused)game.pause();
     broadcast();
   };
   c.on('error',disconnect);c.on('close',disconnect);
   c.on('open',()=>{
     p=queue.find(q=>q.key===session);
     if(!p&&queue.length>=24){send(c,{kind:'full'});setTimeout(()=>c.close(),500);return}
     if(!p){p={key:session,fire:0,pause:0,last:-1};queue.push(p)}
     const prev=p.conn;p.conn=c;p.seen=now();p.gone=0;prev?.close();next();
   });
   c.on('data',m=>{
     if(!p||p.conn!==c||!m)return;
     p.seen=now();
     if(m.kind==='leave'){remove(p);return}
     if(m.kind==='ping'){send(c,{kind:'pong'});return}
     packet(p,m);
   });
 }
 function connect(){
   closePeer?.();closeRelay?.();online=false;status='connecting';ticket();
   let direct=false,relay=false,failed=0,services=[];
   function update(){
     online=direct||relay;
     value('netInfo',online?'Экран на связи · '+[...(direct?['PeerJS']:[]),...services].join(' · '):'Проверяем связь с пультом…');
     if(online){
       if(!url){url=padUrl(portable?'https://mp-digital-tools-ip.github.io/GameQR/':location.href,code);drawQR(url)}
       value('code',code.slice(0,3)+' '+code.slice(3));
     }else if(failed===3){
       status='offline';value('netInfo','Связи с сервером нет. Для общей сети Wi-Fi скачай игру на компьютер.');value('code','··· ···');url='';
       $('qr').innerHTML='<span class="retry">Повторить подключение</span>';
     }
     ticket();
   }
   closeRelay=hostRelay(code,incoming,(up,names)=>{services=names;relay=up;if(!up)failed|=2;update()},routes);
   if(viaHTTPS){failed|=1;return}
   closePeer=openPeer(address(code),()=>{direct=true;update()},incoming,reason=>{
     if(reason==='busy'){
       // A late PeerJS response must not invalidate an active relay game.
       if(current||queue.length){direct=false;failed|=1;update();return}
       code=newCode();url='';connect();return
     }
     direct=false;failed|=1;update();
   });
 }
 $('local').onclick=()=>{if(current)home();else start(true)};
 $('qr').onclick=$('copy').onclick=async()=>{if(!url){connect();return}try{await navigator.clipboard.writeText(url);toast('Ссылка на пульт скопирована')}catch{prompt('Ссылка на пульт',url)}};
 const keys=new Set();
 const updateKeys=()=>{const held=(a,b)=>Number(keys.has(a)||keys.has(b));drive(held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),held('ArrowDown','KeyS')-held('ArrowUp','KeyW'))};
 window.onkeydown=e=>{
  if(document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(!local)return;
  if(e.code==='Escape'||e.code==='KeyP'){game.pause();return}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)game.grab();return}
  if(/^(Arrow(Right|Left|Up|Down)|Key[WASD])$/.test(e.code)){e.preventDefault();keys.add(e.code);updateKeys()}
 };
 window.onkeyup=e=>{if(keys.delete(e.code))updateKeys()};
 window.addEventListener('blur',()=>{keys.clear();stop()});
 $('fire').onclick=()=>game.grab();$('pause').onclick=()=>game.pause();
 joystick(drive,stop);
 for(let d of ['guide','collection'])$(d).addEventListener('toggle',e=>{if(e.newState==='open'&&local&&!game.paused)game.pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(!game.paused&&game.phase!=='idle')game.pause()}else{broadcast();stayAwake()}});
 onFrame((ts,dt)=>{
    if(local&&!game.paused&&game.phase==='aim')advance(game.pos,vel,dt);
    game.tick(ts);
    if(local)roundInfo(game.status());
    if(current){
       const s=game.status(),mark=s.left+'/'+s.phase+'/'+s.paused;
       if((lastSent!==mark&&ts-lastTimer>=70)||ts-lastTimer>1200){lastSent=mark;lastTimer=ts;broadcast()}
    }
 });
 setInterval(()=>{
    for(const p of [...queue]){
       if(p.conn&&now()-p.seen>10000){
          const c=p.conn;p.conn=null;p.gone=now();c.close();
          if(p===current&&active()&&!game.paused)game.pause();broadcast();
       }
       if(p.gone&&now()-p.gone>9500)remove(p);
    }
    if(current&&((finished&&now()-finished>11000)||(pausedAt&&now()-pausedAt>60000)||(game.phase==='idle'&&now()-current.ready>60000)))home();
    if(local&&queue.length)broadcast();
 },1000);
 window.addEventListener('online',()=>{if(!online)connect()});
 window.addEventListener('pagehide',e=>{if(!e.persisted){closePeer?.();closeRelay?.()}});
 ticket();connect();
}
function pad(){
 const session=id(),reached=new Set();
 let useRelay=false,joined=false,everJoined=false,reachable=false,avoid='',directSince=Date.now(),retryAt=0,redialled=false;

 function progress(){
   if(ended||joined)return;
   if(navigator.onLine===false){screen(false,'Нет сети','Комната '+number+' · Ждём интернет');return}
   const stage=Date.now()-firstTry>6700?2:useRelay?1:0;
   const line=stage===2?'Сверь код и оставь экран открытым':stage===1?(viaHTTPS?'Подключаемся через HTTPS…':'Проверяем запасные каналы…'):'Ищем игровой экран…';
   screen(false,everJoined?'Возвращаем связь…':'Подключаемся…','Комната '+number+'\n'+line);
   value('netInfo',reached.size?'Доступно · '+[...reached].join(' · '):'Проверяем связь с игровым экраном…');
 }
 let conn=null,peer=null,closePeer=null,ended=false,ready=false,phase='',paused=false,seq=0,lastSeq=-1,oldScore=0,stamp=0,locked=false,timeout=null,seen=0,firstTry=0;
 const input={x:0,z:startZ,turn:'',start:false,fire:0,pause:0};
 function emit(){return send(conn,{...input,kind:'control',seq:++seq})}
 function screen(ctrl,title,sub,btn=''){
    document.querySelector('.shell').classList.toggle('playing',ctrl);$('waiting').hidden=ctrl;$('pad').hidden=!ctrl;
    if(!ctrl){value('waitText',title);value('queue',sub);$('begin').hidden=!btn;if(btn)value('begin',btn)}
 }
 function finish(title,sub){
    if(ended)return;
    ended=true;ready=false;stop();clearTimeout(timeout);closePeer?.();conn?.close();
    if(phase!=='result'){
      screen(false,title,sub,'Повторить');
      value('leave','Ввести другой код');
      value('netInfo','Пульт 5 · '+(reached.size?[...reached].join(' · '):'нет доступных каналов'));
    }
 }
 function output(s){
   if(!s||ended)return;
   if(!joined&&!['queue','state','end','full'].includes(s.kind))return;
   if(s.kind==='state'&&(!s.turn||!Number.isSafeInteger(s.seq)))return;
   seen=Date.now();
   if(!joined){
     joined=everJoined=true;
     value('netInfo','Комната '+number+' · '+(conn.route||'WebRTC'));
     if(conn.relay)closePeer?.();
   }
   if(s.kind==='end'){finish('Ход завершён','Можно снова встать в очередь.');return}
   if(s.kind==='full'){finish('Очередь заполнена','Повтори попытку немного позже.');return}
   if(s.kind==='queue'){
     ready=false;
     screen(false,'Ты в очереди','Место в очереди: '+s.place+'\nОставь эту страницу открытой.');
     return;
   }
   if(s.kind!=='state')return;
   if(input.turn!==s.turn){lastSeq=-1;input.turn=s.turn;input.start=false;input.fire=input.pause=0;locked=false;input.x=0;input.z=startZ}
   if(s.seq<=lastSeq)return;
   lastSeq=s.seq;ready=true;
   const before=phase;phase=s.phase;paused=s.paused;
   value('time',s.left);value('score',s.score);value('best',s.best);$('time').classList.toggle('urgent',s.left<=8);
   if(s.score>oldScore){chord([524,660,784]);navigator.vibrate?.([35,35,60]);toast(s.lastScore)}oldScore=s.score;
   if(phase==='idle'){screen(false,'Ты у пульта!','Комната '+number+' · 45 секунд на раунд',input.start?'Запускаем…':'Начать');return}
   if(phase==='result'){
      if(before!=='result'){roundResults(s);chord([660,784,1048])}
      screen(false,'Раунд окончен',s.score+' очков · Поймано '+s.catches+(s.attempts?' из '+s.attempts:''),'Ещё раз');return;
   }
   screen(true);roundInfo(s);
   if(phase==='drop'||before==='drop'&&phase==='aim'){locked=false}
   if(before==='drop'&&phase==='aim'&&['Мимо!','Выскользнула!'].includes(s.lastScore))toast(s.lastScore);
   value('padTitle',paused?'Пауза':'Пульт · '+number);
   $('fire').disabled=paused||phase!=='aim'||locked;
   if($('pause').dataset.paused!==String(paused)){$('pause').dataset.paused=paused;$('pause').innerHTML=icon(paused?'play':'pause');$('pause').ariaLabel=paused?'Продолжить':'Пауза'}
   value('tip',paused?'Нажми ▶, чтобы продолжить':phase==='drop'?'Идёт захват…':'Веди красную точку джойстиком');
 }
 function release(){
    const c=conn;conn=null;c?.close();
 }
 function lost(c){
    if(ended||conn!==c)return;
    const wasPlaying=joined;
    if(wasPlaying){
      firstTry=Date.now();redialled=false;avoid=c.route||'';
      if(phase==='result'){finish();return}
    }
    joined=ready=false;stop();useRelay=true;
    release();retryAt=Date.now()+(wasPlaying?0:650);
    progress();
    if(wasPlaying)dial();
 }
 function dial(){
    if(ended||conn||Date.now()<retryAt||navigator.onLine===false)return;
    if(!useRelay&&(!peer||peer.destroyed||peer.disconnected))return;
    let c;
    try{
      c=useRelay?joinRelay(number,session,name=>{reachable=true;reached.add(name)},avoid,routes):peer.connect(address(number),{metadata:{game:'grab2',session},serialization:'json',reliable:true});
    }catch{useRelay=true;return}
    if(!c){useRelay=true;return}
    seen=Date.now();conn=c;
    c.on('open',()=>{if(conn!==c||ended)return;seen=Date.now();send(c,{kind:'ping'});stayAwake()});
    c.on('data',m=>{if(conn===c)output(m)});
    c.on('error',()=>lost(c));c.on('close',()=>lost(c));
 }
 function restart(exit){
    const c=conn;ended=true;send(c,{kind:'leave'});$('begin').disabled=true;
    setTimeout(()=>{
      closePeer?.();release();
      if(exit)location.href=gameURL;else location.reload();
    },c?.route==='HTTPS'?1000:150);
 }
 $('begin').onclick=()=>{
    if(ended||phase==='result'){restart(false);return}
    if(!ready||!conn?.open)return;
    input.start=true;emit();stayAwake();beep(690);value('begin','Запускаем…');
 };
 $('leave').onclick=()=>{
   if(ended&&phase!=='result'){
     if(portable)$('joinDialog').showModal();
     else location.replace(entry);
   }else restart(true);
 };
 $('fire').onclick=()=>{
    if(paused||phase!=='aim'||locked||!conn?.open)return;
    locked=true;$('fire').disabled=true;input.fire++;emit();beep(350);navigator.vibrate?.(30);
    clearTimeout(timeout);timeout=setTimeout(()=>{locked=false;if(!paused&&phase==='aim')$('fire').disabled=false},2100);
 };
 $('pause').onclick=()=>{input.pause++;emit()};
 joystick(drive,()=>{stop();if(phase==='aim'&&!paused&&!locked)emit()});
 document.addEventListener('visibilitychange',()=>{
   stop();if(document.hidden&&phase==='aim'&&!paused){input.pause++;emit()}
   else if(!document.hidden){dial();stayAwake()}
 });
 onFrame((ts,dt)=>{
    if(phase!=='aim'||paused||locked||ended||!conn?.open||(!vel.x&&!vel.z))return;
    advance(input,vel,dt);
    if(ts-stamp>(conn.route==='HTTPS'?145:conn.relay?85:24)){emit();stamp=ts}
 });
 function tryPeer(){
   closePeer?.();peer=null;directSince=Date.now();useRelay=viaHTTPS;
   if(viaHTTPS){dial();return}
   closePeer=openPeer('pg-pad-'+id(),p=>{peer=p;reached.add('PeerJS');reachable=true;dial()},c=>c.close(),reason=>{
     if(ended||joined||useRelay||conn?.open)return;
     if(['unsupported','missing','offline','busy'].includes(reason))fallback();
   });
 }
 function fallback(){
    if(ended||joined||useRelay)return;
    useRelay=true;release();progress();dial();
 }
 function reconnect(){
    if(ended)return;
    if(joined&&Date.now()-seen<5400){send(conn,{kind:'ping'});return}
    if(joined){lost(conn);return}
    release();firstTry=Date.now();retryAt=0;redialled=false;
    tryPeer();progress();
 }
 firstTry=Date.now();progress();tryPeer();
 window.addEventListener('online',reconnect);
 window.addEventListener('pageshow',e=>{if(e.persisted)reconnect()});
 window.addEventListener('pagehide',e=>{
   if(!e.persisted){ended=true;send(conn,{kind:'leave'});closePeer?.();release()}
 });
 let pingAt=0;
 setInterval(()=>{
   if(ended)return;
   const now=Date.now();
   if(joined){
     if(now-seen>6500){lost(conn);return}
     if(now-pingAt>1150){
       pingAt=now;
       if(input.start&&phase==='idle')emit();else send(conn,{kind:'ping'});
     }
     return;
   }
   if(navigator.onLine===false){progress();return}
   if(now-firstTry>21000){
     const sub=reachable?'Открой игру на первом устройстве и сверь код '+number+'. Каналы связи в разделе «Как играть».':'Нет связи с игровыми серверами. Смени сеть или запусти версию для общего Wi-Fi на компьютере.';
     finish(reachable?'Экран не отвечает':'Нет соединения',sub);return;
   }
   if(!useRelay&&now-directSince>(redialled?3300:1550))fallback();
   if(useRelay&&!redialled&&now-firstTry>11200){
     redialled=true;avoid=conn?.route||avoid;release();retryAt=0;tryPeer();
   }
   if(!conn)dial();
   progress();
 },400);
}
if(phone)pad();else display();
