import asyncio, unittest
from aiohttp.test_utils import TestServer, TestClient
from server import app
class NetworkTest(unittest.IsolatedAsyncioTestCase):
    async def test_two_players(self):
        async with TestClient(TestServer(app())) as c:
            res=await c.get('/',allow_redirects=False); self.assertEqual(res.status,302); path=res.headers['Location']; code=path.split('/')[-1]
            self.assertEqual((await c.get(path)).status,200); self.assertEqual((await c.get('/play/'+code)).status,200)
            qr=await c.get('/qr/'+code); self.assertEqual((await qr.read())[:8],b'\x89PNG\r\n\x1a\n')
            screen=await c.ws_connect('/ws/'+code+'?role=screen'); a=await c.ws_connect('/ws/'+code+'?role=player&name=A'); b=await c.ws_connect('/ws/'+code+'?role=player&name=B'); aid=(await a.receive_json())['id']; bid=(await b.receive_json())['id']
            async def until(pred):
                async with asyncio.timeout(4):
                    while True:
                        s=await screen.receive_json()
                        if s.get('type')=='state' and pred(s): return s
            await until(lambda s:s['active']==aid and bid in s['queue']); await b.send_json({'type':'grab'}); await a.send_json({'type':'move','x':1,'z':0}); s=await until(lambda s:s['x']>.15); self.assertEqual(s['phase'],'aim')
            await a.send_json({'type':'grab'}); await until(lambda s:s['phase']=='drop'); await a.close(); await until(lambda s:s['active']==bid); await b.close(); await screen.close()
