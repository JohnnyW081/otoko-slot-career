const fs=require('fs'),vm=require('vm');
const ctx={console,Math,Date,Uint32Array,crypto:{getRandomValues:a=>{a[0]=Math.floor(Math.random()*1e9);return a;}}};
ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ['tables.js','cups.js','engine.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
const E=ctx.Engine;
const hist={},TRIALS=20000;let err=0;
for(let n=0;n<TRIALS;n++){
  try{
    const L=E.newLife({});L.name='t';
    while(L.year<E.N){const o=E.roll(L);E.apply(L,o);E.endYear(L,o);const f=E.forkAt(L);if(f)E.choose(L,f,'a');}
    const e=E.ending(L);hist[e.id]=(hist[e.id]||0)+1;
  }catch(ex){err++;if(err<=3)console.log('ERR',ex.message);}
}
console.log('errors',err,'/',TRIALS);
const target=Object.fromEntries(E.ENDS.map(e=>[e.id,e.share]));
const tsum=Object.values(target).reduce((a,b)=>a+b,0);
console.log('结局'.padEnd(12),'实际%'.padStart(8),'目标%'.padStart(8));
for(const e of [...E.ENDS].sort((a,b)=>a.share-b.share)){
  const got=(hist[e.id]||0)/TRIALS*100, want=e.share/tsum*100;
  const flag=Math.abs(got-want)>Math.max(2,want*0.8)?'  <-- 偏差':'';
  console.log(e.id.padEnd(12),got.toFixed(2).padStart(8),want.toFixed(2).padStart(8),flag);
}
