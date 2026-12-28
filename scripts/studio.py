"""Draws every picture on the site as a 3D studio set, so nothing is a stock photo.
Run: pip install bpy==5.3.1 && python scripts/studio.py 1 56   (size, quality, then picture names; all of them if left out)
Writes studio-out/*.png. Convert those to WebP in public/studio."""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix
from contextlib import contextmanager
R=math.radians; random.seed(4)
PARENT=[None]; M={}
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)+(1,)
def mat(n,h,rough=.5,metal=0,coat=0,emit=0,bump=0,bscale=60):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; p=t.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=lin(h); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.05
    if emit: p.inputs['Emission Color'].default_value=lin(h); p.inputs['Emission Strength'].default_value=emit
    if bump:
        co=t.nodes.new('ShaderNodeTexCoord'); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=bscale; no.inputs['Detail'].default_value=6
        b=t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.02
        t.links.new(co.outputs['Object'],no.inputs['Vector']); t.links.new(no.outputs[0],b.inputs['Height']); t.links.new(b.outputs[0],p.inputs['Normal'])
    M[n]=m; return m
def wood(n,a,b):
    m=mat(n,a,.55); t=m.node_tree; p=t.nodes['Principled BSDF']; co=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.7,9,9)
    no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3; no.inputs['Detail'].default_value=8; no.inputs['Distortion'].default_value=1.2
    r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=lin(b); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].color=lin(a); r.color_ramp.elements[1].position=.65
    for x,y in ((co.outputs['Object'],mp.inputs[0]),(mp.outputs[0],no.inputs['Vector']),(no.outputs[0],r.inputs[0]),(r.outputs[0],p.inputs['Base Color'])): t.links.new(x,y)
def glass():
    m=bpy.data.materials.new('glass'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); a=t.nodes.new('ShaderNodeBsdfTransparent'); g=t.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.03; x=t.nodes.new('ShaderNodeMixShader'); f=t.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.45
    t.links.new(f.outputs[0],x.inputs[0]); t.links.new(a.outputs[0],x.inputs[1]); t.links.new(g.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],o.inputs[0]); M['glass']=m
def add(o,m,bev=0,seg=4,smooth=True):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(M[m])
    if PARENT[0]: o.parent=PARENT[0]
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=R(35); b.harden_normals=True
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
        if not bev:
            try: o.data.set_sharp_from_angle(angle=R(40))
            except Exception: pass
    return o
@contextmanager
def group(loc=(0,0,0),rot=(0,0,0),s=1):
    e=bpy.data.objects.new('g',None); bpy.context.scene.collection.objects.link(e); e.location=loc; e.rotation_euler=[R(a) for a in rot]; e.scale=(s,s,s) if not isinstance(s,tuple) else s
    e.parent=PARENT[0]; old=PARENT[0]; PARENT[0]=e
    try: yield e
    finally: PARENT[0]=old
def mesh(bm,n='m'):
    me=bpy.data.meshes.new(n); bm.normal_update(); bm.to_mesh(me); bm.free(); return bpy.data.objects.new(n,me)
def box(c,s,m,bev=.02,rot=(0,0,0),seg=4):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=s,verts=bm.verts); o=mesh(bm); o.location=c; o.rotation_euler=[R(a) for a in rot]; return add(o,m,min(bev,min(s)*.49),seg)
def cyl(c,r,h,m,axis='z',bev=.01,r2=None,n=64,rot=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h); o=mesh(bm); o.location=c
    o.rotation_euler=[R(a) for a in (rot or {'z':(0,0,0),'x':(0,90,0),'y':(90,0,0)}[axis])]; return add(o,m,bev,3)
