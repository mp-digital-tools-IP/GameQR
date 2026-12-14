import {careers} from './careers.js?v=mp2';
export const clamp=(n,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,n));
export const duration=45;
// Start between rows. Leave room to miss above and below the outer rows.
export const startZ=-.55, depthLimit=1.38;
export const clampDepth=z=>clamp(z,-depthLimit,depthLimit);
export function pointerPosition(x,y,middle,gap){
 const z=clampDepth((y-middle)/gap);
 return {x:clamp((x-500)/(443+z*12)),z};
}
export const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
export function prizes(){
 const rows=[[6,4,10,7],[3,1,5,8,11],[0,2,9,1]];
 return rows.flatMap((list,r)=>list.map((i,k)=>({i,z:r-1,x:(k-(list.length-1)/2)*.446,tilt:[-7,5,-4,6,-6,9][(k+r*2)%6],r})));
}
export function nearest(items,x,z,edge=false){
 let chosen=null,d=1;
 for(const p of items){
   if(p.empty)continue;
   // The centre is grippable. A wider ellipse is only for a slip animation.
   const [rx,rz]=edge?[.19,.54]:p.i===5?[.083,.245]:[.105,.32];
   const q=((p.x-x)/rx)**2+((p.z-z)/rz)**2;
   if(q<d){chosen=p;d=q}
 }
 return chosen;
}
// Resolve only on a grab, using the same coordinates as the sight.
export function attempt(items,x,z){
 const hit=nearest(items,x,z);
 return {hit,slip:hit?null:nearest(items,x,z,true)};
}
export function advance(pos,vel,dt){
 pos.x=clamp(pos.x+vel.x*1.03*dt);
 pos.z=clampDepth(pos.z+vel.z*2.35*dt);
}
export function scoring(n,chain){return n*(1+Math.min(2,Math.floor(chain/2)))}

// Keep the last two successful slots empty. A new toy settles after two other wins.
export function restock(items,caught,turn,random=Math.random){
  caught.empty=turn;
  const p=items.find(p=>p.empty&&p.empty<=turn-2);
  if(p){
    const present=new Set(items.filter(t=>!t.empty).map(t=>t.i));
    const missing=careers.map((_,i)=>i).filter(i=>!present.has(i));
    const other=missing.filter(i=>i!==p.i);
    const pool=other.length?other:missing;
    if(pool.length)p.i=pool[Math.floor(random()*pool.length)];
    p.empty=0;
  }
  return p;
}
