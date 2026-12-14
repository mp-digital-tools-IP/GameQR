export const names=['Гермес','Луна','Пиксель','Зефир','Бублик','Искра'];
export const points=[150,120,100,110,130,250];
export const ink='#301950';
export const star='M0 -43 C8 -43 13 -25 19 -21 C25 -17 44 -19 44 -10 C46 -3 32 8 30 14 C29 21 36 38 28 42 C21 47 7 36 0 35 C-7 35 -21 47 -28 42 C-36 38 -29 21 -30 14 C-32 8 -46 -3 -44 -10 C-44 -19 -25 -17 -19 -21 C-13 -25 -8 -43 0 -43Z';
const fills={orange:['#ffe4a0','#ff992d','#da4931'],milk:['#fff','#fff5df','#e3b4be'],pink:['#ffe3fd','#ff97ca','#eb509a'],blue:['#cafcff','#6cdfff','#3678d9'],mint:['#e4ffbd','#77ecba','#16afb1'],lav:['#f7e1ff','#bb96ff','#7752cb'],yellow:['#ffffb3','#ffda36','#ff8716'],berry:['#ffb3cb','#fa477b','#bc2168'],navy:['#7767ae','#453575','#1c123c'],metal:['#fff','#e3f7ff','#709bd9'],gold:['#fff9a4','#ffcb2e','#ed671f'],teal:['#aaffff','#43eff4','#078dc7']};
const grad=Object.entries(fills).map(([id,f])=>`<radialGradient id="${id}" cx=".39" cy=".2" r=".82" fx=".36" fy=".09"><stop stop-color="${f[0]}"/><stop offset=".58" stop-color="${f[1]}"/><stop offset=".84" stop-color="${f[1]}"/><stop offset="1" stop-color="${f[2]}"/></radialGradient>`).join('');
const both=fn=>[1,-1].map(s=>`<g transform="scale(${s} 1)">${fn(s)}</g>`).join('');
const el=(x,y,w,h,c,sw=0,rot=0)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" transform="rotate(${rot} ${x} ${y})" fill="${c[0]==='#'?c:'url(#'+c+')'}" stroke-width="${sw}"/>`;
const body=(c,foot=c)=>el(0,40,52,43,c,4)+el(0,45,33,33,'milk')+both(()=>el(49,39,14,24,c,3.8,28)+el(34,68,21,17,foot,4,-21));
const glint=(x,y,w=12)=>`<ellipse fill="white" opacity=".8" stroke="none" cx="${x}" cy="${y}" rx="${w}" ry="5" transform="rotate(-27 ${x} ${y})"/>`;
const eyes=(sep=28,y=-3,w=8)=>both(()=>el(sep,y,w,w*1.35,'#2d1648')+el(sep-2.2,y-4,w*.35,w*.35,'#fff')+el(sep+3,y+4,1.8,1.8,'#b994ef')+`<g opacity=".68">${el(sep+12,y+14,11,6,'#ff738f')}</g>`);
const mouth=(y=7)=>`<path d="M-8 ${y}q8 11 16 0" fill="none" stroke-width="4"/>`;
const nose=(y=4)=>`<g transform="translate(0 ${y})"><path d="M-10 9Q-6 15 0 8Q6 15 10 9M0 8V2" fill="none" stroke-width="3"/><path d="M-7 0Q-7 -5 0 -5Q7 -5 7 0L2 5Q0 7 -2 5Z" fill="#331b45" stroke-width="1"/></g>`;
const ear=(p,f)=>both(()=>`<path d="${p}" fill="url(#${f})"/>`);
const collar=`<path d="M-38 34Q0 52 38 34L34 50Q28 54 -5 64L-33 47Z" fill="url(#berry)" stroke-width="3.5"/>${el(0,53,9,9,'gold',2.5)}`;
const corgi=body('orange','milk')+collar+ear('M18 -38 Q56 -96 71 -80 Q83 -61 65 -9Z','orange')+ear('M37 -36Q59 -69 64 -64Q69 -51 59 -27Z','pink')+
`<path fill="url(#orange)" d="M-65 -24C-50 -54 -29 -52 0 -52S50 -54 65 -24Q86 19 52 36Q32 47 0 47T-52 36Q-86 19 -65 -24Z"/>
<path fill="url(#milk)" stroke="none" d="M-7 -50Q-3 -52 7 -50C3 -16 19 2 41 13Q55 21 70 8Q66 44 0 45Q-66 44 -70 8Q-55 21 -41 13C-19 2 -3 -16 -7 -50Z"/>
<path d="M-7 15Q0 13 7 15V20C7 33 -7 33 -7 20Z" fill="#ff8391" stroke-width="3"/>`+both(()=>el(27,-22,8,4,'#fff1c8',0,18))+eyes(29,-3)+nose(4)+glint(-46,-36,8);
const bunny=both(()=>el(32,-52,21,51,'pink',4,15)+el(32,-58,10,33,'#f679ad',0,15))+body('pink','milk')+el(0,-1,68,51,'pink',4)+el(0,14,23,15,'milk')+eyes(29,-3)+nose(4)+glint(-36,-32)+`<g transform="translate(44 -44) rotate(23) scale(.43)"><path d="${star}" fill="url(#gold)" stroke-width="7"/></g>`;
const alien=body('mint')+both(()=>`<path d="M22 -36l13 -29" stroke-width="6"/>`+el(36,-68,11,11,'gold',3.6)+el(64,-2,14,20,'mint',4))+el(0,-2,67,59,'mint',4)+el(0,-3,56,36,'navy',3)+both(()=>el(24,-6,9,14,'#a5fff0')+el(24,-12,5,5,'#fff')+el(37,8,8,4,'#fb93b4'))+`<path d="M-7 5q7 9 14 0" fill="none" stroke="#adfdf2"/>`+glint(-21,-43,10);
const cat=body('lav')+ear('M19 -42L60 -74Q68 -78 68 -64L64 0Z','lav')+ear('M36 -37L58 -58L57 -27Z','pink')+el(0,-2,69,53,'lav',4)+both(()=>`<path fill="none" stroke="#7554bb" d="M51 -13l12 -5m-10 14 11 -2"/>`)+el(0,10,21,14,'milk')+eyes(28,-4)+nose(3)+glint(-29,-35)+`<path d="M-8 -49l5 13m13 -13 -3 10" stroke="#9571db" stroke-width="6"/>`;
const bear=body('blue')+collar+both(()=>el(48,-45,24,24,'blue',4)+el(48,-45,13,13,'pink'))+el(0,-2,67,56,'blue',4)+el(0,12,25,18,'milk')+eyes(28,-6)+nose(4)+glint(-30,-37);
const spark=`<g transform="scale(1.81 1.8)"><path d="${star}" stroke-width="2.7" fill="url(#yellow)"/></g>`+eyes(23,-3)+mouth(6)+glint(-13,-44,8);
export const defs=`<svg aria-hidden="true" class="defs" width="0" height="0"><defs>${grad}
<linearGradient id="chrome"><stop stop-color="#817ad1"/><stop offset=".13" stop-color="#d8efff"/><stop offset=".25" stop-color="white"/><stop offset=".5" stop-color="#c5e1fc"/><stop offset=".8" stop-color="#8f8ed5"/><stop offset=".95" stop-color="#b5d5ff"/></linearGradient>
<linearGradient id="clawPink"><stop stop-color="#9c2172"/><stop offset=".12" stop-color="#ff467b"/><stop offset=".38" stop-color="#ff7f9e"/><stop offset=".6" stop-color="#ff4584"/><stop offset=".92" stop-color="#c02376"/><stop offset="1" stop-color="#ed579b"/></linearGradient>
${[corgi,bunny,alien,cat,bear,spark].map((s,i)=>`<g id="pet${i}" stroke="${ink}" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round">${s}</g>`).join('')}
<g id="shine"><path d="M0 -14Q1 -1 11 0Q1 1 0 14Q-1 1 -11 0Q-1 -1 0 -14Z" fill="currentColor"/></g>
</defs></svg>`;
export const toy=(i)=>`<svg viewBox="-94 -107 188 202" aria-label="${names[i]}"><use href="#pet${i}"/></svg>`;
export const claw=`<g id="crane" stroke="#2b164c" stroke-width="5.6" stroke-linejoin="round" stroke-linecap="round">
<g id="wire"><path id="cable1" stroke-width="17"/><path id="cable2" stroke="#9e93dc" stroke-width="8"/><path id="cable3" stroke="#56518f" stroke-width="7" stroke-dasharray="3 7"/></g>
<rect x="-45" y="-19" width="90" height="37" rx="12" fill="url(#chrome)"/><rect x="-23" y="1" width="46" height="29" rx="10" fill="url(#navy)"/>
<g id="hook">
${both(s=>`<g transform="translate(42 14)"><g id="${s===1?'armR':'armL'}">
<path d="M-16 -5L-3 -17Q6 -21 16 -12L55 29Q63 38 58 51L30 101Q21 110 17 102L35 47Q37 43 33 39L-15 13Z" fill="url(#chrome)"/>
<path d="M12 -4L48 35Q53 41 49 48L28 91" stroke="white" fill="none" stroke-width="5"/>
<circle cx="45" cy="43" r="13" fill="url(#navy)" stroke-width="4"/><circle cx="45" cy="43" r="6" fill="#8ffbff" stroke-width="1"/>
</g></g>`)}
<rect x="-25" y="-53" width="50" height="34" rx="9" fill="url(#chrome)"/>
<rect x="-30" y="-45" width="60" height="13" rx="5" fill="url(#navy)" stroke-width="4"/>
<path d="M-64 4L-53 -20Q-47 -33 -30 -33H30Q47 -33 53 -20L64 4L60 23H-60Z" fill="url(#clawPink)"/>
<path d="M-48 -17Q-44 -25 -30 -25H24" stroke="#ffcadd" fill="none"/>
<rect x="-68" y="5" width="136" height="25" rx="11" fill="url(#chrome)"/>
${both(()=>`<rect x="36" y="13" width="22" height="8" rx="4" fill="#58fff5" stroke-width="3"/>`)}
<circle r="30" fill="#5b3b99"/><circle r="23" fill="url(#navy)" stroke-width="3"/>
<path d="${star}" transform="scale(.4)" stroke-width="2" fill="url(#gold)"/>
</g></g>`;
function seeded(n){return ()=>((n=(n*1664525+1013904223)>>>0)/4294967296)}
export function stars(){
 const r=seeded(71);
 return Array.from({length:110},(_,i)=>`<i style="left:${r()*100}%;top:${r()*88}%;width:${i%7===0?10+r()*15:2+r()*4}px;--delay:${-r()*4}s;opacity:${.45+r()*.55};color:${['#fff','#e0e7ff','#ffdb76','#ffaada'][i%4]}">${i%7===0?'<svg viewBox="-12 -14 24 28"><use href="#shine"/></svg>':''}</i>`).join('');
}
export const space=`<div class="space">${stars()}
<svg class="saturn" viewBox="-175 -135 350 270">
<defs><clipPath id="disk"><circle r="93"/></clipPath><linearGradient id="sat" x2=".18" y2="1"><stop stop-color="#fff69e"/><stop offset=".35" stop-color="#ffbe64"/><stop offset=".68" stop-color="#fc6091"/><stop offset="1" stop-color="#b143c4"/></linearGradient></defs>
<g transform="rotate(-24)"><ellipse rx="159" ry="36" fill="none" stroke="#ffc7ec" stroke-width="18"/>
<circle r="93" fill="url(#sat)" stroke="#ffb5d4" stroke-width="3"/><g clip-path="url(#disk)" fill="none">
<path d="M-100 -64Q0 -29 100 -70M-100 -24Q15 19 100 -22M-91 46Q-11 78 88 47" stroke-width="13" stroke="#fff4b1" opacity=".45"/>
<path d="M-100 -50Q0 -15 100 -56M-100 -2Q15 43 100 0" stroke-width="5" stroke="#fff4b1" opacity=".6"/>
<path d="M-50 -64Q-88 -38 -83 -4" stroke="white" opacity=".7" stroke-linecap="round" stroke-width="7"/></g>
<path d="M-159 0a159 36 0 0 0 318 0" stroke="#ffdbec" stroke-width="18" fill="none"/>
<path d="M-159 0a159 36 0 0 0 318 0" stroke="#fff8d8" stroke-width="6" fill="none"/></g></svg>
<svg class="moon" viewBox="0 0 130 130"><circle cx="65" cy="65" r="59" stroke="#aeadff" stroke-width="3" fill="url(#lav)"/><g fill="#8161ce" opacity=".45"><ellipse cx="46" cy="36" rx="20" ry="13" transform="rotate(-30 46 36)"/><circle cx="77" cy="55" r="9"/><circle cx="95" cy="82" r="14"/><circle cx="50" cy="97" r="6"/></g></svg>
<svg class="meteor" viewBox="0 0 187 42"><path d="M182 0L14 34" stroke="#ffb7fa" stroke-width="3"/><path d="M182 0L15 27L12 39Z" fill="#ffe5fd"/><use href="#shine" x="14" y="30" color="#fff"/></svg>
<svg class="clouds" viewBox="0 0 1000 300" preserveAspectRatio="none"><defs><linearGradient id="haze" x2="0" y2="1"><stop stop-color="#ffbef5" stop-opacity=".85"/><stop offset="1" stop-color="#944ed7" stop-opacity=".32"/></linearGradient></defs>
<path fill="url(#haze)" d="M-20 24Q43 4 77 63Q141 29 162 95Q252 73 264 163Q324 118 360 170Q463 115 528 208Q563 155 637 167Q647 109 708 124Q740 63 806 96Q843 38 893 67Q940 -5 1020 21V300H-20Z"/>
<path fill="#fcb7f5" opacity=".72" d="M-20 83Q44 48 78 119Q134 95 158 151Q226 126 237 194L777 198Q777 126 853 140Q888 78 940 102Q984 50 1020 72V300H-20Z"/></svg></div>`;
export function ballBank(width,height,level){
 const r=seeded(983+level),items=[];
 for(let i=0;i<36;i++){
   const x=r()*width,y=height-r()*(level?30:height*.24);
   const rad=level?10+r()*24:25+r()*33;
   const hue=['#fe578c','#ffbe3e','#66f5fd','#9e80ff','#fc8ebf','#42a2fc'][Math.floor(r()*6)];
   items.push(`<g transform="translate(${x} ${y})"><circle r="${rad}" fill="${hue}" stroke="#432166" stroke-width="3"/><path d="M${-.93*rad} 0 Q0 ${1.08*rad} ${.9*rad} ${-.21*rad}A${rad} ${rad} 0 0 1 ${-.93*rad} 0" fill="#3c146c" opacity=".24"/>${glint(-.3*rad,-.5*rad,.25*rad)}</g>`);
 }
 return items.join('');
}