def lathe(c,prof,m,n=96,rot=(0,0,0),caps=True):
    bm=bmesh.new(); rings=[[bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)] for r,z in prof]
    for a,b in zip(rings,rings[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    if caps and prof[-1][0]>1e-3: bm.faces.new(rings[-1])
    if caps and prof[0][0]>1e-3: bm.faces.new(rings[0][::-1])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=mesh(bm); o.location=c; o.rotation_euler=[R(a) for a in rot]; return add(o,m)
def fillet(pts,rad,k=8):
    out=[]; n=len(pts)
    for i,p in enumerate(pts):
        r=rad[i] if isinstance(rad,(list,tuple)) else rad
        a,b,c=Vector(pts[i-1]),Vector(p),Vector(pts[(i+1)%n]); u=(a-b); v=(c-b); d=min(r,u.length*.49,v.length*.49)
        if d<=1e-4: out.append(tuple(b)); continue
        s,e=b+u.normalized()*d,b+v.normalized()*d
        for j in range(k+1):
            t=j/k; out.append(tuple((1-t)**2*s+2*t*(1-t)*b+t*t*e))
    return out
def prism(pts,y0,y1,m,bev=.02,loc=(0,0,0),rot=(0,0,0),seg=4):
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,y0,z)) for x,z in pts]); r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,y1-y0,0),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=mesh(bm); o.location=loc; o.rotation_euler=[R(a) for a in rot]; return add(o,m,bev,seg)
def tube(pts,r,m,cyc=False,loc=(0,0,0),rot=(0,0,0)):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for q,p in zip(s.points,pts): q.co=(*p,1)
    s.use_endpoint_u=True; s.use_cyclic_u=cyc; s.order_u=3; s.resolution_u=16; o=bpy.data.objects.new('t',c); o.location=loc; o.rotation_euler=[R(a) for a in rot]; return add(o,m,smooth=False)
def text(t,size,m,loc,rot=(90,0,0),d=.004,align='CENTER'):
    c=bpy.data.curves.new('x','FONT'); c.body=t; c.size=size; c.extrude=d; c.align_x=align; c.align_y='CENTER'
    try: c.font=FONT[0]
    except Exception: pass
    o=bpy.data.objects.new('x',c); o.location=loc; o.rotation_euler=[R(a) for a in rot]; return add(o,m,smooth=False)
FONT=[]
def mats():
    mat('orange','#ff6500',.32,coat=.5); mat('burnt','#c94a08',.45); mat('peach','#f3b085',.6); mat('cream','#f6eee3',.6,bump=.12,bscale=40); mat('white','#fbf7f1',.4,coat=.2); mat('sand','#dccbb4',.7,bump=.2,bscale=30); mat('terra','#b9532a',.75,bump=.3,bscale=25)
    mat('brown','#5b2a14',.45); mat('dark','#2b211c',.35); mat('tyre','#26211f',.75); mat('steel','#cfc8bf',.28,1); mat('brass','#d9a45a',.25,1); mat('leaf','#5d7a45',.55); mat('leaf2','#7a9358',.55); mat('card','#c99a68',.8,bump=.1); mat('tape','#e2c49a',.4); mat('glow','#ffd9a6',.5,emit=2.6); mat('lamp','#fff1dd',.4,emit=5); mat('coffee','#3a1d0e',.15,coat=.6); mat('screen','#fff6ec',.4,emit=.95); mat('inkui','#d14900',.4,emit=.7); mat('lineui','#e8dccd',.4,emit=.7); mat('pave','#e9dfd2',.8,bump=.15,bscale=20); wood('timber','#e3b27a','#bb7d44'); wood('oak','#b87a48','#8a5228'); glass()
    mat('back','#f6bd95',.9); mat('backc','#f3e9df',.9); mat('water','#d9b08c',.03,coat=1)
def plant(loc,s=1,kind='ball'):
    with group(loc,s=s):
        lathe((0,0,0),[(.0,.0),(.17,.0),(.2,.03),(.25,.42),(.27,.44),(.27,.48),(.24,.48),(.23,.42),(0,.42)],'terra')
        bm=bmesh.new()
        if kind=='ball': cyl((0,0,.6),.025,.5,'oak')
        for i in range(1500 if kind=='ball' else 420):
            v=Vector([random.gauss(0,1) for _ in range(3)]).normalized()
            if kind=='ball': p=Vector((0,0,1.02))+v*.34*random.uniform(.86,1.05); l,w=.075,.034
            else:
                v.z=abs(v.z)*1.4+.2; v.normalize(); p=Vector((0,0,.45))+v*random.uniform(.12,.5); l,w=.16,.055
            d=(v+Vector([random.uniform(-.7,.7) for _ in range(3)])).normalized(); u=d.cross(v)
            if u.length<1e-3: continue
            u.normalize(); q=d.cross(u)*.012; a=[p,p+d*l*.45+u*w+q,p+d*l,p+d*l*.45-u*w+q]; f=bm.faces.new([bm.verts.new(x) for x in a]); f.material_index=random.random()>.6
        o=mesh(bm); add(o,'leaf',smooth=False); o.data.materials.append(M['leaf2'])
