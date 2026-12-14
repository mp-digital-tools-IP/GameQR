// Run with Node 22.7+ using node --test tests/*.mjs. No external traffic.
import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {id,newCode,padUrl} from '../play/link.js';
import {hostRelay,joinRelay,mqttBrokers} from '../play/relay.js';

test('QR uses a stable gamepad page and a fragment for pairing',()=>{
  const base='https://mp-digital-tools-ip.github.io/GameQR/';
  for(const s of [base,base+'?v=net4#professions',base+'index.html','file:///game/PolyGrab.html',base+'play/PolyGrab.html']){
    const url=new URL(padUrl(s,'563281'));
    assert.equal(url.href,base+'play/pad.html?v=net5#563281');
    assert.ok(!url.search.includes('563281'));
  }
  for(let i=0;i<100;i++)assert.match(newCode(),/^[1-9]\d{5}$/);
});

// Two isolated in-memory networks. The application still performs real
// AES-GCM encoding, routing, probe selection and per-link decryption.
function simulation(t,{block=[],silent=[]}={}){
  const sockets=new Set(), packets=[], fail=new Set(block);
  const old=globalThis.Paho;
  globalThis.Paho={Client:class {
    constructor(url){this.url=url;this.port=Number(/:(\d+)\//.exec(url)[1]);sockets.add(this)}
    connect(options){
      assert.ok(options.useSSL&&options.cleanSession);
      queueMicrotask(()=>fail.has(this.port)?options.onFailure():options.onSuccess());
    }
    subscribe(topic,opts){this.topic=topic;queueMicrotask(opts.onSuccess)}
    disconnect(){sockets.delete(this)}
    send(topic,body,qos,retained){
      packets.push({body,topic,port:this.port,qos,retained});
      if(silent.includes(this.port))return;
      for(const s of sockets)if(s.url===this.url&&s.topic===topic){
        const m={retained,destinationName:topic,payloadBytes:new TextEncoder().encode(body),payloadString:body};
        queueMicrotask(()=>s.onMessageArrived(m));
      }
    }
  }};
  let active=[];
  const code=newCode(),users=[],events=[];
  const stop=hostRelay(code,conn=>{
    users.push(conn);
    conn.on('open',()=>conn.send({kind:'state',seq:7,turn:'demo'}));
    conn.on('data',msg=>conn.send({kind:'reply',msg}));
  },(up,names)=>{active=names;events.push(up)},mqttBrokers);
  const pads=[];
  const join=(session=id(),avoid='',room=code)=>{
    const p=joinRelay(room,session,()=>{},avoid,mqttBrokers);
    const messages=[];p.on('data',msg=>messages.push(msg));
    pads.push(p);return {p,messages};
  };
  t.after(()=>{
    for(const p of pads)p.close();
    stop();globalThis.Paho=old;
    assert.equal(sockets.size,0,'all subscriptions were released');
  });
  return {sockets,users,packets,join,events,fail,active:()=>active,code};
}
async function until(fn){
  for(let i=0;i<200;i++){if(fn())return;await delay(8)}
  assert.fail('Timed out waiting for a simulated transport');
}
for(const [port,name] of [[8084,'shiftr.io'],[443,'EMQX']]){
  test('One blocked endpoint on port '+port+' still permits game commands',async t=>{
    const sim=simulation(t,{block:[port]});
    await until(()=>sim.active().length===1);
    const {p,messages}=sim.join();
    await until(()=>messages.length);
    assert.equal(p.route,name);assert.equal(messages[0].kind,'state');
    p.send({kind:'control',fire:2,turn:'demo'});
    await until(()=>messages.length===2);
    assert.equal(messages[1].msg.fire,2);
    assert.equal(sim.users.length,1);
    assert.ok(sim.packets.every(({body,retained,qos})=>!body.includes('control')&&!retained&&qos===0));
  });
}
test('An open but silent endpoint is skipped',async t=>{
  const sim=simulation(t,{silent:[8084]});
  await until(()=>sim.active().length===2);
  const {p}=sim.join();await until(()=>p.open);
  assert.equal(p.route,'shiftr.io');
  assert.equal(sim.users.length,1);
});
test('Two replies create one player, then another route restores the same session',async t=>{
  const sim=simulation(t);
  await until(()=>sim.active().length===2);
  const session=id();
  const {p}=sim.join(session);
  await until(()=>p.open);await delay(30);
  assert.equal(sim.users.length,1);
  assert.equal(sim.sockets.size,3);
  const first=p.route;
  const link=[...sim.sockets].find(s=>s.topic.includes('/out/'));
  link.onConnectionLost();
  assert.equal(p.open,false);
  const {p:restored}=sim.join(session,first);
  await until(()=>restored.open);
  assert.notEqual(restored.route,first);
  assert.equal(sim.users.length,2);
  assert.ok(sim.users.every(conn=>conn.metadata.session===session));
  const failed=[...sim.sockets].find(s=>s.port===link.port);
  failed.onConnectionLost();
  assert.equal(sim.events.at(-1),true);
  assert.ok(restored.open);
});
test('A different code cannot create an accidental player',async t=>{
  const sim=simulation(t);await until(()=>sim.active().length===2);
  const {p}=sim.join(id(),'',sim.code==='111111'?'222222':'111111');
  await until(()=>sim.packets.length>=2);await delay(30);
  assert.equal(p.open,false);assert.equal(sim.users.length,0);
});
test('Both failures report unavailability and stop cleanly',async t=>{
  const sim=simulation(t,{block:[443,8084]});
  await until(()=>sim.events.length);
  assert.deepEqual(sim.events,[false]);
  const {p}=sim.join();let closed=false;p.on('close',()=>closed=true);
  await until(()=>closed);assert.equal(p.open,false);
});

