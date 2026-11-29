import asyncio, contextlib, io, json, math, os, random, re, secrets, socket, time
from pathlib import Path
from aiohttp import web, WSMsgType
import qrcode

ROOT = Path(__file__).parent
ROOM_RE = re.compile(r'^[A-Z0-9]{6}$')
DURATION = 35
ROOMS = {}

def clamp(v, lo, hi): return max(lo, min(hi, v))
def balls():
    rng = random.Random()
    return [dict(id=i, x=round((i%8-3.5)*.71+rng.uniform(-.10,.10),2), z=round((i//8%5-2)*.72+rng.uniform(-.1,.1),2), y=round(.31+(i//40)*.52,2), r=.30, color=i%6, points=[100,150,200,250,300,500][i%6]) for i in range(56)]

class Room:
    def __init__(self, code):
        self.code=code; self.screens=set(); self.players={}; self.queue=[]; self.active=None; self.last=time.monotonic(); self.touched=self.last; self.ends=0; self.total=0; self.high=0; self.plays=0; self.items=balls(); self.x=0.; self.z=0.; self.y=2.65; self.phase='waiting'; self.phase_t=0.; self.grip=0.; self.held=None; self.dx=self.dz=0.; self.input_at=0.; self.result=''; self.score=0; self.finish_at=0
    def next(self, now):
        self.active=None; self.dx=self.dz=0; self.x=0; self.z=0; self.y=2.65; self.grip=0; self.held=None; self.score=0; self.result=''; self.finish_at=0
        while self.queue:
            p=self.queue.pop(0)
            if p in self.players:
                self.active=p; self.phase='aim'; self.ends=now+DURATION; self.input_at=now; return
        self.phase='waiting'; self.ends=0
    def join(self,p,name,ws,now):
        self.players[p]=(name,ws); self.queue.append(p)
        if not self.active: self.next(now)
    def leave(self,p,now):
        self.players.pop(p,None); self.queue=[i for i in self.queue if i!=p]
        if self.active==p:
            self.active=None; self.dx=self.dz=0
            if self.held: self.items.append(self.held); self.held=None
            self.next(now)
    def command(self,p,msg,now):
        if p!=self.active or self.phase!='aim': return
        if msg.get('type')=='move':
            try:
                x,z=float(msg.get('x',0)),float(msg.get('z',0))
                if not all(map(math.isfinite,(x,z))): return
                scale=max(1,math.hypot(x,z)); self.dx=x/scale; self.dz=z/scale; self.input_at=now
            except (ValueError,TypeError): pass
        elif msg.get('type')=='grab': self.start_grab(now)
    def start_grab(self,now):
        self.phase='drop'; self.phase_t=now; self.dx=self.dz=0
    def tick(self,now):
        dt=clamp(now-self.last,0,.1); self.last=now
        if self.phase=='aim':
            if now>=self.ends: self.start_grab(now)
            elif now-self.input_at<.55:
                self.x=clamp(self.x+self.dx*1.9*dt,-2.6,2.6); self.z=clamp(self.z+self.dz*1.9*dt,-1.55,1.55)
        elif self.phase=='drop':
            self.y=max(.98,self.y-1.45*dt)
            if self.y<=.98: self.phase='close'; self.phase_t=now
        elif self.phase=='close':
            self.grip=clamp((now-self.phase_t)/.55,0,1)
            if self.grip>=1:
                candidates=[b for b in self.items if math.hypot(b['x']-self.x,b['z']-self.z)<.39]
                if candidates:
                    b=min(candidates,key=lambda b: math.hypot(b['x']-self.x,b['z']-self.z)-.17*b['y']); self.items.remove(b); self.held=b
                self.phase='lift'
        elif self.phase=='lift':
            self.y=min(2.65,self.y+1.45*dt)
            if self.y>=2.65: self.phase='deliver' if self.held else 'finish'; self.phase_t=now
        elif self.phase=='deliver':
            tx,tz=-2.95,1.85; dist=math.hypot(tx-self.x,tz-self.z)
            if dist<.06: self.phase='release'; self.phase_t=now
            else:
                step=min(dist,2.5*dt); self.x+=(tx-self.x)*step/dist; self.z+=(tz-self.z)*step/dist
        elif self.phase=='release':
            self.grip=max(0,1-(now-self.phase_t)/.45)
            if self.grip==0:
                self.score=self.held['points'] if self.held else 0; self.held=None; self.phase='finish'; self.phase_t=now
        elif self.phase=='finish':
            if not self.finish_at:
                self.total+=self.score; self.high=max(self.high,self.score); self.plays+=1; self.result='+'+str(self.score)+' очков!' if self.score else 'Почти! Попробуйте ещё раз'; self.finish_at=now+3.5
                if len(self.items)<12: self.items=balls()
            elif now>=self.finish_at: self.next(now)
    def state(self,now):
        return dict(type='state',room=self.code,phase=self.phase,x=self.x,y=self.y,z=self.z,grip=self.grip,held=self.held,balls=self.items,active=self.active,player=self.players.get(self.active,('—',))[0],queue=self.queue,seconds=max(0,math.ceil(self.ends-now)) if self.phase=='aim' else 0,score=self.score,total=self.total,high=self.high,plays=self.plays,result=self.result)

def lan_host():
    with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
        try: s.connect(('192.0.2.1',80)); return s.getsockname()[0]
        except OSError: return '127.0.0.1'

def public_base(req):
    override=os.getenv('PUBLIC_BASE_URL','').rstrip('/')
    if override: return override
    host=req.host
    if host.split(':')[0] in ('localhost','127.0.0.1','0.0.0.0'):
        host=lan_host()+(':'+host.split(':')[-1] if ':' in host else '')
    return req.scheme+'://'+host

async def home(req):
    code=secrets.token_hex(3).upper(); ROOMS[code]=Room(code)
    raise web.HTTPFound('/screen/'+code)
async def page(req):
    code=req.match_info['code'].upper()
    if not ROOM_RE.fullmatch(code): raise web.HTTPNotFound()
    return web.FileResponse(ROOT/'static'/('screen.html' if req.path.startswith('/screen/') else 'controller.html'))
async def info(req):
    code=req.match_info['code'].upper()
    if code not in ROOMS: raise web.HTTPNotFound(text='Room not found')
    return web.json_response({'url':public_base(req)+'/play/'+code})
async def qr(req):
    code=req.match_info['code'].upper()
    if code not in ROOMS: raise web.HTTPNotFound()
    img=qrcode.make(public_base(req)+'/play/'+code); b=io.BytesIO(); img.save(b,format='PNG'); return web.Response(body=b.getvalue(),content_type='image/png',headers={'Cache-Control':'no-store'})
async def ws(req):
    code=req.match_info['code'].upper(); role=req.query.get('role'); room=ROOMS.get(code)
    if not room or role not in ('screen','player'): raise web.HTTPNotFound()
    if role=='player' and len(room.players)>=64: raise web.HTTPServiceUnavailable(text='Room full')
    conn=web.WebSocketResponse(heartbeat=15,max_msg_size=2048); await conn.prepare(req)
    pid=secrets.token_hex(8); now=time.monotonic(); room.touched=now
    if role=='screen': room.screens.add(conn)
    else:
        name=req.query.get('name','').strip()[:24] or 'Игрок '+pid[:4].upper(); room.join(pid,name,conn,now)
    await conn.send_json({'type':'hello','id':pid,'role':role})
    await conn.send_json(room.state(now))
    try:
        async for msg in conn:
            if msg.type==WSMsgType.TEXT and role=='player':
                try:
                    data=json.loads(msg.data)
                    if isinstance(data,dict): room.command(pid,data,time.monotonic())
                except (ValueError,TypeError): pass
    finally:
        if role=='screen': room.screens.discard(conn)
        else: room.leave(pid,time.monotonic())
    return conn
async def loop(app):
    while True:
        now=time.monotonic()
        for code,r in list(ROOMS.items()):
            if r.screens or r.players: r.touched=now
            elif now-r.touched>1800: ROOMS.pop(code,None); continue
            r.tick(now); state=r.state(now)
            sockets=list(r.screens)+[p[1] for p in r.players.values()]
            if sockets: await asyncio.gather(*(safe_send(w,state) for w in sockets))
        await asyncio.sleep(.05)
async def safe_send(w,state):
    if not w.closed:
        with contextlib.suppress(Exception): await asyncio.wait_for(w.send_json(state),.3)
async def lifecycle(app):
    task=asyncio.create_task(loop(app)); yield; task.cancel()
    with contextlib.suppress(asyncio.CancelledError): await task

def app():
    a=web.Application(); a.cleanup_ctx.append(lifecycle)
    a.router.add_get('/',home); a.router.add_get('/screen/{code}',page); a.router.add_get('/play/{code}',page); a.router.add_get('/api/{code}',info); a.router.add_get('/qr/{code}',qr); a.router.add_get('/ws/{code}',ws); a.router.add_static('/static',ROOT/'static'); return a
if __name__=='__main__': web.run_app(app(),host='0.0.0.0',port=int(os.getenv('PORT','8000')))