def awning(w,z,y,d=1.05,n=13,a='orange',b='white'):
    sw=w/n; L=math.hypot(d,.42); ang=math.degrees(math.atan2(.42,d))
    for i in range(n):
        x=-w/2+sw*(i+.5); m=a if i%2==0 else b
        box((x,y-d/2,z-.21),(sw-.002,L,.035),m,.006,(ang,0,0)); 
        prism(fillet([(-sw/2,0),(sw/2,0),(sw/2,-.26),(-sw/2,-.26)],[0,0,sw*.45,sw*.45]),-.012,.012,m,.004,loc=(x,y-d,z-.42))
def frame(x0,x1,z0,z1,y,m='white',t=.07,mull=(),bars=()):
    for z in (z0+t/2,z1-t/2,*bars): box(((x0+x1)/2,y,z),(x1-x0,.12,t),m,.01)
    for x in (x0+t/2,x1-t/2,*mull): box((x,y,(z0+z1)/2),(t,.115,z1-z0),m,.01)
    box(((x0+x1)/2,y+.02,(z0+z1)/2),(x1-x0-.02,.012,z1-z0-.02),'glass',0)
def shell(W,H,D,wall,holes):
    """a box building with real openings in the front (x0,x1,z0,z1)"""
    box((0,D,H/2),(W-.02,.15,H-.02),wall,0); box((-W/2+.1,D/2,H/2),(.16,D-.04,H-.02),wall,0); box((W/2-.1,D/2,H/2),(.16,D-.04,H-.02),wall,0); box((0,D/2,.04),(W-.1,D,.08),'oak',0); box((0,D/2,H-.07),(W-.06,D-.06,.1),wall,0)
    b=box((0,0,H/2),(W,.2,H),wall,0)
    for x0,x1,z0,z1 in holes:
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(x1-x0,1,z1-z0),verts=bm.verts); c=mesh(bm); c.location=((x0+x1)/2,0,(z0+z1)/2); add(c,None,smooth=False); c.hide_render=True; q=b.modifiers.new('h','BOOLEAN'); q.object=c; q.operation='DIFFERENCE'; q.solver='EXACT'
    for z,h,o in ((H+.05,.16,.12),(H-.22,.05,.05)): box((0,-.02,z),(W+o,.34,h),wall,.02)
def light_in(x,y,z,p,s=1):
    l=bpy.data.lights.new('l','AREA'); l.energy=p; l.size=s; l.color=(1,.78,.55); o=bpy.data.objects.new('l',l); o.location=(x,y,z); add(o,None,smooth=False)
def pots(x0,x1,y,z,ms=('orange','white','terra','peach','sand')):
    x=x0
    while x<x1:
        r=random.uniform(.05,.09); h=random.uniform(.14,.3); m=random.choice(ms); lathe((x,y,z),[(0,0),(r*.7,0),(r,h*.45),(r*.55,h*.85),(r*.65,h),(r*.5,h),(0,h*.9)],m,40); x+=r*2+random.uniform(.05,.14)
def shop(W=4.2,H=3.3):
    shell(W,H,2.2,'cream',[(-1.85,.6,.62,2.3),(.88,1.82,.08,2.3)])
    frame(-1.85,.6,.62,2.3,-.02,'burnt',mull=(-.62,)); box((-.62,-.14,.58),(2.65,.3,.07),'white',.015)
    frame(.88,1.82,.08,2.3,-.02,'burnt',.1); box((1.35,-.02,.42),(.76,.06,.6),'burnt',.01); tube([(1.02,-.12,.95),(1.02,-.16,1.1),(1.02,-.16,1.35),(1.02,-.12,1.5)],.018,'brass')
    awning(4.0,2.98,-.12)
    for z in (.95,1.4,1.85): box((-.6,2.0,z),(2.6,.28,.04),'oak',.005); pots(-1.75,.6,1.98,z+.02)
    box((-.5,1.0,.5),(1.7,.5,.9),'oak',.02); pots(-1.2,.3,.95,.95); 
    for x in (-1.2,0): tube([(x,.9,3.1),(x,.9,2.4)],.008,'dark'); lathe((x,.9,2.12),[(.02,.3),(.06,.28),(.2,.06),(.21,0),(.19,0),(.05,.24)],'orange'); lathe((x,.9,2.1),[(0,0),(.05,.03),(.06,.08),(0,.12)],'lamp',24)
    light_in(-.4,1.1,3.0,70)
