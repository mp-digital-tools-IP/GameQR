import {claw,points,names,roles,toy,ballBank} from './art.js?v=mp2';
import {clamp,duration,ease,prizes,attempt,startZ,clampDepth,pointerPosition,scoring,restock} from './logic.js?v=aim3';
import {$,chord,beep,icon,read,save,value,openCareers} from './ui.js?v=aim3';
export function machine(onChange,onBack,onRepeat){
 const stage=$('stage'),win=$('win'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let H=740, scale=1, items=prizes(),phase='idle',score=0,streak=0,catches=0,best=read('best',0),album=new Set(read('mp-toys',[])),caught=[],left=duration,hit=null,lastTime=0,t=0,cool=0,owner='none',paused=false;
 let attempts=0,slip=null,fx=[],reported=false,won=false,notice=0,lastScore='';
 const pos={x:0,z:0};
 function setStats(){
   value('time',Math.ceil(left));$('time').classList.toggle('urgent',left<=8);value('score',score);value('best',best);
   value('total',album.size+'/'+names.length);
   names.forEach((s,i)=>{
     $('item'+i).classList.toggle('won',album.has(i));$('token'+i).classList.toggle('won',album.has(i));
   });
 }
 function syncAlbum(){
   for(const i of read('mp-toys',[]))if(Number.isInteger(i)&&i>=0&&i<names.length)album.add(i);
 }
 window.addEventListener('storage',e=>{if(e.key==='pg2-mp-toys'){syncAlbum();setStats()}});
 function place(x,z){
    const gap=Math.min(H*.157,145*scale);
    return [500+x*(443+12*z),H-Math.min(H*.128,105*scale)+(z-1)*gap];
 }
 function size(z){return scale*(1.04+.069*z)}
 function tx(p){const [x,y]=place(p.x,p.z);return 'translate('+x+' '+y+') rotate('+p.tilt+') scale('+size(p.z)+')'}
 const set=(el,text)=>el.setAttribute('transform',text);
 function paint(){
   const rect=win.getBoundingClientRect();if(!rect.width)return;
   H=1000*win.clientHeight/win.clientWidth;scale=Math.min(1.12,H/680);
   stage.setAttribute('viewBox','0 0 1000 '+H);
   stage.innerHTML=`<g class="zoom"><g>${ballBank(1000,H,0)}</g><g id="pads">${items.map(p=>`<ellipse transform="${tx(p)}" cy="72" rx="98" ry="25" fill="url(#shadeBall)" opacity="${p.empty?0:1}"/>`).join('')}</g><g id="toys">${items.map((p,j)=>`<use data-id="${j}" visibility="${p.empty?'hidden':'visible'}" href="#pet${p.i}" transform="${tx(p)}"/>`).join('')}</g>
     <g pointer-events="none">${ballBank(1000,H+25,1)}</g>
     <g id="aim" fill="none" stroke-linecap="round" pointer-events="none">
      <path id="ray" stroke="#27292d" opacity=".58" stroke-width="3" stroke-dasharray="3 12"/>
      <g id="target">
       <path d="M-36 0h17M19 0h17M0 -36v17M0 19v17" stroke="white" stroke-width="11"/>
       <path d="M-36 0h17M19 0h17M0 -36v17M0 19v17" stroke="#181a20" stroke-width="5"/>
       <circle r="8" fill="#e63246" stroke="white" stroke-width="4"/>
      </g></g>
     ${claw}<g id="cargo"></g><g id="fx"></g></g>`;
   if(phase==='drop'&&hit)carry();render(0);
 }
 function carry(){
   const index=items.indexOf(hit);if(index<0)return;
   $('toys').children[index].setAttribute('visibility','hidden');$('pads').children[index].setAttribute('opacity','0');
   $('cargo').innerHTML=`<use href="#pet${hit.i}"/>`;
 }
 function burst(x,y){
    if(reduced)return;
    for(let i=0;i<32;i++){
      const n=document.createElementNS('http://www.w3.org/2000/svg','rect');n.setAttribute('width',6+Math.random()*9);n.setAttribute('height',12+Math.random()*10);n.setAttribute('rx',3);
      n.setAttribute('fill',['#111215','#fff','#e63246','#ffbd00','#f44a58'][i%5]);$('fx').append(n);
      fx.push({n,x,y,vx:Math.random()*700-350,vy:-Math.random()*410-80,t:0});
    }
 }
 function updateFx(dt){
    fx=fx.filter(p=>{p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=960*dt;set(p.n,'translate('+p.x+' '+p.y+') rotate('+p.t*400+')');p.n.style.opacity=String(Math.min(1,(1.05-p.t)*3));if(p.t>=1.05)p.n.remove();return p.t<1.05});
 }
 function render(dt){
   const idle=phase==='idle',moving=phase==='drop';
   const x=idle&&!reduced?.102*Math.sin(t*.64):pos.x,z=idle?0:pos.z;
   const [mx,my]=place(x,z),s=size(z),top=Math.max(H*.21,H*.32-98*scale)+z*10*scale,bot=my-s*97;
   let cx=mx,cy=top,grip=0,k=1,roll=idle&&!reduced?Math.sin(t*1.1)*3:0;
   if(moving){
     const u=cool;
     cy+=(bot-top)*(ease(u/.47)-ease((u-.69)/.55));
     grip=ease((u-.44)/.21)-ease((u-(hit?1.6:.82))/.17);
     if(hit){cx+=(145-mx)*ease((u-1.14)/.51);k=1-ease((u-1.57)/.25);roll=Math.sin(ease((u-1.14)/.51)*Math.PI)*6}
   }
   const v=(cy-H*.035)/s, path='M0 10V'+(v-39);
   set($('crane'),'translate('+cx+' '+H*.035+') scale('+s+')');
   for(let i=1;i<=3;i++)$('cable'+i).setAttribute('d',path);
   set($('hook'),'translate(0 '+v+') rotate('+roll+')');
   set($('armR'),'rotate('+grip*9+')');set($('armL'),'rotate('+grip*9+')');
   if(hit&&moving){
     let [hx,hy]=place(hit.x,hit.z),g=ease((cool-.45)/.2);
     set($('cargo'),'translate('+(hx+(cx-hx)*g)+' '+(hy+(cy+97*s-hy)*g)+') rotate('+(hit.tilt*(1-g)-roll)+') scale('+size(hit.z)*k+')');
   }
   if(moving&&slip&&!reduced){
     // An off-centre toy lifts a little, then falls back into its original slot.
     const lift=ease((cool-.60)/.20)*(1-clamp((cool-.80)/.24,0,1)**2);
     const dir=slip.x<pos.x?1:-1;
     const node=$('toys').children[items.indexOf(slip)];
     set(node,'translate('+(dir*11*s*lift)+' '+(-46*s*lift)+') '+tx(slip)+' rotate('+(dir*14*lift)+')');
   }
   $('aim').style.display=phase==='aim'?'':'none';
   if(phase==='aim'){
     const end=my-44*s,begin=cy+120*s;
     $('ray').setAttribute('d',end>begin?'M'+mx+' '+begin+'V'+end:'');
     set($('target'),'translate('+mx+' '+my+') scale('+s+')');
   }
   const zoom=(!reduced&&moving&&hit) ? .055*(ease((cool-.18)/.42)-ease((cool-.94)/.42)):0;
   if(zoom||stage.style.transform){
     stage.style.transformOrigin=mx/10+'% '+(my/H*100)+'%';
     stage.style.transform=zoom?'scale('+(1+zoom)+')':'';
   }
   updateFx(dt);
 }
 function flash(msg){lastScore=msg;value('bonus',msg);
   if(hit)$('bonus').insertAdjacentHTML('afterbegin',toy(hit.i));
   $('bonus').hidden=false;notice=1.2}
 function collect(){
   if(won)return;won=true;attempts++;
   if(hit){
     const n=scoring(points[hit.i],streak);score+=n;streak++;catches++;caught.push(hit.i);syncAlbum();album.add(hit.i);save('mp-toys',[...album]);
     if(score>best){best=score;save('best',score)}
     const token=$('token'+hit.i);
     if(!reduced)token.animate([{transform:'scale(1)'},{transform:'scale(1.13)',background:'#ffe4e6'},{transform:'scale(1)'}],{duration:570,easing:'ease-out'});
     flash(roles[hit.i]+'  +'+n+(n>points[hit.i]?'  ×'+n/points[hit.i]:''));chord([524,660,784,1048]);burst(145,H*.33);setStats();
   }else{streak=0;flash(slip?'Выскользнула!':'Мимо!');chord(slip?[494,370,247]:[250,155])}
   onChange();
 }
 function finish(){
    phase='result';paused=false;$('bonus').hidden=true;setStats();summary();chord([524,622,785,1048]);onChange();
 }
 function summary(){
    const end=phase==='result',isLocal=owner==='local';
    if(end&&isLocal){
      const picks=[...new Set(caught)];
      $('recap').hidden=false;
      value('recapTitle',picks.length?'Твои игрушки':'Все профессии');
      $('recapList').replaceChildren();
      for(const i of picks.length?picks:names.keys()){
        const b=document.createElement('button');
        b.innerHTML=toy(i);b.title=roles[i];b.setAttribute('aria-label',roles[i]);
        b.onclick=()=>openCareers(picks,i);
        $('recapList').append(b);
      }
    }
    $('summary').hidden=false;
    $('summary').innerHTML=`<div class="result">${toy(caught.at(-1)??2)}<h2>${end?'Раунд окончен':'Пауза'}</h2><strong>${score}</strong><span>${end?(attempts?'Поймано '+catches+' из '+attempts+' · Точность '+Math.round(catches*100/attempts)+'%':'Нет попыток'):'Осталось '+Math.ceil(left)+' с'}</span>
    ${end&&isLocal?'<button id="exploreLocal" class="primary">'+(caught.length?'Мои профессии · '+new Set(caught).size:'Все профессии')+'</button>':''}
    ${end&&!isLocal?'<span>Открой профессии на телефоне</span>':'<button id="resume" class="primary">'+icon('play')+(end?'Ещё раз':'Продолжить')+'</button>'}
    <button class="text" id="home">${end?'К автомату':'Завершить раунд'}</button></div>`;
    if($('exploreLocal'))$('exploreLocal').onclick=()=>openCareers(caught);
    if($('resume'))$('resume').onclick=()=>end?onRepeat():pause();$('home').onclick=()=>onBack();
 }
 function pause(){if(!['aim','drop'].includes(phase))return;paused=!paused;if(paused){$('bonus').hidden=true;summary();}else $('summary').hidden=true;onChange()}
 function reset(mode){
   $('recap').hidden=true;
   if(mode==='remote')for(const d of document.querySelectorAll('dialog[open]'))d.close();
   phase=mode==='none'?'idle':'aim';owner=mode;left=duration;streak=score=catches=attempts=notice=0;hit=slip=null;items=prizes();caught=[];paused=false;pos.x=0;pos.z=startZ;lastScore='';fx=[];lastTime=performance.now();
   $('summary').hidden=$('bonus').hidden=true;setStats();paint();win.classList.toggle('active',phase==='aim');if(phase==='aim')chord([520,660,880]);onChange();
 }
 function grab(){
    if(phase!=='aim'||paused)return false;
    phase='drop';cool=0;won=reported=false;({hit,slip}=attempt(items,pos.x,pos.z));if(hit)carry();beep(330,.16);onChange();return true;
 }
 let paintedAt=0;
 function tick(now){
   let delta=Math.max(0,(now-lastTime)/1000);lastTime=now;let dt=Math.min(.06,delta);t+=dt;
   if(paused||phase==='result')return;
   if(phase!=='idle'){
     const prev=Math.ceil(left);left=Math.max(0,left-delta);
     if(Math.ceil(left)!==prev){setStats();if(left<5)beep(890,.07)}
     if(notice>0){notice-=delta;if(notice<=0)$('bonus').hidden=true}
     if(phase==='drop'){
       cool+=delta;
       if(cool>=.5&&!reported){beep(184,.09);reported=true}
       if(cool>=(hit?1.58:slip?1.04:.76))collect();
       if(cool>=(hit?1.85:1.26)){
         if(hit){
            const fresh=restock(items,hit,catches);$('cargo').innerHTML='';
            if(fresh){
              const node=$('toys').children[items.indexOf(fresh)];
              $('pads').children[items.indexOf(fresh)].setAttribute('opacity','1');node.setAttribute('href','#pet'+fresh.i);node.removeAttribute('visibility');
              if(!reduced)node.animate([{opacity:0},{opacity:1}],{duration:280});
            }
         }
         if(slip)set($('toys').children[items.indexOf(slip)],tx(slip));
         hit=slip=null;phase='aim';onChange();
       }
     }
     if(!left&&phase==='aim'){finish();return}
   }
   if((phase!=='idle'&&now-paintedAt>15)||now-paintedAt>(reduced?500:40)){render(dt);paintedAt=now}
 }
 function aim(x,z){if(phase==='aim'&&!paused){pos.x=clamp(x);pos.z=clampDepth(z)}}
 function point(e){
    if(owner!=='local'||paused||phase!=='aim')return;
    const rect=stage.getBoundingClientRect(),x=(e.clientX-rect.x)/rect.width*1000,y=(e.clientY-rect.y)/rect.height*H;
    const pos=pointerPosition(x,y,place(0,0)[1],Math.min(H*.157,145*scale));
    aim(pos.x,pos.z);
 }
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);point(e)};stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId))point(e)};
 function status(){
   return {attempts,streak,phase,score,left:Math.ceil(left),paused,best,catches,lastScore,prize:caught.at(-1),found:phase==='result'?[...new Set(caught)]:undefined}}
 new ResizeObserver(paint).observe(win);paint();setStats();
 return {aim,grab,pause,tick,pos,reset,status,get phase(){return phase},get paused(){return paused}};
}
