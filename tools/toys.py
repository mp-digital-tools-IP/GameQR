import bpy as b, math as m,sys,os
from mathutils import Vector
from math import sin,cos,pi,radians as d
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=120
sc.cycles.use_denoising=False
sc.cycles.max_bounces=5
sc.render.resolution_percentage=100
sc.render.resolution_x=sc.render.resolution_y=480
sc.render.film_transparent=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGBA'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.08
sc.world=b.data.worlds.new("studio")
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.61,.69,.83,1)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.57
def aim(o,p=(0,0,0)):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-12,2.7))
cam=b.context.object;sc.camera=cam;cam.data.type='ORTHO';aim(cam)
def light(loc,w,size,color=(1,1,1),height=None):
 b.ops.object.light_add(type='AREA',location=loc)
 o=b.context.object;aim(o);o.data.energy=w;o.data.color=color;o.data.shape='DISK' if not height else 'RECTANGLE';o.data.size=size
 if height:o.data.size_y=height
light((-4,-5,6),610,4,(1,.94,.87))
light((4,-3,2),185,2.1,(.81,.91,1),4.3)
light((2,3,4),720,3.8,(1,1,1))
light((-.6,-1.7,-3.3),35,3.5,(1,.8,.69))
light((-3,.8,.5),65,1.3,(.8,.93,1),3)
def mat(name,h,rough=.34,metal=0,emit=0):
 a=b.data.materials.new(name);a.use_nodes=True
 sh=a.node_tree.nodes.get('Principled BSDF')
 c=tuple((int(h[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
 sh.inputs['Base Color'].default_value=c;sh.inputs['Metallic'].default_value=metal;sh.inputs['Roughness'].default_value=rough
 if emit:sh.inputs['Emission Color'].default_value=c;sh.inputs['Emission Strength'].default_value=emit
 return a
W=mat('shell','FCF9EF');black=mat('dark rubber','181D29',.4);ink=mat('glossy','080C18',.19);red=mat('racing','E30928',.28);ruby=mat('berry','A40827');silver=mat('steel','99A7B3',.27,.68);gold=mat('gold','FFAB09',.29,.62);sun=mat('sun','FFC51C');aqua=mat('screen','00F7FF',.21,.1,1.7);pink=mat('blush','FA7577');blue=mat('blue','138ED2');orange=mat('caramel','E87816');sand=mat('ivory','FFE9BE');mint=mat('cyan','02ADBA');teal=mat('deep','005278');lemon=mat('warm','FFCD30',.23,.26);coral=mat('coral','FF3C5D');rose=mat('magenta','F40D70');night=mat('carbon','353944');darkgold=mat('emboss','7F3303',.37,.3)
def xyz(p):return (p[0],-p[1],p[2])
def use(a,col,rot=(0,0,0),sm=True):
 a.data.materials.append(col)
 if sm:
  for f in a.data.polygons:f.use_smooth=True
 a.rotation_euler=[d(r) for r in rot]
 return a
def ball(p,s,col,rot=(0,0,0)):
 b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=xyz(p))
 a=b.context.object;a.scale=(s,s,s) if isinstance(s,(float,int)) else s
 return use(a,col,rot)
def bevel(a,r):
 if r:
  mod=a.modifiers.new('Mold edge','BEVEL');mod.segments=12;mod.width=r;mod.harden_normals=True
  wn=a.modifiers.new('normals','WEIGHTED_NORMAL');wn.keep_sharp=True
def box(p,s,col,r=.04,rot=(0,0,0)):
 b.ops.mesh.primitive_cube_add(size=1,location=xyz(p))
 a=b.context.object;a.dimensions=s;b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 bevel(a,r)
 return use(a,col,rot,False)
def cyl(p,r,h,col,rot=(0,0,0),edge=.03,sides=64):
 b.ops.mesh.primitive_cylinder_add(vertices=sides,radius=r,depth=h,location=xyz(p));a=b.context.object;bevel(a,edge)
 return use(a,col,rot)
def ring(p,r,t,col,rot=(90,0,0)):
 b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=64,minor_segments=16,location=xyz(p))
 return use(b.context.object,col,rot)
def wire(ps,col,r=.025):
 cr=b.data.curves.new('Line','CURVE');cr.dimensions='3D';cr.bevel_depth=r;cr.bevel_resolution=4;cr.resolution_u=16
 spline=cr.splines.new('BEZIER');spline.bezier_points.add(len(ps)-1)
 for v,p in zip(spline.bezier_points,ps):v.co=xyz(p);v.handle_left_type='AUTO';v.handle_right_type='AUTO'
 cr.use_fill_caps=True
 obj=b.data.objects.new('Line',cr);sc.collection.objects.link(obj);cr.materials.append(col)
 for p in (ps[0],ps[-1]):ball(p,r,col)
 return obj
def label(p,s,t,col,stroke=.005,shear=0):
 cr=b.data.curves.new('Brand','FONT');cr.body=t;cr.align_x='CENTER';cr.align_y='CENTER';cr.size=s;cr.extrude=.01;cr.bevel_depth=stroke;cr.bevel_resolution=3
 cr.font=b.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');cr.shear=shear
 o=b.data.objects.new('Mark',cr);sc.collection.objects.link(o);o.location=xyz(p);o.rotation_euler=(pi/2,0,0);cr.materials.append(col)
def face(y,z,w=.28,blush=True):
 for j in [-1,1]:
  ball((w*j,y,z),(.078,.06,.105),ink)
  ball((w*j-.023,y+.052,z+.032),.019,W)
  if blush:ball(((w+.113)*j,y-.035,z-.117),(.082,.036,.044),pink)
 wire([(-.093,y+.049,z-.08),(0,y+.056,z-.129),(.093,y+.049,z-.08)],ink,.022)
def hoodie(col):
 ball((0,-.04,-.48),(.47,.37,.45),col)
 ring((0,-.045,-.275),.389,.127,col,(0,0,0))
 for j in [-1,1]:
  ball((.433*j,0,-.53),(.165,.191,.28),col,(12,-25*j,0))
  ball((.51*j,.075,-.673),.133,W)
  ball((.225*j,.088,-.858),(.211,.271,.155),black)
  ball((.23*j,.132,-.912),(.218,.265,.11),W)
  wire([(.115*j,.346,-.32),(.125*j,.337,-.455)],W,.018)
 ring((0,.332,-.59),.075,.026,W)
def dog():
 hoodie(red)
 for j in [-1,1]:
  ball((.49*j,-.036,.63),(.244,.158,.407),orange,(0,j*26,0))
  ball((.515*j,.061,.685),(.16,.091,.268),pink,(0,j*26,0))
 ball((0,0,.228),(.703,.526,.537),orange)
 ball((0,.124,.045),(.692,.457,.361),sand)
 ball((0,.469,.358),(.107,.061,.344),W,(-15,0,0))
 for j in [-1,1]:
  ball((.278*j,.492,.246),(.079,.074,.109),ink);ball((.278*j-.024,.553,.28),.021,W)
  ball((.443*j,.469,.108),(.076,.03,.04),pink)
  ball((.253*j,.466,.424),(.115,.033,.045),sand,(0,j*8,0))
 ball((0,.545,.004),(.159,.066,.136),ink)
 ball((.015,.589,-.044),(.082,.055,.123),coral)
 for j in [-1,1]:ball((.116*j,.566,.103),(.191,.11,.14),W)
 ball((0,.656,.205),(.124,.08,.079),ink)
 # racing goggles
 for j in [-1,1]:
  p=(j*.2,.329,.647)
  cyl(p,.193,.11,black,(64,0,0));ring((j*.2,.388,.676),.152,.027,night,(64,0,0))
  cyl((j*.2,.397,.68),.139,.021,teal,(64,0,0),.01)
  wire([(j*.2-.07,.402,.703),(j*.2-.013,.389,.756)],aqua,.012)
 box((0,.34,.69),(.2,.07,.07),black)
def robot():
 hoodie(W)
 box((0,.336,-.55),(.39,.072,.155),black,.036);label((0,.38,-.55),.166,'01',W)
 box((0,0,.245),(1.485,.94,1.025),W,.35)
 box((0,.342,.245),(1.313,.44,.805),black,.215)
 box((0,.373,.249),(1.257,.444,.748),ink,.21)
 for j in [-1,1]:
  cyl((j*.72,-.03,.187),.255,.19,night,(0,90,0))
  cyl((j*.824,-.03,.187),.203,.082,red,(0,90,0))
  box((j*.24,.597,.27),(.106,.06,.244),aqua,.05)
  for n in range(3):box((j*(.345+n*.044),.596,.145),(.018,.021,.063),coral,.008,(0,22,0))
 wire([(-.087,.6,.176),(0,.605,.132),(.087,.6,.176)],aqua,.017)
 cyl((0,0,.825),.032,.22,night)
 ball((0,0,.984),.103,red)
def racer():
 for j in [-1,1]:
  for k in [-1,1]:
   yy=.57*k;xx=.686*j; rr=.312 if k==1 else .355
   cyl((xx,yy,-.43),rr,.35,black,(0,90,0),.076)
   for f in [-1,1]:
    ring((xx+f*.08,yy,-.43),rr-.004,.013,night,(0,90,0))
    cyl((xx+f*.178,yy,-.43),rr*.68,.025,night,(0,90,0))
    ring((xx+f*.198,yy,-.43),rr*.61,.021,sun,(0,90,0))
    cyl((xx+f*.19,yy,-.43),rr*.36,.04,ink,(0,90,0))
    cyl((xx+f*.206,yy,-.43),.061,.069,silver,(0,90,0))
  box((j*.55,.08,-.492),(.18,1.52,.07),black)
  box((j*.414,0,-.314),(.33,1.1,.469),red,.129)
  box((j*.45,-.91,-.01),(.091,.141,.71),black)
  box((j*.76,-.88,.27),(.109,.455,.379),red,.04)
  box((j*.77,1.053,-.527),(.085,.35,.291),red,.03)
  wire([(j*.1,.79,-.374),(j*.69,.6,-.417)],black,.048)
 box((0,-.88,.32),(1.54,.35,.13),black)
 box((0,-.88,.372),(1.47,.36,.065),red)
 box((0,1.05,-.616),(1.53,.39,.093),black)
 box((0,1.08,-.507),(1.5,.23,.087),W)
 box((0,0,-.304),(.865,1.59,.66),red,.238)
 box((0,.751,-.26),(.503,1.14,.36),red,.14,(16,0,0))
 box((0,.743,-.085),(.137,1.09,.035),W,.014,(16,0,0))
 ball((0,-.052,.32),(.519,.465,.503),W)
 ball((0,.071,.32),(.545,.459,.327),night)
 ball((0,.13,.313),(.528,.444,.282),ink)
 for j in [-1,1]:
  ball((j*.152,.56,.317),(.044,.018,.091),aqua)
  cyl((j*.514,.021,.313),.126,.077,red,(0,90,0))
  box((.553*j,.259,.017),(.216,.128,.116),black)
 ball((0,-.055,.592),(.474,.427,.25),red)
 box((0,.008,.813),(.134,.47,.049),W,.023)
 label((0,.547,-.031),.249,'7',W,.006,.22)
def render(index,fn,angle=0,size=2.35):
 before=set(sc.objects)
 fn()
 objs=set(sc.objects)-before
 b.ops.object.empty_add();root=b.context.object
 for o in objs:o.parent=root
 root.rotation_euler.z=d(angle)
 cam.data.ortho_scale=size
 sc.render.filepath=os.path.join(os.getcwd(),'render',str(index)+'.png')
 b.ops.render.render(write_still=True)
 for obj in [*objs,root]:b.data.objects.remove(obj,do_unlink=True)
if 'first' in sys.argv:
 render(0,dog,12)
 render(1,racer,-33,2.93)
 render(2,robot,-13)
def octo():
 for j in range(8):
  a=j*pi/4
  p=(.604*sin(a),.576*cos(a),-.52+.115*cos(3*a))
  ball(p,(.234,.29,.232),mint,(0,0,d(a)))
  for k in [-1,1]:ball((p[0]+k*.072,p[1]+.085,p[2]-.176),(.053,.081,.05),teal)
 ball((0,0,.077),(.754,.684,.707),mint)
 for j in [-1,1]:
  ball((.273*j,.635,.106),(.095,.071,.137),ink);ball((j*.273-.025,.695,.15),.026,W)
  ball((.455*j,.555,-.023),(.1,.036,.056),pink,(0,0,29*j))
  ball((.29*j,.624,.301),(.088,.037,.026),teal,(0,9*j,0))
 ball((0,.681,-.035),(.154,.094,.116),teal)
 ball((0,.73,-.081),(.104,.045,.054),coral)
 # printer's beret and four process colours
 ball((.08,.007,.654),(.644,.564,.232),black,(0,13,0))
 ball((0,.026,.851),(.091,.071,.137),night,(0,-34,0))
 for j,col in enumerate((blue,rose,sun,W)):ball((-.073+.116*j,.566,.644-.022*j),(.047,.031,.047),col)
 wire([(-.63,.02,-.5),(-.898,.28,-.35),(-.874,.34,-.14)],mint,.148)
 ball((-.868,.34,-.099),(.145,.147,.122),mint)
def gear():
 for j in [-1,1]:
  ball((j*.293,.067,-.76),(.239,.24,.254),black)
  ball((j*.31,.18,-.849),(.256,.307,.16),orange)
  ball((j*.78,.077,-.384),(.157,.17,.184),night)
  ball((j*.818,.108,-.389),(.15,.16,.148),W)
 for i in range(12):
  a=pi*i/6
  box((.769*sin(a),0,.054+.769*cos(a)),(.263,.424,.261),silver,.053,(0,d(a),0))
 cyl((0,0,.055),.735,.56,silver,(90,0,0),.066)
 cyl((0,.278,.055),.62,.103,night,(90,0,0))
 ring((0,.324,.055),.585,.042,black)
 cyl((0,.341,.055),.555,.102,sun,(90,0,0))
 for j in [-1,1]:
  ring((j*.256,.431,.031),.193,.043,night)
  ball((.243*j,.406,.041),(.063,.042,.093),ink)
  ball((.24*j-.016,.44,.071),.019,W)
 box((0,.445,.065),(.122,.04,.044),black,.015)
 wire([(-.118,.408,-.208),(0,.414,-.259),(.118,.408,-.208)],ink,.025)
 ball((0,0,.474),(.672,.521,.491),orange)
 ball((0,.094,.48),(.766,.585,.075),sun)
 box((0,0,.743),(.19,.984,.524),orange,.089)
 for j in [-1,1]:box((.271*j,0,.713),(.075,.897,.422),orange,.038)
 cyl((0,.531,.737),.157,.092,W,(90,0,0))
 ring((0,.588,.734),.079,.029,black)
def book():
 for j in [-1,1]:
  ball((j*.27,.043,-.817),(.196,.239,.159),black)
  ball((j*.27,.11,-.902),(.21,.247,.09),W)
  ball((j*.651,.011,-.21),(.148,.107,.253),gold,(0,-j*32,0))
  ball((j*.768,.11,-.209),.159,W)
 box((0,0,-.074),(1.184,.38,1.34),sand,.062)
 for j in [-1,1]:
  box((0,j*.213,-.074),(1.278,.121,1.405),gold,.059)
  for n in range(3):box((0,j*.101*.9,-.64+n*.21),(1.185,.018,.48),lemon,.008)
 box((-.568,0,-.074),(.171,.532,1.398),gold,.081)
 box((-.432,.277,-.074),(.027,.024,1.316),lemon,.008)
 box((.361,.17,-.794),(.136,.032,.301),red,.014)
 label((.055,.282,.312),.22,'ЗАЧЁТКА',darkgold,.002)
 box((.05,.281,.196),(.875,.012,.021),darkgold,.006)
 for j in [-1,1]:
  if j==1:wire([(.233,.304,-.057),(.328,.302,-.019),(.406,.304,-.064)],ink,.028)
  else:
   ball((-.199,.295,-.034),(.068,.056,.091),ink);ball((-.221,.339,.003),.017,W)
  ball((.061+.33*j,.286,-.153),(.071,.018,.034),pink)
 wire([(-.019,.3,-.094),(.068,.308,-.144),(.155,.3,-.094)],ink,.024)
 cyl((.078,.286,-.443),.204,.047,red,(90,0,0),.019)
 ring((.078,.312,-.443),.184,.015,lemon)
 label((.078,.32,-.44),.4,'5',W,.004)
 cyl((-.079,0,.623),.481,.265,black,(0,-9,0))
 box((-.095,0,.788),(1.14,1.14,.095),black,.044,(0,-9,41))
 ball((-.106,.03,.858),(.082,.08,.05),gold)
 wire([(-.102,.025,.864),(.23,.075,.889),(.622,.086,.937),(.692,.107,.642)],lemon,.026)
 ball((.695,.104,.573),(.061,.061,.116),red)
 ring((.694,.104,.642),.053,.014,gold,(0,0,0))
if 'second' in sys.argv:
 render(3,octo,10,2.38)
 render(4,gear,-16,2.36)
 render(5,book,15,2.33)
