const fs=require('node:fs'),path=require('node:path');
const C=require('../src/codec.js');
const root=process.argv[2];
for(const f of C.FORMATS){
  const p=C.read(fs.readFileSync(path.join(root,'input.'+f)),f);
  for(const g of C.FORMATS){
    const b=C.write(p,g,'INTEROP');
    C.verify(p,b,g);fs.writeFileSync(path.join(root,f+'.'+g),b);
  }
}
