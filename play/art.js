export const names=['Гермес','Формула','Байт','Клякса','Шестерёнка','Зачётка'];
export const points=[150,120,100,110,130,250];
export const roles=['Корги-стажёр','Гоночный болид','Мини-робот','Мастер печати','Инженер-механик','Золотая зачётка'];
export const stories=[
 'Гермес уже надел очки и худи Политеха. Осталось решить, в какой лаборатории пройдёт его первая практика.',
 'Мини-болид по мотивам гоночных проектов Политеха. В команде за скорость отвечают и конструкторы, и программисты.',
 'Внутри Байта живёт код. Два датчика помогают ему найти дорогу из лаборатории в столовую.',
 'Четыре точки на берете Кляксы — краски CMYK. Из них в типографии складывается целый мир оттенков.',
 'Шестерёнка передаёт движение от одной детали к другой. В мастерской Политеха она отвечает за точность.',
 'Все экзамены на пять! Самый ценный приз в автомате приносит 250 очков, а с максимальным множителем — 750.'
];
const folder=document.querySelector('script[src="/game/play.js"]')?'/game/':'./play/';
export const asset=name=>folder+name;
export const picture=i=>asset('toy-'+i+'.webp');
export const toy=i=>`<img class="figure" draggable="false" alt="${names[i]}" src="${picture(i)}">`;
export const star='M12 2l3.1 6.45 7 1-5.06 5 1.2 7.05L12 18.1l-6.24 3.4 1.2-7.05-5.06-5 7-1Z';
const gradient=(id,colors,vert=false)=>`<linearGradient id="${id}" x2="${vert?0:1}" y2="${vert?1:0}">${colors.split(' ').map((color,j,a)=>`<stop offset="${j/(a.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;
export const defs=`<svg aria-hidden="true" class="defs" width="0" height="0"><defs>
${gradient('titan','25292e 757a81 e5e9ec ffffff 969da4 59606a e8edef aeb4bc 52565b')}
${gradient('joint','191a1d 34353a 131316 050508 34353b 16161a')}
${gradient('shaft','5d6469 eff0f2 ffffff e0e3e7 a8aeb6 5a5d64 9fa3aa',true)}
${gradient('signal','8f0614 cb0921 f92c44 fe4857 e51c32 c50824 780012')}
${gradient('visor','1a1b1f 43454c 202124 111216 050608',true)}
${gradient('beacon','ffffff e2faff bbdbfa',true)}
<radialGradient id="shadeBall"><stop stop-color="#1b2028" stop-opacity=".38"/><stop offset="1" stop-color="#151a20" stop-opacity="0"/></radialGradient>
${['ffffff f8f9fa d7dbe0 9ba3ae c9ced6','ffabac ff3143 e30a27 99081e c43141','91969c 363940 131419 090910 494d53','ffffff e4e8ec 858d95 5a616c 9da2a9'].map((list,i)=>`<radialGradient id="orb${i}" cx=".34" cy=".21" r=".82">${list.split(' ').map((s,k)=>`<stop offset="${[0,.21,.65,.93,1][k]}" stop-color="#${s}"/>`).join('')}</radialGradient>`).join('')}
${names.map((s,i)=>`<g id="pet${i}"><image href="${picture(i)}" width="202" height="202" x="-101" y="-101"/></g>`).join('')}
</defs></svg>`;
const both=fn=>[1,-1].map(n=>`<g transform="scale(${n} 1)">${fn(n)}</g>`).join('');
const screw=(x,y,r)=>`<g transform="translate(${x} ${y})"><circle r="${r}" fill="url(#joint)"/><circle r="${r*.77}" fill="url(#shaft)"/><circle r="${r*.52}" fill="url(#titan)"/><path d="M-3 -1.65V1.65L0 3.46 3 1.65V-1.65L0 -3.46Z" fill="#22252b"/></g>`;
export const claw=`<g id="crane">
<g fill="none"><path id="cable1" stroke="#18181c" stroke-width="15"/><path id="cable2" stroke="#989ca1" stroke-width="10"/><path id="cable3" stroke="#1b1d21" stroke-width="11" stroke-dasharray="4.25 6"/></g>
<rect x="-47" y="-21" width="94" height="45" rx="11" fill="url(#titan)"/><rect x="-30" y="-1" width="60" height="34" rx="9" fill="url(#joint)"/><rect x="-18" y="23" width="36" height="4" rx="2" fill="#ff2e45"/>
<g id="hook">
${both(s=>`<g transform="translate(43 15)"><g id="${s===1?'armR':'armL'}">
<path d="M-11 0 Q-10 -18 9 -13L53 24Q65 33 60 49L35 100Q27 113 12 104L37 47Q40 41 34 37L-14 11Z" fill="url(#titan)" stroke="#4b5054" stroke-width="1"/>
<path d="M4 -9L49 29Q58 35 52 50L26 99" fill="none" stroke="#f8f8fb" stroke-width="3"/>
<path d="M4 13L34 38 25 25 9 10Z" fill="#4a5056"/>
<path d="M28 75L45 80 32 107Q30 112 24 112L9 110Q6 110 9 105Z" fill="url(#joint)"/>
<path d="M28 76L44 81 41 86 25 82Z" fill="#f3233b"/>
${screw(48,41,14)}</g></g>`)}
<rect x="-22" y="-56" width="44" height="32" rx="7" fill="url(#titan)"/>
<rect x="-29" y="-47" width="58" height="13" rx="5" fill="url(#joint)"/>
<path d="M-69 7L-54 -22Q-49 -33 -32 -33H32Q48 -33 54 -22L69 7V20H-69Z" fill="url(#signal)"/>
<path d="M-52 -20Q-47 -29 -31 -29H18" stroke="#ff9aa0" stroke-linecap="round" fill="none" stroke-width="2.6"/>
<rect x="-69" y="14" width="138" height="20" rx="8" fill="url(#joint)"/>
<rect x="-72" y="4" width="144" height="22" rx="9" fill="url(#shaft)"/>
<rect x="-44" y="-21" width="88" height="48" rx="22" fill="url(#titan)"/>
<rect x="-40" y="-18" width="80" height="42" rx="20" fill="url(#visor)"/>
${both(()=>`<rect x="11" y="-5" width="8" height="17" rx="4" fill="url(#beacon)"/>${screw(57,15,6)}`)}
</g></g>`;
function dotRing(){
 let paths='';
 for(let r=56;r<153;r+=6){
   let count=Math.floor(2*Math.PI*r/6);
   for(let j=0;j<count;j++){
    const a=2*Math.PI*(j/count+.09*r/100),x=162+Math.cos(a)*r,y=162+Math.sin(a)*r;
    const k=1.5*(1+Math.cos(a-.45))*.55*(1-(r-56)/120);
    if(k>.2){
      const size=k.toFixed(2),w=(2*k).toFixed(2);
      paths+='M'+(x-k).toFixed(1)+' '+y.toFixed(1)+'a'+size+' '+size+' 0 1 0 '+w+' 0a'+size+' '+size+' 0 1 0 -'+w+' 0';
    }
   }
 }
 return '<path d="'+paths+'"/>';
}
export const space=`<div class="space" aria-hidden="true"><div class="mesh"></div>
<svg class="halo" viewBox="0 0 324 324" fill="#17181c">${dotRing()}</svg>
<div class="type"><b>POLY</b><b>GRAB</b></div>
<div class="slashes"><i></i><i></i><i></i></div></div>`;
export function ballBank(width,height,level){
 let seed=87343+level;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const rows=level?[.005]:[.348,.279,.199,.115,.045];
 let out='';
 const s=Math.min(1.13,height/680);
 for(const depth of rows){
   for(let x=-15;x<width+25;){
     const r=(level?24+random()*21:28+random()*26)*s;
     const y=height-Math.min(height,890)*depth+(random()-.48)*r*1.6;
     const color=random()<.64?0:random()<.39?1:random()<.45?2:3;
     out+=`<g transform="translate(${x|0} ${y|0})"><ellipse cy="${r*.52}" rx="${r*1.44}" ry="${r*.85}" fill="url(#shadeBall)"/><circle r="${r}" fill="url(#orb${color})"/><ellipse cx="${-r*.32}" cy="${-.56*r}" rx="${.19*r}" ry="${.085*r}" transform="rotate(-12)" fill="white" opacity=".62"/></g>`;
     x+=r*(1.12+.78*random());
   }
 }
 return out;
}
