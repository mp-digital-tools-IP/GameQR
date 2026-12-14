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
 # Debossed open book with a gold leaf edge.
 for j in [-1,1]:
  box((.061+.133*j,.284,-.418),(.265,.04,.281),darkgold,.019,(0,-j*11,0))
  box((.061+.13*j,.304,-.403),(.225,.033,.243),lemon,.014,(0,-j*11,0))
  for z in [-.347,-.402,-.457]:
   box((.061+.132*j,.32,z),(.149,.013,.012),darkgold,.005,(0,-j*11,0))
  wire([(.061,.296,-.592),(.174*j+.061,.30,-.56),(.363*j+.061,.30,-.557)],darkgold,.011)
 cyl((-.079,0,.623),.481,.265,black,(0,-9,0))
 box((-.095,0,.788),(1.14,1.14,.095),black,.044,(0,-9,41))
 ball((-.106,.03,.858),(.082,.08,.05),gold)
 wire([(-.102,.025,.864),(.23,.075,.889),(.622,.086,.937),(.692,.107,.642)],lemon,.026)
 ball((.695,.104,.573),(.061,.061,.116),red)
 ring((.694,.104,.642),.053,.014,gold,(0,0,0))
if 'second' in sys.argv:
 render(3,octo,10,2.38)
 render(4,gear,-16,2.36)
if 'second' in sys.argv or 'update' in sys.argv:
 render(5,book,15,2.33)

# Campus series, part two
green=mat('leaf','65BC28');pine=mat('pine','028758');lime=mat('lime','C8EE49');marine=mat('marine','104897')
sky=mat('sky','2BC5FD');brick=mat('brick','E05523');glass=mat('lens','035575',.15,.42);ivory=mat('ivory','F3E2C3')
def shoes(width,z,col=black):
 for j in [-1,1]:
  ball((width*j,.012,z+.09),(.153,.174,.198),black)
  ball((width*j,.107,z),(.208,.261,.146),col)
  ball((width*j,.102,z-.074),(.209,.267,.091),W)
def camera():
 shoes(.321,-.739,red)
 box((0,0,-.013),(1.682,.736,1.176),night,.222)
 box((0,.03,.255),(1.696,.741,.675),ivory,.18)
 box((0,.337,-.207),(1.588,.14,.666),red,.067)
 box((0,.02,-.51),(1.594,.69,.204),ivory,.091)
 box((-.08,0,.615),(.772,.526,.374),night,.09)
 box((-.08,.231,.63),(.632,.213,.266),silver,.073)
 box((-.08,.323,.63),(.544,.097,.18),W,.044)
 for j in range(6):box((-.28+.078*j,.375,.63),(.013,.01,.115),ivory,.003)
 cyl((.559,.027,.58),.132,.122,red)
 cyl((-.62,.023,.563),.122,.094,silver)
 for j in [-1,1]:
  ball((j*.79,.01,-.219),(.143,.153,.249),night,(0,-j*28,0))
  ball((j*.876,.126,-.325),.135,W)
  ball((j*.36,.419,.253),(.072,.048,.095),ink)
  ball((j*.36-.021,.46,.286),.016,W)
  ball((j*.498,.40,.138),(.064,.021,.036),pink)
 wire([(-.085,.414,.32),(0,.43,.274),(.085,.414,.32)],ink,.017)
 for y,r,h,col in [(.442,.417,.14,black),(.525,.384,.11,silver),(.609,.362,.118,night),(.678,.32,.045,ink),(.708,.254,.028,glass)]:cyl((0,y,-.235),r,h,col,(90,0,0),.017)
 ring((0,.715,-.235),.28,.021,black)
 ring((0,.725,-.235),.169,.012,blue)
 ball((0,.72,-.235),(.142,.044,.142),ink)
 ball((-.108,.775,-.143),(.063,.014,.038),W,(0,-22,0))
 ball((-.009,.771,-.087),.019,sky)
 for j in range(3):box((.471+.082*j,.419,-.159),(.043,.029,.141),W,.009,(0,19,0))
