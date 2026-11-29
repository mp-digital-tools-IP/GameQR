import unittest
from server import Room
class GameTest(unittest.TestCase):
    def test_queue_and_guard(self):
        r=Room('ABCDEF'); t=r.last; r.join('a','A',None,t); r.join('b','B',None,t)
        self.assertEqual(r.active,'a'); r.command('b',{'type':'grab'},t); self.assertEqual(r.phase,'aim')
        r.command('a',{'type':'move','x':1},t); r.tick(t+.1); self.assertGreater(r.x,0); r.leave('a',t+.2); self.assertEqual(r.active,'b')
    def test_grab(self):
        r=Room('ABCDEF'); t=r.last; r.join('a','A',None,t); r.items=[dict(id=1,x=0,z=0,y=.31,r=.3,color=0,points=100)]; r.command('a',{'type':'grab'},t)
        for n in range(1,160): r.tick(t+n*.05)
        self.assertEqual(r.high,100); self.assertEqual(r.plays,1)
    def test_timeout(self):
        r=Room('ABCDEF'); t=r.last;r.join('a','A',None,t); r.tick(t+36);self.assertEqual(r.phase,'drop')
if __name__=='__main__': unittest.main()
