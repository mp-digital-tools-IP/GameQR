export const clamp=(n,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,n));
export const duration=45;
export const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
export function prizes(){
 const rows=[[3,0,4,2,1,3],[2,1,5,0,4],[1,4,0,3,2,1]];
 return rows.flatMap((list,r)=>list.map((i,k)=>({i,z:r-1,x:(k-(list.length-1)/2)*.38,tilt:[-12,7,-4,9,-8,13][(k+r*2)%6],r})));
}
export function nearest(items,x,z){
 let chosen=null,d=1;
 for(const p of items){
   if(p.empty)continue;
   const q=((p.x-x)/(p.i===5?.124:.157))**2+((p.z-z)/(p.i===5?.42:.51))**2;
   if(q<d){chosen=p;d=q}
 }
 return chosen;
}
export function advance(pos,vel,dt){
 pos.x=clamp(pos.x+vel.x*1.03*dt);
 pos.z=clamp(pos.z+vel.z*2.35*dt);
}
export function scoring(n,chain){return n*(1+Math.min(2,Math.floor(chain/2)))}

// Keep the last two successful slots empty. A new toy settles after two other wins.
export function restock(items,caught,turn,random=Math.random){
  caught.empty=turn;
  const p=items.find(p=>p.empty&&p.empty<=turn-2);
  if(p){
    p.empty=0;
    p.i=(p.i+1+Math.floor(random()*4))%6;
  }
  return p;
}
