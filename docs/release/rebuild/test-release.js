'use strict';
const vm=require('vm'),fs=require('fs'),assert=require('assert').strict;
const p='../mizukiri-debug/debug/';
const script=fs.readFileSync('v035/index.html','utf8').split('<script>').pop().split('</script>')[0];
const root=fs.readFileSync('index.html','utf8');
assert.equal(root.replace('<base href="./v035/">',''),fs.readFileSync('v035/index.html','utf8'));
function once(s,a,b){assert.equal(s.split(a).length,2,a);return s.replace(a,b)}
// Simulation instrumentation only: never injected in the published index.
let t=once(script,"function launch(){if(mode!=='charging')return;const heldMs=performance.now()-chargeStart;","function launch(debugHeldMs=null){if(mode!=='charging')return;const heldMs=debugHeldMs??(performance.now()-chargeStart);");
t=once(t,'function reset(){traitState=','function reset(){debugAutoReset();traitState=');
t=once(t,'function step(dt){clock+=dt;','function step(dt){debugAutoStep();clock+=dt;');
t=once(t,'function frame(t){',fs.readFileSync(p+'auto.js','utf8')+'\nfunction frame(t){');
const pre=fs.readFileSync(p+'worker-pre.js','utf8'),post=fs.readFileSync(p+'worker-post.js','utf8').replace('debugProfile=profile;','').replace('collection.boostRecords={records:{},endless:{}};','');
function harness(src,storage={}){const messages=[],c={console,Math,Date,performance:{now:()=>0},self:{postMessage:m=>messages.push(m)},setTimeout:()=>0,clearTimeout:()=>{},navigator:{},URL,Blob,__storage:storage};vm.createContext(c);vm.runInContext(pre.replace('mem=new Map()','mem=new Map(Object.entries(__storage))')+'\n'+src,c,{timeout:10000});return {c,run:s=>vm.runInContext(s,c,{timeout:30000}),messages}}
const h=harness(t+'\n'+post);
const data=JSON.parse(fs.readFileSync('../mizukiri-debug/docs/boost-metrics.json','utf8'));
let n=0;
for(const row of data){
 const cfg={stone:row.stone,mode:row.mode,auto:row.auto,charge:100,growth:true};
 const live=JSON.parse(h.run('JSON.stringify(compareOne('+JSON.stringify(cfg)+',\'test\','+row.lv+','+row.lv+',allocateCounts({},Math.min(48,'+row.lv+'-1)),\'boost\'))'));
 for(const k of ['distance','initial','top','height','first','seconds','skips','perfect','status','minInterval','at30'])assert.deepEqual(live[k],row.b[k],JSON.stringify({cfg,lv:row.lv,k,live,expected:row.b}));
 n++;
}
console.log('PASS',n,'release simulations exactly equal accepted debug boost metrics');
const base=fs.readFileSync('../mizukiri-v035/v035/index.html','utf8').split('<script>').pop().split('</script>')[0];
const previous=harness(base);
previous.run("growth.player.level=4;growth.player.force=1;growth.player.carry=1;growth.player.spin=1;growth.player.xp=7;growth.stones.river={level:10,xp:12};growth.records.river={best:150,attempts:5,cleared:true};growth.endless.river={best:4321,attempts:2};collection.records.flat={best:150,attempts:1,cleared:true};collection.trophies.world=true;awardTrophies();saveCollection()");
const raw=previous.run("mem.get('skip-v035-collection-v011')");
const storage={'skip-v035-collection-v011':raw,'skip-v035-initialized':'1','skip-debug-v035-collection-v011':'DEBUG','skip-collection-v011':'ROOTLEGACY','skip-v025-collection-v011':'OLD','skip-v035-audio':'off'};
const released=harness(script,storage);
assert.equal(released.run("JSON.stringify(collection)"),raw);
assert.equal(released.run("mem.get('skip-v035-collection-v011')"),raw);
assert.equal(released.run("sound"),false);
assert.equal(released.run("parseBackup(JSON.stringify(createBackup())).collection.growth.endless.river.best"),4321);
released.run("growth.player.xp=8;saveCollection()");
for(const k of ['skip-debug-v035-collection-v011','skip-collection-v011','skip-v025-collection-v011'])assert.equal(released.run('mem.get('+JSON.stringify(k)+')'),storage[k]);
const rootLegacy=harness(script,{'skip-collection-v011':raw,'skip-audio':'off'});
assert.equal(rootLegacy.run('growth.player.level'),4);
assert.equal(rootLegacy.run('growth.endless.river.best'),4321);
assert.equal(rootLegacy.run("mem.get('skip-collection-v011')"),raw);
assert.equal(rootLegacy.run("mem.get('skip-v035-initialized')"),'1');
console.log('PASS normal save unchanged on load, old backup, original URL legacy data migration and debug/old save isolation');
assert(!script.includes('debugAuto')&&!script.includes('skip-debug-'));
console.log('PASS root is identical release with asset base; no development controls or auto input');
