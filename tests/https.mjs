// An isolated HTTPS mailbox fixture. No HTTP traffic leaves this test process.
import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {newCode,id,padUrl} from '../play/link.js';
import {hostRelay,joinRelay} from '../play/relay.js';

test('Phone has a classic bundle, QR entry and no dynamic or external scripts',async()=>{
 const html=await readFile(new URL('../play/pad.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/<script[^>]+(?:src[= ]|type="module")|\bimport\s*\(|Не удалось загрузить пульт/);
 assert.match(html,/window\.startPolyGrab/);
 assert.match(html,/grab_exchange/);
 assert.doesNotMatch(html,/sb_secret_/);
 const path='https://mp-digital-tools-ip.github.io/GameQR/';
 const link=padUrl(path+'?v=net5&via=https','123456');
 assert.equal(link,path+'play/pad.html?v=net5&via=https#123456');
 assert.equal(padUrl(path+'?via=invalid','123456'),path+'play/pad.html?v=net5#123456');
});
const hash=s=>createHash('sha256').update(s).digest('hex');
async function until(fn){
 for(let i=0;i<240;i++){if(fn())return;await delay(20)}
 assert.fail('Timed out waiting for HTTPS');
}
test('Only HTTPS, no MQTT/Peer, lost response, duplicate delivery, control and cleanup',async t=>{
 const prev=globalThis.fetch;
 const boxes=new Map(),route=[{name:'HTTPS',http:true}],calls=[];
 function box(key){if(!boxes.has(key))boxes.set(key,new Map());return boxes.get(key)}
 let dropped=false;
 globalThis.fetch=async(url,opts)=>{
   const {inbox,receipts,packets}=JSON.parse(opts.body);
   calls.push({url,opts});
   const received=box(hash(inbox));
   for(const n of receipts)received.delete(n);
   for(const {to,n,b} of packets)box(to).set(n,b);
   if(packets.length&&!dropped){dropped=true;throw Error('Reply lost after commit')}
   const batch=[...received];
   return {ok:true,json:async()=>batch.concat(batch)};
 };
 const code=newCode(),users=[],got=[],states=[];
 let live=false;
 const stop=hostRelay(code,c=>{
   users.push(c);
   c.on('open',()=>c.send({kind:'state',turn:'unique-turn',seq:7}));
   c.on('data',msg=>{got.push(msg);c.send({kind:'confirm',seq:msg.seq})});
 },up=>live=up,route);
 const pad=joinRelay(code,id(),()=>{},'',route);
 pad.on('data',m=>states.push(m));
 t.after(()=>{pad.close();stop();globalThis.fetch=prev});
 await until(()=>live&&pad.open&&states.length);
 assert.equal(pad.route,'HTTPS');assert.ok(dropped);
 assert.equal(users.length,1);assert.equal(states.length,1);
 pad.send({kind:'control',turn:states[0].turn,fire:1,seq:4});
 await until(()=>states.length===2);
 assert.equal(states[1].seq,4);
 assert.equal(got.length,1);assert.equal(got[0].fire,1);
 assert.ok(calls.every(({url,opts})=>url.startsWith('https://')&&opts.credentials==='omit'&&!opts.body.includes('unique-turn')&&!opts.body.includes('control')));
 pad.close();stop();
 const count=calls.length;await delay(250);
 assert.equal(calls.length,count);
});
