"""Generate the original Qanat demo. No input files or artwork needed."""
from math import sin, cos, pi, hypot, atan2, exp
from pathlib import Path
from pyembroidery import EmbPattern, write
p=EmbPattern()
turn=0
def rotate(x,y):
    return round(x*cos(turn)-y*sin(turn)),round(y*cos(turn)+x*sin(turn))
def color(hex):
    if p.threadlist:p.color_change()
    p.add_thread(hex)
def satin(points, widths, mirror=1):
    # Resample the centre line by arc length. Offset alternating penetrations.
    steps=[0]
    for (x,y),(u,v) in zip(points,points[1:]):steps.append(steps[-1]+hypot(u-x,v-y))
    n=max(3,round(steps[-1]/2.35))
    j=1
    for i in range(n+1):
        dist=i*steps[-1]/n
        while j<len(points)-1 and steps[j]<dist:j+=1
        a,b=points[j-1];c,d=points[j]
        t=(dist-steps[j-1])/max(.001,steps[j]-steps[j-1])
        x=a+(c-a)*t;y=b+(d-b)*t
        theta=atan2(d-b,c-a)
        if i==0:
            p.move_abs(*rotate(x*mirror,y));p.stitch(0,0)
        w=widths(i/n)*(-.5 if i%2 else .5)
        p.stitch_abs(*rotate((x-w*sin(theta))*mirror,y+w*cos(theta)))
    p.trim()
def curve(start,*segments):
    line=[start]
    for b,c,d in segments:
        a=line[-1]
        for j in range(1,81):
            t=j/80;s=1-t
            line.append(tuple(a[i]*s**3+3*b[i]*t*s**2+3*c[i]*s*t*t+d[i]*t**3 for i in (0,1)))
    return line
def oval(x,y,r):
    return [(x+cos(t*pi/90)*r,y+sin(t*pi/90)*r) for t in range(181)]
def wave(t):return max(0,sin(pi*t))
color('#007772')
for i in range(4):
    turn=i*pi/2
    for f in [1,-1]:
        satin(curve((0,-124),((64,-173),(140,-177),(131,-255)),((122,-330),(18,-335),(36,-247)),((44,-209),(104,-233),(81,-258))),lambda t:11+36*wave(t)**.6,f)
        satin(curve((0,-272),((0,-350),(79,-354),(0,-463))),lambda t:3+31*wave(t)**.8,f)
color('#e4c35d')
for i in range(4):
    turn=i*pi/2
    for f in [1,-1]:
        satin(curve((0,-87),((58,-138),(171,-148),(170,-247)),((169,-346),(60,-322),(59,-395)),((58,-434),(11,-457),(0,-478))),lambda t:6+14*wave(t)**.52,f)
        satin(curve((0,-176),((42,-195),(76,-205),(89,-188))),lambda t:3+17*wave(t),f)
    turn+=pi/4
    for f in [1,-1]:
        satin(curve((0,-146),((66,-224),(45,-252),(0,-334))),lambda t:4+28*wave(t),f)
    satin(curve((0,-340),((1,-355),(0,-365),(0,-393))),lambda t:2+31*wave(t)**.75)
color('#f9676b')
for i in range(4):
    turn=i*pi/2
    satin(curve((0,-309),((-15,-350),(12,-370),(0,-426))),lambda t:3+29*wave(t))
    turn+=pi/4
    satin(curve((0,-191),((0,-226),(0,-230),(0,-291))),lambda t:3+34*wave(t)**1.4)
    for f in [1,-1]:
        satin(curve((0,-47),((46,-64),(48,-112),(0,-152))),lambda t:8+24*wave(t)**.75,f)
color('#e4cf99')
for i in range(4):
    turn=i*pi/2
    for f in [1,-1]:
        satin(curve((4,-108),((109,-191),(162,-142),(152,-275))),lambda t:4+6*wave(t),f)
        satin(curve((107,-343),((143,-366),(163,-348),(188,-334))),lambda t:4+23*wave(t)**1.1,f)
        satin(oval(81*f,-260,13),lambda t:14)
    satin(curve((0,-60),((0,-80),(0,-104),(0,-117))),lambda t:2+20*wave(t))
    turn+=pi/4
    satin(oval(0,-110,10),lambda t:13)
turn=0
color('#ffb257')
satin(oval(0,0,44),lambda t:17)
for i in range(4):
    turn=i*pi/2
    satin(curve((0,0),((0,-12),(0,-21),(0,-30))),lambda t:5+19*wave(t))
p.end()
p.extras['name']='QANAT'
write(p,str(Path(__file__).with_name('Qanat.jef')),{'trims':True,'date':'20270101000000'})
