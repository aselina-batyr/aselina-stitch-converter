const C=require('../src/codec.js');
const A=require('node:assert/strict');
let pass=0;
function test(label,fn){fn();pass++; console.log(label)}
test('Complete DST displacement range in both axes',()=>{
 const rows=[];
 for(let i=-121;i<=121;i++){
   for(let j=-121;j<=121;j++){rows.push(['s',i,j],['s',0,0])}
 }
 const p=C.pattern(rows);
 A.deepEqual(C.read(C.write(p,'dst'),'dst').rows,rows);
});
test('Reject empty, invalid and oversized input',()=>{
 for(const f of C.FORMATS){
  A.throws(()=>C.read(new Uint8Array(0),f));
  A.throws(()=>C.read(new Uint8Array(640),f));
  A.throws(()=>C.read(new Uint8Array(C.LIMIT+1),f));
 }
 A.throws(()=>C.read(new Uint8Array(500),'png'));
 A.throws(()=>C.read(Uint8Array.from([1,1,128,4]),'exp'));
});
test('Reject incomplete records',()=>{
 const p=C.pattern([['s',12,12],['s',0,0]]);
 for(const f of C.FORMATS){
   const b=C.write(p,f);
   A.throws(()=>C.read(b.slice(0,f==='pec'||f==='pes'?535:b.length-1),f));
 }
});
test('Respect the hoop and long stitch limits without scaling',()=>{
 A.throws(()=>C.write(C.pattern([['j',-1200,0],['s',-1188,30]]),'jef'),/hoop/);
 A.throws(()=>C.write(C.pattern([['s',122,0]]),'dst'),/long/);
});
test('Verify a long jump followed by an asymmetric motif in all formats',()=>{
 const p=C.pattern([['j',-345,197],['s',-321,182],['s',-333,167],['t',-333,167],['j',411,-412],['c',411,-412],['s',409,-418]]);
 for(const f of C.FORMATS)C.verify(p,C.write(p,f),f);
});
test('Detect a changed coordinate',()=>{
 const p=C.pattern([['s',12,5],['s',10,10]]);
 const b=C.write(p,'exp');b[0]+=1;
 A.throws(()=>C.verify(p,b,'exp'),/verify/);
});
test('Detect signature formats without extensions, never infer EXP',()=>{
 const p=C.pattern([['s',12,5],['s',10,10]]);
 for(const f of ['dst','jef','pes','pec'])A.equal(C.read(C.write(p,f),'untitled').format,f);
 A.throws(()=>C.read(C.write(p,'exp'),'untitled'),/type/);
});
test('JEF header reports every edge of an asymmetric field',()=>{
 const p=C.pattern([['j',-201,-99],['s',-191,-66],['s',-100,-33],['j',91,52],['s',141,98]]);
 const b=C.write(p,'jef'),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 A.deepEqual([36,40,44,48].map(n=>v.getInt32(n,true)),[201,99,141,98]);
 C.verify(p,b,'jef');
});
test('Flag only consecutive punctures, excluding jumps and block transitions',()=>{
 const p=C.pattern([['s',0,0],['s',3,0],['s',7,0],['s',67,0],['s',128,0],['j',500,0],['s',500,0],['c',500,0],['s',501,0],['s',501,0]]);
 const t=C.audit(p);
 A.deepEqual([t.short,t.long,t.zero],[1,1,1]);
 A.deepEqual(t.marks.map(m=>m.index),[2,5]);
});
test('Keep repeated points inspectable without counting trims or ties as errors',()=>{
 const p=C.pattern([['s',0,0],['s',4,0],['s',4,0],['t',4,0],['s',4,0],['s',64,0],['c',64,0],['s',64,0],['s',64,0]]);
 const a=C.audit(p);
 A.deepEqual([a.zero,a.short,a.long],[2,0,0]);
 A.deepEqual(a.repeats.map(m=>[m.index,m.block]),[[3,1],[7,2]]);
 for(const f of C.FORMATS)A.equal(C.audit(C.verify(p,C.write(p,f),f)).zero,2);
});
test('Reject damaged PEC icons, colour table, length and unsupported command flags',()=>{
 const p=C.pattern([['s',10,8],['s',20,8],['c',20,8],['s',25,5]],['#ffffff','#333333']);
 for(const f of ['pes','pec']){
   const b=C.write(p,f),off=f==='pes'?22:8,l=off+512;
   const bad=b.slice();bad[bad.length-1]^=1;
   A.throws(()=>C.verify(p,bad,f),/verify/);
   A.throws(()=>C.read(b.slice(0,-1),f),/truncated/);
   const length=b.slice();length[l+2]++;
   A.throws(()=>C.read(length,f));
   const colour=b.slice();colour[off+49]=4;
   A.throws(()=>C.verify(p,colour,f),/palette/);
   const raw=b.slice();raw[l+16]=0xc0;
   A.throws(()=>C.read(raw,f),/command/);
 }
});
test('Preserve two stages of the same colour, block ambiguous stops',()=>{
 const p=C.pattern([['s',1,3],['c',1,3],['s',10,4]],['#ffffff','#ffffff']);
 A.equal(C.usesAlternate(p),true);
 for(const f of C.FORMATS)A.equal(C.verify(p,C.write(p,f),f).stats.blocks,2);
 const same=C.write(p,'jef');
 A.equal(same[116],same[120]);
 for(const f of ['jef','pes','pec']){
   const b=C.write(p,f),off=f==='pes'?22:8;
   if(f==='jef')b.fill(0,120,124);else b[off+50]=b[off+49];
   const loaded=C.read(b,f);A.equal(loaded.stop,true);
   for(const g of C.FORMATS)A.throws(()=>C.write(loaded,g),/stop/);
 }
});
test('Check the entire movement envelope and command and thread limits',()=>{
 const p=C.pattern([['s',1,3],['j',1001,4],['j',0,0],['s',10,4]]);
 A.throws(()=>C.write(p,'jef'),/hoop/);
 const q=C.pattern([['j',-2500,0],['s',-2499,1],['j',2501,0]]);
 for(const f of C.FORMATS)A.throws(()=>C.write(q,f),/extent/);
 A.throws(()=>C.pattern(Array(300001).fill(['s',1,2])),/size/);
 A.throws(()=>C.pattern([['s',1,2],...Array(255).fill(['c',1,2])]),/blocks/);
 const dst=C.write(p,'dst');dst[514]=67;A.throws(()=>C.read(dst,'dst'),/sequin/);
 A.throws(()=>C.read(Uint8Array.from([1,1,128,16,5,0]),'exp'),/command/);
 const jef=C.write(C.pattern([['s',1,3]]),'jef');jef[2]=255;A.throws(()=>C.read(jef,'jef'));
});
test('Qanat has 8064 stitches, 5 stages, 84 short marks and no long marks',()=>{
 const p=C.read(require('node:fs').readFileSync(require('node:path').join(__dirname,'../examples/Qanat.jef')),'jef');
 for(const f of C.FORMATS){
   const q=C.verify(p,C.write(p,f),f),a=C.audit(q);
   A.deepEqual([q.stats.width,q.stats.height,q.stats.stitches,q.stats.blocks,a.short,a.long,a.zero],[956,956,8064,5,84,0,0]);
 }
});
console.log(pass+' test groups passed.');