def office(W=3.0,H=5.4):
    hs=[(-1.1,1.1,3.35,4.75),(-1.1,.1,.75,2.45),(.38,1.1,.08,2.45)]
    shell(W,H,2.2,'peach',hs); frame(-1.1,1.1,3.35,4.75,-.02,mull=(0,)); frame(-1.1,.1,.75,2.45,-.02); frame(.38,1.1,.08,2.45,-.02,t=.09); box((0,-.13,3.3),(2.4,.28,.07),'white',.015); box((-.5,-.13,.7),(1.4,.28,.07),'white',.015)
    box((0,1.1,2.9),(2.7,2.1,.12),'cream',0); box((0,-.14,2.86),(2.5,.36,.12),'white',.03)
    for i in range(9): box((0,.1,4.7-i*.05),(2.0,.05,.012),'white',.002,(25,0,0))
    box((.1,.75,3.62),(1.8,.6,.05),'oak',.01); 
    with group((-.35,.6,3.65),(0,0,0),.75): laptop(False)
    lathe((.65,.7,3.65),[(0,0),(.09,0),(.09,.02),(.015,.03),(.015,.35),(0,.35)],'brass',32); lathe((.65,.7,3.9),[(.16,0),(.08,.2),(.07,.2),(.15,0)],'orange',48)
    plant((-.55,.5,.75-.65),1.25,'bush'); box((-.4,1.9,1.5),(1.0,.05,.7),'white',.01); light_in(0,1.0,2.7,45); light_in(0,.9,5.2,55)
def workshop(W=3.8,H=3.7):
    shell(W,H,2.2,'terra',[(-1.45,1.45,.05,2.75)])
    for x in (-1.5,1.5): box((x,-.08,1.4),(.12,.16,2.8),'cream',.015)
    box((0,-.08,2.82),(3.12,.18,.16),'cream',.015)
    for i in range(9): box((0,.02,2.68-i*.115),(2.82,.05,.108),'white',.02)
    box((0,.0,1.68),(2.82,.09,.07),'burnt',.01)
    box((-.2,1.4,.85),(2.2,.6,.08),'timber',.01); [box((x,1.4,.42),(.1,.5,.8),'timber',.01) for x in (-1.1,.7)]
    for i,z in enumerate((.92,.98,1.04)): box((-.5+i*.05,1.35,z),(1.2,.16,.05),'timber',.004)
    with group((.45,1.3,.9),(0,0,20),.32): hardhat()
    for i in range(5): box((.95+i*.07,1.8,1.05),(.05,.16,1.95+.08*i),'timber',.004,(6,0,0))
    light_in(0,1.0,3.3,75)
def laptop(big=True):
    prism(fillet([(-.8,-.55),(.8,-.55),(.8,.55),(-.8,.55)],.07),0,.05,'steel',.012,rot=(90,0,0),loc=(0,0,.05))
    if big:
        for r in range(5):
            n=13-(r==4)*5
            for k in range(n):
                w=1.42/13; ww=w*(5.9 if r==4 and k==3 else 1); x=-.71+w*(k+.5+(0 if r<4 or k<3 else (2.5 if k==3 else 5))); box((x,.36-r*.105,.104),(ww-.016,.088,.014),'dark',.006,seg=2)
        prism(fillet([(-.26,.2),(.26,.2),(.26,.5),(-.26,.5)],.03),0,.002,'sand',0,rot=(90,0,0),loc=(0,0,.102))
    with group((0,.55,.1),(-16,0,0)):
        prism(fillet([(-.8,0),(.8,0),(.8,1.06),(-.8,1.06)],.07),-.012,.024,'steel',.008); prism(fillet([(-.775,.03),(.775,.03),(.775,1.035),(-.775,1.035)],.05),-.016,-.012,'dark',0); prism(fillet([(-.745,.06),(.745,.06),(.745,1.005),(-.745,1.005)],.03),-.018,-.016,'screen',0)
        if big:
            box((-.62,-.02,.95),(.1,.003,.03),'inkui',0)
            for i,w in enumerate((.36,.26,.31)): box((-.67+w/2,-.02,.78-i*.06),(w,.003,.022),'lineui',0)
            prism(fillet([(-.67,.22),(-.37,.22),(-.37,.31),(-.67,.31)],.02),-.021,-.018,'inkui',0)
            prism(fillet([(-.1,.16),(.68,.16),(.68,.86),(-.1,.86)],.04),-.021,-.018,'lineui',0)
            with group((.29,-.024,.46),s=.24):
                prism(fillet([(-.5,-.5),(.5,-.5),(.5,.35),(-.5,.35)],.12),-.01,0,'inkui',0); tube([(-.32,0,.3),(-.32,0,.75),(0,0,1.05),(.32,0,.75),(.32,0,.3)],.075,'inkui')
