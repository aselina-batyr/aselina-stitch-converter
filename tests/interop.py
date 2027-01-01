"""Generate fixtures in pyembroidery, then decode every JS result independently."""
from pathlib import Path
import tempfile, subprocess, json
from pyembroidery import EmbPattern, STITCH, COLOR_CHANGE, COMMAND_MASK, read, write

formats=('jef','pes','dst','exp','pec')
def path(p):
    return [[int(x),int(y),c & COMMAND_MASK] for x,y,c in p.stitches if c & COMMAND_MASK in (STITCH,COLOR_CHANGE)]

def fixture():
    p=EmbPattern()
    for i,colour in enumerate(['#008777','#ff9900','#c70156']):
        p.add_thread(colour)
        if i:p.color_change()
        p.move_abs(-322+i*105,-227+i*49)
        p.stitch(0,0)
        for t in (1,3,9,27,81,39,12,4,40,31,42,13,16,63,64,80):
            p.stitch(t,17)
            p.stitch(-t,-9)
        p.trim()
        p.move(45,99)
        p.stitch(0,0)
        p.stitch(89,-31)
        p.stitch(-20,-72)
    p.end()
    return p

if __name__=='__main__':
    d=Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory() as work:
        base=Path(work)
        for f in formats: write(fixture(),str(base/('input.'+f)))
        subprocess.run(['node',str(d/'tests/convert.js'),work],check=True)
        for f in formats:
            source=read(str(base/('input.'+f)))
            for g in formats:
                after=read(str(base/(f+'.'+g)))
                a,b=path(source),path(after)
                assert a==b,(f,g,len(a),len(b),[(i,u,v) for i,(u,v) in enumerate(zip(a,b)) if u!=v][:3])
                print(f'{f.upper()} -> {g.upper()} PASS | needle commands {len(a)} | positions and thread boundaries match')
        print('25 checks passed with the independent Python reader.')