def volt():
 shoes(.222,-.813,marine)
 for z,r,h,c in [(-.541,.375,.358,marine),(-.593,.399,.055,sky),(-.452,.403,.061,sky),(-.346,.369,.135,night)]:
  cyl((0,0,z),r,h,c)
 ball((0,0,.178),(.685,.608,.675),sun)
 ball((0,0,-.113),(.538,.46,.383),sun)
 for j in [-1,1]:
  ball((.245*j,.582,.188),(.079,.067,.117),ink)
  ball((.245*j-.02,.643,.23),.019,W)
  ball((.408*j,.487,.054),(.071,.032,.043),coral,(0,0,27*j))
  ball((.451*j,.007,-.435),(.106,.133,.241),marine,(0,-j*51,0))
  ball((.612*j,.026,-.283),.147,W)
 wire([(-.105,.613,.077),(0,.622,.016),(.105,.613,.077)],ink,.023)
 wire([(-.376,.343,.584),(-.306,.417,.638),(-.18,.451,.667)],W,.029)
 for u in [-1,1]:
  wire([(.585*u,.08,.712),(.726*u,.08,.847)],lemon,.044)
  wire([(.806*u,.073,.416),(.953*u,.073,.461)],lemon,.04)
 wire([(0,.058,.948),(0,.058,1.067)],lemon,.043)
 wire([(.084,.425,-.38),(-.065,.425,-.526)],sun,.024)
 wire([(-.065,.425,-.526),(.066,.425,-.52)],sun,.024)
 wire([(.066,.425,-.52),(-.076,.425,-.666)],sun,.024)
def fox():
 hoodie(night)
 for j in [-1,1]:
  ball((.466*j,-.036,.644),(.19,.178,.416),orange,(0,j*32,0))
  ball((.526*j,.082,.727),(.115,.073,.24),black,(0,j*32,0))
  ball((.523*j,.132,.717),(.07,.046,.15),sand,(0,j*32,0))
 ball((0,0,.213),(.677,.505,.529),orange)
 for j in [-1,1]:
  ball((.295*j,.13,.057),(.419,.411,.29),W,(0,-j*19,0))
  cyl((.705*j,-.013,.231),.208,.132,black,(0,90,0))
  cyl((.782*j,-.013,.231),.155,.068,teal,(0,90,0))
  cyl((.82*j,-.013,.231),.095,.035,sky,(0,90,0))
 box((0,.441,.277),(1.314,.299,.428),night,.139)
 box((0,.483,.277),(1.255,.27,.39),ink,.131)
 for j in [-1,1]:
  wire([(.173*j,.624,.247),(.254*j,.628,.334),(.336*j,.622,.247)],aqua,.023)
  box((.517*j,.605,.281),(.027,.043,.125),teal,.01,(0,24,0))
 ball((0,.497,.008),(.293,.143,.163),W)
 ball((0,.624,.079),(.102,.068,.064),ink)
 wire([(-.086,.636,-.015),(0,.64,-.05),(.086,.637,-.015)],ink,.016)
 # Enamel lock on jacket
 ring((0,.36,-.506),.079,.023,sky)
 box((0,.389,-.609),(.257,.055,.209),sky,.027)
 ball((0,.419,-.589),(.036,.017,.041),ink)
 box((0,.421,-.633),(.025,.02,.067),ink,.008)
if 'update' in sys.argv or 'third' in sys.argv or 'polish' in sys.argv:
 render(6,camera,12,2.33)
 render(7,volt,-14,2.43)
 if 'polish' not in sys.argv:render(8,fox,12,2.4)
def pixel():
 shoes(.305,-.785,black)
 box((0,0,.026),(1.312,.628,1.495),teal,.187)
 box((0,.091,.032),(1.37,.596,1.503),mint,.172)
 box((0,.348,.246),(1.179,.205,.824),black,.101)
 box((0,.405,.245),(1.049,.135,.688),ink,.066)
 for j in [-1,1]:
  box((j*.195,.482,.321),(.089,.035,.194),lime,.009)
  box((j*.089,.483,.149),(.06,.029,.064),lime,.008)
  box((j*.32,.482,.218),(.106,.021,.046),coral,.008)
  ball((.685*j,0,-.27),(.126,.15,.233),teal,(0,-j*24,0))
  ball((.768*j,.07,-.4),.15,W)
  box((j*.314,.035,.795),(.31,.252,.07),night,.031)
 box((0,.485,.097),(.129,.031,.061),lime,.009)
 box((-.341,.395,-.401),(.139,.099,.395),night,.025)
 box((-.341,.395,-.401),(.395,.096,.139),night,.025)
 for x,z,col,k in [(.219,-.462,sun,'B'),(.449,-.348,red,'A')]:
  cyl((x,.404,z),.114,.124,col,(90,0,0))
  label((x,.474,z),.128,k,W,.002)
 for j in [-1,1]:box((.066*j,.397,-.621),(.094,.042,.034),teal,.012)