def hardhat():
    n=64; prof=[(1.0*math.cos(a),.92*math.sin(a)) for a in [R(x) for x in range(0,91,5)]]
    with group((0,0,.12)):
        o=lathe((0,0,0),[(1.03,-.05)]+prof,'orange'); o.scale=(1.22,1,1)
        for y,w in ((0,.15),(-.34,.07),(.34,.07)):
            pts=[]
            for a in range(14,167,8):
                q=math.sqrt(max(0,1-(y)**2)); pts.append((1.22*q*math.cos(R(a)),y,.92*q*math.sin(R(a))+.005))
            t=tube(pts,w*.55,'orange')
        # brim, longer at the front
        pts=[]
        for i in range(96):
            a=2*math.pi*i/96; f=max(0,math.cos(a)); k=.1+.42*f**2.2; pts.append(((1.24+k)*math.cos(a),(1.02+.1)*math.sin(a)))
        bm=bmesh.new(); vs=[]
        for s,z in ((.86,.02),(1,-.05),(1.0,-.085),(.86,-.02)): vs.append([bm.verts.new((x*s,y*s,z-(.13*max(0,x/1.7)**2 if s==1 else .02))) for x,y in pts])
        for A,B in zip(vs,vs[1:]+vs[:1]):
            for i in range(96): bm.faces.new((A[i],A[(i+1)%96],B[(i+1)%96],B[i]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); add(mesh(bm),'orange',.012,3)
def van():
    P=fillet([(-2.6,.42),(-2.62,2.38),(-2.45,2.56),(.95,2.56),(1.45,2.42),(2.12,1.5),(2.66,1.28),(2.78,.98),(2.76,.42)],[.12,.35,.3,.5,.45,.35,.3,.25,.14])
    b=prism(P,-.98,.98,'orange',.11,seg=6)
    for x in (-1.62,1.72):
        bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=64,radius1=.5,radius2=.5,depth=3); c=mesh(bm); c.location=(x,0,.44); c.rotation_euler=(R(90),0,0); add(c,None,smooth=False); c.hide_render=True; q=b.modifiers.new('h','BOOLEAN'); q.object=c; q.operation='DIFFERENCE'; q.solver='EXACT'
    b.modifiers.move(0,2)
    prism(fillet([(-2.3,.5),(2.4,.5),(2.4,1.2),(-2.3,1.2)],.1),-.85,.85,'tyre',0)
    for s in (-1,1):
        y=s*.982
        prism(fillet([(.62,1.5),(.62,2.24),(1.22,2.24),(1.86,1.5)],[.07,.07,.12,.07]),y-.006,y+.006,'dark',.003)
        for x0,x1 in ((.52,.53),(-.98,-.97)): box(((x0+x1)/2,y,1.5),(.012,.012,1.75),'brown',0)
        box((-.2,y,1.3),(.24,.03,.045),'dark',.012); box((.78,y,1.3),(.24,.03,.045),'dark',.012); box((-1.75,y,1.98),(1.7,.012,.014),'brown',0)
        prism(fillet([(-2.45,.88),(2.55,.88),(2.55,1.12),(-2.45,1.12)],.04),y-.007,y+.007,'white',.004) 
        box((0.04,y,.52),(2.3,.05,.13),'dark',.02)
        with group((1.62,s*1.1,1.55)): box((0,0,.06),(.12,.18,.28),'orange',.05); box((-.06,0,.06),(.012,.13,.21),'steel',.005); box((.02,-s*.1,-.03),(.06,.12,.04),'dark',.01)
        for x in (-1.62,1.72):
            with group((x,s*.84,.4)):
                lathe((0,0,0),[(.26,-.12),(.37,-.13),(.4,-.09),(.4,.09),(.37,.13),(.26,.12),(.26,-.12)],'tyre',rot=(90,0,0),caps=False); lathe((0,0,0),[(0,.05),(.07,.06),(.08,.09),(.24,.105),(.275,.12),(.275,-.1),(0,-.1)],'white',rot=(90,0,0) if s<0 else (-90,0,0))
                for k in range(8): cyl((.17*math.cos(k*math.pi/4),s*.1,.17*math.sin(k*math.pi/4)),.034,.03,'brown','y',.004,n=24)
        prism(fillet([(-.17,-.05),(.17,-.05),(.17,.05),(-.17,.05)],.045),-.02,.02,'lamp',.008,loc=(2.7,s*.68,1.1),rot=(20,0,90)); box((-2.6,s*.82,1.35),(.05,.09,.5),'burnt',.02)
    # windscreen
    a=math.degrees(math.atan2(.92,.67)); prism(fillet([(-.84,-.47),(.84,-.47),(.76,.5),(-.76,.5)],.1),-.008,.008,'dark',.003,loc=(1.82,0,1.985),rot=(-(90-a),0,90))
    box((2.74,0,.62),(.1,1.7,.26),'dark',.04); box((2.78,0,1.0),(.03,.9,.03),'lamp',.01)
