'use strict';
const assert=require('assert').strict, vm=require('vm'),fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const decoded=new Map(),root=path.resolve(__dirname,'../mizukiri-v035'),baseDir='baseline';
function harness(src,{width=393,height=852,real=false,storage={},seed=1921}={}){
 const nodes=new Map(),styles=()=>({setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]||''}});
 const noop=()=>{},fakeGrad={addColorStop:noop},fakeCtx=new Proxy({createLinearGradient:()=>fakeGrad,createRadialGradient:()=>fakeGrad,measureText:()=>({width:70})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
 const canvas=()=>real?createCanvas(1,1):{width:1,height:1,getContext:()=>fakeCtx,toDataURL:()=>''};
 const elem=id=>{
  if(nodes.has(id))return nodes.get(id);
  const classes=new Set(),el=id==='scene'?canvas():{};
  Object.assign(el,{id,style:styles(),classList:{add(...a){a.forEach(v=>classes.add(v))},remove(...a){a.forEach(v=>classes.delete(v))},toggle(k,b){const v=b===undefined?!classes.has(k):b;v?classes.add(k):classes.delete(k);return v},contains:k=>classes.has(k)},textContent:'',innerHTML:'',disabled:false,offsetWidth:120,offsetHeight:30,value:'',checked:false,dataset:{},open:false,showModal(){this.open=true},close(){this.open=false},getBoundingClientRect:()=>({width,height,x:0,y:0,left:0,top:0}),setAttribute:noop,addEventListener:noop,removeEventListener:noop,appendChild:noop,remove:noop,click:noop,setPointerCapture:noop,releasePointerCapture:noop,closest(selector){return selector.split(',').some(s=>s.trim()==='#'+id)?this:null},paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},currentTime:0});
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
 vm.createContext(ctx);vm.runInContext(src,ctx,{timeout:10000});return {ctx,mem,nodes,elem,eventHandlers,run:(s)=>vm.runInContext(s,ctx,{timeout:30000}),time:t=>now=t,canvas:elem('scene')};
}

const src=fs.readFileSync(path.join(__dirname,'debug/index.html'),'utf8').split('<script>').pop().split('</script>')[0];
const worker=fs.readFileSync(path.join(__dirname,'debug/compare-worker.js'),'utf8');
const storage={'skip-v035-collection-v011':'NORMAL','skip-v025-collection-v011':'OLD','skip-v035-audio':'off'};
const h=harness(src,{storage});
assert.equal(h.run('growth.player.level'),1);assert.equal(h.run("db.open"),true);
assert.equal(h.mem.get('skip-v035-collection-v011'),'NORMAL');
assert.equal(h.mem.has('skip-debug-v035-collection-v011'),false);
h.run("dbBalance(50)");assert.equal(h.run("dbGet('level-out').textContent"),'Lv.50 MAX');
h.run("dbGet('force').value='10';dbGet('force').oninput()");assert.equal(h.run("dbNum('level')"),43);
h.run("dbBalance(10);dbGet('stone').value='heavy';dbGet('stone').onchange();dbGet('stone-level').value='25';dbGet('stone-level').oninput();dbGet('stone').value='river';dbGet('stone').onchange();dbGet('stone').value='heavy';dbGet('stone').onchange()");
assert.equal(h.run("dbNum('stone-level')"),25);
h.run("dbGet('xp').value='100';dbGet('near').checked=true;dbGet('unlock').value='clear';dbGet('trophies').value='all';dbGet('auto').value='perfect';dbGet('charge').value='100';sound=false;dbLaunch('throw')");
assert.equal(h.run('mode'),'flying');assert.equal(h.run('releasedCharge'),1);assert.equal(h.run('selected.id'),'heavy');assert.equal(h.run('growth.player.level'),10);assert.equal(h.run('growth.stones.heavy.level'),25);assert.equal(h.run('trophyCount()'),35);
h.run("for(let i=0;i<16000&&!['over','upgrade'].includes(mode);i++)step(FIXED_DT)");
console.log('AUTO PERFECT',h.run('JSON.stringify({mode,lastResult,perfectCount,settledCount,player:growth.player.level,stone:growth.stones.heavy.level})'));
assert(h.run('perfectCount>0'));assert(h.run('growth.player.level>10'));
h.run("dbOpen();dbGet('mode').value='endless';dbGet('auto').value='miss';dbGet('near').checked=false;dbLaunch('throw');for(let i=0;i<16000&&!['over','upgrade'].includes(mode);i++)step(FIXED_DT)");
assert.equal(h.run('lastResult.runMode'),'endless');assert.equal(h.run('perfectCount'),0);
assert.equal(h.mem.get('skip-v035-collection-v011'),'NORMAL');assert.equal(h.mem.get('skip-v025-collection-v011'),'OLD');
assert.equal(h.run('createBackup().format'),'MIZUKIRI_DEBUG_SAVE');
assert.equal(h.run("(()=>{try{parseBackup(JSON.stringify({...createBackup(),format:'MIZUKIRI_SAVE'}));return true}catch(e){return false}})()"),false);
const again=harness(src,{storage:Object.fromEntries(h.mem)});
assert.equal(again.run("dbGet('stone').value"),'heavy');assert.equal(again.run("dbNum('xp')"),100);assert.equal(again.run("dbGet('auto').value"),'miss');
// Profile switch and earlier debug save compatibility.
const oldSrc=fs.readFileSync('backups/pre-boost/index.html','utf8').split('<script>').pop().split('</script>')[0];
const previous=harness(oldSrc,{storage});
previous.run("growth.player.level=4;growth.player.force=1;growth.player.carry=1;growth.player.spin=1;growth.player.xp=7;growth.records.river={best:151,attempts:5,cleared:true};growth.endless.river={best:4321,attempts:2};saveCollection()");
const migration=harness(src,{storage:Object.fromEntries(previous.mem)});
assert.equal(migration.run('growth.player.level'),4);
assert.equal(migration.run('growth.player.xp'),7);
assert.equal(migration.run('growth.endless.river.best'),4321);
migration.run("dbGet('profile').value='boost';dbGet('stone').value='river';dbGet('mode').value='endless';dbGet('auto').value='miss';sound=false;dbLaunch('throw');for(let i=0;i<16000&&!['over','upgrade'].includes(mode);i++)step(FIXED_DT)");
assert.equal(migration.run('growth.endless.river.best'),4321);
assert(migration.run('collection.boostRecords.endless.river.attempts===1'));
assert(migration.run('parseBackup(JSON.stringify(createBackup())).collection.boostRecords.endless.river.attempts===1'));
const oldSave=previous.run('JSON.stringify(createBackup())');
assert.equal(migration.run('parseBackup('+JSON.stringify(oldSave)+').collection.growth.endless.river.best'),4321);
migration.run("dbOpen();dbGet('profile').value='classic';dbLaunch('ready')");
assert.equal(migration.run('debugProfile'),'classic');
assert.equal(migration.run("modeRecords('endless',true).river.best"),4321);
assert.equal(migration.mem.get('skip-v035-collection-v011'),'NORMAL');
assert.equal(migration.mem.get('skip-v025-collection-v011'),'OLD');
console.log('PASS: previous debug save, independent classic/boost records, both backup formats, profile swap and normal saves untouched');
// Worker exercise every stone + each pattern + both modes; verify bounded run and correct result schema.
let tested=0;for(const stone of ['river','flat','triangle','obsidian','pumice','round','heavy','shell','jade','shard','white','ripple'])for(const mode of ['course','endless'])for(const auto of ['perfect','good','miss','mixed']){
 const messages=[];const ctx={console,Math,Date,performance:{now:()=>0},self:{postMessage:m=>messages.push(m)},setTimeout:()=>0,clearTimeout:()=>{},navigator:{},URL,Blob};
 vm.createContext(ctx);vm.runInContext(worker,ctx,{timeout:10000});ctx.self.onmessage({data:{stone,mode,auto,charge:100,level:25,stoneLevel:25,growth:true,counts:{force:8,carry:8,spin:8}}});
 const result=messages.at(-1);assert.equal(result.type,'result',JSON.stringify(result));assert.equal(result.rows.length,12);assert(result.rows.every(r=>Number.isFinite(r.distance)&&Number.isFinite(r.initial)&&r.seconds<=90.1),JSON.stringify(result));
 if(auto==='perfect')assert(result.rows.every(r=>r.perfect>=99||r.skips===0),JSON.stringify({stone,mode,result}));
 if(auto==='miss')assert(result.rows.every(r=>r.perfect===0));
 if(stone==='river'&&mode==='course')console.log('WORKER',auto,JSON.stringify(result.rows));
 tested+=12;
}
console.log('PASS: save isolation, individual allocations, stone selection, unlock, 100× XP, automatic input, backup separation, reload; '+tested+' worker scenarios');
