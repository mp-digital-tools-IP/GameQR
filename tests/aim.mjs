// Run with Node 22.7+ using node --test tests/aim.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,attempt,depthLimit,pointerPosition,prizes,restock,startZ} from '../play/logic.js';
import {validInput} from '../play/link.js';

test('Initial grab and empty space are misses. No toy is chosen by default.',()=>{
 const board=prizes();
 for(const [x,z] of [[0,startZ],[.223,0],[-.223,0],[0,1],[0,-1]]){
   assert.deepEqual(attempt(board,x,z),{hit:null,slip:null});
 }
});
test('Every slot has a reliable centre, a slipping rim and an empty state',()=>{
 for(let j=0;j<prizes().length;j++){
   const items=prizes(), p=items[j];
   assert.deepEqual(attempt(items,p.x,p.z),{hit:p,slip:null});
   const edge=p.x+(p.x>0?-.14:.14);
   assert.deepEqual(attempt(items,edge,p.z),{hit:null,slip:p});
   restock(items,p,1);
   assert.deepEqual(attempt(items,p.x,p.z),{hit:null,slip:null});
 }
});
test('Gold book is less forgiving than other toys',()=>{
 const board=prizes();
 assert.equal(attempt(board,.095,0).slip.i,5);
 assert.equal(attempt(board,.446+.095,0).hit.i,8);
});
test('Tap coordinates preserve near misses, also on the far and near rows',()=>{
 const board=prizes();
 for(const gap of [72,115,162])for(const p of board){
   const x=p.x+(p.x>0?-.14:.14);
   const projection=pointerPosition(500+x*(443+12*p.z),500+p.z*gap,500,gap);
   assert.ok(Math.abs(projection.x-x)<1e-10);
   assert.equal(attempt(board,projection.x,projection.z).slip,p);
 }
 for(const y of [0,850]){
   const pos=pointerPosition(500+.223*443,y,500,130);
   assert.equal(attempt(board,pos.x,pos.z).hit,null);
 }
});
test('Remote can reach both extreme rows and also move beyond them',()=>{
 for(const z of [-1,1]){
   const pos={x:.223,z:startZ};
   advance(pos,{x:0,z},Math.abs(z-startZ)/2.35);
   assert.ok(attempt(prizes(),pos.x,pos.z).hit);
   advance(pos,{x:0,z},1);
   assert.equal(pos.z,z*depthLimit);
   assert.equal(attempt(prizes(),pos.x,pos.z).hit,null);
   const packet={...pos,turn:'ok',kind:'control',seq:3,pause:0,fire:1,start:true};
   assert.equal(validInput(packet,'ok',2),true);
   assert.equal(validInput({...packet,z:2*z},'ok',2),false);
 }
});
