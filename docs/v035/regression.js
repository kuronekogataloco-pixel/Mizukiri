'use strict';
const assert=require('assert').strict,vm=require('vm'),fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const decoded=new Map();
const local=path.resolve(__dirname,'..'),root=fs.existsSync(path.join(local,'baseline/index.html'))?local:path.resolve(__dirname,'../..');
const baseDir=fs.existsSync(path.join(root,'baseline/index.html'))?'baseline':'v025';
const script=filename=>fs.readFileSync(filename,'utf8').split('<script>').pop().split('</script>')[0];
const old=script(path.join(root,baseDir,'index.html')),next=script(path.join(root,'v035/index.html'));
const output=process.env.MIZ_TEST_OUTPUT||path.join(root,baseDir==='baseline'?'tests':'docs/v035/test-output');fs.mkdirSync(output,{recursive:true});
function harness(src,{width=393,height=852,real=false,storage={},seed=1921}={}){
 const nodes=new Map(),styles=()=>({setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]||''}});
 const noop=()=>{},fakeGrad={addColorStop:noop},fakeCtx=new Proxy({createLinearGradient:()=>fakeGrad,createRadialGradient:()=>fakeGrad,measureText:()=>({width:70})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
 const canvas=()=>real?createCanvas(1,1):{width:1,height:1,getContext:()=>fakeCtx,toDataURL:()=>''};
 const elem=id=>{
  if(nodes.has(id))return nodes.get(id);
  const classes=new Set(),el=id==='scene'?canvas():{};
  Object.assign(el,{id,style:styles(),classList:{add(...a){a.forEach(v=>classes.add(v))},remove(...a){a.forEach(v=>classes.delete(v))},toggle(k,b){const v=b===undefined?!classes.has(k):b;v?classes.add(k):classes.delete(k);return v},contains:k=>classes.has(k)},textContent:'',innerHTML:'',disabled:false,offsetWidth:120,offsetHeight:30,getBoundingClientRect:()=>({width,height,x:0,y:0,left:0,top:0}),setAttribute:noop,addEventListener:noop,removeEventListener:noop,appendChild:noop,remove:noop,click:noop,setPointerCapture:noop,releasePointerCapture:noop,closest(selector){return selector.split(',').some(s=>s.trim()==='#'+id)?this:null},paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},currentTime:0});
  nodes.set(id,el);return el;
 };
 const mem=new Map(Object.entries(storage)),eventHandlers={},math=Object.create(Math);let rand=seed>>>0,now=0;math.random=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296};
 class LocalImage {
  constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}
  set src(v){this._src=v;if(!real)return;
   const name=v.split('/').pop(),files=[path.join(root,'v035',name),path.join(root,baseDir,name),path.join(root,'../mizukiri-v026',name)];
   const file=files.find(p=>fs.existsSync(p));if(file&&decoded.has(file)){const im=decoded.get(file);return Object.assign(this,{im,complete:true,width:im.width,height:im.height,naturalWidth:im.width,naturalHeight:im.height})}
  } get src(){return this._src}
 }
 // Native canvas requires actual Image; unwrap local adapter at drawImage calls.
 if(real){const proto=Object.getPrototypeOf(createCanvas(1,1).getContext('2d'));if(!proto.__mizWrap){const orig=proto.drawImage;proto.drawImage=function(img,...a){if(img instanceof LocalImage||img?.im)img=img.im;return orig.call(this,img,...a)};proto.__mizWrap=true}}
 const ctx={console,Math:math,Date,performance:{now:()=>now},Image:LocalImage,window:{matchMedia:()=>({matches:false}),addEventListener:(k,fn)=>{eventHandlers[k]=fn}},document:{getElementById:elem,querySelector:()=>elem('main'),createElement:t=>t==='canvas'?canvas():elem(t),body:elem('body'),hidden:false,addEventListener:noop},localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{clipboard:{writeText:()=>Promise.resolve()}},location:{reload:noop},ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,Blob,URL};
 vm.createContext(ctx);vm.runInContext(src,ctx,{timeout:5000});return {ctx,mem,nodes,elem,eventHandlers,run:(s)=>vm.runInContext(s,ctx,{timeout:30000}),time:t=>now=t,canvas:elem('scene')};
}
const stoneIds=['river','flat','triangle','obsidian','pumice','round','heavy','shell','jade','shard','white','ripple'];
function sim(src,id,kind,lv,power,pattern,max=40000){
 const h=harness(src);h.time(0);
 h.run(`sound=false;runMode=${JSON.stringify(kind)};growthEnabled=true;growth.player.level=${lv};growth.player.force=growth.player.carry=growth.player.spin=${lv===50?16:0};growth.stones[${JSON.stringify(id)}]={level:${lv},xp:0};begin(byId(${JSON.stringify(id)}));`);
 h.time(power);
 const result=h.run(`launch();let trace=[],hop=-1,nextCheck=0;
 for(let i=0;i<${max}&&mode!=='over'&&mode!=='upgrade';i++){
  if(mode==='flying'){
   let n=pending?Math.max(0,pending.contact.number-1):skips;let strategy=${JSON.stringify(pattern)};
   let target=strategy==='perfect' ? 'P': n%7===2?'G':n%7===4?'L':n%7===6?'M':'P';
   if(!attempted&&!pending&&clock-impact>.30*FLIGHT_RATE&&n!==hop&&clock>=nextCheck&&['P','G'].includes(target)){
   const eta=contactETA(),g=judgeTiming(eta);
   nextCheck=clock+Math.max(FIXED_DT,eta-timingWindows().good-2*FIXED_DT);
   if(target==='P'&&g==='PERFECT'||target==='G'&&g==='GOOD'){
    hop=n;inputDown({target:{closest:()=>null},pointerId:1,button:0,currentTarget:{setPointerCapture(){}},preventDefault(){},cancelable:true});inputUp({pointerId:1});nextCheck=0;}
   }
   if(pending&&target==='L'&&judgeTiming(clock-pending.at,pending.windows)==='GOOD'){inputDown({target:{closest:()=>null},pointerId:1,button:0,currentTarget:{setPointerCapture(){}},preventDefault(){},cancelable:true});inputUp({pointerId:1});}
  }
  step(FIXED_DT);
  if(i%120===0)trace.push([stone.x,stone.y,stone.vx,stone.vy,mode,skips,chain,grade,traitState]);
  if(${max}===40000 && ${JSON.stringify(kind)}==='endless'&&skips>=160)break;
 }
 JSON.stringify({trace,stone,mode,skips,chain,selected,traitState,flightAge,topSpeed,perfectCount,settledCount,maxChain,collection,last:lastResult&&Object.fromEntries(Object.entries(lastResult).filter(([k])=>!['stoneId','priorBest'].includes(k)))})`);
 return JSON.parse(result);
}
let n=0;
for(const id of stoneIds)for(const kind of ['course','endless'])for(const lv of [1,50])for(const power of [740,1050])for(const pat of ['perfect','mixed']){
 const a=sim(old,id,kind,lv,power,pat),b=sim(next,id,kind,lv,power,pat);
 assert.deepEqual(b,a,JSON.stringify({id,kind,lv,power,pat}));n++;if(n%16===0)console.log('Validated',n+'/192');
}
console.log('Exact physics/trajectory, trait, record, XP and trophy regression:',n,'runs (endless perfect runs up to 160 hops)');
const seed=harness(old);seed.run("collection.records.river={best:150,attempts:4,cleared:true};growth.player.xp=12;awardTrophies();saveCollection()");
let orig=seed.mem.get('skip-v025-collection-v011');
const h=harness(next,{storage:{'skip-v025-collection-v011':orig,'skip-v025-bgm-volume':'0.31','skip-v025-audio':'off'}});
assert.equal(h.mem.get('skip-v035-collection-v011'),orig);
assert.equal(h.run('bgmLevel'),.31);assert.equal(h.run('sound'),false);
h.run('growth.player.xp+=5;saveCollection()');assert.equal(h.mem.get('skip-v025-collection-v011'),orig);assert.notEqual(h.mem.get('skip-v035-collection-v011'),orig);
const migrationAgain=harness(next,{storage:Object.fromEntries(h.mem)});assert.equal(migrationAgain.run('growth.player.xp'),17);
const fallback=harness(next,{storage:{'skip-v025-initialized':'1','skip-collection-v011':orig}});
assert.equal(fallback.run('usedCount()'),0);
const stable=harness(next,{storage:{'skip-collection-v011':orig}});
assert.equal(stable.run('usedCount()'),1);
const backup=h.run('JSON.stringify(createBackup())'),parsed=h.run('JSON.stringify(parseBackup('+JSON.stringify(backup)+'))');
assert.deepEqual(JSON.parse(parsed).collection,JSON.parse(backup).collection);
console.log('Save migration, independent writes, second-load isolation, backup round trip: PASS');
const first=harness(next);assert.equal(first.run('mode'),'ready');first.time(0);first.run('sound=false;begin()');first.time(1050);first.run('launch()');assert.equal(first.run('mode'),'flying');first.run('finish(false)');assert.equal(first.run('mode'),'over');assert.match(first.elem('overlay').innerHTML,/id="retrySame"/);
first.time(1500);first.run("beginShoreHold({target:{closest:()=>({disabled:false})},pointerId:1,button:0,preventDefault(){},cancelable:true})");assert.equal(first.run('mode'),'charging');first.run('cancel({pointerId:1})');assert.equal(first.run('mode'),'over');
first.run("beginShoreHold({target:{closest:()=>({disabled:false})},pointerId:2,button:0,preventDefault(){},cancelable:true})");first.time(2550);first.run('inputUp({pointerId:2})');assert.equal(first.run('mode'),'flying');assert.equal(first.run('releasedCharge'),1);
first.run("finish(false);showShore();$('pick0').onclick()");assert.equal(first.elem('startStone').disabled,false);first.run("beginShoreHold({target:{closest:()=>({disabled:false})},pointerId:3,button:0,preventDefault(){},cancelable:true})");first.eventHandlers.blur();assert.equal(first.run('mode'),'shore');
const forced=harness(next);forced.run("growth.player.level=2;growth.player.pending=[{level:2}];showShore()");assert.equal(forced.run('mode'),'upgrade');assert.match(forced.elem('overlay').innerHTML,/upgrade-choice/);
console.log('First launch, same stone direct replay, cancel/blur, shore selection, mandatory upgrade: PASS');
let waveforms=0;
for(const sr of [44100,48000])for(const grade of [false,true])for(let rank=0;rank<=4;rank++){
 const pcm=first.run(`makeSnapPCM(${sr},${grade},${rank})`),peak=Math.max(...Array.from(pcm,Math.abs)),rms=Math.sqrt(Array.from(pcm).reduce((a,v)=>a+v*v,0)/pcm.length);
 assert(peak<.93&&peak>.7);assert(rms>.08&&rms<.45);assert(Math.abs(pcm[0])<.001);assert(Math.abs(pcm[pcm.length-1])<.002);assert(pcm.length/sr<.16);waveforms++;
}
console.log('Audio synthesis 44.1/48 kHz, both grades and five ranks:',waveforms,'waveforms, headroom and tail PASS');
async function renderChecks(){
 for(const folder of ['v035',baseDir,'../mizukiri-v026'].filter(f=>fs.existsSync(path.join(root,f))))for(const name of fs.readdirSync(path.join(root,folder)).filter(x=>x.endsWith('.webp'))){const file=path.join(root,folder,name);decoded.set(file,await loadImage(file))}
 for(const [width,height] of [[393,852],[320,693],[432,936],[210,455]]){
 const render=harness(next,{width,height,real:true});render.time(0);render.run('sound=false;begin()');render.time(1050);render.run('launch();for(let i=0;i<100;i++)step(FIXED_DT);zoom=1.48;draw()');assert(render.run('flightArt.complete&&flightArt.naturalWidth>0&&finishArt.complete&&finishArt.naturalWidth>0'));
 fs.writeFileSync(path.join(output,`frame-${width}x${height}.png`),render.canvas.toBuffer('image/png'));
 if(width===393){for(const sec of [0,22,45,67,89]){render.run(`flightAge=${sec}*FLIGHT_RATE;draw()`);fs.writeFileSync(path.join(output,`day-${sec}.png`),render.canvas.toBuffer('image/png'))}
 render.run('flightAge=2;mode="landing";stone.x=150.4;camera=149.4;draw()');fs.writeFileSync(path.join(output,'finish.png'),render.canvas.toBuffer('image/png'))}
}
// Compare prediction CPU cost in a repeated identical physics state. Native browser FPS depends on the device.
 const costs=[];
 for(const src of [old,next]){const a=harness(src);a.run('sound=false;begin()');a.time(1050);a.run('launch();for(let i=0;i<20;i++)step(FIXED_DT);contactPrediction()');const t=process.hrtime.bigint();a.run('for(let i=0;i<1000;i++)contactPrediction()');costs.push(Number(process.hrtime.bigint()-t)/1e6)}
 console.log('Prediction microbenchmark, 1000 identical-state queries, ms old/new:',costs.map(x=>x.toFixed(2)).join('/'));
 console.log('Canvas smoke test: 4 viewport sizes, 5 day phases and finish shoreline rendered.');
console.log('ALL TESTS PASSED');
}
renderChecks().catch(e=>{console.error(e);process.exitCode=1});
