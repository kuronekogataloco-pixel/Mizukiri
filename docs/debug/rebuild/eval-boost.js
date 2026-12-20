'use strict';
const vm=require('vm'),fs=require('fs'),assert=require('assert').strict;
const worker=fs.readFileSync('debug/compare-worker.js','utf8');
const oldWorker=fs.readFileSync('backups/pre-boost/compare-worker.js','utf8');
function harness(src){const messages=[];const c={console,Math,Date,performance:{now:()=>0},self:{postMessage:m=>messages.push(m)},setTimeout:()=>0,clearTimeout:()=>{},navigator:{},URL,Blob};vm.createContext(c);vm.runInContext(src,c,{timeout:10000});return {c,run:s=>vm.runInContext(s,c,{timeout:30000}),messages}}
const h=harness(worker),old=harness(oldWorker);
const ids=['river','flat','triangle','obsidian','pumice','round','heavy','shell','jade','shard','white','ripple'];
const rows=[];let n=0;
function compare(h,cfg,lv,profile,sl=lv,counts=null){
 const args=JSON.stringify(cfg)+",'test',"+lv+','+sl+','+(counts?JSON.stringify(counts):'allocateCounts({},Math.min(48,'+lv+'-1))')+(profile?','+JSON.stringify(profile):'');
 return JSON.parse(h.run('JSON.stringify(compareOne('+args+'))'));
}
for(const stone of ids)for(const mode of ['course','endless'])for(const auto of ['perfect','good','miss','mixed']){
 for(const lv of [1,10,25,40,50]){
 const cfg={stone,mode,auto,charge:100,growth:true};
 const a=compare(h,cfg,lv,'classic'),b=compare(h,cfg,lv,'boost'),o=compare(old,cfg,lv,null);
 for(const k of ['distance','initial','top','height','first','seconds','skips','perfect','status'])assert.deepEqual(a[k],o[k],JSON.stringify({cfg,lv,k,a,o}));
 if(lv===1)for(const k of ['distance','initial','top','height','first','seconds','skips','perfect','status'])assert.deepEqual(a[k],b[k],JSON.stringify({cfg,lv,k,a,b}));
 for(const r of [a,b]){assert(Number.isFinite(r.distance)&&Number.isFinite(r.initial)&&Number.isFinite(r.top)&&r.seconds<=90.1);if(auto==='perfect')assert(r.perfect>=99||r.skips===0,JSON.stringify({cfg,lv,r}));if(auto==='miss')assert.equal(r.perfect,0);if(r.minInterval!==null)assert(r.minInterval>=.46,JSON.stringify({cfg,lv,r}));}
 rows.push({stone,mode,auto,lv,a,b});n+=2;
 }
}
fs.writeFileSync('docs/boost-metrics.json',JSON.stringify(rows,null,1));
console.log('PASS',n,'new/old scenario runs; classic identical to original; Lv1 identical, timing interval >=.46s');
const e=rows.filter(r=>r.lv===50&&r.auto==='perfect'&&r.mode==='endless');
const c=rows.filter(r=>r.lv===50&&r.auto==='miss'&&r.mode==='course');
console.table(e.map(({stone,a,b})=>({stone,oldDist:a.distance.toFixed(0),newDist:b.distance.toFixed(0),oldTop:a.top.toFixed(1),newTop:b.top.toFixed(1),oldHeight:a.height.toFixed(1),newHeight:b.height.toFixed(1),old30:a.at30?.toFixed(1),new30:b.at30?.toFixed(1),min:b.minInterval?.toFixed(2),oldS:a.skips,newS:b.skips})));
console.table(c.map(({stone,a,b})=>({stone,old:a.distance.toFixed(0),new:b.distance.toFixed(0),first:b.first?.toFixed(0),skips:b.skips,status:b.status})));
// Independent checks beyond the full-charge level progression grid.
let extra=0;
for(const stone of ids)for(const mode of ['course','endless']) {
 const cfg={stone,mode,auto:'perfect',charge:75,growth:false};
 const t=compare(h,cfg,50,'classic'),u=compare(h,cfg,50,'boost');
 for(const k of ['distance','initial','top','height','first','seconds','skips','perfect','status'])assert.deepEqual(t[k],u[k],JSON.stringify({cfg,k,t,u}));
 extra+=2;
 for(const charge of [25,50,75])for(const counts of [{force:16,carry:0,spin:0},{force:0,carry:16,spin:0},{force:0,carry:0,spin:16}]){
  const r=compare(h,{stone,mode,auto:'perfect',charge,growth:true},17,'boost',25,counts);
  assert(Number.isFinite(r.distance)&&Number.isFinite(r.top)&&r.seconds<=90.1);
  assert(r.perfect>=99||r.skips===0,JSON.stringify({stone,mode,charge,counts,r}));
  extra++;
 }
}
console.log('PASS',extra,'extra cases: skill-only equal between profiles; low charges and single-ability allocations');
