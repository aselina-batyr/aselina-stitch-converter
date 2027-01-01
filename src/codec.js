/* Aselina Stitch Converter. Coordinates are integers in tenths of a millimetre.
   Standard thread colour tables adapted from pyembroidery 1.5.1 (MIT).
   See THIRD-PARTY-NOTICES.txt for its license and the project URL. */
const StitchCodec = (() => {
'use strict';
const JANOME = [null, "#000000", "#ffffff", "#ffff17", "#ff6600", "#2f5933", "#237336", "#65c2c8", "#ab5a96", "#f669a0", "#ff0000", "#b1704e", "#0b2f84", "#e4c35d", "#481a05", "#ac9cc7", "#fcf294", "#f999b7", "#fab381", "#c9a480", "#970533", "#a0b8cc", "#7fc21c", "#e5e5e5", "#889b9b", "#98d6bd", "#b2e1e3", "#368ba0", "#4f83ab", "#386a91", "#071650", "#f999a2", "#f9676b", "#e3311f", "#e2a188", "#b59474", "#e4cf99", "#ffcb00", "#e1add4", "#c3007e", "#80004b", "#540571", "#b10525", "#cae0c0", "#899856", "#5c941a", "#003114", "#5dae94", "#4cbf8f", "#007772", "#595b61", "#fffff2", "#b15818", "#cb8a07", "#986c80", "#98692d", "#4d3419", "#4c330b", "#33200a", "#523a97", "#0d217e", "#1e77ac", "#b2dd53", "#f33689", "#de649e", "#984161", "#4c5612", "#4c881f", "#e4de79", "#cb8a1a", "#cba21c", "#ff9805", "#fcb257", "#ffe505", "#f0331f", "#1a842d", "#386cae", "#e3c4b4", "#e3ac81"];
const BROTHER = [null, "#0e1f7c", "#0a55a3", "#008777", "#4b6baf", "#ed171f", "#d15c00", "#913697", "#e49acb", "#915fac", "#9ed67d", "#e8a900", "#feba35", "#ffff00", "#70bc1f", "#ba9800", "#a8a8a8", "#7d6f00", "#ffffb3", "#4f5556", "#000000", "#0b3d91", "#770176", "#293133", "#2a1301", "#f64a8a", "#b27624", "#fcbbc5", "#fe370f", "#f0f0f0", "#6a1c8a", "#a8ddc4", "#2584bb", "#feb343", "#fff36b", "#d0a660", "#d15400", "#66ba49", "#134a46", "#878787", "#d8ccc6", "#435607", "#fdd9de", "#f993bc", "#003822", "#b2afd4", "#686ab0", "#efe3b9", "#f73866", "#b54b64", "#132b1a", "#c70156", "#fe9e32", "#a8deeb", "#00673e", "#4e2990", "#2f7e20", "#ffcccc", "#ffd911", "#095ba6", "#f0f970", "#e3f35b", "#ff9900", "#fff08d", "#ffc8c8"];
const FORMATS = ['dst','jef','pes','exp','pec'];
const MAX = 300000, LIMIT = 4 * 1024 * 1024;
const FALLBACK = ['#e7c479','#58c5be','#ee7485','#f9efce','#a792db','#adcf64','#74ade7'];
const pad = (n,l)=>String(n).padStart(l,' ');
const signed = n => n>127?n-256:n;
const text = s=>new TextEncoder().encode(s);
const str = b=>new TextDecoder().decode(b);
function check(ok,code='invalid'){if(!ok)throw new Error(code)}
function concat(...buffers) {
  const size = buffers.reduce((s,b)=>s+b.length,0);
  const bytes = new Uint8Array(size);
  let p=0; for(const b of buffers){bytes.set(b,p);p+=b.length}
  return bytes;
}
function analyze(rows) {
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,stitches=0,blocks=1,trims=0,jumps=0;
  let x=0,y=0,maxLen=0;
  function hit(a,b){left=Math.min(left,a); top=Math.min(top,b); right=Math.max(right,a); bottom=Math.max(bottom,b)}
  for(const [kind,u,v] of rows){
    if(kind==='s'){hit(x,y); hit(u,v);stitches++;maxLen=Math.max(maxLen,Math.hypot(u-x,v-y))}
    if(kind==='c') blocks++;
    if(kind==='t') trims++;
    if(kind==='j') jumps++;
    x=u;y=v;
  }
  check(stitches>0 && (left!==right||top!==bottom),'empty');
  check(blocks<=255,'blocks');
  return {stitches,blocks,trims,jumps,left,top,right,bottom,width:right-left,height:bottom-top,maxLen};
}
// Each row contains an operation and its absolute endpoint. Y increases downward.
function pattern(rows,threads=[],format='') {
  check(rows.length<=MAX,'size');
  const stats=analyze(rows);
  const colors=Array.from({length:stats.blocks},(_,i)=>threads[i]||FALLBACK[i%FALLBACK.length]);
  return {rows,colors,format,stats,synthetic:colors.some((_,i)=>!threads[i])};
}
function read(data,ext){
  const b=data instanceof Uint8Array?data:new Uint8Array(data);
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const u32=i=>dv.getUint32(i,true);
  check(b.length<=LIMIT,'size');check(b.length>=2);
  ext=ext.split('.').pop().toLowerCase();
  const sig=str(b.subarray(0,8));
  let found='';
  if(/^#PES[0-9]{4}/.test(sig))found='pes';
  else if(/^#PEC[0-9]{4}/.test(sig))found='pec';
  else if(sig.startsWith('LA:')&&b.length>512)found='dst';
  else if(b.length>=126&&u32(24)>0&&u32(24)<=255&&u32(0)===116+8*u32(24)
      &&u32(0)<b.length&&/^[0-9]{8}/.test(str(b.subarray(8,16))))found='jef';
  if(!FORMATS.includes(ext))ext=found;
  check(FORMATS.includes(ext)&&(!found||ext===found),'type');
  const ops=[],threads=[];
  let x=0,y=0,blocks=1,ended=false,stop=false;
  function add(k,dx=0,dy=0){
    x+=dx;y+=dy;
    if(k==='c'){blocks++;check(blocks<=255,'blocks')}
    check(ops.length<MAX&&Math.abs(x)<=50000&&Math.abs(y)<=50000,'size');
    ops.push([k,x,y]);
  }
  if(ext==='dst'){
    check(b.length>=515&&str(b.slice(0,3))==='LA:');
    for(const m of str(b.subarray(0,512)).matchAll(/TC:#?([0-9a-f]{6})/gi))threads.push('#'+m[1]);
    const d=(n,p)=>((n>>p)&1)-((n>>(p+1))&1);
    for(let i=512;i+2<b.length;i+=3){
      const a=b[i],c=b[i+1],e=b[i+2];
      if((e&243)===243){ended=true;break}
      check((e&3)===3);
      const dx=d(a,0)+3*d(c,0)+9*d(a,2)+27*d(c,2)+81*d(e,2);
      const dy=d(a,6)+3*d(c,6)+9*d(a,4)+27*d(c,4)+81*d(e,4);
      if((e&192)===192){add('c');if(dx||dy)add('j',dx,dy)}
      else { check(!(e&64),'sequin'); add(e&128?'j':'s',dx,dy) }
    }
  } else if(ext==='jef'||ext==='exp'){
    const jef=ext==='jef';let i=0;
    if(jef){
      check(b.length>=126);
      i=u32(0);const n=u32(24);
      check(n>0&&n<=255&&i>=116+4*n&&i+2<=b.length);
      for(let j=0;j<n;j++){
        const id=Math.abs(dv.getInt32(116+4*j,true));
        if(id===0&&j)stop=true;
        threads.push(id===0&&j?threads[j-1]:JANOME[id%JANOME.length]);
      }
    }else{
      check(!['LA:','#PE'].includes(str(b.subarray(0,3)))&&b.length%2===0);
    }
    while(i<b.length){
      check(i+2<=b.length);
      const a=b[i++],c=b[i++];
      if(a!==128){add('s',signed(a),-signed(c));continue}
      if(c===16){check(jef,'command');ended=true;break}
      check(i+2<=b.length);
      const dx=signed(b[i++]),dy=-signed(b[i++]);
      if(c===1){add('c');if(dx||dy)add('j',dx,dy)}
      else if(c===(jef?2:4))add('j',dx,dy);
      else if(!jef&&c===128)add('t');
      else if(!jef&&c===2)add('s',dx,dy);
      else check(false,'command');
    }
    if(!jef&&i===b.length)ended=true;
    if(jef)check(threads.length===blocks,'palette');
  } else {
    check(b.length>=536&&str(b.slice(0,4))===(ext==='pes'?'#PES':'#PEC'));
    const p=ext==='pes'?u32(8):8;
    check(p>=(ext==='pes'?12:8)&&p+529<=b.length&&str(b.slice(p,p+3))==='LA:');
    const nc=b[p+48]+1;check(nc<=255,'blocks');
    for(let j=0;j<nc;j++){
      const id=b[p+49+j];
      if(j&&id===b[p+48+j])stop=true;
      threads.push(BROTHER[id%BROTHER.length]);
    }
    const l=p+512, end=l+b[l+2]+(b[l+3]<<8)+(b[l+4]<<16);
    check(end<=b.length&&end>l+16);
    const iconBytes=b[p+34]*b[p+35];
    check(end+iconBytes*(nc+1)<=b.length,'truncated');
    let i=l+16,flag=0;
    function axis(){
      check(i<end);const v=b[i++];
      if(!(v&128))return v>=64?v-128:v;
      check(!(v&64),'command');flag|=v&48;check(i<end);
      const n=(v&15)*256+b[i++];return n>=2048?n-4096:n;
    }
    while(i<end){
      if(b[i]===255){
        check(i+1===end||(i+2===end&&b[i+1]===0),'truncated');
        ended=true;break;
      }
      if(b[i]===254&&b[i+1]===176){check(i+3<=end);i+=3;add('c');continue}
      flag=0;const dx=axis(),dy=axis();
      if(flag&32)add('t');
      if(!flag||dx||dy||!(flag&32))add(flag?'j':'s',dx,dy);
    }
    check(threads.length===blocks,'palette');
  }
  check(ended,'truncated');
  // Keep the common three-jump trim markers when switching format families.
  if(ext==='jef'||ext==='dst'){
    let j=0;
    for(let i=0;i<ops.length;i++){
      const a=ops[i],m=ops[i+1],c=ops[i+2];
      if(a[0]==='j'&&m?.[0]==='j'&&c?.[0]==='j'){
        const u=j?ops[j-1][1]:0,v=j?ops[j-1][2]:0;
        const zero=a[1]===u&&m[1]===u&&a[2]===v&&m[2]===v;
        const wiggle=ext==='dst'&&a[1]===u+2&&a[2]===v+2&&m[1]===u-2&&m[2]===v-2;
        if((zero||wiggle)&&c[1]===u&&c[2]===v){ops[j++]=['t',u,v];i+=2;continue}
      }
      ops[j++]=a;
    }
    ops.length=j;
  }
  const result=pattern(ops,threads,ext);
  result.stop=stop;
  return result;
}
// Balanced ternary digits in Tajima's interleaved byte order.
function dstMove(out,x,y,jump){
  const a=[0,0,jump?131:3];
  for(let i=0;i<5;i++){
    const u=Math.round(x/3),v=Math.round(y/3),dx=x-3*u,dy=y-3*v;
    const j=[0,1,0,1,2][i],s=i<2?0:2;
    if(dx)a[j]|=1<<(s+(dx<0?1:0));
    if(dy)a[j]|=1<<(6-s+(dy<0?1:0));
    x=u;y=v;
  }
  check(!x&&!y);out.push(...a);
}
function palette(colors,set){
  const list=[];
  for(const color of colors){
    const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
    const a=rgb(color);let best=Infinity,index=1;
    for(let i=1;i<set.length;i++){
      // A repeated PEC index encodes a stop. JEF permits adjacent equal threads.
      if(set===BROTHER&&i===list[list.length-1])continue;
      const d=rgb(set[i]).reduce((d,v,j)=>d+[3,5,2][j]*(v-a[j])**2,0);
      if(d<best){best=d;index=i}
    }
    list.push(index);
  }
  return list;
}
function usesAlternate(pat){
  const ids=palette(pat.colors,BROTHER);
  return pat.colors.some((color,i)=>ids[i]!==palette([color],BROTHER)[0]);
}
function dstHeader(name,count,s,x,y){
  const f=n=>(n<0?'-':'+')+pad(Math.abs(n),5);
  const line=['LA:'+name.padEnd(16),'ST:'+pad(count,7),'CO:'+pad(s.blocks-1,3),
    '+X:'+pad(Math.max(0,s.right),5),'-X:'+pad(Math.max(0,-s.left),5),
    '+Y:'+pad(Math.max(0,-s.top),5),'-Y:'+pad(Math.max(0,s.bottom),5),
    'AX:'+f(x),'AY:'+f(-y),'MX:'+f(0),'MY:'+f(0),'PD:******'].join('\r')+'\r\x1a';
  const h=new Uint8Array(512).fill(32);h.set(text(line));return h;
}
function jefHeader(count,s,colors){
  const h=new Uint8Array(116+8*s.blocks),d=new DataView(h.buffer);
  const put=(i,v)=>d.setInt32(i,v,true);
  const w=Math.max(-s.left,s.right),a=Math.max(-s.top,s.bottom);
  const hoops=[[250,250,1],[550,550,0],[630,550,3],[700,1000,2],[1000,1000,4]];
  const hoop=hoops.find(([x,y])=>w<=x&&a<=y);check(hoop,'hoop');
  put(0,h.length);put(4,20);h.set(text(new Date().toISOString().replace(/\D/g,'').slice(0,14)),8);
  put(24,s.blocks);put(28,count);put(32,hoop[2]);
  // Encode the four distances individually. Rounding to the larger half
  // would shift the reported envelope by 0.1 mm even on an odd-width design.
  const sides=[Math.max(0,-s.left),Math.max(0,-s.top),Math.max(0,s.right),Math.max(0,s.bottom)];
  sides.forEach((v,i)=>put(36+i*4,v));
  for (const [j,rect] of [[550,550],[250,250],[700,1000],hoop].entries()){
    const gaps=sides.map((v,i)=>rect[i%2]-v);
    const fits=gaps.every(v=>v>=0);
    gaps.forEach((v,i)=>put(52+16*j+4*i,fits?v:-1));
  }
  palette(colors,JANOME).forEach((value,i)=>{put(116+i*4,value);put(116+(i+s.blocks)*4,13)});
  return h;
}
function makeIcons({stats:s,rows}){
  const icons=new Uint8Array(228*(1+s.blocks));
  const scale=Math.min(40/Math.max(1,s.width),30/Math.max(1,s.height));
  let n=1;
  for(const [k,x,y] of rows){
    if(k==='c')n++;
    if(k!=='s')continue;
    const u=Math.round(23.5+(x-(s.left+s.right)/2)*scale),v=Math.round(18.5+(y-(s.top+s.bottom)/2)*scale);
    const i=6*v+(u>>3);icons[i]|=1<<(u%8);icons[i+228*n]|=1<<(u%8);
  }
  return icons;
}
function pecWrap(name,pat,data,pes){
  const {stats:s,colors,rows}=pat;
  const h=new Uint8Array(512).fill(32);
  h.set(text('LA:'+name.slice(0,8).padEnd(16)+'\r'));
  h.set([255,0,6,38],32);h[48]=s.blocks-1;h.set(palette(colors,BROTHER),49);
  const size=data.length+16;
  const bin=[0,0,size&255,size>>8&255,size>>16,49,255,240,
    s.width&255,s.width>>8,s.height&255,s.height>>8,224,1,176,1];
  const icons=makeIcons(pat);
  const signature=pes?concat(text('#PES0001'),[22],new Uint8Array(13)):text('#PEC0001');
  return concat(signature,h,bin,data,icons);
}
function write(pat,format,name='ASELINA'){
  check(FORMATS.includes(format),'type');
  const {rows,colors,stats:s}=pat;
  check(!pat.stop,'stop');
  name=name.replace(/[^a-z0-9_-]/gi,'').slice(0,16)||'ASELINA';
  check(s.width<=5000&&s.height<=5000,'extent');
  const dst=format==='dst',jef=format==='jef',exp=format==='exp',pec=!(dst||jef||exp);
  const limit=dst?121:pec?2047:127;
  let x=0,y=0,cc=0,pieces=0;
  const out=[];
  function axis(v,flag){
    if(!flag&&v>=-63&&v<=62)out.push(v&127);
    else out.push(128|flag|((v>>8)&15),v&255);
  }
  function move(dx,dy,jump){
    if(dst)dstMove(out,dx,dy,jump);
    else if(pec){axis(dx,jump?16:0);axis(dy,jump?16:0)}
    else {if(jump)out.push(128,jef?2:4);out.push(dx&255,(-dy)&255)}
  }
  for(const [k,u,v] of rows){
    if(k==='c'){
      if(dst)out.push(0,0,195);
      else if(pec)out.push(254,176,cc%2?1:2);
      else out.push(128,1,0,0);
      cc++;
    }else if(k==='t'){
      if(exp)out.push(128,128,7,0);
      else if(pec){axis(0,32);axis(0,32)}
      else for(let j=0;j<3;j++)move(0,0,true);
    }else{
      const dx=u-x,dy=v-y,N=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/limit));
      check(k==='j'||N===1,'long');
      pieces+=N;check(pieces<=MAX,'size');
      const a=x,b=y;
      for(let j=1;j<=N;j++){
        const tx=a+Math.round(dx*j/N),ty=b+Math.round(dy*j/N);
        move(tx-x,ty-y,k==='j');x=tx;y=ty;
      }
    }
    check(out.length<LIMIT,'size');
  }
  const bounds={...s,left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  for(const [kind,u,v] of rows){
    if(kind==='c')continue;
    bounds.left=Math.min(bounds.left,u);bounds.top=Math.min(bounds.top,v);
    bounds.right=Math.max(bounds.right,u);bounds.bottom=Math.max(bounds.bottom,v);
  }
  check(bounds.right-bounds.left<=5000&&bounds.bottom-bounds.top<=5000,'extent');
  // A non-negative hoop header cannot describe a box excluding the origin.
  // Mark it with a needle-up move when required, leaving every puncture intact.
  if((dst||jef)&&(bounds.left>0||bounds.right<0||bounds.top>0||bounds.bottom<0)){
    if(dst)out.unshift(0,0,131);
    else out.unshift(128,2,0,0);
  }
  if(dst){out.push(0,0,243);return concat(dstHeader(name,out.length/3,bounds,x,y),out)}
  if(exp)return Uint8Array.from(out);
  if(jef){out.push(128,16);return concat(jefHeader(out.length/2,bounds,colors),out)}
  out.push(255);return pecWrap(name,pat,out,format==='pes');
}
// Verify every needle position and every thread boundary before a download.
function verify(original,bytes,ext){
  const next=read(bytes,ext);
  check(!next.stop,'stop');
  if(ext==='jef'||ext==='pes'||ext==='pec'){
    const table=ext==='jef'?JANOME:BROTHER;
    const ids=palette(original.colors,table);
    check(ids.every((id,i)=>next.colors[i]===table[id]),'palette');
  }
  if(ext==='pes'||ext==='pec'){
    const b=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const p=ext==='pes'?b.getUint32(8,true):8,l=p+512;
    const end=l+b.getUint16(l+2,true)+b.getUint8(l+4)*65536;
    check(b.getUint16(l+8,true)===original.stats.width&&b.getUint16(l+10,true)===original.stats.height,'verify');
    check(b.getUint8(p+34)===6&&b.getUint8(p+35)===38&&end+228*(original.stats.blocks+1)===bytes.length,'verify');
    // Every layer must match the stitch endpoints assigned to that block.
    const expectedIcons=makeIcons(original);
    check(bytes.subarray(end).every((v,i)=>v===expectedIcons[i]),'verify');
  }
  let j=0;const relevant=k=>k==='s'||k==='c';
  for(const [k,x,y] of original.rows){
    if(!relevant(k))continue;
    while(j<next.rows.length&&!relevant(next.rows[j][0]))j++;
    const row=next.rows[j++];
    check(row&&row[0]===k&&row[1]===x&&row[2]===y,'verify');
  }
  for(const key of ['stitches','blocks','width','height'])check(original.stats[key]===next.stats[key],'verify');
  return next;
}
// Measure uninterrupted needle runs only. Flags are inspection aids.
function audit(pat){
  let short=0,long=0,zero=0,index=0,prev=null,block=1;
  const marks=[],repeats=[];
  for(const [op,x,y] of pat.rows){
    if(op==='c')block++;
    if(op!=='s'){prev=null;continue}
    index++;
    if(prev){
      const sq=(x-prev[0])**2+(y-prev[1])**2;
      if(sq===0){zero++;repeats.push({x,y,block,index,mm:0,kind:'zero'})}
      else if(sq<16||sq>3600){
        if(sq<16)short++;else long++;
        marks.push({x,y,x0:prev[0],y0:prev[1],block,index,mm:Math.sqrt(sq)/10,kind:sq<16?'short':'long'});
      }
    }
    prev=[x,y];
  }
  return {short,long,zero,marks,repeats};
}
return {read,write,verify,pattern,audit,usesAlternate,FORMATS,LIMIT};
})();
if(typeof module!=='undefined')module.exports=StitchCodec;