def seed():
 shoes(.243,-.81,pine)
 ball((0,0,-.092),(.683,.626,.682),green)
 for j in [-1,1]:
  ball((j*.274,.562,-.015),(.085,.069,.112),ink)
  ball((j*.274-.028,.619,.021),.021,W)
  ball((j*.41,.488,-.148),(.077,.046,.048),pink,(0,0,25*j))
  ball((.575*j,.009,-.373),(.167,.185,.201),pine,(0,-j*33,0))
  ball((.636*j,.157,-.375),.138,W)
  ring((j*.272,.589,-.01),.192,.03,teal)
  wire([(.466*j,.586,-.01),(.608*j,.34,.029),(.656*j,.195,.029)],teal,.024)
 wire([(-.08,.61,0),(0,.644,.023),(.08,.61,0)],teal,.021)
 wire([(-.093,.622,-.129),(0,.624,-.18),(.093,.622,-.129)],ink,.021)
 cyl((0,0,.464),.245,.258,pine)
 ring((0,0,.583),.229,.066,W,(0,0,0))
 wire([(0,0,.55),(0,0,.764),(.055,0,.861)],pine,.045)
 ball((-.258,0,.756),(.36,.148,.142),lime,(0,24,0))
 ball((.254,.01,.873),(.327,.143,.183),green,(0,-28,0))
 wire([(-.48,.107,.844),(-.232,.151,.748),(0,.04,.624)],pine,.015)
 wire([(.035,.099,.752),(.242,.16,.863),(.45,.123,.988)],pine,.019)
 # Porcelain lab coat
 ball((0,-.012,-.482),(.587,.548,.304),W)
 for j in [-1,1]:box((j*.155,.471,-.479),(.335,.079,.119),ivory,.043,(0,33*j,0))
 for z in [-.612,-.523]:ball((0,.533,z),.026,teal)
def tower():
 shoes(.244,-.848,blue)
 box((0,0,.021),(1.11,.822,1.493),ivory,.132)
 box((-.588,-.061,-.244),(.484,.637,.94),brick,.102)
 box((.551,-.06,-.13),(.449,.66,1.123),marine,.099)
 for i in range(3):
  box((-.629,.273,-.023-.195*i),(.186,.037,.119),lemon,.018)
  box((.628,.276,.149-.202*i),(.157,.037,.129),sky,.019)
 for j in [-1,1]:
  ball((j*.78,.104,-.466),(.101,.144,.171),night)
  ball((j*.797,.209,-.53),.143,W)
 for i in [-1,0,1]:
  box((.277*i,.412,.434),(.213,.055,.194),teal,.018)
  box((.277*i,.442,.467),(.186,.013,.022),sky,.005)
 for j in [-1,1]:
  box((j*.311,.412,-.476),(.182,.054,.21),blue,.018)
  box((j*.311,.445,-.437),(.174,.013,.028),sky,.005)
 box((0,.402,-.51),(.297,.091,.377),marine,.039)
 box((0,.446,-.51),(.014,.019,.34),W,.006)
 face(.428,.082,.231)
 box((0,0,.715),(1.235,.89,.124),brick,.046)
 box((0,0,.838),(.75,.592,.171),W,.051)
 cyl((.182,.114,1.01),.019,.289,night)
 wire([(.185,.117,1.124),(.417,.114,1.124)],red,.048)
if 'fourth' in sys.argv:
 render(9,pixel,-16,2.32)
 render(10,seed,10,2.47)
 render(11,tower,-18,2.54)
