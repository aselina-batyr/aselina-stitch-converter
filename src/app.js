'use strict';
const $=id=>document.getElementById(id);
const C=StitchCodec;
// Snapshot only the pristine app, before a local file or colours can enter the DOM.
const initialHTML='<!doctype html>\n'+document.documentElement.outerHTML;
const compact=matchMedia('(max-width:860px)');
function placeUpload(){
  $('fileDock').hidden=!compact.matches;
  const target=compact.matches?$('fileDock'):$('desktopDock');
  target.append($('upload'),$('drop'));
}
placeUpload();compact.addEventListener('change',placeUpload);
let audit=null,group='',focus=-1,loading=false,anchor=false;
let lang='ru',model,original,name,format='dst',demo=true,paintFrame=0;
let dark=true,grid=true,zoom=1,pan={x:0,y:0},gesture=null;
let playing=false,stamp=0,amount=0,cursor=0,job=0,loadFailure=false;
const canvas=$('design'),ctx=canvas.getContext('2d');
const words=(key)=> (WORDS[key]||WORDS.invalid)[['ru','kk','en'].indexOf(lang)];
const num=n=>n.toLocaleString(lang==='en'?'en-GB':'ru-RU',{maximumFractionDigits:1});
function tip(b,key){b.title=words(key);b.setAttribute('aria-label',words(key))}
function message(key='',err=false){
 $('message').textContent=key?words(key):'';
 $('message').className=err?'error':'';
 $('message').dataset.key=key;
}
function setFormat(f,clear=true){
 format=f;
 for(const btn of $('formats').children)btn.setAttribute('aria-pressed',String(btn.dataset.f===f));
 $('formatTip').textContent=words(f);
 const notes=[];
 if(f===model.format)notes.push(words('matches'));
 if(['pec','pes'].includes(f)&&C.usesAlternate(model))notes.push(words('approx'));
 $('match').textContent=notes.join(' ');$('match').hidden=!notes.length;
 $('action').textContent=words('action')+' '+f.toUpperCase();
 if(clear&&!loadFailure&&!model.stop)message();
}
for(const f of C.FORMATS){
 const b=document.createElement('button');b.textContent=f.toUpperCase();b.dataset.f=f;
 b.onclick=()=>setFormat(f);$('formats').appendChild(b);
}
function palette(){
 $('swatches').replaceChildren();
 for(const [i,c] of model.colors.entries()){
   const el=document.createElement('label'),color=document.createElement('input');
   el.className='swatch';el.style.setProperty('--color',c);color.type='color';color.value=c;
   color.setAttribute('aria-label',words('block')+' '+(i+1));el.title=(i+1)+' · '+c;
   color.oninput=()=>{
     model.colors[i]=color.value;el.style.setProperty('--color',color.value);el.title=(i+1)+' · '+color.value;
     $('reset').hidden=false;setFormat(format);draw();
   };
   el.appendChild(color);$('swatches').appendChild(el);
 }
}
function updateLabels(){
 document.documentElement.lang=lang;
 document.title='Aselina Stitch · '+words('title');
 document.querySelectorAll('[data-i]').forEach(x=>x.textContent=words(x.dataset.i));
 document.querySelectorAll('[data-tip]').forEach(x=>tip(x,x.dataset.tip));
 document.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lang===lang)));
 $('instructions').replaceChildren();
 for(const key of ['help1','help2','helpReview','help3','help4','note']){
   const p=document.createElement('p');p.textContent=words(key);$('instructions').appendChild(p);
 }
 const s=model.stats;
 $('filename').textContent=name;$('filename').title=name;
 $('dimensions').textContent=num(s.width/10)+' × '+num(s.height/10);
 $('stitches').textContent=num(s.stitches);
 $('blocks').textContent=s.blocks;
 $('demo').hidden=!demo;$('restore').hidden=demo&&!loadFailure;
 $('save').disabled=loading||loadFailure||Boolean(model.stop);
 const extra=model.synthetic?'synthetic':model.format==='pes'?'paletteNote':null;
 $('paletteInfo').textContent=extra?words(extra):'';$('advice').textContent=words('note');
 canvas.setAttribute('aria-label',name+' · '+words('stitches')+' '+num(s.stitches));
 palette();setFormat(format,false);reviewLabels();message($('message').dataset.key,$('message').className==='error');
 tip($('play'),playing?'pause':'play');draw();
}
function load(p,n,d){
 pause();model=p;audit=C.audit(p);
 audit.byKind={short:audit.marks.filter(m=>m.kind==='short'),long:audit.marks.filter(m=>m.kind==='long'),zero:audit.repeats};
 group=audit.short?'short':audit.long?'long':'zero';focus=-1;anchor=false;loading=false;$('review').open=false;
 original=[...p.colors];name=n;demo=d;loadFailure=false;
 $('reset').hidden=true;zoom=1;pan={x:0,y:0};cursor=p.stats.stitches;amount=cursor;
 $('slider').max=cursor;$('slider').value=cursor;
 format=p.format==='jef'?'dst':'jef';message();
 if(p.stop)message('stop',true);
 updateLabels();
}
function showDemo(){
 job++;load(C.read(Uint8Array.from(atob(DEMO),v=>v.charCodeAt(0)),'jef'),'Qanat.jef',true);
}
function fail(err){
 loading=false;loadFailure=true;pause();$('save').disabled=true;$('restore').hidden=false;
 message(err.message,true);$('message').scrollIntoView({block:'nearest'});
}
async function openFile(files){
 if(!files?.length)return;
 const token=++job;loading=true;pause();$('save').disabled=true;
 try{
   if(files.length!==1)throw Error('single');
   const file=files[0];
   if(file.size>C.LIMIT)throw Error('size');
   const bytes=await file.arrayBuffer();if(token!==job)return;
   const p=C.read(bytes,file.name);
   const filename=file.name.toLowerCase().endsWith('.'+p.format)?file.name:file.name+'.'+p.format;
   load(p,filename,false);
 }catch(e){if(token===job)fail(e)}
}
function reviewLabels(){
 if(!audit)return;
 $('markCount').textContent=num(audit.marks.length+audit.zero);
 for(const k of ['short','long','zero']){
   $(k).disabled=!audit[k];$(k).setAttribute('aria-pressed',String(group===k&&audit[k]>0));
 }
 $('numShort').textContent=num(audit.short);$('numLong').textContent=num(audit.long);
 $('numZero').textContent=num(audit.zero);
 $('locate').hidden=!(audit.marks.length+audit.zero);
 const items=audit.byKind[group];
 const m=items[focus];
 const info=m?words('puncture')+' '+num(m.index)+' · '+m.mm.toFixed(2).replace('.',lang==='en'?'.':',')+' '+words('mm')+' · '+words('thread')+' '+m.block:'';
 $('current').textContent=m?num(focus+1)+' / '+num(items.length):'';
 $('markerInfo').hidden=!m;
 $('markerInfo').textContent=info;
}
function inspectMark(n){
 const items=audit.byKind[group];if(!items.length)return;
 pause();cursor=model.stats.stitches;
 focus=(n+items.length)%items.length;
 zoom=3;anchor=true;
 reviewLabels();draw();
 const box=$('surface').getBoundingClientRect();
 if(box.top<0||box.top+box.height/2>innerHeight-35)$('surface').scrollIntoView({block:'start'});
}
for(const k of ['short','long','zero'])$(k).onclick=()=>{group=k;inspectMark(0)};
$('next').onclick=()=>inspectMark(focus+1);
$('prev').onclick=()=>inspectMark(focus<0?audit[group]-1:focus-1);
$('all').onclick=()=>{focus=-1;reviewLabels();magnify(1)};
$('review').ontoggle=()=>{
 if(!$('review').open&&focus>=0){focus=-1;reviewLabels();magnify(1)}
 draw();
};
function clearFocus(){
 anchor=false;focus=-1;reviewLabels();
}
function draw(){
 if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;render()});
}
function render(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!model)return;
 const d=Math.min(2,window.devicePixelRatio||1);
 const ww=Math.round(w*d),hh=Math.round(h*d);
 if(ww!==canvas.width||hh!==canvas.height){canvas.width=ww;canvas.height=hh}
 ctx.setTransform(d,0,0,d,0,0);
 const s=model.stats;const margin=w<480?24:32;
 const sf=Math.min((w-2*margin)/Math.max(s.width,1),(h-2*margin-22)/Math.max(s.height,1))*zoom;
 if(anchor&&focus>=0){
   const point=audit.byKind[group][focus];
   pan={x:((s.left+s.right)/2-point.x)*sf,y:((s.top+s.bottom)/2-point.y)*sf};
 }
 const cx=w/2+pan.x,cy=h/2+pan.y-(w<480?13:6);
 const ox=cx-(s.left+s.right)*sf/2,oy=cy-(s.top+s.bottom)*sf/2;
 const background=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.69);
 background.addColorStop(0,dark?'#21282a':'#faf9f2');background.addColorStop(1,dark?'#14181b':'#d7d8d1');
 ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
 if(grid){
   const gap=sf*100;
   ctx.lineWidth=.85;ctx.strokeStyle=dark?'#cad9d916':'#11191a20';
   if(gap>3){
     ctx.beginPath();
     for(let i=cx%gap;i<w;i+=gap){ctx.moveTo(i,0);ctx.lineTo(i,h)}
     for(let i=cy%gap;i<h;i+=gap){ctx.moveTo(0,i);ctx.lineTo(w,i)}
     ctx.stroke();
     ctx.fillStyle=dark?'#d9ecec38':'#30353050';
     if(gap>15)for(let i=cx%gap;i<w;i+=gap)for(let j=cy%gap;j<h;j+=gap)ctx.fillRect(i-1,j-1,2,2);
   }
 }
 // A different highlight on each real stitch suggests the changing direction of thread.
 const lite=model.rows.length>45000||playing;
 const threadPx=Math.min(7,Math.max(1.05,sf*4.2));
 const shades=model.colors.map(color=>{
   const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
   return Array.from({length:24},(_,i)=>'rgb('+rgb.map(u=>Math.min(255,Math.round(u*(.68+i*.022)+Math.max(0,i-13)*4))).join(',')+')');
 });
 ctx.lineJoin='round';ctx.lineCap='round';
 let x=ox,y=oy,block=0,count=0;
 for(const [k,u,v] of model.rows){
   const a=ox+u*sf,b=oy+v*sf;
   if(k==='c')block++;
   if(k==='s'){
     if(++count>cursor)break;
     if(Math.max(a,x)>=-10&&Math.min(a,x)<=w+10&&Math.max(b,y)>=-10&&Math.min(b,y)<=h+10){
       const angle=Math.atan2(b-y,a-x);
       const index=Math.max(0,Math.min(23,Math.round(13+5*Math.sin(2*angle+.6)+5*Math.sin(count*7.9))));
       ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);
       if(!lite){ctx.lineWidth=threadPx*1.35;ctx.strokeStyle='rgba(0,0,0,.33)';ctx.stroke()}
       ctx.lineWidth=threadPx;ctx.strokeStyle=shades[block][index];ctx.stroke();
       if(!lite&&threadPx>1.3){
         const t=.42+.17*Math.sin(angle*2.7);
         ctx.beginPath();ctx.moveTo(x+t*.38*(a-x),y+t*.38*(b-y));ctx.lineTo(a-(1-t)*.4*(a-x),b-(1-t)*.4*(b-y));
         ctx.strokeStyle='#fffee948';ctx.lineWidth=threadPx*.51;ctx.stroke();
       }
     }
   }
   x=a;y=b;
 }
 if($('review').open&&(audit.marks.length||audit.zero)){
   const selected=audit.byKind[group][focus];
   const drawMark=(m,selected)=>{
     const x=ox+m.x*sf,y=oy+m.y*sf;
     if(m.index>cursor||x<0||y<0||x>w||y>h)return;
     if(selected&&m.kind!=='zero'){
       ctx.strokeStyle=dark?'white':'#111';ctx.lineWidth=2;
       ctx.beginPath();ctx.moveTo(ox+m.x0*sf,oy+m.y0*sf);ctx.lineTo(x,y);ctx.stroke();
     }
     ctx.lineWidth=selected?3:1.6;
     ctx.fillStyle=m.kind==='short'?'#ffb68a':m.kind==='long'?'#74cbff':'#e5aaff';
     ctx.strokeStyle='#151719';
     ctx.beginPath();ctx.arc(x,y,selected?6:3,0,Math.PI*2);ctx.fill();ctx.stroke();
     if(selected){ctx.strokeStyle=dark?'white':'#111';ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke()}
   };
   const marks=focus<0?[audit.marks,audit.repeats]:[audit.byKind[group]];
   for(const set of marks){
     for(let i=0;i<set.length;i++)drawMark(set[i],false);
   }
   if(selected)drawMark(selected,true);
 }
 $('zoom').textContent=Math.round(zoom*100)+'%';
 $('progress').textContent=num(cursor)+' / '+num(s.stitches);
 $('slider').style.setProperty('--at',(cursor/s.stitches*100)+'%');
 $('slider').value=cursor;
 canvas.style.cursor=zoom>1?'grab':'default';canvas.style.touchAction=zoom>1?'none':'pan-y';
 $('less').disabled=zoom<=.5;$('more').disabled=zoom>=6;
}
function magnify(v){
 zoom=Math.min(6,Math.max(.5,v));
 if(zoom<=1){pan={x:0,y:0};if(focus>=0)clearFocus()}
 for(const [k,n] of [['x',canvas.clientWidth],['y',canvas.clientHeight]]){
   const bound=zoom>1?n*zoom/2:0;
   pan[k]=Math.max(-bound,Math.min(bound,pan[k]));
 }
 draw();
}
canvas.onpointerdown=e=>{
 if(zoom<=1)return;
 canvas.setPointerCapture(e.pointerId);gesture=[e.clientX-pan.x,e.clientY-pan.y];
};
canvas.onpointermove=e=>{if(gesture){anchor=false;pan.x=e.clientX-gesture[0];pan.y=e.clientY-gesture[1];magnify(zoom)}};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>gesture=null;
$('less').onclick=()=>magnify(zoom/1.25);$('more').onclick=()=>magnify(zoom*1.25);
$('fit').onclick=()=>{focus=-1;reviewLabels();magnify(1)};
canvas.onkeydown=e=>{
 const delta={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key];
 if(!delta||zoom<=1)return;
 e.preventDefault();anchor=false;pan.x+=delta[0];pan.y+=delta[1];magnify(zoom);
};
$('fabric').onclick=()=>{dark=!dark;$('fabric').setAttribute('aria-pressed',String(!dark));draw()};
$('grid').onclick=()=>{grid=!grid;$('grid').setAttribute('aria-pressed',String(grid));draw()};
function pause(){
 playing=false;tip($('play'),'play');$('playic').setAttribute('href','#i-play');
}
function advance(t){
 if(!playing)return;
 const total=model.stats.stitches;
 amount+=Math.min(.2,Math.max(0,t-stamp)/1000)*total/16;
 cursor=Math.min(total,Math.floor(amount));stamp=t;draw();
 if(cursor>=total)pause();else requestAnimationFrame(advance);
}
$('play').onclick=()=>{
 if(playing){pause();draw();return}
 if(cursor===model.stats.stitches)cursor=0;
 if(focus>=0){clearFocus();magnify(1)}
 playing=true;tip($('play'),'pause');$('playic').setAttribute('href','#i-pause');
 stamp=performance.now();amount=cursor;requestAnimationFrame(advance);
};
$('slider').oninput=e=>{pause();if(focus>=0){clearFocus();magnify(1)}cursor=Number(e.target.value);draw()};
function download(bytes,filename,mime='application/octet-stream'){
 const url=URL.createObjectURL(new Blob([bytes],{type:mime}));
 const a=document.createElement('a');a.download=filename;a.href=url;
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('save').onclick=()=>{
 if(loading||loadFailure||model.stop)return;
 try{
   const base=name.replace(/\.[^.]*$/,'').replace(/[<>:"/\\|?*\x00-\x1f\u202a-\u202e]/g,'_').slice(0,96)||'Stitch';
   const b=C.write(model,format,base);
   C.verify(model,b,format);download(b,base+'-Aselina.'+format);message('ok');
 }catch(e){message(e.message,true)}
};
$('drop').onclick=()=>$('upload').click();
$('upload').onchange=e=>{openFile(Array.from(e.target.files));e.target.value=''};
window.addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('dragging')});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dragging')});
window.addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('dragging');openFile(e.dataTransfer.files)});
$('reset').onclick=()=>{model.colors=[...original];palette();$('reset').hidden=true;setFormat(format);draw()};
$('restore').onclick=showDemo;
$('guide').onclick=()=>{$('dialog').showModal();pause()};
$('done').onclick=$('close').onclick=()=>$('dialog').close();
$('offline').onclick=()=>download(initialHTML,'Aselina-Stitch-Converter-1.1.html','text/html');
const sourceArchive='__SOURCE_ZIP__';
$('source').hidden=sourceArchive.startsWith('__');
$('source').onclick=()=>download(Uint8Array.from(atob(sourceArchive),ch=>ch.charCodeAt(0)),'Aselina-Stitch-Source-1.1.zip','application/zip');
for(const el of document.querySelectorAll('[data-lang]'))el.onclick=()=>{
 lang=el.dataset.lang;updateLabels();
};
new ResizeObserver(()=>{if(focus>=0){anchor=true;draw()}else magnify(zoom)}).observe(canvas);
showDemo();
