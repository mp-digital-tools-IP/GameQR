import {careers,programLink,validToy,distinctToys} from './careers.js?v=mp2';
import {toy,star,names,points,defs,space,asset,roles} from './art.js?v=mp2';
import qrcode from './qr.js';
export const $=s=>document.getElementById(s);
const paths={
 play:'<path fill="currentColor" d="M7 4L20 12 7 20Z"/>',
 close:'<path d="M6 6l12 12M6 18L18 6"/>',
 full:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
 mini:'<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/>',
 on:'<path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/>',
 off:'<path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/><path d="M16 9l6 6m0-6-6 6"/>',
 help:'<path d="M7.5 8a4.5 4.5 0 1 1 7 3.75Q12 13 12 15M12 19v.3" stroke-width="3"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="3"/><path d="M5 16H4q-1 0-1-2V5q0-2 2-2h10q1 0 1 2"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.6.6l3-3a5 5 0 0 0-7.1-7.1l-1.6 1.6M14 11a5 5 0 0 0-7.6-.6l-3 3a5 5 0 0 0 7.1 7.1l1.6-1.6"/>',
 pad:'<path d="M9 6q3 1 6 0c5-2 6 2 7 10q.3 6-5 2l-2-2H9l-2 2q-5 4-5-2C3 8 4 4 9 6z"/><path d="M6 11h4m-2-2v4m9-3h.1m-2 2.5h.2"/>',
 phone:'<rect x="5.5" y="2" width="13" height="20" rx="3"/><path d="M11 18.5h2"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 time:'<circle cx="12" cy="13.8" r="8.1"/><path d="M12 10v4l2 1.3M9 2h6m-3 0v3m6.3 2 2-1.9"/>',
 cup:'<path d="M6.5 3h11v6a5.5 5.5 0 0 1-11 0zm0 2H2v1c0 3 2.8 5 5 5m10.5-6H22v1c0 3-2.8 5-5 5M12 15v5m-4 1h8"/>',
 bag:'<path d="M3 9h18v12H3zm0 0L6 3h12l3 6m-12 4h6"/>',
 claw:'<path d="M12 2v3M7 9l-4 5 4 7m10-12 4 5-4 7m-5-10v5M6 9h12l-2-4H8Z"/>',
 coin:`<path d="${star}" fill="currentColor"/>`,
 check:'<path d="m5 12 4 4 10-10"/>',
 arrows:'<path d="m9 6 6 6-6 6"/>',
};
export const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[k]}</svg>`;
const logo=`<img class="logo" src="${asset('polytech.png')}" alt="Московский Политех" draggable="false">`;
const button=(id,k,label,klass='')=>`<button id="${id}" title="${label}" aria-label="${label}" class="icon ${klass}">${icon(k)}</button>`;
const stats=`<div class="stats">${[['score','coin','Очки','0'],['time','time','Время','45'],['best','cup','Рекорд','0']].map(([id,k,label,n])=>`<div>${icon(k)}<span><small>${label}</small><b id="${id}">${n}</b></span></div>`).join('')}</div>`;
const pad=`<section class="pad" id="pad" hidden><div class="padtop"><b id="padTitle">Управление</b>${button('pause','pause','Пауза')}</div>
<div id="targetInfo" class="targetInfo" aria-live="polite"></div><div class="stickarea"><div class="stick" id="stick" aria-label="Джойстик" role="group">${[0,90,180,270].map(a=>`<i style="transform:rotate(${a}deg)"></i>`).join('')}<div id="nub"></div></div></div>
<div class="firezone"><button class="primary" id="fire">${icon('claw')}<span>Хватай!</span></button><div id="tip">Стрелки для движения, пробел для захвата</div></div></section>`;
const help=`<dialog id="guide"><div>${button('closeGuide','close','Закрыть')}<h2>Как играть</h2><ol>
<li>Отсканируй QR-код или открой пульт и введи шесть цифр с игрового экрана. Нажми «Начать».</li>
<li>Наведи красную точку на центр игрушки. Используй джойстик или стрелки. На игровом экране можно целиться пальцем или мышью.</li>
<li>Жми «Хватай!» или пробел. Если зацепишь край, игрушка выскользнет. У золотой зачётки зона захвата меньше.</li>
<li>За 45 секунд собери как можно больше игрушек. Третий и четвёртый захваты подряд дают ×2, с пятого — ×3. Промах обнуляет серию.</li>
<li>После раунда открой «Мои профессии». У каждой игрушки есть задача и ссылка на программу Московского Политеха.</li></ol><p id="netInfo" role="status"></p><a class="wifi" id="padLink" href="./play/pad.html?v=net5" target="_blank" rel="noopener">Открыть пульт по коду</a><a class="wifi" id="portable" href="./play/PolyGrab.html" download="PolyGrab.html">Скачать игру одним файлом</a><a class="wifi" id="lanpack" href="./PolyGrab-WiFi.zip" download>Скачать игру для локальной сети</a><button class="primary" id="guideOk">Всё понятно</button></div></dialog>`;
export function makeUI(remote){
 $('game').innerHTML=defs+`<div class="shell ${remote?'remote':''}">
 <header>${logo}${stats}<nav>${remote?'':button('albums','bag','Профессии Политеха')}${button('help','help','Как играть')}${button('sound','on','Звук')}${button('full','full','На весь экран')}</nav></header>
 <div class="layout">
 ${remote?'':`<div class="cabinet"><div class="machine" id="machine"><div class="window" id="win">${space}
 <svg id="stage" xmlns="http://www.w3.org/2000/svg" aria-label="Автомат с игрушками"></svg><div class="glass"></div>
 <div id="rail"><i></i></div><div class="side l"></div><div class="side r"></div><div class="sill"></div>
 <div id="bonus" hidden></div><div id="summary" class="shade" hidden></div>
 </div></div>
 <div class="tray"><button class="trayname" id="trayname">Профессии <b id="total">0/${names.length}</b></button>
 ${names.map((n,i)=>`<button class="token" id="token${i}" title="${n} · ${roles[i]} · ${points[i]} очков" aria-label="${n}, ${points[i]} очков">${toy(i)}</button>`).join('')}
 <button id="all" aria-label="Все профессии">${icon('arrows')}</button></div></div>`}
 <aside id="panel">
 ${remote?`<section class="ticket" id="waiting"><div id="face">${toy(0)}</div><h1 id="waitText">Подключаемся…</h1><p id="queue"></p><button id="myRoles" class="primary" hidden></button><button class="primary" id="begin" hidden>${icon('play')} Начать</button><button id="leave" class="text">Выйти из комнаты</button></section>`:
 `<section class="ticket" id="ticket">
 <div class="join"><div class="jointitle"><h1 id="invite">Играй с телефона</h1><p id="tagline">Наведи камеру на QR-код</p></div>
 <div class="scan"><button id="qr" title="Скопировать ссылку на пульт" aria-label="Скопировать ссылку на пульт"><span class="spinner"></span></button></div>
 <div id="roomline"><button class="room" id="copy" aria-label="Скопировать ссылку на пульт"><span>Комната</span> <b id="code">··· ···</b>${icon('copy')}</button><button id="enter" class="text">Ввести код</button></div></div>
 <div class="local"><button class="primary" id="local">${icon('pad')} Играть здесь</button><button id="browse">12 профессий ${icon("arrows")}</button><div id="support">Клавиатура или сенсорный экран</div></div>
 </section>`}
 ${remote?'':'<section class="ticket" id="recap" hidden><h2 id="recapTitle"></h2><div id="recapList"></div><p>Выбери игрушку и реши задачу</p></section>'}
 ${pad}
 </aside></div>
 </div>
 <div class="toast" id="toast" role="status" hidden></div>
 ${help}
 <dialog id="joinDialog"><form id="form">${button('cancel','close','Закрыть')}<h2>Стать пультом</h2><p>Введи код с игрового экрана</p><input type="text" inputmode="numeric" id="number" placeholder="000 000" autocomplete="off" maxlength="12" required aria-label="Номер комнаты"><button class="primary" id="connect">Подключиться</button></form></dialog>
 <dialog id="collection" aria-labelledby="galleryTitle"><div>
 <div class="topline"><div><h2 id="galleryTitle">Профессии Политеха</h2><p id="count"></p></div>${button('closeAlbum','close','Закрыть')}</div>
 <div class="feature"><div id="heroToy"></div><div class="story"><small id="field"></small><h3 id="heroName" tabindex="-1"></h3><p id="detail"></p></div></div>
 <section class="task">
  <small id="mission">Попробуй себя в профессии</small>
  <h4 id="question"></h4>
  <div id="answers"></div>
  <div id="feedback" aria-live="polite"></div>
  <button id="nextRole" hidden>Дальше ${icon('arrows')}</button>
 </section>
 <a id="program" target="_blank" rel="noopener noreferrer">
  <div><small id="direction"></small><strong id="course"></strong><span>Программа на сайте Политеха <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
  <div id="careerQR" aria-hidden="true"></div>
 </a>
 <div class="filters"><button id="allRoles"></button><button id="roundRoles" hidden></button></div>
 <div class="grid">${names.map((n,i)=>`<button id="item${i}" aria-label="${n}" title="${roles[i]}">${toy(i).replace('<img ','<img loading="lazy" ')}<strong>${n}</strong><i>${icon('check')}</i></button>`).join('')}</div>
 </div></dialog>`;
}
// The controller shows completed attempts only. Never signal a possible hit.
export function roundInfo({attempts=0,catches=0,streak=0}){
 const el=$('targetInfo');
 const mult=1+Math.min(2,Math.floor(streak/2));
 const key=[attempts,catches,mult].join('/');
 if(el.dataset.id===key)return;
 el.dataset.id=key;
 el.replaceChildren();
 const label=document.createElement('strong');
 label.textContent=attempts?'Поймано '+catches+' из '+attempts:'Целься в центр игрушки';
 el.append(label);
 if(mult>1){
   const bonus=document.createElement('span');bonus.textContent='×'+mult;el.append(bonus);
 }
}
export function drawQR(url,target=$('qr')){
 const qr=qrcode(0,'M');qr.addData(url);qr.make();
 const n=qr.getModuleCount();let path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+x+' '+y+'h1v1h-1z';
 target.innerHTML=`<svg viewBox="-4 -4 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path fill="#111214" d="${path}"/></svg>`;
}
let alertTimer;
export function toast(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(alertTimer);alertTimer=setTimeout(()=>$('toast').hidden=true,2400)}
export function value(id,v){if($(id).textContent!==String(v))$(id).textContent=String(v)}
export const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('pg2-'+k))??f}catch{return f}};
export function save(k,v){try{localStorage.setItem('pg2-'+k,JSON.stringify(v))}catch{}}
let context, sound=read('audio',true);
export function initSound(){
 if(!sound)return;
 try{context??=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume().catch(()=>{})}catch{}
}
export function beep(freq,duration=.11,delay=0,volume=.07){
 if(!context||!sound||context.state!=='running')return;
 const o=context.createOscillator(),gain=context.createGain(),t=context.currentTime+delay;o.type='sine';o.frequency.value=freq;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(gain);gain.connect(context.destination);o.start(t);o.stop(t+duration+.01);
}
export function chord(notes){notes.forEach((f,i)=>beep(f,.22,i*.093))}
export function common(join){
 if(!join||location.protocol==='file:')$('padLink').hidden=$('portable').hidden=true;
 if(location.protocol==='file:')$('lanpack').hidden=true;
 if(location.protocol==='http:'&&location.hostname!=='127.0.0.1')$('lanpack').hidden=true;
 $('sound').innerHTML=icon(sound?'on':'off');
 document.addEventListener('pointerdown',initSound,{passive:true});document.addEventListener('keydown',initSound);
 $('sound').onclick=()=>{sound=!sound;save('audio',sound);initSound();beep(740);$('sound').innerHTML=icon(sound?'on':'off')};
 for(const [id,key] of [['help','guide'],['enter','joinDialog']])if($(id))$(id).onclick=()=>$(key).showModal();
 for(const d of document.querySelectorAll('dialog')){
    d.querySelector('.icon').type='button';d.querySelector('.icon').onclick=()=>d.close();
    d.onclick=e=>{if(e.target===d)d.close()};
 }
 connectGallery();
 $('guideOk').onclick=()=>$('guide').close();
 $('form').onsubmit=e=>{e.preventDefault();const n=$('number').value.replace(/\s/g,'');if(/^\d{6}$/.test(n)){if(join)join(n);else location.href='?pad='+n}else{$('number').setCustomValidity('Нужны шесть цифр');$('number').reportValidity()}};
 $('number').oninput=()=>$('number').setCustomValidity('');
 if(document.fullscreenEnabled){$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Полный экран недоступен')}};document.onfullscreenchange=()=>$('full').innerHTML=icon(document.fullscreenElement?'mini':'full')}else $('full').hidden=true;
}
export function joystick(drive,stop){
 const el=$('stick'),nub=$('nub');let ptr=null;
 function move(e){if(ptr!==e.pointerId)return;const b=el.getBoundingClientRect(),r=b.width*.32;let x=(e.clientX-b.x-b.width/2)/r,y=(e.clientY-b.y-b.height/2)/r;const d=Math.max(1,Math.hypot(x,y));x/=d;y/=d;nub.style.transform='translate('+x*r+'px,'+y*r+'px)';drive(x,y)}
 function end(e){if(ptr==null||(e.pointerId!==undefined&&ptr!==e.pointerId))return;ptr=null;nub.style.transform='';el.classList.remove('drag');stop()}
 el.onpointerdown=e=>{if(ptr!==null)return;ptr=e.pointerId;el.setPointerCapture(ptr);el.classList.add('drag');move(e)};
 el.onpointermove=move;el.onlostpointercapture=el.onpointercancel=el.onpointerup=end;window.addEventListener('blur',end);
}

// The screen and the controller keep their own progress. A new player can take
// over the machine while the previous player explores the results on the phone.
let lastRound=[], opened=0, limited=false;
const allIds=careers.map((_,i)=>i);
const solved=new Set(distinctToys(read('mp-done',[])));
const visibleIds=()=>limited?lastRound:allIds;

function syncSolved(){
 for(const i of distinctToys(read('mp-done',[])))solved.add(i);
}
window.addEventListener('storage',e=>{
 if(e.key==='pg2-mp-done'||e.key==='pg2-mp-toys'){
   syncSolved();
   if($('collection')?.open)progress();
 }
});
function progress(){
 const collected=distinctToys(read('mp-toys',[]));
 value('count',`Собрано игрушек ${collected.length}/${names.length} · Решено задач ${solved.size}/${names.length}`);
 names.forEach((name,n)=>{
    const b=$('item'+n);
    b.classList.toggle('won',collected.includes(n));
    b.classList.toggle('solved',solved.has(n));
    b.title=roles[n]+(collected.includes(n)?' · В коллекции':'')+(solved.has(n)?' · Задача решена':'');
    b.hidden=limited&&!lastRound.includes(n);
    b.setAttribute('aria-pressed',String(n===opened));
    b.style.order=limited?lastRound.indexOf(n):n;
 });
 value('allRoles','Все профессии · '+names.length);
 $('roundRoles').hidden=!lastRound.length;
 value('roundRoles','За раунд · '+lastRound.length);
 $('allRoles').setAttribute('aria-pressed',String(!limited));
 $('roundRoles').setAttribute('aria-pressed',String(limited));
}

function showProfile(i,focus=false){
 if(!validToy(i))return;
 syncSolved();opened=i;
 const c=careers[i];
 value('heroName',c.role);value('field',c.name+' · '+c.points+' очков');
 value('detail',c.story);$('heroToy').innerHTML=toy(i);
 value('direction',c.code+(c.field===c.program?'':' · '+c.field));
 value('course',c.program);$('program').href=programLink(i);
 drawQR(programLink(i),$('careerQR'));
 value('question',c.question);value('feedback','');
 value('mission',solved.has(i)?'Задача решена · Можно повторить':'Попробуй себя в профессии');
 $('answers').replaceChildren();$('nextRole').hidden=true;
 const choices=[...c.options.entries()];
 if(Math.random()<.5)choices.reverse();
 for(const [index,text] of choices){
   const b=document.createElement('button');b.textContent=text;
   b.onclick=()=>{
     const ok=index===c.correct;
     b.classList.add(ok?'right':'wrong');
     value('feedback',(ok?'Верно! ':'Попробуй ещё раз. ')+c.explanation);
     $('feedback').className=ok?'right':'wrong';
     if(!ok){beep(255,.14);return}
     syncSolved();
     if(!solved.has(i)){solved.add(i);save('mp-done',[...solved])}
     progress();chord([524,660,784]);
     for(const btn of $('answers').children)btn.disabled=true;
     value('mission',solved.size===names.length?'Все задачи решены!':'Задача решена');
     const ids=visibleIds(), n=ids.indexOf(i);
     const next=ids.slice(n+1).concat(ids.slice(0,n)).find(k=>!solved.has(k));
     const more=allIds.find(k=>!solved.has(k));
     const target=next??more;
     if(target!==undefined){
       $('nextRole').innerHTML=(next===undefined?'К другим профессиям':'Дальше · '+names[target])+icon('arrows');
       $('nextRole').hidden=false;
       $('nextRole').onclick=()=>{if(next===undefined)limited=false;showProfile(target,true)};
     }
   };
   $('answers').append(b);
 }
 progress();
 const d=$('collection');
 if(!d.open)d.showModal();
 if(focus)$('heroName').focus({preventScroll:true});
 d.scrollTop=0;
}
export function openCareers(ids,selected){
 if(ids!==undefined)lastRound=distinctToys(ids);
 limited=ids!==undefined&&lastRound.length>0;
 showProfile(selected??(limited?lastRound[0]:0));
}
export function roundResults(s){
 const found=distinctToys(s.found??[s.prize]);
 save('mp-toys',distinctToys([...distinctToys(read('mp-toys',[])),...found]));
 $('face').innerHTML=toy(found.includes(s.prize)?s.prize:found[0]??0);
 const b=$('myRoles');
 b.hidden=false;
 b.textContent=found.length?'Мои профессии · '+found.length:'Все профессии';
 b.onclick=()=>openCareers(found);
}
function connectGallery(){
 if($('albums')){
  const fromLink=()=>{if(location.hash==='#professions')openCareers()};
  window.addEventListener('hashchange',fromLink);
  $('collection').addEventListener('close',()=>{
    if(location.hash==='#professions')history.replaceState(null,'',location.pathname+location.search);
  });
  fromLink();
  $('albums').onclick=$('trayname').onclick=$('all').onclick=$('browse').onclick=()=>openCareers();
  names.forEach((_,i)=>$('token'+i).onclick=()=>openCareers(undefined,i));
 }
 names.forEach((_,i)=>$('item'+i).onclick=()=>showProfile(i,true));
 $('allRoles').onclick=()=>{limited=false;showProfile(opened,true)};
 $('roundRoles').onclick=()=>openCareers(lastRound);
}