def parcel(c,s,r=0):
    with group(c,(0,0,r)): box((0,0,s[2]/2),s,'card',.012); box((0,0,s[2]/2),(s[0]*.16,s[1]+.006,s[2]+.006),'tape',.004); box((s[0]*.27,-s[1]/2-.003,s[2]*.62),(s[0]*.26,.004,s[2]*.3),'white',.001)
def wetsign():
    P=fillet([(-.42,0),(-.3,0),(-.24,.13),(.24,.13),(.3,0),(.42,0),(.27,1.42),(-.27,1.42)],[.03,.03,.06,.06,.03,.03,.12,.12])
    for s in (-1,1):
        with group((0,s*.33,0),(-s*12.5,0,0)):
            prism(P,-.022,.022,'orange',.012)
            if s<0:
                prism(fillet([(-.2,.42),(.2,.42),(0,.8)],.05),-.03,-.022,'white',.003,loc=(0,0,.2)); 
                prism(fillet([(-.024,.72),(.024,.72),(.034,.86),(-.034,.86)],.012),-.036,-.028,'burnt',0); cyl((0,-.032,.68),.026,.008,'burnt','y',0)
                text('WET FLOOR',.095,'white',(0,-.026,.42))
    box((0,0,1.4),(.36,.14,.06),'burnt',.025)
def cup(c,s=1):
    with group(c,s=s): lathe((0,0,0),[(0,0),(.17,0),(.19,.02),(.24,.52),(.25,.54),(.23,.54),(.18,.05)],'white'); lathe((0,0,0),[(.196,.13),(.226,.13+.27),(.234,.4),(.204,.13)],'burnt'); cyl((0,0,.5),.225,.01,'coffee',bev=0)
def terminal():
    with group((0,0,.12),(24,0,0)):
        prism(fillet([(-.3,-.62),(.3,-.62),(.34,.6),(-.34,.6)],.11),-.09,.09,'white',.05,rot=(90,0,0)); prism(fillet([(-.25,.02),(.25,.02),(.25,.5),(-.25,.5)],.03),0,.004,'screen',0,rot=(90,0,0),loc=(0,0,.093)); text('$28.00',.12,'inkui',(0,.3,.095),(0,0,0),.001)
        for i in range(12): box((-.17+.17*(i%3),-.1-.115*(i//3),.095),(.13,.08,.03),'orange' if i==11 else 'lineui' if i<9 else 'sand',.015)
        box((0,-.8,.0),(.42,.5,.012),'orange',.004)
def hammer(loc,rot):
    with group(loc,rot):
        tube([(-1.3,0,0),(-.9,0,.0),(-.3,0,0),(.6,0,0)],.055,'oak'); tube([(-1.35,0,0),(-1.0,0,0),(-.6,0,0)],.075,'orange'); cyl((.62,-.3,0),.12,.22,'steel','y',.02); cyl((.62,-.1,0),.085,.3,'steel','y',.01); box((.62,.05,0),(.2,.2,.18),'steel',.04)
        for z in (-.05,.05): tube([(.62,.1,z),(.63,.28,z*1.3),(.56,.45,z*1.8),(.42,.56,z*2)],.04,'steel')
def tapem(loc,rot):
    with group(loc,rot): prism(fillet([(-.28,0),(.3,0),(.3,.32),(.12,.52),(-.28,.52)],[.05,.05,.16,.2,.18]),-.14,.14,'white',.04); cyl((0,-.145,.27),.17,.02,'orange','y',.006); box((.52,0,.02),(.5,.1,.008),'orange',.001); box((.77,0,-.01),(.01,.11,.07),'steel',.002)
def padlock(loc,rot,s=1):
    with group(loc,rot,s): prism(fillet([(-.36,0),(.36,0),(.36,.6),(-.36,.6)],.12),-.16,.16,'orange',.05); tube([(-.22,0,.5),(-.22,0,.82),(-.2,0,1.0),(0,0,1.12),(.2,0,1.0),(.22,0,.82),(.22,0,.5)],.062,'steel'); cyl((0,-.165,.33),.07,.02,'brown','y',.005); box((0,-.168,.22),(.045,.02,.17),'brown',.008)
def cyc(m='back',y=6,w=40):
    pts=[(-40,0),(y-2,0)]+[(y-2+2.5*math.sin(R(a)),2.5-2.5*math.cos(R(a))) for a in range(6,91,6)]+[(y+.5,30)]
    bm=bmesh.new(); A=[bm.verts.new((-w,a,z)) for a,z in pts]; B=[bm.verts.new((w,a,z)) for a,z in pts]
    for i in range(len(pts)-1): bm.faces.new((A[i],B[i],B[i+1],A[i+1]))
    add(mesh(bm),m)
def sun(rot,p=3.0,ang=2.5,c=(1,.94,.86)):
    l=bpy.data.lights.new('s','SUN'); l.energy=p; l.angle=R(ang); l.color=c; o=bpy.data.objects.new('s',l); o.rotation_euler=[R(a) for a in rot]; add(o,None,smooth=False)
def cam(loc,at,lens=50,f=None):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=(Vector(at)-Vector(loc)).length
def ground():
    box((0,-.55,.03),(12.4,2.3,.06),'pave',.02); box((0,-4,-.0),(60,60,.01),'backc',0)
def s_street():
    cyc('backc',7); ground()
    with group((-3.6,.3,.06)): shop()
    with group((.12,.3,.06),s=(1,1,.86)): office()
    with group((3.64,.3,.06)): workshop()
    plant((-5.55,-.35,.06),1.15); plant((-3.02,-.2,.06),.8); plant((1.3,-.25,.06),1,'bush')
    parcel((-1.55,-.55,.06),(.55,.45,.4),12); parcel((-1.58,-.55,.46),(.38,.34,.28),-8); parcel((-1.12,-.75,.06),(.32,.32,.26),30)
    with group((5.25,-.35,.06),(-9,0,0)):
        for x in (-.2,.2): box((x,0,1.35),(.05,.08,2.7),'timber',.01)
        for i in range(8): cyl((0,0,.3+i*.31),.02,.42,'timber','x',.002)
    with group((1.35,-3.0,0),s=.86): van()
    sun((52,8,-38)); 
S={}
def s_shop():
    cyc('back',6); box((0,-.6,.03),(7,2.4,.06),'pave',.02)
    with group((0,.3,.06)): shop()
    plant((-2.35,-.4,.06),1.2); plant((.68,-.15,.06),.85); plant((2.4,-.45,.06),1.1,'bush'); parcel((1.95,-1.0,.06),(.5,.42,.36),14); sun((52,8,-38))
def s_van():
    cyc('backc',5)
    with group((0,0,0),(0,0,-24)): van()
    parcel((-3.0,-2.1,0),(.7,.6,.5),20); parcel((-3.05,-2.1,.5),(.5,.42,.36),-6); parcel((-2.2,-2.6,0),(.42,.4,.34),-22); sun((50,8,-42))
def s_work():
    cyc('back',6)
    for i in range(4): box((-.2+.06*(i%2),0,.11+i*.23),(5.2,1.9-.12*i,.21) if i<3 else (4.6,1.5,.21),'timber',.015)
    with group((-.35,.05,.94),(0,0,-128)): hardhat()
    hammer((1.5,-1.5,.12),(0,0,20)); tapem((-2.0,-.42,.94),(0,0,-18)); sun((50,6,-40))
def s_wet():
    cyc('backc',5); 
    P=[]; 
    for i in range(60):
        a=2*math.pi*i/60; r=1+.18*math.sin(2*a+1)+.12*math.sin(3*a)+.07*math.sin(5*a+2); P.append((1.55*r*math.cos(a)+.55,.62*r*math.sin(a)-.5))
    prism(P,0,.012,'water',.006,rot=(90,0,0),loc=(0,0,.012)) 
    with group((-.25,.1,0),(0,0,16)): wetsign()
    # mop bucket
    with group((1.55,.75,0),(0,0,-15)): lathe((0,0,.08),[(0,0),(.34,0),(.37,.03),(.46,.62),(.49,.63),(.49,.68),(.43,.68),(.35,.06),(0,.06)],'white'); cyl((0,0,.62),.425,.01,'water',bev=0); tube([(-.47,0,.68),(-.48,-.3,.62),(-.2,-.56,.5),(.2,-.56,.5),(.48,-.3,.62),(.47,0,.68)],.016,'steel'); tube([(.05,.1,.2),(.12,.2,1.2),(.2,.32,2.4)],.03,'timber')
    sun((50,6,-40))
def s_cyber():
    
    with group((0,0,-.14)): cyc('back',5)
    box((0,.1,-.05),(9,2.9,.1),'timber',.03)
    with group((-.25,.1,0),(0,0,10),1.25): laptop()
    padlock((1.45,-.55,0),(0,0,-20),.95); cup((-1.72,-.35,0),.9)
    for i,(m,t) in enumerate((('white',.12),('burnt',.1))): box((2.1,.65,.06+i*.115),(1.0,.72,t),m,.015,(0,0,8-14*i))
    sun((48,6,-40))
def s_wall():
    mat('plaster','#ee9d70',.92,bump=.55,bscale=16); keep=box((0,0,0),(30,.1,20),'plaster',0)
    with group((0,-7,0),(0,24,0)):
        for x in range(-6,7): box((x*3.1+.6,0,0),(.2 if x%2 else .75,.1,40),'white',0)
    for k in range(5):
        bx,bz=-9+k*1.9,9.5-k*.7; tube([(bx,-6.5,bz),(bx+1.2,-6.5,bz-2),(bx+1.6,-6.5,bz-4.6)],.03,'leaf')
        for i in range(12):
            t=i/12; prism(fillet([(0,0),(.55,.2),(1.25,0),(.55,-.2)],.12),0,.01,'leaf',0,loc=(bx+1.6*t,-6.5,bz-4.6*t),rot=(0,(35 if i%2 else 145)+random.uniform(-14,14),0))
    sun((58,0,-34),3.4,1.6)
    for o in bpy.data.objects:
        if o is not keep: o.visible_camera=False
VIEWS={'street':(s_street,(1.2,-22,4.6),(.0,0,2.0),55,(2400,1000)),'shopdoor':(s_shop,(-3.6,-12,2.4),(.05,0,1.8),76,(1100,1240)),'shop':(s_shop,(-3,-13,2.4),(.1,0,1.62),60,(1240,600)),
'van':(s_van,(1.9,-13,3.1),(-.35,0,1.08),62,(1240,600)),'work':(s_work,(1.6,-10.5,4.0),(0,0,.95),66,(900,540)),'wet':(s_wet,(-.4,-8.5,2.5),(.5,0,.72),84,(900,540)),'cyber':(s_cyber,(-.7,-7.6,2.9),(.05,0,.62),62,(900,540)),'wall':(s_wall,(0,-20,0),(0,0,0),50,(1800,1080))}
def run(name,k=1.0,spp=96):
    bpy.ops.wm.read_factory_settings(use_empty=True); M.clear(); PARENT[0]=None; random.seed(4); mats()
    f,loc,at,lens,(w,h)=VIEWS[name]; f(); cam(loc,at,lens); s=bpy.context.scene
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,.96,.91,1); bg.inputs[1].default_value=.62 if name!='wall' else .42
    s.render.engine='CYCLES'; c=s.cycles; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.max_bounces=6; c.transparent_max_bounces=12; c.sample_clamp_indirect=4; c.caustics_reflective=False; c.caustics_refractive=False
    s.view_settings.view_transform='Standard'; s.view_settings.exposure=-.4; s.render.resolution_x=int(w*k); s.render.resolution_y=int(h*k); s.render.filepath=os.path.abspath(f'studio-out/{name}.png'); bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    k=float(sys.argv[1]); spp=int(sys.argv[2])
    for n in sys.argv[3:] or VIEWS:
        import time; t=time.time(); run(n,k,spp); print('DONE',n,round(time.time()-t),flush=True)
