'use strict';
// No browser DOM, animation, real audio, or storage is reachable in this worker.
// Minimal presentation stubs permit the same 0.35 game script to execute.
const noop=()=>{},nodes=new Map(),mem=new Map();
const fakeCtx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),measureText:()=>({width:70})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const elem=id=>{
 if(nodes.has(id))return nodes.get(id);
 const s=new Set(),el={id,style:{setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]||''}},classList:{add(...xs){xs.forEach(x=>s.add(x))},remove(...xs){xs.forEach(x=>s.delete(x))},toggle(k,v){if(v===undefined)v=!s.has(k);v?s.add(k):s.delete(k);return v},contains:k=>s.has(k)},textContent:'',innerHTML:'',disabled:false,width:1,height:1,offsetWidth:120,offsetHeight:30,getContext:()=>fakeCtx,toDataURL:()=>'',getBoundingClientRect:()=>({width:393,height:852,left:0,top:0}),setAttribute:noop,addEventListener:noop,removeEventListener:noop,appendChild:noop,remove:noop,click:noop,setPointerCapture:noop,releasePointerCapture:noop,closest:()=>null,paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},currentTime:0};
 nodes.set(id,el);return el;
};
const window={matchMedia:()=>({matches:false}),addEventListener:noop};
const document={getElementById:elem,querySelector:()=>elem('main'),createElement:elem,body:elem('body'),hidden:false,addEventListener:noop};
const localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0}};
const ResizeObserver=class{observe(){}};
const devicePixelRatio=1,requestAnimationFrame=noop;


'use strict';
// Isolated debug build: no migration from normal saves.

const $=id=>document.getElementById(id), c=$('scene'),ctx=c.getContext('2d'),stage=$('stage'),btn=$('action'),ov=$('overlay'),feedback=$('feedback');
let W=360,H=400,dpr=1,mode='ready',clock=0,time=0,charge=0,chargeStart=0,stone={x:0,y:1.2,vx:0,vy:0},camera=0,skips=0,best=0,buffer=-99,impact=-99,flash=0,particles=[],ripples=[],trail=[],sound=true,audio,prev=0,acc=0,shown=0,holdId=null;
const FLIGHT_RATE=.62,MIN_HOP=.48*FLIGHT_RATE;
const FIXED_DT=1/120,FIRST_FLIGHT_EXTRA=.25;
let openingStretchSteps=0;
function firstFlightRate(){
 if(mode!=='flying'||skips!==0||openingStretchSteps<=0)return FLIGHT_RATE;
 const index=Math.round(flightAge/FIXED_DT);
 if(index>=openingStretchSteps)return FLIGHT_RATE;
 // Smoothly compensate the wall clock, never the distance, wave phase or physical velocity.
 const weight=1-Math.cos(2*Math.PI*(index+.5)/openingStretchSteps);
 return FIXED_DT/(FIXED_DT/FLIGHT_RATE+FIRST_FLIGHT_EXTRA*weight/openingStretchSteps);
}
function advanceFrame(elapsed){
 // The original integrator is used without alteration once the opening stretch is finished.
 let remaining=elapsed;
 while(mode==='flying'&&skips===0&&Math.round(flightAge/FIXED_DT)<openingStretchSteps&&remaining>0){
  const rate=firstFlightRate(),needed=Math.max(0,(FIXED_DT-acc)/rate);
  if(remaining<needed){acc+=remaining*rate;return}
  remaining-=needed;acc=0;step(FIXED_DT);
 }
 acc+=remaining*(mode==='flying'?FLIGHT_RATE:1);
 while(acc>=FIXED_DT){step(FIXED_DT);acc-=FIXED_DT}
}
let zoom=1,launchZoomDuration=.23,releasedCharge=0,releasedPose=0,attempted=false,chain=0,goal=50,goalFlash=0,grade='',pending=null,comboFlash=0,topSpeed=0,perfectCount=0,settledCount=0,maxChain=0;
try{sound=localStorage.getItem('skip-debug-v035-audio')!=='off'}catch(e){}
const BANK=150,DRAG=.019;
const STONES=[{"id":"river","name":"標準石","initial":1,"hop":1,"irregular":0,"cap":45,"drag":1,"desc":"癖の少ない基準の石。","color":"#a8a9a0","points":[[-15,0],[-11,-5],[3,-6],[14,-3],[16,1],[8,6],[-9,5]],"ideal":167.3,"accel":1.05,"miss":0.7,"rhythm":"wave","viewHeight":2.2},{"id":"flat","name":"平石","initial":0.94,"hop":0.52,"irregular":0,"cap":41,"drag":0.6099,"desc":"水面をかすめる超低空跳躍。短い間隔で何度もタップ。","color":"#858f97","points":[[-17,0],[-12,-3],[12,-3],[18,0],[12,3],[-13,4]],"ideal":176,"accel":1.035,"miss":0.7,"rhythm":"wave","viewHeight":2.2},{"id":"triangle","name":"三角石","initial":1.02,"hop":1.02,"irregular":0.48,"cap":45,"drag":1.5005,"desc":"跳ぶたびに高さが大きく変わる、不規則な石。","color":"#b8946e","points":[[-15,5],[-3,-10],[5,-12],[16,5],[10,7],[-9,7]],"ideal":166,"accel":1.06,"miss":0.66,"rhythm":"wave","viewHeight":2.2},{"id":"obsidian","name":"黒曜石","initial":1.4,"hop":0.74,"irregular":0.06,"cap":52,"drag":9.1926,"desc":"初速が非常に速い高速石。MISSで大幅に減速。","color":"#3c4256","points":[[-15,3],[-11,-7],[1,-10],[14,-5],[16,3],[4,8],[-9,6]],"ideal":163,"accel":1.07,"miss":0.48,"rhythm":"wave","viewHeight":2.2},{"id":"pumice","name":"軽石","initial":0.73,"hop":1.95,"irregular":0.03,"cap":29,"drag":0.0858,"desc":"ふわっと高く長く跳ぶ。初速と最高速度が低い。","color":"#c8bba6","points":[[-13,1],[-14,-4],[-6,-9],[5,-10],[13,-6],[16,2],[9,9],[-5,8]],"ideal":180,"accel":1.055,"miss":0.7,"rhythm":"wave","viewHeight":2.8000000000000003},{"id":"round","name":"丸石","initial":0.88,"hop":1.55,"irregular":0,"cap":36,"drag":0.18,"desc":"大きく滑らかな放物線。タップ間隔が長く安定。","color":"#9da58d","points":[[-14,0],[-10,-9],[0,-12],[11,-8],[14,0],[9,9],[-3,11],[-13,6]],"ideal":181,"accel":1.03,"miss":0.76,"rhythm":"wave","viewHeight":2.2},{"id":"heavy","name":"重石","initial":1.25,"hop":0.62,"irregular":0.02,"cap":39,"drag":1.4694,"desc":"重量感のある低空軌道。加速は弱いがMISSに強い。","color":"#71787e","points":[[-16,1],[-12,-7],[3,-8],[15,-4],[17,4],[7,8],[-12,7]],"ideal":175,"accel":1.015,"miss":0.88,"rhythm":"wave","viewHeight":2.2},{"id":"shell","name":"貝殻石","initial":0.92,"hop":1.05,"irregular":0.38,"cap":42,"drag":0.6044,"desc":"大・小・中の3拍子で跳ねる。独特なリズム。","color":"#d7bdaa","points":[[-15,2],[-12,-7],[-2,-10],[9,-7],[16,1],[9,8],[-3,10],[-11,6]],"ideal":169,"accel":1.05,"miss":0.67,"rhythm":"triple","viewHeight":2.2},{"id":"jade","name":"翡翠石","initial":1.19,"hop":1.4,"irregular":0,"cap":39,"drag":1.0174,"desc":"速い初速と大きな弧。少ない入力で長距離を進む。","color":"#6ba791","points":[[-15,0],[-8,-7],[7,-8],[16,-1],[10,6],[-5,8]],"ideal":176,"accel":1.025,"miss":0.72,"rhythm":"wave","viewHeight":2.2},{"id":"shard","name":"欠片石","initial":0.91,"hop":1.08,"irregular":0.55,"cap":53,"drag":2.184,"desc":"跳躍が荒い一発逆転型。PERFECTの加速が大きく、MISSに極端に弱い。","color":"#b1a4b7","points":[[-16,5],[-4,-9],[4,-5],[12,-10],[16,2],[7,7],[-9,9]],"ideal":161,"accel":1.13,"miss":0.44,"rhythm":"wave","viewHeight":2.3000000000000003},{"id":"white","name":"白石","initial":0.74,"hop":0.87,"irregular":0,"cap":38,"drag":0.5955,"desc":"初速は遅いが成功でぐんぐん加速。後半戦に強い。","color":"#e3e3c9","points":[[-14,-1],[-8,-7],[6,-8],[14,-3],[15,2],[5,7],[-10,5]],"ideal":173.9,"accel":1.09,"miss":0.71,"rhythm":"wave","viewHeight":2.2},{"id":"ripple","name":"縞石","initial":1.03,"hop":1.02,"irregular":0.44,"cap":45,"drag":1.0564,"desc":"高い跳躍と低い跳躍を交互に繰り返す。","color":"#a58b7d","points":[[-16,1],[-9,-6],[4,-8],[16,-2],[17,3],[4,7],[-11,6]],"ideal":167,"accel":1.045,"miss":0.69,"rhythm":"alternate","viewHeight":2.2}];
const byId=id=>STONES.find(s=>s.id===id)||STONES[0];
let selected=STONES[0],flightAge=0,landingAge=0,landingStart=0,clearTime=0,lastResult=null,shoreChoices=[],collectionReturn='shore',collectionPage=0,detailId=null,runMode='course',sinkingAge=0,sinkingStart=0,trophyReturn='shore',trophyPage=0;
// Ver.0.35 progression is additive; the old storage key and unmodified
// records are retained. Upgraded runs get their own score tables.
let growthEnabled=true;try{growthEnabled=localStorage.getItem('skip-debug-v035-growth-enabled')!=='off'}catch(e){}
let runBonuses={force:0,carry:0,spin:0};
let comboPulse=0,milestonePulse=0,displayMilestone=0,rainbowPower=0,rainbowPhase=0,impactEffects=[],edgePulse=0;const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
// Debug-only switch; old code paths are identical when the profile is classic.
// The stone's own growth and all special traits remain in the base engine.
let debugProfile='boost';
const DEBUG_GROWTH_PROFILES={
 classic:{label:'従来 0.35',force:.40,carry:.55,spin:.50,endlessCap:0,courseCap:0},
 boost:{label:'大幅強化',force:.80,carry:1.20,spin:1.00,endlessCap:.35,courseCap:0,course:{force:.60,carry:.65,spin:.65}}
};
const debugProfileConfig=(p=debugProfile,kind=runMode)=>{const c=DEBUG_GROWTH_PROFILES[p]||DEBUG_GROWTH_PROFILES.classic;return kind==='course'&&c.course?{...c,...c.course}:c};
const debugBoostFraction=(force,kind)=>Math.max(0,Math.min(1,force/debugProfileConfig('boost',kind).force));
function debugCapMultiplier(force,kind=runMode,profile=debugProfile){
 if(profile!=='boost')return 1;
 return 1+debugBoostFraction(force,kind)*debugProfileConfig(profile,kind)[kind==='endless'?'endlessCap':'courseCap'];
}
function debugPlayerStone(st,force,kind=runMode,profile=debugProfile){
 const multiplier=debugCapMultiplier(force,kind,profile);
 return multiplier===1?st:{...st,cap:st.cap*multiplier};
}

const GROWTH_ABILITIES=[
 {id:'force',name:'腕力',effect:'投擲時の初速',get cap(){return debugProfileConfig().force}},
 {id:'carry',name:'投擲フォーム',effect:'最初の飛距離',get cap(){return debugProfileConfig().carry}},
 {id:'spin',name:'回転力',effect:'着水後の跳躍高度',get cap(){return debugProfileConfig().spin}}
];
const STONE_GROWTH={
 river:{label:'バランス型：最高速・時間抵抗',cap:.14,drag:.25},
 flat:{label:'低空型：時間抵抗・PERFECT加速',drag:.32,accel:.018},
 triangle:{label:'変則型：反発力・PERFECT加速',hop:.25,accel:.027},
 obsidian:{label:'高速型：初速・最高速度',initial:.28,cap:.26},
 pumice:{label:'滞空型：反発力',hop:.38},
 round:{label:'放物線型：反発力・時間抵抗',hop:.30,drag:.22},
 heavy:{label:'重量型：MISS耐性・時間抵抗',miss:.085,drag:.24},
 shell:{label:'三拍子型：反発力・PERFECT加速',hop:.26,accel:.032},
 jade:{label:'高速跳躍型：初速・反発力',initial:.20,hop:.22},
 shard:{label:'爆発型：PERFECT加速・最高速度',accel:.065,cap:.16},
 white:{label:'後半加速型：PERFECT加速・最高速度',accel:.055,cap:.14},
 ripple:{label:'交互跳躍型：反発力・時間抵抗',hop:.22,drag:.20}
};
const ENDLESS_TRAITS={
 river:{name:'安定',desc:'GOODの減速が半分（−1.5%）。'},
 flat:{name:'滑走',desc:'PERFECT後、次の着水まで自然減速なし。低空で高速を維持。'},
 triangle:{name:'高跳躍',desc:'不規則な高い跳躍でPERFECTを出すと追加加速（+4%）。'},
 obsidian:{name:'暴走',desc:'高速（約20.5m/s以上）でのGOODは大減速（−15%）。時間抵抗も大きい。'},
 pumice:{name:'浮力',desc:'大きく跳ねるが、GOOD後は次の跳躍が低くなる（反発速度−28%）。'},
 round:{name:'寛容',desc:'PERFECT判定が広い（着水前後0.11秒）。'},
 heavy:{name:'耐久',desc:'1投につきMISSを1回だけ耐える。減速し、コンボは途切れる。'},
 shell:{name:'三拍子',desc:'大・小・中の3拍を全てPERFECTで追加加速（+7%）。'},
 jade:{name:'回復',desc:'GOOD直後のPERFECTで、そのGOODによる速度低下を取り戻す。'},
 shard:{name:'爆発',desc:'PERFECT判定は着水前後0.06秒。その代わり追加加速（+3.5%）。'},
 white:{name:'晩成',desc:'10・20・30コンボで加速基準速度を段階解放。最終基準は約1.39倍。'},
 ripple:{name:'交互',desc:'低い跳躍のPERFECT判定が広がる（着水前後0.11秒）。'}
};
const newTraitState=()=>({slide:false,shield:1,shellPerfect:0,jadeDebt:0,hopHigh:false,hopLow:false,notice:'',noticeUntil:-1});
let traitState=newTraitState();
function endlessStats(st){
 if(st.id==='flat')return {...st,cap:st.cap*54/41};
 if(st.id==='obsidian')return {...st,cap:st.cap*50/52};
 if(st.id==='pumice')return {...st,hop:st.hop*.84};
 return st;
}
// The 150m time-drag curve is much steeper than endless should be. Compress it
// into a gentle natural-resistance multiplier, then apply the existing stone growth reduction.
function endlessResistance(st){
 const base=byId(st.id).drag;
 return Math.max(.28,Math.min(2.7,Math.pow(base,.38)*st.drag/base));
}
// In ENDLESS, the old hard cap is now the stone's acceleration reference.
// 85 simulation m/s = 52.7 display m/s. A relative safety ceiling also preserves stone identity.
const ENDLESS_SAFETY_SPEED=85,ENDLESS_SOFT_START=.75,ENDLESS_SAFETY_RATIO=1.4;
function speedLimit(st=selected,combo=chain){
 if(runMode!=='endless'||st.id!=='white')return st.cap;
 return st.cap*(1+(5/38)*Math.min(3,Math.floor(Math.max(0,combo)/10)));
}
function endlessSafetyLimit(reference,force=runBonuses.force){return Math.min(reference*ENDLESS_SAFETY_RATIO,ENDLESS_SAFETY_SPEED*debugCapMultiplier(force,'endless'))}
function softAccelerationScale(v,reference){
 const start=reference*ENDLESS_SOFT_START,ceiling=endlessSafetyLimit(reference);
 // Cubic smoothstep is continuous with zero slope at both ends. No abrupt loss of acceleration.
 const u=clamp((v-start)/Math.max(.0001,ceiling-start),0,1);
 return 1-u*u*(3-2*u);
}
function traitNotice(text){traitState.notice=text;traitState.noticeUntil=clock+.82*FLIGHT_RATE}
function traitHudText(){
 if(runMode!=='endless'||mode!=='flying')return '';
 if(clock<traitState.noticeUntil)return traitState.notice;
 if(selected.id==='heavy')return '耐久 '+traitState.shield+'/1';
 if(selected.id==='flat')return traitState.slide?'滑走中':'滑走待機';
 if(selected.id==='shell')return '三拍 '+traitState.shellPerfect+'/3';
 if(selected.id==='white')return '速度解放 '+Math.min(3,Math.floor(chain/10))+'/3';
 if(selected.id==='ripple'&&traitState.hopLow)return '低跳躍 · 判定拡大';
 return '';
}
function updateTraitHud(){
 const h=$('traitHud'),label=traitHudText();
 if(h.textContent!==label)h.textContent=label;h.classList.toggle('hidden',!label);
}
const GROWTH_MAX=50,ABILITY_MAX=16;
function xpCurve(total){const w=Array.from({length:49},(_,n)=>.24+1.55*Math.pow(n/48,1.18)),sum=w.reduce((a,b)=>a+b,0);let soFar=0,prev=0;return w.map(x=>{soFar+=x;const next=Math.round(total*soFar/sum),n=next-prev;prev=next;return n})}
const PLAYER_XP=xpCurve(108000),STONE_XP=xpCurve(9000);
function xpNeed(level,player=true){return (player?PLAYER_XP:STONE_XP)[level-1]||0}
function oldXpNeed(level,player=true){const n=level-1;return Math.round((player?95:75)+(player?34:25)*n+4*Math.pow(n,1.42))}
function newGrowth(){return {revision:28,player:{level:1,xp:0,force:0,carry:0,spin:0,pending:[],maxPending:false},stones:{},records:{},endless:{}}}
const validInt=(x,min,max,fallback)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.floor(x))):fallback;
function restoreProgress(src,player,legacy){
 const oldLevel=validInt(src?.level,1,10000,1),level=Math.min(GROWTH_MAX,oldLevel),raw=validInt(src?.xp,0,100000000,0);
 const need=xpNeed(level,player);
 return {level,xp:level===GROWTH_MAX?0:Math.min(need-1,legacy?Math.floor(raw/oldXpNeed(oldLevel,player)*need):raw)};
}
function allocateCounts(raw,n){
 const ids=GROWTH_ABILITIES.map(a=>a.id),weights=ids.map(id=>Math.max(0,Number(raw[id])||0)),sum=weights.reduce((a,b)=>a+b,0),result={force:0,carry:0,spin:0};
 // Preserve the relative direction of old choices; legacy amounts did not retain exact choice counts.
 const targets=weights.map(w=>sum?n*w/sum:n/3);
 for(let i=0;i<n;i++){let best=-1;for(let j=0;j<ids.length;j++)if(result[ids[j]]<ABILITY_MAX&&(best<0||targets[j]-result[ids[j]]>targets[best]-result[ids[best]]))best=j;if(best<0)break;result[ids[best]]++}
 return result;
}
function restoreGrowth(src){
 const g=newGrowth();if(!src||typeof src!=='object')return g;
 const legacy=src.revision!==28,p=src.player||{},q=g.player;
 Object.assign(q,restoreProgress(p,true,legacy));
 const earned=Math.min(48,q.level-1);
 const pendingCount=Array.isArray(p.pending)?Math.min(earned,p.pending.length):0;
 if(legacy){
  const assigned=q.level===GROWTH_MAX?48:earned-pendingCount;
  Object.assign(q,allocateCounts(p,assigned));
 }else{
  for(const a of GROWTH_ABILITIES)q[a.id]=validInt(p[a.id],0,ABILITY_MAX,0);
  const count=GROWTH_ABILITIES.reduce((n,a)=>n+q[a.id],0);
  if(count>earned)Object.assign(q,allocateCounts(q,earned));
  q.maxPending=q.level===GROWTH_MAX&&p.maxPending===true;
 }
 const assigned=GROWTH_ABILITIES.reduce((n,a)=>n+q[a.id],0);
 for(let l=assigned+2;l<=Math.min(49,q.level);l++)q.pending.push({level:l});
 if(q.level===GROWTH_MAX&&q.pending.length)q.maxPending=true;
 for(const st of STONES){
  const r=src.stones?.[st.id];if(r)g.stones[st.id]=restoreProgress(r,false,legacy);
  for(const name of ['records','endless']){const rec=src[name]?.[st.id];if(rec&&Number.isFinite(rec.best))g[name][st.id]=rec}
 }
 return g;
}
function restoreStreak(src){return src&&STONES.some(st=>st.id===src.stone)?{stone:src.stone,count:validInt(src.count,0,3,0)}:{stone:null,count:0}}
let collection={records:{},endless:{},trophies:{},growth:newGrowth(),failStreak:restoreStreak(null),boostRecords:{records:{},endless:{}}};
let trophyRun={hopTaps:0,multiTap:false,earlyMiss:false,firstNoTap:false,hadMiss:false,recovered:false};
try{const saved=JSON.parse(localStorage.getItem('skip-debug-v035-collection-v011')||'null');if(saved){
 for(const st of STONES){const r=saved.records?.[st.id],e=saved.endless?.[st.id];if(r&&Number.isFinite(r.best))collection.records[st.id]=r;if(e&&Number.isFinite(e.best))collection.endless[st.id]=e}
 if(saved.trophies&&typeof saved.trophies==='object')collection.trophies=saved.trophies;
 collection.failStreak=restoreStreak(saved.failStreak);
 // Preserve the old trial snapshot locally before its first conversion.
 if(saved.growth&&saved.growth.revision!==28){try{if(!localStorage.getItem('skip-debug-v035-pre-v028'))localStorage.setItem('skip-debug-v035-pre-v028',JSON.stringify(saved))}catch(e){}}
 collection.growth=restoreGrowth(saved.growth);for(const st of STONES)for(const k of ['records','endless']){const r=saved.boostRecords?.[k]?.[st.id];if(r&&Number.isFinite(r.best))collection.boostRecords[k][st.id]=r}
}}catch(e){}
const growth=collection.growth;
const knownStone=id=>!!(collection.records[id]||collection.endless[id]||growth.records[id]||growth.endless[id]||collection.boostRecords.records[id]||collection.boostRecords.endless[id]);
const stoneCleared=id=>!!(collection.records[id]?.cleared||growth.records[id]?.cleared||collection.boostRecords.records[id]?.cleared);
const usedCount=()=>STONES.filter(st=>knownStone(st.id)).length;
const clearedCount=()=>STONES.filter(st=>stoneCleared(st.id)).length;
const endlessUnlocked=()=>clearedCount()>0;
const unlocked=()=>usedCount()===STONES.length;
const saveCollection=()=>{try{localStorage.setItem('skip-debug-v035-collection-v011',JSON.stringify(collection))}catch(e){}};
const modeRecords=(m=runMode,enhanced=growthEnabled,profile=debugProfile)=>enhanced?(profile==='boost'?collection.boostRecords:growth)[m==='endless'?'endless':'records']:collection[m==='endless'?'endless':'records'];
const allModeRecords=m=>[...Object.values(modeRecords(m,false)),...Object.values(modeRecords(m,true,'classic')),...Object.values(modeRecords(m,true,'boost'))];
const maxStat=(records,key)=>Math.max(0,...Object.values(records).map(r=>r[key]||0));
const endlessBest=()=>maxStat(allModeRecords('endless'),'best');
const anyBest=()=>Math.max(maxStat(allModeRecords('course'),'best'),endlessBest());
const activeRecord=id=>modeRecords()[id];
function stoneProgress(id){return growth.stones[id]||{level:1,xp:0}}
function playerMax(p=growth.player){return p.level===GROWTH_MAX&&p.pending.length===0}
function bonusFor(count,cap,max=playerMax()){return max?cap:cap*.8*Math.min(ABILITY_MAX,Math.max(0,count))/ABILITY_MAX}
function playerBonuses(){return Object.fromEntries(GROWTH_ABILITIES.map(a=>[a.id,bonusFor(growth.player[a.id],a.cap)]))}
const bonusText=n=>'+'+(n*100).toFixed(1)+'%';
function levelText(state){return 'Lv.'+state.level+(state.level===GROWTH_MAX&&!state.pending?.length?' MAX':'')}
function availableAbilities(p=growth.player){return GROWTH_ABILITIES.filter(a=>p[a.id]<ABILITY_MAX)}
function giveExperience(distance,perfect,cleared,id,seconds,rate){
 // Actual flight time sets the pace. 50% PERFECT = nominal 3h player / 15min stone.
 const earned=Math.max(0,Math.round(Math.max(0,Number(seconds)||0)*10*(.85+.30*Math.min(100,Math.max(0,rate||0))/100)));
 const pstate=growth.player,sstate=growth.stones[id]||{level:1,xp:0},p0=pstate.level,s0=sstate.level;
 function grant(st,player){
  let remaining=earned,used=0;
  while(remaining>0&&st.level<GROWTH_MAX){
   const add=Math.min(remaining,xpNeed(st.level,player)-st.xp);st.xp+=add;used+=add;remaining-=add;
   if(st.xp>=xpNeed(st.level,player)){st.xp=0;st.level++;if(player){if(st.level<GROWTH_MAX)st.pending.push({level:st.level});else st.maxPending=true}}
  }
  if(st.level===GROWTH_MAX)st.xp=0;
  return used;
 }
 const xp=grant(pstate,true),sxp=grant(sstate,false);
 growth.stones[id]=sstate;return {player:xp,stone:sxp,playerLevels:pstate.level-p0,stoneLevels:sstate.level-s0,playerLevel:pstate.level,stoneLevel:sstate.level,playerMax:p0<50&&pstate.level===50,stoneMax:s0<50&&sstate.level===50};
}
function stoneStats(st,enhanced=true){
 if(!enhanced)return st;
 const l=stoneProgress(st.id).level,g=(1-Math.exp(-(l-1)/18))/(1-Math.exp(-49/18)),spec=STONE_GROWTH[st.id];
 if(!g||!spec)return st;
 const x={...st};for(const key of ['initial','cap','hop'])if(spec[key])x[key]*=1+spec[key]*g;
 if(spec.drag)x.drag*=1-spec.drag*g;if(spec.accel)x.accel+=spec.accel*g;if(spec.miss)x.miss=Math.min(.98,x.miss+spec.miss*g);
 x.viewHeight*=1+Math.max(0,x.hop/st.hop-1)*1.55;return x;
}
function prepareStone(st){
 runBonuses=growthEnabled?playerBonuses():{force:0,carry:0,spin:0};
 const base=stoneStats(byId(st.id),growthEnabled),x=debugPlayerStone(runMode==='endless'?endlessStats(base):base,runBonuses.force);
 selected=(runBonuses.spin||runBonuses.carry)?{...x,viewHeight:x.viewHeight*(1+.75*runBonuses.spin+.65*runBonuses.carry)}:x;
}
const TROPHIES=[
 ['world','世界記録突破','121.8mに到達',()=>anyBest()>=121.8],
 ['clear','対岸への第一歩','対岸に初めて到達',endlessUnlocked],
 ['perfect','完璧主義','対岸モードを全PERFECTでクリア',()=>allModeRecords('course').some(r=>r.cleared&&r.bestPerfect===100)],
 ['collector','石マニア','12種類すべての石を使用',unlocked],
 ['master','水切り職人','全12種類の石で対岸に到達',()=>clearedCount()===STONES.length],
 ['e300','まだまだ先へ','エンドレス300mに到達',()=>endlessBest()>=300],
 ['e500','荒波を越えて','エンドレス500mに到達',()=>endlessBest()>=500],
 ['e1000','千里の一歩','エンドレス1000mに到達',()=>endlessBest()>=1000],
 ['e2500','水平線の向こう','エンドレス2500mに到達',()=>endlessBest()>=2500,true],
 ['c50','無心','エンドレス50連続成功',()=>maxStat(allModeRecords('endless'),'maxChain')>=50,true],
 ['e10000','水切りの神','エンドレス10000mに到達',()=>endlessBest()>=10000,true],
 ['firstPerfect','はじめての閃き','初めてPERFECTを出す',r=>!!r?.perfectCount||[...allModeRecords('course'),...allModeRecords('endless')].some(x=>x.bestPerfect>0)],
 ['c5','いいリズム','5コンボ達成',r=>runChain(r)>=5],
 ['d50','はじめの50m','50mに到達',()=>anyBest()>=50],
 ['d100','もうひと跳び','100mに到達',()=>anyBest()>=100],
 ['rainbow','虹の向こうへ','初めて虹色速度に到達',r=>!!r&&r.topSpeed>=40],
 ['p10','はじまりの一歩','プレイヤーLv.10',()=>growth.player.level>=10],
 ['p50','限界突破','プレイヤーLv.50',()=>growth.player.level>=50],
 ['s50','相棒','いずれかの石がLv.50',()=>STONES.some(st=>stoneProgress(st.id).level>=50)],
 ['allS50','石の極み','全12種類の石がLv.50',()=>STONES.every(st=>stoneProgress(st.id).level>=50)],
 ['trialClear','己の力','腕試しで対岸到達',()=>Object.values(collection.records).some(r=>r.cleared)],
 ['trialPerfect','天賦の才','腕試しで全PERFECTクリア',()=>Object.values(collection.records).some(r=>r.cleared&&r.bestPerfect===100)],
 ['allTrial','真の水切り職人','腕試しで全種類クリア',()=>STONES.every(st=>collection.records[st.id]?.cleared)],
 ['e1500','地平線の彼方','エンドレス1500mに到達',()=>endlessBest()>=1500],
 ['e5000','終わらぬ旅','エンドレス5000mに到達',()=>endlessBest()>=5000],
 ['c100','ゾーン','100コンボ達成',r=>runChain(r)>=100],
 ['c200','無双','200コンボ達成',r=>runChain(r)>=200],
 ['nearMiss','あと一歩だったのに','対岸モードで149m台で失敗',r=>!!(r&&r.runMode==='course'&&!r.cleared&&r.shown>=149&&r.shown<150)||allModeRecords('course').some(x=>!x.cleared&&x.best>=149&&x.best<150),true],
 ['stoneLove','石への愛','同じ石を50回使用',()=>STONES.some(st=>['course','endless'].reduce((n,m)=>n+[[true,'classic'],[true,'boost'],[false,'classic']].reduce((v,[e,p])=>v+(modeRecords(m,e,p)[st.id]?.attempts||0),0),0)>=50)],
 ['rush','せっかち','チャージ10%以下で投げる',r=>!!r&&r.charge<=.10,true],
 ['watch','見てるだけ','最初の着水判定で無操作',r=>!!r?.firstNoTap,true],
 ['early','気が早い','早すぎるタップでMISS',r=>!!r?.earlyMiss,true],
 ['spam','気合いで解決','一度の跳躍中に3回以上タップ',r=>!!r?.multiTap,true],
 ['blame','石のせいにするな','同じ石で対岸クリアに3回連続失敗',()=>collection.failStreak.count>=3,true],
 ['recover','往生際が悪い','MISS後に再びPERFECTを出す',r=>!!r?.recovered,true]
];
function runChain(r){return Math.max(r?.maxChain||0,maxStat(allModeRecords('course'),'maxChain'),maxStat(allModeRecords('endless'),'maxChain'))}
const TROPHY_GROUPS=[
 ['all','全て',null],['begin','はじめて',['firstPerfect','c5','d50','d100','rainbow','world','clear','collector']],['growth','育成',['p10','p50','s50','allS50','stoneLove']],['trial','腕試し',['trialClear','trialPerfect','allTrial','master','perfect']],['result','記録',['e300','e500','e1000','e1500','e5000','c100','c200']],['secret','隠し',null]
];
let trophyGroup='all';
function filteredTrophies(){const g=TROPHY_GROUPS.find(x=>x[0]===trophyGroup)||TROPHY_GROUPS[0];return g[0]==='all'?TROPHIES:g[0]==='secret'?TROPHIES.filter(t=>t[4]):TROPHIES.filter(t=>g[2].includes(t[0]))}
const trophyCount=()=>TROPHIES.filter(([id])=>collection.trophies[id]).length;
function awardTrophies(run=null){const awards=[];for(const [id,name,,test] of TROPHIES){if(!collection.trophies[id]&&test(run)){collection.trophies[id]=true;awards.push(name)}}return awards}
function updateOpeningHint(){
 const h=$('openingHint');h.classList.toggle('hidden',mode!=='ready'&&mode!=='charging');
 h.textContent=mode==='charging'?'円が満ちたら離す':'長押しして投げる';
}
function updateRunHud(){
 const distance=shown.toFixed(1),chainText=String(chain),speed=(stone.vx*FLIGHT_RATE).toFixed(1)+' m/s';
 for(const [id,value] of [['distance',distance],['chainHud',chainText],['speedHud',speed]]){const el=$(id);if(el.textContent!==value)el.textContent=value;}
 const lastGate=goal<=150?0:goal===300?150:goal===500?300:goal===1000?500:goal-500;
 const progress=runMode==='course'?Math.min(100,shown/BANK*100):clamp((shown-lastGate)/Math.max(1,goal-lastGate)*100,0,100),label=runMode==='course'?'対岸 150 m':'目標 '+goal.toLocaleString('ja-JP')+' m';
 if($('routeLabel').textContent!==label)$('routeLabel').textContent=label;
 const v=progress.toFixed(1)+'%';if($('routeMeter').style.getPropertyValue('--progress')!==v)$('routeMeter').style.setProperty('--progress',v);
}
function syncHeader(){stage.classList.toggle('in-flight',['flying','landing','sinking'].includes(mode));stage.classList.toggle('detail-mode',['player','stoneInfo','collection','trophies','data','upgrade'].includes(mode));updateOpeningHint();updateRunHud();updateTraitHud();stage.classList.toggle('lobby-mode',mode==='shore');stage.classList.toggle('cinematic-charge',mode==='charging'||mode==='ready');best=activeRecord(selected.id)?.best||0;$('bestKind').textContent=growthEnabled?(debugProfile==='boost'?'強化案BEST':'従来BEST'):'腕試しBEST';$('best').textContent=best.toFixed(1);$('collection').classList.toggle('hidden',usedCount()===0);$('collection').disabled=['charging','flying','landing','sinking','upgrade','data','player','stoneInfo'].includes(mode);$('dataSettings').disabled=!['ready','shore','over','player','stoneInfo'].includes(mode);$('collection').textContent='図鑑 '+usedCount()+'/'+STONES.length;$('stoneName').textContent=selected.name+' · Lv.'+stoneProgress(selected.id).level+(endlessUnlocked()?' · '+(runMode==='endless'?'ENDLESS':'150m'):'');$('stoneName').classList.toggle('hidden',usedCount()===0)}
function dragVelocity(v,age,dt,st=selected){
 if(runMode==='endless'){
  if(st.id==='flat'&&traitState.slide)return v;
  return Math.max(0,v*Math.pow(.985,dt*endlessResistance(st)));
 }
 return Math.max(0,v*Math.pow(.985,dt)-DRAG*st.drag*age*age*age*age*dt);
}
// Original mineral textures, generated once at high resolution and shared by
// every view. Material appearance never changes stone physics or hit geometry.
const ROCK_LOOK={
 river:{colors:['#e2dfd1','#aaa99d','#7a8179','#414c4e'],grain:['#d5d1bf','#5f6660','#a2947d'],round:.72},
 flat:{colors:['#c2cdd0','#85979d','#52616a','#28353e'],grain:['#d2dadd','#334c59','#9eb3b9'],round:.46,layer:true},
 triangle:{colors:['#e2c49e','#b78b60','#855d3e','#4e4237'],grain:['#d3ba91','#80533b','#ab7955'],round:.15,layer:true},
 obsidian:{colors:['#8794a8','#353e50','#202936','#0d121b'],grain:['#b3bfd4','#0b121e','#526477'],round:.12,facet:true,polish:true},
 pumice:{colors:['#e7d5bc','#c7b197','#9f876b','#6e584b'],grain:['#e4d2b2','#826a57','#bd947c'],round:.72,pores:true},
 round:{colors:['#d0d4b6','#9caf89','#687e61','#3f5449'],grain:['#d7d8bd','#627954','#8e9072'],round:.94,polish:true},
 heavy:{colors:['#9aa3ac','#5d6971','#38464f','#26333c'],grain:['#bbc1c1','#18262f','#7f887e'],round:.48,granite:true},
 shell:{colors:['#f4dfc5','#d5ab90','#a77762','#735048'],grain:['#f9dfce','#a6796a','#d4b59b'],round:.65,shell:true},
 jade:{colors:['#c1e3ad','#6cb393','#35856f','#234f44'],grain:['#b8e3b1','#186b58','#85c7ad'],round:.60,polish:true,vein:true},
 shard:{colors:['#dce0f5','#a49abf','#6b668d','#3e3c62'],grain:['#ddd0ed','#67617e','#a3acc4'],round:.05,facet:true},
 white:{colors:['#fffdf0','#dedfcc','#a8b2b0','#697d80'],grain:['#fffef4','#b3c0b8','#e7dfbd'],round:.75,vein:true,polish:true},
 ripple:{colors:['#dec3ad','#ab8c7b','#785d57','#493e3d'],grain:['#d5b498','#5b4544','#ad7868'],round:.60,banded:true}
};
const rockArtCache=new Map();
function stoneOutline(c,pts,rounding=.5){
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];c.beginPath();
 for(let i=0;i<pts.length;i++){const a=pts[(i+pts.length-1)%pts.length],b=pts[i],d=pts[(i+1)%pts.length],t=rounding*.42,aa=mix(b,a,t),dd=mix(b,d,t);
  if(i===0)c.moveTo(aa[0],aa[1]);else c.lineTo(aa[0],aa[1]);c.quadraticCurveTo(b[0],b[1],dd[0],dd[1]);}c.closePath()
}
function stoneAsset(st){
 if(rockArtCache.has(st.id))return rockArtCache.get(st.id);
 const art=document.createElement('canvas');art.width=264;art.height=192;const c=art.getContext('2d');c.translate(132,96);c.scale(6,6);
 const look=ROCK_LOOK[st.id],pts=st.points;let seed=2166136261;for(const ch of st.id)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const fill=(color,x,y,rx,ry,rot=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fill()};
 const {colors,grain}=look;
 c.save();stoneOutline(c,pts,look.round);const body=c.createRadialGradient(-7,-7,.6,0,3,23);colors.forEach((v,i)=>body.addColorStop([0,.35,.7,1][i],v));c.fillStyle=body;c.fill();c.clip();
 // Low-contrast mottling at different spatial scales provides a mineral body.
 for(let i=0;i<100;i++){const x=rand()*42-21,y=rand()*30-15,rx=.7+rand()*4.5,ry=.5+rand()*2.6;c.globalAlpha=.035+rand()*.11;fill(grain[i%3],x,y,rx,ry,rand()*6.28)}
 c.globalAlpha=1;
 if(look.layer||look.banded){const count=look.banded?13:10;for(let i=0;i<count;i++){const y=-12+i*(24/count);c.beginPath();c.moveTo(-22,y+Math.sin(i)*1.5);c.bezierCurveTo(-8,y-3+Math.sin(i*1.4),6,y+3,22,y-1+Math.sin(i*.9)*2);c.strokeStyle=grain[i%3];c.globalAlpha=look.banded?.59:.38;c.lineWidth=look.banded?(i%3===0?2.1:.8):.38+rand()*.62;c.stroke()}}
 if(look.vein){for(let i=0;i<7;i++){const y=-9+i*3.4;c.beginPath();c.moveTo(-21,y);c.bezierCurveTo(-12,y+4*Math.sin(i*1.2),-7,y-5,0,y+.5);c.bezierCurveTo(8,y+3,11,y-3,21,y+1);c.strokeStyle=grain[i%3];c.lineWidth=.5+rand()*1.3;c.globalAlpha=.19+rand()*.14;c.stroke()}}
 if(look.facet){const hub=[-2+rand()*3,1+rand()*2];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];c.globalAlpha=.18+rand()*.28;c.fillStyle=[colors[0],colors[2],colors[3],colors[1]][i%4];c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(hub[0],hub[1]);c.closePath();c.fill();if(i===1||i===2||i===5){c.strokeStyle=colors[0];c.globalAlpha=.17;c.lineWidth=.3;c.stroke()}}}
 if(look.shell){const origin=[-7,7];for(let i=0;i<10;i++){let angle=-Math.PI*.98+i*.25;const x=origin[0]+Math.cos(angle)*28,y=origin[1]+Math.sin(angle)*23;c.beginPath();c.moveTo(...origin);c.quadraticCurveTo((x+origin[0])*.5+1,(y+origin[1])*.5-1,x,y);c.strokeStyle=i%2?colors[0]:colors[2];c.globalAlpha=.35;c.lineWidth=.5+i%3*.26;c.stroke()}}
 // Tiny grains are deterministic and clipped to the rounded silhouette.
 for(let i=0;i<(look.granite?900:580);i++){const x=rand()*41-20.5,y=rand()*30-15,r=(look.granite?.22:.1)+Math.pow(rand(),3)*(look.granite?1.05:.58);c.globalAlpha=(look.polish?.13:.28)+rand()*.17;fill(grain[i%3],x,y,r,r*(.45+rand()*.6),rand()*6.28)}
 if(look.pores){for(let i=0;i<30;i++){const x=rand()*35-17.5,y=rand()*23-11.5,rr=.38+rand()*1.55;c.globalAlpha=.82;fill(colors[0],x+.10,y+.28,rr*1.24,rr*.89);fill(colors[3],x,y,rr,rr*.70,rand()*.4);c.globalAlpha=.33;fill(colors[2],x-.15,y-.13,rr*.62,rr*.46)}}
 c.globalAlpha=1;
 const shade=c.createLinearGradient(-4,-11,2,12);shade.addColorStop(0,'rgba(255,255,242,.13)');shade.addColorStop(.46,'rgba(255,255,255,0)');shade.addColorStop(.73,'rgba(13,26,32,.07)');shade.addColorStop(1,'rgba(12,18,26,.42)');c.fillStyle=shade;c.fillRect(-22,-16,44,32);
 if(look.polish){const gloss=c.createRadialGradient(-6,-5,0,-6,-5,13);gloss.addColorStop(0,'rgba(255,255,249,.32)');gloss.addColorStop(.34,'rgba(255,255,250,.12)');gloss.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gloss;c.fillRect(-22,-16,44,32);c.strokeStyle='rgba(239,250,247,.37)';c.lineWidth=.5;c.beginPath();c.moveTo(-10,-4);c.quadraticCurveTo(-6,-7,4,-7);c.stroke()}
 c.restore();stoneOutline(c,pts,look.round);c.strokeStyle='rgba(23,37,40,.65)';c.lineWidth=.52;c.stroke();
 const data={canvas:art,url:null};rockArtCache.set(st.id,data);return data
}
function rockMarkup(st,shadow=false){if(shadow){const poly=st.points.map(([x,y])=>((x+19)/38*100).toFixed(1)+'% '+((y+14)/28*100).toFixed(1)+'%').join(',');return '<span class="rock-wrap"><span class="rock shadow" style="--shape:polygon('+poly+')"></span></span>'}
 const art=stoneAsset(st);if(!art.url)art.url=art.canvas.toDataURL('image/png');return '<span class="rock-wrap"><img class="stone-art" alt="" draggable="false" src="'+art.url+'"></span>'}
function showPanel(markup){stage.classList.add('panel-open');ov.innerHTML=markup;ov.classList.remove('hidden');syncHeader()}
function chooseStones(){let pool=STONES.slice(),picks=[];const unseen=pool.filter(st=>!knownStone(st.id));if(unseen.length){const st=unseen[Math.floor(Math.random()*unseen.length)];picks.push(st);pool=pool.filter(x=>x!==st)}
 while(picks.length<3){const weights=pool.map(st=>knownStone(st.id)?1:3),total=weights.reduce((a,b)=>a+b,0);let r=Math.random()*total,i=0;while(i<weights.length-1&&r>=weights[i]){r-=weights[i];i++}picks.push(pool.splice(i,1)[0])}
 for(let i=picks.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[picks[i],picks[j]]=[picks[j],picks[i]]}return picks;
}
let shoreSelectedId=null;
function readyWith(st){prepareStone(st);reset();mode='ready';stage.classList.remove('panel-open');ov.innerHTML='';ov.classList.add('hidden');syncHeader()}
function xpMarkup(kind,state,player=false){
 if(state.level===GROWTH_MAX&&(!player||playerMax(state)))return '<div class="xp-top"><span class="max-level">'+kind+' Lv.50 MAX</span><small class="max-level">育成完了</small></div><div class="xp-bar"><i style="--exp:100%;background:#ffe09a"></i></div>';
 const need=xpNeed(state.level,player),pct=need?Math.min(100,100*state.xp/need):100;
 return '<div class="xp-top"><span>'+kind+' Lv.'+state.level+'</span><small>'+(need?state.xp+' / '+need+' EXP':'強化選択中')+'</small></div><div class="xp-bar" role="progressbar" aria-label="'+kind+'経験値" aria-valuemin="0" aria-valuemax="'+(need||1)+'" aria-valuenow="'+(need?Math.min(need,state.xp):1)+'"><i style="--exp:'+pct.toFixed(2)+'%"></i></div>';
}
function playerMarkup(){
 const p=playerBonuses();return '<div class="player-progress">'+xpMarkup('プレイヤー',growth.player,true)+'<div class="player-boosts"><span>初速 '+bonusText(p.force)+'</span><span>初回 '+bonusText(p.carry)+'</span><span>跳躍 '+bonusText(p.spin)+'</span></div></div>';
}
function abilityMarkup(st){
 const base=stoneStats(st,growthEnabled),endless=runMode==='endless',pf=growthEnabled?playerBonuses().force:0,effective=debugPlayerStone(endless?endlessStats(base):base,pf),level=stoneProgress(st.id),pct=v=>Math.round(v*100)+'%';
 const lastReference=endless&&st.id==='white'?speedLimit(effective,30):effective.cap;
 const speedRange=(lo,hi)=> (lo*FLIGHT_RATE).toFixed(1)+(hi>lo+.0001?'〜'+(hi*FLIGHT_RATE).toFixed(1):'')+'m/s';
 const cap=speedRange(effective.cap,lastReference);
 const stats=[['初速',pct(effective.initial)],['反発',pct(effective.hop)],[endless?'加速基準':'最高速',cap],['時間抵抗',pct(endless?endlessResistance(effective):effective.drag)],[endless?'低速時PERFECT':'PERFECT加速','+'+Math.round((effective.accel-1)*100)+'%'],[endless?'MISS':'MISS減速',endless?(st.id==='heavy'?'1回耐久':'水没'):'−'+Math.round((1-effective.miss)*100)+'%']];
 if(endless)stats.push(['安全上限',speedRange(endlessSafetyLimit(effective.cap,pf),endlessSafetyLimit(lastReference,pf))]);
 const trait=ENDLESS_TRAITS[st.id];
 return '<b class="ability-name">'+st.name+(stoneCleared(st.id)?' <span style="color:#ffe39a">★ CLEAR</span>':'')+'</b><p>'+st.desc+'</p><div class="stone-xp">'+xpMarkup('石',level)+'</div><p class="growth-hint">'+STONE_GROWTH[st.id].label+'</p><div class="ability-mode">'+(endless?'ENDLESS':'対岸')+' 性能</div><div class="ability-stats">'+stats.map(([label,val])=>'<span>'+label+' '+val+'</span>').join('')+'</div>'+(endless?'<p class="soft-limit-hint">基準速度の75%から加速が徐々に弱まる。</p>':'')+'<div class="stone-trait"><small>ENDLESS 固有特性</small><b>'+trait.name+'</b><p>'+trait.desc+'</p></div>';
}
function clearMark(st){return stoneCleared(st.id)?'<span class="clear-tag">CLEAR</span>':''}
function setGrowthEnabled(on){growthEnabled=!!on;try{localStorage.setItem('skip-debug-v035-growth-enabled',on?'on':'off')}catch(e){}}
const lobbyNavIcons={
 growth:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m5 26 8-7 4 2 10-12M21 9h6v6M7 12l4-6 4 6-4 3zM4 27h24"/></svg>',
 book:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m8 15 7-11 9 9-5 13-12-3zM15 4l1 13 8-4M7 23l9-6 3 9M24 18l5 4-4 5-6-1"/></svg>',
 record:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 5h12v6c0 6-3 9-6 9s-6-3-6-9zM10 7H5v4c0 4 3 6 6 6M22 7h5v4c0 4-3 6-6 6M16 20v6M10 27h12"/></svg>'
};
function showShore(fresh=true){
 if(growth.player.pending.length||growth.player.maxPending){showUpgrade();return}
 mode='shore';reset();
 if(fresh||shoreChoices.length!==3){shoreChoices=chooseStones();shoreSelectedId=null}
 if(!shoreChoices.some(st=>st.id===shoreSelectedId))shoreSelectedId=null;
 showPanel('<div class="glass shore lobby"><div class="lobby-top"><span class="level-display '+(playerMax()?'max-level':'')+'">'+levelText(growth.player)+'</span><span class="collect-count">'+usedCount()+'/12 石 · '+clearedCount()+' CLEAR</span></div>'+
 '<div class="lobby-title"><span class="lobby-logo">MIZUKIRI</span><small>水 切 り <span class="trial-ver">0.35</span></small></div>'+
 '<div class="lobby-scene"><div class="mode-picker"><button id="modeCourse" aria-pressed="'+(runMode==='course')+'">対岸 150m</button><button id="modeEndless" aria-pressed="'+(runMode==='endless')+'" '+(endlessUnlocked()?'':'disabled')+'>ENDLESS'+(endlessUnlocked()?'':' 🔒')+'</button><div class="trial-growth-switch" aria-label="強化設定"><button id="growthOn" aria-pressed="'+growthEnabled+'">強化あり</button><button id="growthOff" aria-pressed="'+(!growthEnabled)+'">腕試し</button></div></div></div>'+
 '<div class="lobby-shelf"><div class="stone-prompt">石をひとつ拾う</div><div class="stone-grid" role="group" aria-label="石をひとつ拾う">'+shoreChoices.map((st,i)=>{const known=knownStone(st.id);return '<button class="stone-card '+(stoneCleared(st.id)?'has-clear':'')+'" id="pick'+i+'" aria-label="'+(known?st.name:'未使用の石 '+(i+1))+'" aria-pressed="false">'+clearMark(st)+rockMarkup(st,!known)+'<span>'+(known?st.name:'？')+'</span><span class="stone-level '+(known&&stoneProgress(st.id).level===50?'max-level':'')+'">'+(known?levelText(stoneProgress(st.id)):'未使用')+'</span></button>'}).join('')+'</div>'+
 '<div class="lobby-status"><span id="shoreStoneSummary" aria-live="polite">未選択</span><button id="shoreInfo" disabled>石の詳細</button></div></div>'+
 '<div class="shore-footer"><button class="start-stone" id="startStone" disabled>石をひとつ選ぶ</button></div>'+
 '<nav class="lobby-nav" aria-label="河原メニュー"><button id="openPlayer"><span class="nav-icon">'+lobbyNavIcons.growth+'</span><span>育成</span></button><button id="openBook" '+(usedCount()?'':'disabled')+'><span class="nav-icon">'+lobbyNavIcons.book+'</span><span>石図鑑</span></button><button id="openTrophies"><span class="nav-icon">'+lobbyNavIcons.record+'</span><span>記録</span><small>'+trophyCount()+'/'+TROPHIES.length+'</small></button></nav></div>');
 $('modeCourse').onclick=()=>{runMode='course';showShore(false)};
 $('modeEndless').onclick=()=>{if(endlessUnlocked()){runMode='endless';showShore(false)}};
 function setTrialGrowth(on){setGrowthEnabled(on);$('growthOn').setAttribute('aria-pressed',String(on));$('growthOff').setAttribute('aria-pressed',String(!on));syncHeader()}
 $('growthOn').onclick=()=>setTrialGrowth(true);$('growthOff').onclick=()=>setTrialGrowth(false);
 $('openTrophies').onclick=openTrophies;$('openBook').onclick=openCollection;$('openPlayer').onclick=showPlayerTrial;
 const start=$('startStone'),info=$('shoreInfo'),summary=$('shoreStoneSummary');
 function refreshSelection(){
  shoreChoices.forEach((st,j)=>{const active=st.id===shoreSelectedId;$('pick'+j).classList.toggle('active',active);$('pick'+j).classList.toggle('dimmed',!!shoreSelectedId&&!active);$('pick'+j).setAttribute('aria-pressed',String(active))});
  const st=shoreChoices.find(st=>st.id===shoreSelectedId),known=!!st&&knownStone(st.id);
  start.disabled=!st;start.innerHTML=st?'投げる<small>長押し → 離す</small>':'石をひとつ選ぶ';
  info.disabled=!known;summary.textContent=known?st.name+' · '+levelText(stoneProgress(st.id)):st?'石を拾った！':'石をタップして選択';
 }
 shoreChoices.forEach((st,i)=>{$('pick'+i).onclick=()=>{shoreSelectedId=st.id;refreshSelection()}});
 // Assistive technologies can activate the button with a synthetic click; normal
 // mouse/touch/Space press is handled on the stable game frame below.
 start.onclick=e=>{if(e.detail!==0)return;const st=shoreChoices.find(st=>st.id===shoreSelectedId);if(st&&mode==='shore')readyWith(st)};
 info.onclick=()=>{const st=shoreChoices.find(st=>st.id===shoreSelectedId);if(st&&knownStone(st.id))showTrialStone(st)};
 refreshSelection();
}
function showPlayerTrial(){
 mode='player';const p=growth.player,need=xpNeed(p.level,true),xp=need?Math.min(100,p.xp/need*100):100,stats=[['force','初速','➜'],['carry','初回飛距離','↗'],['spin','跳躍高度','↟']];
 const cards=stats.map(([id,name,icon])=>{const a=GROWTH_ABILITIES.find(a=>a.id===id),v=bonusFor(p[id],a.cap),pc=Math.min(100,v/a.cap*100);return '<div class="stat-card stat-'+id+'"><span class="stat-icon" aria-hidden="true">'+icon+'</span><div class="stat-line"><span>'+name+'</span><span class="stat-current">'+bonusText(v)+'</span></div><div class="stat-track segmented-track" role="progressbar" aria-label="'+name+'の強化" aria-valuemin="0" aria-valuemax="16" aria-valuenow="'+p[id]+'">'+Array.from({length:16},(_,i)=>'<i class="'+(i<p[id]?'filled':'')+'" aria-hidden="true"></i>').join('')+'</div><span class="stat-cap">'+p[id]+'/16 · 上限 '+bonusText(a.cap)+'</span></div>'}).join('');
 showPanel('<div class="glass player-page"><h2>育成</h2><div class="player-profile"><span class="level-label">プレイヤー</span><div class="xp-numbers"><span class="level-big '+(playerMax()?'max-level':'')+'">'+levelText(p)+'</span><span>'+(need?p.xp+' / '+need+' EXP':'育成完了')+'</span></div><div class="xp-bigbar" role="progressbar" aria-label="経験値" aria-valuemin="0" aria-valuemax="'+(need||1)+'" aria-valuenow="'+(need?Math.min(need,p.xp):1)+'"><i style="--fill:'+xp.toFixed(2)+'%"></i></div><div class="xp-next">'+(need?'次のレベルまで '+Math.max(0,need-p.xp)+' EXP':'全能力 最終強化済み')+'</div></div><div class="stat-list">'+cards+'</div><div class="actions"><button id="playerData" class="secondary">データ管理</button><button id="playerBack" class="secondary">河原に戻る</button></div></div>');
 $('playerData').onclick=openData;$('playerBack').onclick=()=>showShore(false);
}
function showTrialStone(st){
 mode='stoneInfo';
 showPanel('<div class="glass stone-page"><h2>'+st.name+'</h2><div class="stone-grid" style="display:flex;justify-content:center"><div class="stone-card" style="width:140px">'+rockMarkup(st)+'</div></div><div class="detail">'+abilityMarkup(st)+bookRecordLines(st)+'</div><div class="actions"><button id="stoneInfoBack" class="secondary">河原に戻る</button></div></div>');
 $('stoneInfoBack').onclick=()=>showShore(false);
}
function showUpgrade(destination='shore'){
 const p=growth.player;let changed=false;
 // If only one ability remains eligible, no meaningful choice is left.
 while(p.pending.length&&availableAbilities(p).length<=1){const a=availableAbilities(p)[0];if(a)p[a.id]++;p.pending.shift();changed=true}
 const row=p.pending[0];
 if(!row){
  // At Lv.50 the existing full bonus is already active; persist completion immediately.
  if(p.maxPending){p.maxPending=false;changed=true;if(destination==='result'&&lastResult?.exp)lastResult.exp.playerMax=true}
  if(changed)saveCollection();
  if(destination==='result'&&lastResult){mode='over';renderResult()}else showShore(true);
  return;
 }
 if(changed)saveCollection();
 const offers=availableAbilities(p);
 mode='upgrade';setPanel(false);
 const run=destination==='result'&&lastResult?'<div class="upgrade-result-summary"><span>'+(lastResult.cleared?'対岸到達！':lastResult.record?'新記録！':'RESULT')+'</span><strong>'+lastResult.shown.toFixed(1)+' m</strong></div>':'';
 showPanel('<div class="glass upgrade-page">'+run+'<h2>LEVEL UP</h2><div class="collection-progress">プレイヤー Lv.'+row.level+'</div>'+playerMarkup()+'<div class="upgrade-offers">'+offers.map((a,i)=>{
  const before=bonusFor(p[a.id],a.cap,false),after=bonusFor(p[a.id]+1,a.cap,false);
  return '<button class="upgrade-choice" id="upgrade'+i+'"><span><b>'+a.name+' · '+p[a.id]+'/16</b><small>'+a.effect+' · '+bonusText(before)+' → '+bonusText(after)+'</small></span><strong>+'+((after-before)*100).toFixed(1)+'%</strong></button>';
 }).join('')+'</div><p>1つ選択'+(p.pending.length>1?' · 残り '+p.pending.length+' 回':'')+'</p></div>');
 offers.forEach((a,i)=>{$('upgrade'+i).onclick=()=>{if(mode!=='upgrade'||p.pending[0]!==row||p[a.id]>=ABILITY_MAX)return;p[a.id]++;p.pending.shift();saveCollection();showUpgrade(destination)}});
}
let dataReturn='ready',pendingRestore=null;
const SAVE_KEY='skip-debug-v035-collection-v011',GAME_SAVE_KEYS=[SAVE_KEY,'skip-debug-v035-pre-v028','skip-debug-v035-growth-enabled','skip-debug-v035-audio','skip-debug-v035-bgm-volume','skip-debug-v035-sfx-volume'];
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const boundedNumber=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
function canonicalRecords(src){
 if(!isObject(src))throw Error('記録データの形式が違います');
 const out={};
 for(const st of STONES){if(!Object.hasOwn(src,st.id))continue;const rec=src[st.id];
  if(!isObject(rec)||!boundedNumber(rec.best,0,1e12)||!boundedNumber(rec.attempts,0,1e10)||!Number.isInteger(rec.attempts))throw Error('石の記録データが不正です');
  const r={best:rec.best,attempts:rec.attempts};
  if(rec.cleared!==undefined){if(typeof rec.cleared!=='boolean')throw Error('クリア記録が不正です');r.cleared=rec.cleared}
  for(const key of ['bestTime','bestPerfect','minSkips','maxChain','maxSkips'])if(rec[key]!==undefined&&rec[key]!==null){
   if(!boundedNumber(rec[key],0,key==='bestPerfect'?100:1e12))throw Error('記録の数値が不正です');r[key]=rec[key];
  }
  out[st.id]=r;
 }
 return out;
}
function createBackup(){
 return {format:'MIZUKIRI_SAVE',version:1,createdAt:new Date().toISOString(),collection:JSON.parse(JSON.stringify(collection)),settings:{growthEnabled,sound,bgmLevel,sfxLevel}};
}
function parseBackup(raw){
 if(typeof raw!=='string'||raw.length>1000000)throw Error('バックアップファイルが大きすぎます');
 let b;try{b=JSON.parse(raw)}catch(e){throw Error('JSON形式のバックアップではありません')}
 if(!isObject(b)||b.format!=='MIZUKIRI_SAVE'||b.version!==1||!isObject(b.collection)||!isObject(b.settings))throw Error('MIZUKIRIの対応バックアップではありません');
 const c=b.collection,s=b.settings,g=c.growth;
 if(!isObject(c.trophies)||!isObject(g)||!isObject(g.player)||!isObject(g.stones))throw Error('育成データがありません');
 if(typeof s.growthEnabled!=='boolean'||typeof s.sound!=='boolean'||!boundedNumber(s.bgmLevel,0,1)||!boundedNumber(s.sfxLevel,0,1))throw Error('設定データが不正です');
 const validIntValue=(n,lo,hi)=>boundedNumber(n,lo,hi)&&Number.isInteger(n);
 const p=g.player;
 const modern=g.revision===28;
 if(!validIntValue(p.level,1,modern?50:10000)||!validIntValue(p.xp,0,100000000)||!Array.isArray(p.pending)||p.pending.length>100||!GROWTH_ABILITIES.every(a=>validIntValue(p[a.id],0,modern?16:100000)))throw Error('プレイヤーの成長データが不正です');
 for(const row of p.pending){
  if(!isObject(row)||!validIntValue(row.level,1,Math.min(p.level,modern?49:p.level)))throw Error('未選択の強化データが不正です');
  if(!modern&&(!Array.isArray(row.offers)||row.offers.length!==3||!row.offers.every(o=>isObject(o)&&GROWTH_ABILITIES.some(a=>a.id===o.id)&&[3,4,6].includes(o.amount))||new Set(row.offers.map(o=>o.id)).size!==3))throw Error('未選択の強化データが不正です');
 }
 if(modern&&GROWTH_ABILITIES.reduce((n,a)=>n+p[a.id],0)+p.pending.length!==Math.min(48,p.level-1))throw Error('強化回数が不正です');
 const stones={};for(const st of STONES){if(!Object.hasOwn(g.stones,st.id))continue;const x=g.stones[st.id];if(!isObject(x)||!validIntValue(x.level,1,modern?50:10000)||!validIntValue(x.xp,0,100000000))throw Error('石の成長データが不正です');stones[st.id]={level:x.level,xp:x.xp}}
 const trophies={};for(const [id] of TROPHIES)if(c.trophies[id])trophies[id]=true;
 return {collection:{records:canonicalRecords(c.records),endless:canonicalRecords(c.endless),trophies,failStreak:restoreStreak(c.failStreak),boostRecords:{records:canonicalRecords(c.boostRecords?.records||{}),endless:canonicalRecords(c.boostRecords?.endless||{})},growth:restoreGrowth({...g,stones,records:canonicalRecords(g.records),endless:canonicalRecords(g.endless)})},settings:{growthEnabled:s.growthEnabled,sound:s.sound,bgmLevel:s.bgmLevel,sfxLevel:s.sfxLevel}};
}
function applySaveData(b,clearMigration=false){
 // Write only MIZUKIRI's keys. Roll back all on a storage failure; reload only on success.
 const before={};for(const k of GAME_SAVE_KEYS)before[k]=localStorage.getItem(k);
 try{
  const s=b.settings;localStorage.setItem(SAVE_KEY,JSON.stringify(b.collection));
  localStorage.setItem('skip-debug-v035-growth-enabled',s.growthEnabled?'on':'off');
  localStorage.setItem('skip-debug-v035-audio',s.sound?'on':'off');
  localStorage.setItem('skip-debug-v035-bgm-volume',String(s.bgmLevel));localStorage.setItem('skip-debug-v035-sfx-volume',String(s.sfxLevel));if(clearMigration)localStorage.removeItem('skip-debug-v035-pre-v028');
 }catch(e){for(const k of GAME_SAVE_KEYS){try{if(before[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,before[k])}catch(_){}}throw Error('保存できませんでした。端末の空き容量とサイト設定を確認してください')}
 location.reload();
}
function resetSaveData(){
 // Progress resets, current mixer settings remain; no other site data is touched.
 applySaveData({collection:{records:{},endless:{},trophies:{},growth:newGrowth()},settings:{growthEnabled:true,sound,bgmLevel,sfxLevel}},true);
}
function openData(){
 if(!['ready','shore','over','player','stoneInfo'].includes(mode)||growth.player.pending.length||growth.player.maxPending)return;
 dataReturn=mode;mode='data';setPanel(false);renderData();
}
function closeData(){
 pendingRestore=null;
 if(dataReturn==='shore')showShore(false);
 else if(dataReturn==='player')showPlayerTrial();
 else if(dataReturn==='stoneInfo')showShore(false);
 else if(dataReturn==='over'){mode='over';renderResult()}
 else {mode='ready';stage.classList.remove('panel-open');ov.classList.add('hidden');ov.innerHTML='';syncHeader()}
}
function saveMessage(msg){$('dataMessage').textContent=msg}
function downloadBackup(){
 const data=JSON.stringify(createBackup(),null,2),blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='MIZUKIRI-v035-save-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 saveMessage('バックアップのダウンロードを開始しました');
}
function renderData(){
 pendingRestore=null;
 showPanel('<div class="glass data-panel"><h2>試験版データ管理</h2><p>Ver.0.24のデータには影響しません。</p><p>Lv.'+growth.player.level+' ・ '+usedCount()+'/12 石 ・ '+clearedCount()+' CLEAR</p><div class="data-row"><button id="backupFile">バックアップを保存</button><button class="secondary" id="backupCopy">バックアップをコピー</button></div><div class="data-row"><label for="restoreFile">バックアップから復元</label><input type="file" id="restoreFile" accept=".json,application/json,text/plain"><textarea id="restoreText" placeholder="バックアップのJSONを貼り付け"></textarea><button class="secondary" id="restoreReview">復元内容を確認</button></div><p class="data-message" id="dataMessage" role="status"></p><div class="actions"><button class="secondary" id="dataBack">戻る</button><button class="danger" id="resetReview">データをリセット</button></div></div>');
 $('backupFile').onclick=()=>{try{downloadBackup()}catch(e){saveMessage('保存できませんでした。コピーをお試しください')}};
 $('backupCopy').onclick=async()=>{const data=JSON.stringify(createBackup());try{await navigator.clipboard.writeText(data);saveMessage('コピーしました')}catch(e){$('restoreText').value=data;$('restoreText').focus();$('restoreText').select();saveMessage('選択したバックアップをコピーしてください')}};
 $('restoreFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error('バックアップファイルが大きすぎます');const raw=await f.text();if(mode==='data'&&$('restoreText')){$('restoreText').value=raw;reviewRestore(raw)}}catch(err){if($('dataMessage'))saveMessage(err.message||'読み込みに失敗しました')}};
 $('restoreReview').onclick=()=>reviewRestore($('restoreText').value);
 $('dataBack').onclick=closeData;$('resetReview').onclick=reviewReset;
}
function reviewRestore(raw){
 try{pendingRestore=parseBackup(raw)}catch(e){saveMessage(e.message);return}
 const b=pendingRestore,c=b.collection,g=c.growth,used=STONES.filter(st=>c.records[st.id]||c.endless[st.id]||g.records[st.id]||g.endless[st.id]||c.boostRecords.records[st.id]||c.boostRecords.endless[st.id]).length,clear=STONES.filter(st=>c.records[st.id]?.cleared||g.records[st.id]?.cleared||c.boostRecords.records[st.id]?.cleared).length;
 showPanel('<div class="glass data-panel"><h2>復元の確認</h2><p>Lv.'+g.player.level+' ・ '+used+'/12 石 ・ '+clear+' CLEAR</p><p>現在のデータはこのバックアップで上書きされます。</p><div class="data-row"><button class="secondary" id="backupFile">現在のデータを保存</button><button id="dataCancel" class="secondary">キャンセル</button><button class="danger" id="dataConfirm">上書きして復元</button></div><p class="data-message" id="dataMessage" role="status"></p></div>');
 $('backupFile').onclick=()=>{try{downloadBackup()}catch(e){saveMessage('バックアップを保存できませんでした')}};
 $('dataCancel').onclick=renderData;$('dataConfirm').onclick=()=>{if(!pendingRestore)return;try{applySaveData(pendingRestore)}catch(e){saveMessage(e.message)}};
}
function reviewReset(){
 showPanel('<div class="glass data-panel"><h2>リセットの確認</h2><p>育成・飛距離・図鑑・トロフィーを初期化します。音量設定は保持します。</p><div class="data-row"><button class="secondary" id="backupFile">現在のデータを保存</button><label for="resetCheck"><input type="checkbox" id="resetCheck"> すべてのプレイ記録を消す</label><button class="secondary" id="dataCancel">キャンセル</button><button class="danger" id="dataConfirm" disabled>リセットする</button></div><p class="data-message" id="dataMessage" role="status"></p></div>');
 $('backupFile').onclick=()=>{try{downloadBackup()}catch(e){saveMessage('バックアップを保存できませんでした')}};
 $('resetCheck').onchange=()=>{$('dataConfirm').disabled=!$('resetCheck').checked};
 $('dataCancel').onclick=renderData;$('dataConfirm').onclick=()=>{if(!$('resetCheck').checked)return;try{resetSaveData()}catch(e){saveMessage(e.message)}};
}
function openCollection(){if(!usedCount()||['flying','charging','landing','sinking','collection','trophies','upgrade','data','player','stoneInfo'].includes(mode))return;collectionReturn=mode;mode='collection';collectionPage=Math.floor(Math.max(0,STONES.findIndex(s=>s.id===selected.id))/6);detailId=knownStone(selected.id)?selected.id:STONES.find(st=>knownStone(st.id))?.id;renderCollection()}
function bookRecordLines(st){
 const lines=[];for(const [enhanced,profile] of [[true,'classic'],[true,'boost'],[false,'classic']])for(const m of ['course','endless']){
  const r=modeRecords(m,enhanced,profile)[st.id];if(!r)continue;
  lines.push('<div>'+(enhanced?(profile==='boost'?'強化案':'従来育成'):'腕試し')+' '+(m==='course'?'対岸':'ENDLESS')+' '+r.best.toFixed(1)+'m '+(m==='course'?(r.cleared?' · CLEAR '+(Number.isFinite(r.bestTime)?r.bestTime.toFixed(2)+'秒':'')+' · PERFECT '+(r.bestPerfect??0)+'% · '+(r.minSkips??'−')+'跳':''):' · 最大 '+(r.maxChain??0)+' CHAIN')+'</div>');
 }return lines.length?'<div class="record-lines">'+lines.join('')+'</div>':'';
}
function renderCollection(){
 const page=STONES.slice(collectionPage*6,collectionPage*6+6),st=detailId?byId(detailId):null,known=st&&knownStone(st.id);
 const detail=known?abilityMarkup(st)+bookRecordLines(st):'<p>未使用の石</p>';
 showPanel('<div class="glass book-page"><h2>石図鑑</h2><div class="collection-progress">'+usedCount()+' / '+STONES.length+' 使用　·　'+clearedCount()+' / '+STONES.length+' CLEAR</div><div class="stone-grid">'+page.map(st=>{
  const k=knownStone(st.id),c=stoneCleared(st.id);return '<button class="stone-card '+(st.id===detailId?'active ':'')+(c?'has-clear ':'')+(k&&stoneProgress(st.id).level===50?'has-max':'')+'" id="book-'+st.id+'">'+clearMark(st)+rockMarkup(st,!k)+'<span>'+(k?st.name:'？')+'</span><small class="'+(k&&stoneProgress(st.id).level===50?'max-level':'')+'">'+(k?levelText(stoneProgress(st.id)):'未使用')+'</small></button>';
 }).join('')+'</div><div class="detail">'+detail+'</div><div class="pagination"><button class="secondary" id="bookPrev" '+(collectionPage===0?'disabled':'')+'>‹</button><span>'+ (collectionPage+1)+' / 2</span><button class="secondary" id="bookNext" '+(collectionPage===1?'disabled':'')+'>›</button></div><div class="actions"><button class="secondary" id="bookBack">戻る</button>'+(unlocked()&&known?'<button id="bookUse">この石で投げる</button>':'<span class="collection-progress">'+(unlocked()?'石を選択':'全種類使用で自由選択')+'</span>')+'</div></div>');
 page.forEach(st=>$('book-'+st.id).onclick=()=>{detailId=st.id;renderCollection()});
 $('bookPrev').onclick=()=>{collectionPage=0;detailId=null;renderCollection()};$('bookNext').onclick=()=>{collectionPage=1;detailId=null;renderCollection()};
 $('bookBack').onclick=()=>{if(collectionReturn==='shore')showShore(false);else if(collectionReturn==='over'){mode='over';renderResult()}else {mode='ready';stage.classList.remove('panel-open');ov.innerHTML='';ov.classList.add('hidden');syncHeader()}};
 if(unlocked()&&known)$('bookUse').onclick=()=>{if(growth.player.pending.length||growth.player.maxPending)showUpgrade();else readyWith(st)};
}
function openTrophies(){if(!['shore','over'].includes(mode))return;trophyReturn=mode;trophyPage=0;trophyGroup='all';mode='trophies';renderTrophies()}
function renderTrophies(){
 const list=filteredTrophies(),pages=Math.max(1,Math.ceil(list.length/5));trophyPage=Math.max(0,Math.min(trophyPage,pages-1));
 showPanel('<div class="glass trophy-page"><h2>トロフィー</h2><div class="collection-progress">'+trophyCount()+' / '+TROPHIES.length+'</div><div class="trophy-tabs">'+TROPHY_GROUPS.map(([id,name])=>'<button id="trophyTab-'+id+'" class="secondary" aria-pressed="'+(trophyGroup===id)+'">'+name+'</button>').join('')+'</div><div class="award-list">'+list.slice(trophyPage*5,trophyPage*5+5).map(([id,name,desc,,secret])=>{const got=!!collection.trophies[id];return '<div class="award '+(got?'':'locked')+'"><span class="medal">'+(got?'🏆':'◇')+'</span><div><b>'+(!got&&secret?'？？？':name)+'</b><small>'+(!got&&secret?'隠しトロフィー':desc)+'</small></div></div>'}).join('')+'</div><div class="pagination"><button class="secondary" id="trophyPrev" '+(trophyPage===0?'disabled':'')+'>‹</button><span>'+(trophyPage+1)+' / '+pages+'</span><button class="secondary" id="trophyNext" '+(trophyPage===pages-1?'disabled':'')+'>›</button></div><div class="actions"><button class="secondary" id="trophyBack">戻る</button></div></div>');
 TROPHY_GROUPS.forEach(([id])=>$('trophyTab-'+id).onclick=()=>{trophyGroup=id;trophyPage=0;renderTrophies()});
 $('trophyPrev').onclick=()=>{if(trophyPage>0)trophyPage--,renderTrophies()};$('trophyNext').onclick=()=>{if(trophyPage<pages-1)trophyPage++,renderTrophies()};$('trophyBack').onclick=()=>{if(trophyReturn==='over'){mode='over';renderResult()}else showShore(false)};
}
$('collection').onclick=()=>{if(mode==='collection')return;openCollection()};syncHeader();

// All sound is synthesized locally. Octave-weighted notes share one splash signature.
let master=null,compressor=null,noiseBuffer=null,ambience=null,beatBus=null,beatVoices=new Set(),lastBeatAt=-Infinity;
let bgmNode=null,bgmGain=null,bgmState='idle',bgmFadeStart=0,bgmFadeEnd=0,bgmPlayPending=false,bgmEpoch=0,bgmDuckUntil=0,lastBgmTarget=-1,panelOpen=false;
const bgm=$('bgm');
function loadVolume(key,fallback){try{const raw=localStorage.getItem(key);if(raw!==null&&raw!==undefined&&Number.isFinite(Number(raw)))return Math.max(0,Math.min(1,Number(raw)))}catch(e){}return fallback}
let bgmLevel=loadVolume('skip-debug-v035-bgm-volume',.70),sfxLevel=loadVolume('skip-debug-v035-sfx-volume',.65);
function audioInit(){if(!sound)return;try{
 if(!audio){audio=new(window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=.78*sfxLevel;compressor=audio.createDynamicsCompressor();compressor.threshold.value=-18;compressor.knee.value=18;compressor.ratio.value=3;compressor.attack.value=.004;compressor.release.value=.15;master.connect(compressor);compressor.connect(audio.destination);beatBus=audio.createGain();beatBus.gain.value=1;beatBus.connect(master);
 try{bgmGain=audio.createGain();bgmGain.gain.value=0;bgmNode=audio.createMediaElementSource(bgm);bgmNode.connect(bgmGain);bgmGain.connect(compressor);bgm.volume=1}catch(e){bgmGain=null;bgmNode=null}
 noiseBuffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;try{prepareSnapCues()}catch(e){}}
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 master.gain.setTargetAtTime(.78*sfxLevel,audio.currentTime,.025);
}catch(e){}}
function tone(f,d=.13,v=.09,type='sine',end=f,delay=0,attack=.008,pan=0,bus=null){
 if(!sound||!audio||!master||v<.0002)return;try{const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain(),floor=.00005;
 o.type=type;o.frequency.setValueAtTime(Math.max(25,f),t);o.frequency.exponentialRampToValueAtTime(Math.max(25,end),t+d);
 g.gain.setValueAtTime(floor,t);g.gain.exponentialRampToValueAtTime(Math.max(floor,v),t+attack);if(bus===beatBus&&d>=.10){const hold=Math.min(.035,d*.20);g.gain.linearRampToValueAtTime(Math.max(floor,v*.79),t+attack+hold);g.gain.exponentialRampToValueAtTime(Math.max(floor,v*.23),t+d*.72);}
 g.gain.exponentialRampToValueAtTime(floor,t+d);
 o.connect(g);let stereo=null;if(pan&&audio.createStereoPanner){stereo=audio.createStereoPanner();stereo.pan.value=pan;g.connect(stereo);stereo.connect(bus||master)}else g.connect(bus||master);if(bus===beatBus)beatVoices.add(o);o.onended=()=>{beatVoices.delete(o);o.disconnect();g.disconnect();if(stereo)stereo.disconnect()};o.start(t);o.stop(t+d+.015);
 }catch(e){}}
function splash(kind){
 if(!sound||!audio||!master||!noiseBuffer)return;try{
 const p=kind==='PERFECT',good=kind==='GOOD',t=audio.currentTime;
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();
 const duration=p?.065:good?.08:.23;
 src.buffer=noiseBuffer;filter.type='bandpass';filter.Q.value=p?1.4:good?.9:.6;
 filter.frequency.setValueAtTime(p?2250:good?1350:510,t);
 filter.frequency.exponentialRampToValueAtTime(p?1050:good?680:150,t+duration);
 g.gain.setValueAtTime(.00005,t);g.gain.exponentialRampToValueAtTime(p?.085:good?.065:.105,t+.003);g.gain.exponentialRampToValueAtTime(.00005,t+duration);
 src.connect(filter);filter.connect(g);g.connect(master);src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect()};src.start(t,Math.random()*2);src.stop(t+duration+.01);
 }catch(e){}
}
const speedTier=()=>stone.vx>=40?3:stone.vx>=33?2:stone.vx>=25?1:0;
// Harmonic map derived offline from the supplied "跳弾エンドレス" MP3.
// The media playback clock, rather than simulation distance or a fixed scale,
// determines the local chord. Automatic chord estimation is intentionally conservative.
const BGM_HARMONY={"duration":188,"bpm":107.67,"beatPhase":0.3971,"tuning":0.0287,"key":"Fmin","timeline":[[0,7,1],[4.855,10,0],[5.97,3,0],[7.084,10,1],[8.199,3,0],[10.985,5,1],[11.543,6,0],[12.657,5,0],[13.772,10,1],[14.886,5,1],[26.032,1,0],[32.162,5,1],[35.506,1,0],[36.62,5,1],[69.5,10,1],[71.171,1,0],[72.843,5,1],[91.791,6,0],[92.348,5,1],[94.02,10,1],[96.249,6,0],[97.364,5,1],[120.769,10,1],[122.998,6,0],[123.556,5,1],[131.915,5,0],[133.587,10,0],[140.274,1,0],[142.503,5,1],[151.42,6,0],[152.534,5,1],[167.023,10,0],[169.253,6,0],[170.367,5,1],[180.955,5,0]]};
const mod12=n=>((n%12)+12)%12;
const midiHz=n=>440*Math.pow(2,(n-69+BGM_HARMONY.tuning)/12);
let cueCursor=60,lastCueIndex=-1;
function bgmPosition(){
 const t=Number(bgm.currentTime);
 if(!bgm.paused&&Number.isFinite(t))return clamp(t,0,BGM_HARMONY.duration-.001);
 return ((flightAge/FLIGHT_RATE)%BGM_HARMONY.duration+BGM_HARMONY.duration)%BGM_HARMONY.duration;
}
function harmonyAt(position=bgmPosition()){
 const t=clamp(position,0,BGM_HARMONY.duration-.001),map=BGM_HARMONY.timeline;
 let lo=0,hi=map.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(map[mid][0]<=t)lo=mid;else hi=mid-1}
 const row=map[lo],root=row[1],minor=row[2],notes=[root,(root+(minor?3:4))%12,(root+7)%12];
 const next=map[lo+1],remaining=(next?next[0]:BGM_HARMONY.duration)-t;
 // If the short cue will overlap a chord change, prioritize a common tone.
 let available=notes;
 if(next&&remaining<.23){const nr=next[1],other=[nr,(nr+(next[2]?3:4))%12,(nr+7)%12],common=notes.filter(p=>other.includes(p));if(common.length)available=common}
 return {root,notes,available,remaining,index:lo};
}
function chooseCuePitch(n,h){
 const first=n===0||n<=lastCueIndex;
 let m=first?60:cueCursor+1;
 // Occasional wider leaps break the repeated three-note pattern while the
 // chord tones remain harmonic and the pitch-class progression keeps rising.
 if(!first&&(n%7===6||n%13===12))m+=2;
 while(!h.available.includes(mod12(m)))m++;
 cueCursor=m;lastCueIndex=n;return m;
}
function nearestPitch(pc,center,low=48,high=88){
 let best=low,delta=Infinity;for(let m=low;m<=high;m++)if(mod12(m)===mod12(pc)&&Math.abs(m-center)<delta){best=m;delta=Math.abs(m-center)}
 return best;
}
const musicTone=(f,d,v,type='sine',end=f,delay=0,attack=.004,pan=0)=>tone(f,d,v,type,end,delay,attack,pan,beatBus);
function cutBeat(){if(!audio||!beatBus)return;try{const t=audio.currentTime;beatBus.gain.cancelScheduledValues(t);beatBus.gain.setTargetAtTime(0,t,.009);for(const o of beatVoices){try{o.stop(t+.035)}catch(e){}}}catch(e){}}
function percussionNoise(strength,hat){if(!sound||!audio||!beatBus||!noiseBuffer)return;try{
 const t=audio.currentTime,src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),d=hat?.045:.075;src.buffer=noiseBuffer;f.type=hat?'highpass':'bandpass';f.frequency.value=hat?3900:1650;f.Q.value=hat?.65:1.0;
 g.gain.setValueAtTime(.00005,t);g.gain.exponentialRampToValueAtTime(strength,t+.002);g.gain.exponentialRampToValueAtTime(.00005,t+d);src.connect(f);f.connect(g);g.connect(beatBus);beatVoices.add(src);src.onended=()=>{beatVoices.delete(src);src.disconnect();f.disconnect();g.disconnect()};src.start(t,Math.random()*2);src.stop(t+d+.01)
 }catch(e){}}
// A bounded Shepard-style stack gives continuous ascending pitch classes
// without ever playing a harsh or arbitrarily high oscillator. Chord notes
// are fixed in pitch; only their octave weights and timbre evolve with chain.
function comboRank(n){return n>=100?4:n>=50?3:n>=20?2:n>=10?1:0}
function comboMilestone(n){return n===10||n===20||n===50||n===100||n>100&&n%100===0}
// Short, harmonic electronic snap. No inharmonic metal resonances, long ring,
// semitone staircase, or whistle: a clear impulse and a soft water-like release.
const snapCueCache=new Map();
function makeSnapPCM(sampleRate,perfect,rank){
 const duration=perfect?.108+rank*.009:.084+rank*.003,len=Math.ceil(sampleRate*duration),pcm=new Float32Array(len);
 const f=perfect?1046.502:698.456,seed=perfect?0x24148d33:0x2c4ead15;
 let phase=0,low=0,band=0,state=seed,peak=0;
 for(let i=0;i<len;i++){
  const t=i/sampleRate;
  phase+=2*Math.PI*f*(1+.017*Math.exp(-t/.004))/sampleRate;
  const attack=1-Math.exp(-t/.0009),tail=Math.max(0,Math.min(1,(duration-t)/.016));
  const root=Math.sin(phase)*Math.exp(-t/(perfect?.030+rank*.002:.023));
  const overtone=Math.sin(2*phase)*(perfect?.31+rank*.055:.14+rank*.020)*Math.exp(-t/(.013+rank*.002));
  const edge=Math.sin(3*phase)*(perfect?.09+rank*.012:.035)*Math.exp(-t/.006);
  const harmony=perfect&&rank>0?Math.sin(phase*1.5)*rank*.025*Math.exp(-t/(.020+rank*.003)):0;
  state^=state<<13;state^=state>>>17;state^=state<<5;
  const white=(state>>>0)/4294967296*2-1;low+=.17*(white-low);band+=.65*((white-low)-band);
  const splash=band*(perfect?.26:.20)*Math.exp(-t/.0065);
  const v=(root+overtone+edge+harmony+splash)*attack*tail;pcm[i]=v;peak=Math.max(peak,Math.abs(v));
 }
 const norm=(perfect?.90:.76)/Math.max(.001,peak);
 for(let i=0;i<len;i++)pcm[i]*=norm;
 return pcm;
}
function prepareSnapCues(){
 if(!audio)return;for(const perfect of [false,true])for(let rank=0;rank<=4;rank++){
  const key=(perfect?'P':'G')+rank;if(snapCueCache.has(key))continue;
  const pcm=makeSnapPCM(audio.sampleRate,perfect,rank),buf=audio.createBuffer(1,pcm.length,audio.sampleRate);
  buf.getChannelData(0).set(pcm);snapCueCache.set(key,buf);
 }
}
function strike(n,perfect){
 const count=n+1,rank=comboRank(count),milestone=comboMilestone(count);
 triggerImpact(count,perfect);say((perfect?'PERFECT':'GOOD')+(count>=2?' · '+count+' CHAIN!':'!'));
 if(!sound||!audio||!master||sfxLevel===0)return;
 try{
  if(!snapCueCache.size)prepareSnapCues();
  const t=audio.currentTime,src=audio.createBufferSource(),gain=audio.createGain();
  src.buffer=snapCueCache.get((perfect?'P':'G')+rank);
  gain.gain.value=perfect?Math.min(.87,.76+.020*rank+(milestone?.02:0)):.55+.015*rank;
  src.connect(gain);gain.connect(master);src.onended=()=>{src.disconnect();gain.disconnect()};src.start(t);
 }catch(e){tone(perfect?1046.5:784,.075,perfect?.23:.15,'sine',perfect?1046.5:784,0,.002)}
 bgmDuckUntil=performance.now()+(perfect?145:90);
 if(bgmState==='playing')setBgmTarget(ordinaryBgmTarget()*.62,.009);
}
function clearHarmony(){
 const h=harmonyAt(),root=nearestPitch(h.root,72,65,80),fifth=nearestPitch((h.root+7)%12,root+7,65,88);
 tone(midiHz(root),.18,.07,'triangle');
 tone(midiHz(fifth),.27,.045,'triangle',midiHz(fifth),.13);
 const final=midiHz(root+12);tone(final,.35,.05,'sine',final,.26);
}
function missSound(){cutBeat();splash('MISS');tone(138,.24,.068,'sine',47,0,.006);tone(83,.30,.028,'triangle',53,0,.018)}
// Media element playback is started from the release gesture, not from the render loop.
// Independent WebAudio gains keep BGM and effects volume controls effective on mobile.
function setBgmTarget(value,tc=.06){value=Math.max(0,Math.min(1,value));if(bgmGain&&audio){if(Math.abs(lastBgmTarget-value)>.003||value===0&&lastBgmTarget!==0){lastBgmTarget=value;try{bgmGain.gain.setTargetAtTime(value,audio.currentTime,tc)}catch(e){bgmGain.gain.value=value}}}else {try{bgm.volume=value}catch(e){}}}
function ordinaryBgmTarget(){return sound&&!document.hidden?bgmLevel*.78:0}
function ensureBgmPlaying(){if(bgmState!=='playing'||!sound||document.hidden||bgmLevel<=0||bgmPlayPending||!bgm.paused)return;
 const epoch=bgmEpoch;bgmPlayPending=true;try{const p=bgm.play();if(p&&typeof p.then==='function')p.then(()=>{if(epoch===bgmEpoch)bgmPlayPending=false;if(bgmState==='idle'||!sound||document.hidden||bgmLevel<=0)bgm.pause()}).catch(()=>{if(epoch===bgmEpoch)bgmPlayPending=false});else bgmPlayPending=false}catch(e){bgmPlayPending=false}
}
function stopBgm(){bgmEpoch++;bgmState='idle';bgmPlayPending=false;bgmDuckUntil=0;bgmFadeStart=bgmFadeEnd=0;setBgmTarget(0,.025);try{bgm.pause();bgm.currentTime=0}catch(e){}}
function startBgm(){stopBgm();bgmState='playing';setBgmTarget(ordinaryBgmTarget(),.07);ensureBgmPlaying()}
function fadeBgm(){if(bgmState!=='playing')return;bgmState='fading';bgmFadeStart=performance.now();bgmFadeEnd=bgmFadeStart+580;lastBgmTarget=-1;
 if(!sound||document.hidden||bgm.paused){stopBgm();return}setBgmTarget(0,.13)}
function updateBgm(){const now=performance.now();if(bgmState==='fading'){if(now>=bgmFadeEnd){stopBgm();return}if(!bgmGain)setBgmTarget(ordinaryBgmTarget()*Math.max(0,(bgmFadeEnd-now)/(bgmFadeEnd-bgmFadeStart)));return}
 if(bgmState==='playing'){setBgmTarget(ordinaryBgmTarget()*(now<bgmDuckUntil?.63:1),now<bgmDuckUntil?.010:.070)}}
function applyAudioLevels(){if(master&&audio)master.gain.setTargetAtTime(sound&&!document.hidden?.78*sfxLevel:0,audio.currentTime,.035);
 if(!sound||bgmLevel===0||document.hidden){setBgmTarget(0,.025);try{bgm.pause()}catch(e){}if(bgmState==='fading')stopBgm()}
 else if(bgmState==='playing'){setBgmTarget(ordinaryBgmTarget(),.05);ensureBgmPlaying()}
}
function setPanel(open){panelOpen=open;$('audioPanel').classList.toggle('hidden',!open);$('sound').setAttribute('aria-expanded',String(open))}
function saveAudio(){try{localStorage.setItem('skip-debug-v035-audio',sound?'on':'off');localStorage.setItem('skip-debug-v035-bgm-volume',String(bgmLevel));localStorage.setItem('skip-debug-v035-sfx-volume',String(sfxLevel))}catch(e){}}
function syncMixer(){const b=Math.round(bgmLevel*100),s=Math.round(sfxLevel*100);$('bgmVolume').value=String(b);$('sfxVolume').value=String(s);$('bgmValue').textContent=b+'%';$('sfxValue').textContent=s+'%';$('sound').textContent=sound?'♪':'×';$('audioMute').textContent=sound?'音声 ON':'音声 OFF';$('audioMute').setAttribute('aria-pressed',String(sound))}
$('sound').onclick=()=>setPanel(!panelOpen);$('audioClose').onclick=()=>setPanel(false);$('dataSettings').onclick=openData;
$('audioMute').onclick=()=>{sound=!sound;if(sound)audioInit();saveAudio();syncMixer();applyAudioLevels()};
$('bgmVolume').oninput=e=>{bgmLevel=Math.max(0,Math.min(1,Number(e.target.value)/100));if(sound)audioInit();saveAudio();syncMixer();applyAudioLevels()};
$('sfxVolume').oninput=e=>{sfxLevel=Math.max(0,Math.min(1,Number(e.target.value)/100));if(sound)audioInit();saveAudio();syncMixer();applyAudioLevels()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sound&&audio&&audio.state==='suspended')audio.resume().catch(()=>{});applyAudioLevels()});
syncMixer();
function makeNoiseBed(type,hz,q){
 const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=noiseBuffer;source.loop=true;filter.type=type;filter.frequency.value=hz;filter.Q.value=q;gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(master);source.start();return {filter,gain};
}
function makePad(f){const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.value=f;gain.gain.value=0;osc.connect(gain);gain.connect(master);osc.start();return gain;}
let lastAmbience=-Infinity,approach=null,lastApproach=-Infinity;
function approachUpdate(){
 if(!audio||!master||!noiseBuffer)return;
 try{
  const t=audio.currentTime;if(t-lastApproach<.022)return;lastApproach=t;
  if(!approach){
   approach=makeNoiseBed('bandpass',380,2.4);
   const osc=audio.createOscillator(),g=audio.createGain();osc.type='sine';osc.frequency.value=270;g.gain.value=0;
   osc.connect(g);g.connect(master);osc.start();approach.osc=osc;approach.whistle=g;
  }
  const active=sound&&!document.hidden&&mode==='flying';
  // Same simulation ETA as the ring; flatten the final approach and use
  // soft smoothing so there is no audible exact timing marker or beep.
  const u=active?clamp(1-contactETA()/.48,0,1):0;
  const rise=u*u*(3-2*u);
  const color=280*Math.pow(2.7,Math.min(.92,rise));
  const volume=active?.004*rise*(1-.4*Math.pow(u,6)):0;
  approach.filter.frequency.setTargetAtTime(color,t,.045);
  approach.gain.gain.setTargetAtTime(volume,t,.047);
  approach.osc.frequency.setTargetAtTime(240*Math.pow(2.1,Math.min(.92,rise)),t,.052);
  approach.whistle.gain.setTargetAtTime(0,t,.055);
 }catch(e){}
}

function windUpdate(){
 if(!audio||!master||!noiseBuffer)return;try{const t=audio.currentTime;if(t-lastAmbience<.09)return;lastAmbience=t;
 if(!ambience)ambience={water:makeNoiseBed('lowpass',470,.65),wind:makeNoiseBed('bandpass',260,.7)};
 const live=sound&&!document.hidden,playing=live&&mode==='flying',k=playing?speedTier():0;
 const swell=.72+.28*Math.sin(t*.78)+.10*Math.sin(t*1.61);
 ambience.water.gain.gain.setTargetAtTime(live?.028*swell:0,t,.22);
 ambience.water.filter.frequency.setTargetAtTime(390+95*swell,t,.4);
 ambience.wind.gain.gain.setTargetAtTime(k*.009,t,.12);ambience.wind.filter.frequency.setTargetAtTime(260+k*260,t,.12);
 
 }catch(e){}
}
function resize(){let r=stage.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,2);c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
new ResizeObserver(resize).observe(stage);resize();
const baseWave=(x,t)=>.20*Math.sin(x*.54-t*2.0)+.10*Math.sin(x*1.12+t*1.45)+.07*Math.sin(x*.23-t*.8);
function waveIntensity(x){if(runMode!=='endless'||x<=150)return 0;const smooth=u=>u*u*(3-2*u);if(x<300)return .45*smooth((x-150)/150);if(x<500)return .45+.45*smooth((x-300)/200);if(x<1000)return .9+.6*smooth((x-500)/500);return 1.5+.8*(1-Math.exp(-(x-1000)/1300))}
const wave=(x,t)=>{const w=baseWave(x,t),a=waveIntensity(x);return a===0?w:w*(1+.4*a)+a*(.13*Math.sin(x*.17-t*1.2)+.09*Math.sin(x*.88+t*2.1+1))};
const nextGoal=m=>runMode==='course'?Math.min(BANK,m+50):m<300?300:m<500?500:m<1000?1000:m+500;
function visibleGates(center,span){if(runMode==='course')return [50,100];const gs=[150,300,500,1000];for(let m=Math.max(1500,Math.floor((center-span)/500)*500);m<=center+span+10;m+=500)gs.push(m);return gs}
const slope=(x,t)=>(wave(x+.12,t)-wave(x-.12,t))/.24;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function reset(){debugAutoReset();traitState=newTraitState();openingStretchSteps=0;trophyRun={hopTaps:0,multiTap:false,earlyMiss:false,firstNoTap:false,hadMiss:false,recovered:false};comboPulse=0;milestonePulse=0;displayMilestone=0;rainbowPower=0;rainbowPhase=0;impactEffects=[];edgePulse=0;stopBgm();setPanel(false);cutBeat();lastBeatAt=-Infinity;cueCursor=60;lastCueIndex=-1;zoom=1;launchZoomDuration=.23;releasedCharge=0;releasedPose=0;attempted=false;chain=0;goal=runMode==='endless'?150:50;flightAge=0;landingAge=0;sinkingAge=0;clearTime=0;goalFlash=0;grade='';pending=null;comboFlash=0;topSpeed=0;perfectCount=0;settledCount=0;maxChain=0;$('goal').textContent='次の目標 '+goal+' m';$('goalFlash').textContent='';stone={x:0,y:1.2,vx:0,vy:0};camera=0;skips=0;charge=0;buffer=-99;impact=-99;particles=[];ripples=[];trail=[];flash=0;shown=0;feedback.textContent='';$('distance').textContent='0.0';$('count').textContent='0'}
const powerAt=ms=>1-Math.abs(1-((Math.max(0,ms)/1050)%2));
// The six wind-up cels play once using hold duration, not the oscillating power.
const chargePoseAt=ms=>6*smooth01(Math.max(0,ms)/360);
const chargePoseNow=()=>chargePoseAt(performance.now()-chargeStart);
function begin(st=byId(selected.id),startedAt=null){prepareStone(st);stage.classList.remove('panel-open');reset();mode='charging';syncHeader();chargeStart=startedAt??performance.now();ov.classList.add('hidden');btn.textContent='離して投げる';$('hint').textContent='円が満ちる瞬間に離す';audioInit()}
function launch(debugHeldMs=null){if(mode!=='charging')return;const heldMs=debugHeldMs??(performance.now()-chargeStart);charge=powerAt(heldMs);releasedPose=chargePoseAt(heldMs);stone.vx=Math.min(selected.cap,(16+charge*12)*selected.initial*(1+runBonuses.force));flightAge=0;time=0;topSpeed=stone.vx;stone.vy=(1.9+charge*.8)*Math.sqrt(selected.hop);if(runBonuses.carry){const oldT=(stone.vy+Math.sqrt(stone.vy*stone.vy+24*1.2))/12,newT=oldT*(1+runBonuses.carry);stone.vy=(6*newT*newT-1.2)/newT;}stone.y=1.2;mode='flying';releasedCharge=charge;const firstETA=contactETA();
 // Finish the stretch at least 0.32 real seconds before contact. PERFECT/GOOD windows stay untouched.
 openingStretchSteps=Math.max(0,Math.floor((firstETA-.32*FLIGHT_RATE)/FIXED_DT));
 launchZoomDuration=Math.max(0,Math.min(.23,firstETA/FLIGHT_RATE-.20));syncHeader();startBgm();btn.textContent='水面でタップ';$('hint').textContent='石の周囲の円が重なったらタップ';tone(104,.08,.045,'sine',56,0,.003);if(charge>=.92){say("MAX POWER!");tone(840,.05,.025,'triangle',540,0,.003)}}
// Keep pointer capture on the persistent main element while the lobby DOM is replaced.
const inputFrame=document.querySelector('main');
let shoreHold=false,shoreKey=null,resultHold=false;
function beginShoreHold(e){
 const fromResult=mode==='over',start=e.target?.closest?.(fromResult?'#retrySame':'#startStone');
 if(!['shore','over'].includes(mode)||!start||start.disabled||holdId!==null)return false;
 if(e.button!==undefined&&e.button!==0)return false;
 const st=fromResult?byId(lastResult?.stoneId||selected.id):shoreChoices.find(st=>st.id===shoreSelectedId);if(!st)return false;
 if(panelOpen){setPanel(false);return false}
 if(e.cancelable)e.preventDefault();
 const startedAt=performance.now();
 holdId=e.pointerId??'key';shoreHold=true;resultHold=fromResult;shoreKey=e.pointerId===undefined?e.code:null;
 if(e.pointerId!==undefined){try{inputFrame.setPointerCapture(e.pointerId)}catch(_){}}
 ov.innerHTML='';
 begin(st,startedAt);
 return true;
}
function inputDown(e){if(mode==='shore'||mode==='over'){beginShoreHold(e);return;}if(e.target?.closest?.("button,input,label,#audioPanel")||!["ready","charging","flying"].includes(mode))return;if(panelOpen){setPanel(false);if(mode!=="flying")return;}if(e.button!==undefined&&e.button!==0)return;if(e.cancelable)e.preventDefault();if(holdId!==null)return;holdId=e.pointerId??'key';try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}audioInit();if(mode==='ready')begin();else if(mode==='flying'){trophyRun.hopTaps++;if(trophyRun.hopTaps>=3)trophyRun.multiTap=true;ensureBgmPlaying();if(pending){const age=clock-pending.at;settle(judgeTiming(age,pending.windows));return;}if(clock-impact<=.30*FLIGHT_RATE||attempted)return;attempted=true;const eta=contactETA();grade=judgeTiming(eta,timingWindows());if(grade==='MISS'){say('MISS');cutBeat();}else{strike(chain,grade==='PERFECT');}}}
function inputUp(e){
 if(holdId!==(e.pointerId??'key')||(shoreHold&&shoreKey&&e.code!==shoreKey))return;
 holdId=null;shoreHold=false;shoreKey=null;resultHold=false;
 if(mode==='charging')launch()
}
function cancel(e){
 if(holdId!==(e.pointerId??'key'))return;
 holdId=null;const fromShore=shoreHold,fromResult=resultHold;shoreHold=false;shoreKey=null;resultHold=false;
 if(mode==='charging'){
  if(fromResult){mode='over';renderResult();return}if(fromShore){showShore(false);return}
  mode='ready';syncHeader();ov.classList.remove('hidden');btn.textContent='長押しでチャージ';$('hint').textContent='離すと投げる';charge=0;
 }
}
inputFrame.addEventListener('pointerdown',inputDown);
window.addEventListener('pointerup',inputUp);
window.addEventListener('pointercancel',cancel);
inputFrame.addEventListener('lostpointercapture',e=>{if(e.target===inputFrame)cancel(e)});
inputFrame.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='Space'||(e.code==='Enter'&&['shore','over'].includes(mode)&&e.target?.closest?.('#startStone,#retrySame'))){e.preventDefault();inputDown(e)}
});
window.addEventListener('keyup',e=>{
 if(e.code==='Space'||(e.code==='Enter'&&shoreKey==='Enter')){e.preventDefault();inputUp(e)}
});
window.addEventListener('blur',()=>{
 if(shoreHold){cancel({pointerId:holdId==='key'?undefined:holdId});return}
 if(mode==='charging'){cancel({pointerId:holdId==='key'?undefined:holdId});return}holdId=null;
});
function burst(x,y,quality){ripples.push({x,y,t:0,quality});for(let i=0;i<18+quality*10+speedTier()*7;i++){particles.push({x,y,vx:(Math.random()-.5)*6,vy:Math.random()*4+1,age:0,life:.35+Math.random()*.5,r:1+Math.random()*2})}}
function say(s){feedback.textContent=/^(PERFECT|GOOD)(?:[! ·]|$)/.test(s)?s.split(/[! ·]/)[0]:s;feedback.style.color=s.startsWith('PERFECT')||s.startsWith('MAX')?'#ffe38c':s.startsWith('GOOD')?'#91ffd2':s==='MISS'?'#ffad9e':'#f1f9f6';flash=s.startsWith('MAX')?.38:.28}
function traitContact(){
 return {number:skips+1,chain,high:traitState.hopHigh,low:traitState.hopLow,shell:traitState.shellPerfect,debt:traitState.jadeDebt,windows:timingWindows()};
}
function traitOutcome(v,grade,contact){
 const id=selected.id,perfect=grade==='PERFECT',good=grade==='GOOD';
 let multiplier=perfect?selected.accel:good?.97:selected.miss,extra=0,notice='';
 if(runMode==='endless'){
  if(good&&id==='river'){multiplier=.985;notice='安定'}
  if(good&&id==='obsidian'&&v>=33){multiplier=.85;notice='暴走減速'}
  if(perfect&&id==='triangle'&&contact.high){multiplier+=.04;notice='高跳躍 BONUS'}
  if(perfect&&id==='shell'&&contact.number%3===0&&contact.shell===2){multiplier+=.07;notice='三拍 BONUS'}
  if(perfect&&id==='jade'&&contact.debt>0){extra=contact.debt;notice='速度回復'}
  if(perfect&&id==='shard'){multiplier+=.035;notice='爆発加速'}
  if(id==='white'&&(perfect||good)&&(contact.chain+1)%10===0&&contact.chain<30)notice='速度基準 解放 '+((contact.chain+1)/10)+'/3';
 }
 const reference=speedLimit(selected,contact.chain+(perfect||good?1:0));
 if(runMode!=='endless')return {speed:Math.min(reference,v*multiplier+extra),limit:reference,notice};
 const limit=endlessSafetyLimit(reference);
 // All positive PERFECT gains (including additive trait bonuses) taper together.
 // GOOD/MISS penalties and jade's one-time recovery are not weakened.
 const scale=multiplier>1?softAccelerationScale(v,reference):1;
 const gained=v*(multiplier-1)*scale;
 return {speed:Math.min(limit,v+gained+extra),limit,notice};
}
function speedAfter(v,favorable,grade,contact=traitContact()){
 if(runMode!=='endless')return Math.min(selected.cap,v*(grade==='PERFECT'?selected.accel:grade==='GOOD'?.97:selected.miss));
 return traitOutcome(v,grade,contact).speed;
}
function settle(result){
 const p=pending;if(!p)return;pending=null;
 if(result!=='PERFECT'&&result!=='GOOD')result='MISS';
 if(result==='MISS'){if(skips===1&&trophyRun.hopTaps===0)trophyRun.firstNoTap=true;if(p.early)trophyRun.earlyMiss=true;trophyRun.hadMiss=true}
 else if(result==='PERFECT'&&trophyRun.hadMiss)trophyRun.recovered=true;
 trophyRun.hopTaps=0;
 const good=result==='PERFECT'||result==='GOOD',endless=runMode==='endless',perfect=result==='PERFECT';
 const shielded=endless&&selected.id==='heavy'&&result==='MISS'&&traitState.shield>0;
 if(endless&&result==='MISS'&&!shielded){settledCount++;chain=0;say('MISS');missSound();beginSinking();return}
 const decay=Math.pow(.985,Math.max(0,clock-p.at)*(endless?endlessResistance(selected):1));
 if(endless){
  const outcome=traitOutcome(p.v,result,p.contact);
  stone.vx=clamp(stone.vx+(outcome.speed-p.v)*decay,0,outcome.limit);
  if(shielded){traitState.shield=0;stone.vx=Math.max(5,stone.vx);traitNotice('耐久発動 · 残り0回')}
  if(selected.id==='flat')traitState.slide=perfect;
  if(selected.id==='shell')traitState.shellPerfect=p.contact.number%3===0?0:perfect?p.contact.shell+1:p.contact.shell;
  if(selected.id==='jade')traitState.jadeDebt=result==='GOOD'?Math.max(0,p.v-outcome.speed):0;
  if(selected.id==='pumice'&&result==='GOOD'){stone.vy-=p.reboundVy*.28;traitNotice('反発低下')}
  if(outcome.notice)traitNotice(outcome.notice);
 }else stone.vx=clamp(stone.vx+(speedAfter(p.v,p.favorable,result)-p.v)*decay,0,selected.cap);
 settledCount++;if(result==='PERFECT')perfectCount++;topSpeed=Math.max(topSpeed,stone.vx);
 if(good){chain++;maxChain=Math.max(maxChain,chain);say(result+(chain>=2?' · '+chain+' CHAIN!':'!'));if(!p.cuePlayed)strike(chain-1,result==='PERFECT');comboPulse=1;if(comboMilestone(chain)){displayMilestone=chain;milestonePulse=1.05;comboFlash=.32}if(p.ripple){p.ripple.quality=1;p.ripple.t=0;p.ripple.combo=chain;p.ripple.perfect=result==='PERFECT'}}
 else{chain=0;comboPulse=0;milestonePulse=0;say('MISS');missSound()}
 if(stone.vx<5&&!good&&!shielded){if(runMode==='endless')beginSinking();else finish()}
}
function hit(){
 if(pending){settle('MISS');if(mode!=='flying')return;}
 const intensity=waveIntensity(stone.x);const favorable=clamp(1+slope(stone.x,time)*1.7,.72-.10*Math.min(1,intensity),1.29+.13*Math.min(1,intensity));
 const good=attempted&&(grade==='GOOD'||grade==='PERFECT'),v=stone.vx,result=grade,contact=traitContact();
 if(runMode==='endless')traitState.slide=false;
 skips++;$('count').textContent=skips;
 // At contact, an unjudged tap uses the expected successful rebound. Late inputs still adjust only horizontal speed; this removes the short-hop advantage of always tapping late.
 const heightSpeed=good?speedAfter(v,favorable,result,contact):!attempted?speedAfter(v,favorable,'PERFECT',contact):v;
 const heightFactor=1+.5*clamp(heightSpeed/45,0,1);
 const i=skips-1, rhythm=selected.rhythm==='alternate'?(i%2===0?1:-1):selected.rhythm==='triple'?([1,-.8,.05][i%3]):Math.sin(i*2.4+stone.x*.5);
 stone.vy=Math.max(2.35,(good||!attempted?2.8:2.15)*favorable)*Math.sqrt(heightFactor)*selected.hop*(1+selected.irregular*rhythm)*Math.sqrt(1+runBonuses.spin);
 stone.y=wave(stone.x,time)+.08;
 impact=clock;buffer=-99;
 burst(stone.x,stone.y,good?1:0);
 pending={at:clock,v,favorable,early:attempted&&!good,cuePlayed:good,ripple:ripples[ripples.length-1],contact,windows:contact.windows,reboundVy:stone.vy};
 if(runMode==='endless'){traitState.hopHigh=rhythm>.25;traitState.hopLow=selected.rhythm==='alternate'&&rhythm<0}
 attempted=false;grade='';
 if(good)settle(result);else if(pending.early)settle('MISS');
}
function beginSinking(){fadeBgm();mode='sinking';sinkingAge=0;sinkingStart=stone.y;stone.vx=0;stone.vy=0;shown=stone.x;$('distance').textContent=shown.toFixed(1);syncHeader();burst(stone.x,wave(stone.x,time),0)}
function finish(cleared=false){
 if(mode==='over')return;fadeBgm();const endless=runMode==='endless',wasUnlocked=endlessUnlocked();
 mode='over';feedback.style.opacity='0';$('goalFlash').style.opacity='0';shown=endless?stone.x:cleared?BANK:Math.min(BANK,stone.x);if(pending){settledCount++;pending=null}
 const rate=settledCount?Math.round(100*perfectCount/settledCount):0,timeTaken=cleared?clearTime:flightAge/FLIGHT_RATE;
 const records=modeRecords(),old=records[selected.id],first=!knownStone(selected.id),record=!old||shown>old.best,firstClear=cleared&&!stoneCleared(selected.id);
 const prevBest=old?.best??null;const r=old||{best:0,attempts:0,...(!endless?{cleared:false}:{})};r.attempts++;r.best=Math.max(r.best,shown);
 if(cleared){r.cleared=true;r.bestTime=Math.min(r.bestTime??Infinity,timeTaken);r.bestPerfect=Math.max(r.bestPerfect??0,rate);r.minSkips=Math.min(r.minSkips??Infinity,skips)}
 if(endless){r.bestPerfect=Math.max(r.bestPerfect??0,rate);r.maxChain=Math.max(r.maxChain??0,maxChain);r.maxSkips=Math.max(r.maxSkips??0,skips);if(record)r.bestTime=timeTaken}
 r.maxChain=Math.max(r.maxChain??0,maxChain);
 records[selected.id]=r;
 const prior=collection.failStreak;
 collection.failStreak=!endless&&!cleared?{stone:selected.id,count:Math.min(3,prior.stone===selected.id?prior.count+1:1)}:{stone:null,count:0};
 const exp=giveExperience(shown,perfectCount,cleared,selected.id,timeTaken,rate),
 awards=awardTrophies({...trophyRun,runMode,shown,cleared,perfectCount,maxChain,topSpeed,charge:releasedCharge});saveCollection();
 lastResult={stone:selected.name,stoneId:selected.id,priorBest:prevBest,shown,cleared,timeTaken,rate,skips,maxChain,topSpeed,record,first,firstClear,runMode,awards,exp,enhanced:growthEnabled,profile:debugProfile,unlockEndless:!wasUnlocked&&endlessUnlocked()};
 $('distance').textContent=shown.toFixed(1);syncHeader();renderResult();cutBeat();
}
function resultXPMarkup(r){if(!r.exp)return '';const e=r.exp;
 return '<div class="result-xp"><div class="xp-top"><span>プレイヤー Lv.'+e.playerLevel+(e.playerLevels?' ↑':'')+'</span><b class="'+(e.playerLevel===50?'max-level':'')+'">'+(e.playerLevel===50?'MAX':'+'+e.player+' EXP')+'</b></div><div class="xp-bar"><i style="--exp:'+Math.min(100,growth.player.level===50?100:100*growth.player.xp/Math.max(1,xpNeed(growth.player.level,true)))+'%"></i></div><div class="xp-top"><span>'+r.stone+' Lv.'+e.stoneLevel+(e.stoneLevels?' ↑':'')+'</span><b class="'+(e.stoneLevel===50?'max-level':'')+'">'+(e.stoneLevel===50?'MAX':'+'+e.stone+' EXP')+'</b></div><div class="xp-bar"><i style="--exp:'+Math.min(100,stoneProgress(r.stoneId||selected.id).level===50?100:100*stoneProgress(r.stoneId||selected.id).xp/Math.max(1,xpNeed(stoneProgress(r.stoneId||selected.id).level,false)))+'%"></i></div></div>'+(e.playerMax?'<div class="award-notice max-level final-growth-notice"><b>プレイヤー Lv.50 MAX！</b><small>全能力 最終強化 完了</small><div>'+GROWTH_ABILITIES.map(a=>'<span>'+a.effect+' '+bonusText(a.cap)+'</span>').join('')+'</div></div>':'')+(e.stoneMax?'<div class="award-notice max-level">'+r.stone+' 育成完了！</div>':'');
}
function renderResult(){
 const r=lastResult;if(!r){showShore();return}
 if(growth.player.pending.length||growth.player.maxPending){showUpgrade('result');return}
 const endless=r.runMode==='endless',delta=r.priorBest===null?'最初の記録':r.record?'自己ベスト ＋'+(r.shown-r.priorBest).toFixed(1)+' m':'自己ベストまで '+Math.max(0,r.priorBest-r.shown).toFixed(1)+' m',title=r.cleared?'対岸到達！':r.record?'新記録！':'RESULT';
 const text='水切り SKIP 0.35 | '+(endless?'ENDLESS':'150m')+' | '+(r.enhanced?(r.profile==='boost'?'強化案':'従来育成'):'腕試し')+' | '+r.stone+' | '+(r.cleared?'CLEAR ':'')+r.shown.toFixed(1)+'m | '+r.timeTaken.toFixed(2)+'秒 | PERFECT '+r.rate+'% | '+r.skips+' SKIPS | MAX '+r.maxChain+' CHAIN';
 showPanel('<div class="glass result-page"><div class="result-scroll"><div class="result-name">'+(endless?'ENDLESS':'対岸 150m')+' · '+(r.enhanced?(r.profile==='boost'?'強化案':'従来育成'):'腕試し')+' · '+r.stone+(r.first?' · 図鑑登録！':'')+'</div><div class="result-heading'+(r.cleared&&heroReady()?' with-hero':'')+'"><div class="result-copy"><h2 class="'+(r.cleared||r.record?'result-achievement':'')+'">'+title+'</h2><strong>'+r.shown.toFixed(1)+' <small style="font-size:22px">'+(endless?'m':'/ 150 m')+'</small></strong></div>'+(r.cleared?clearHeroMarkup():'')+'</div><p id="recordDelta" class="'+(r.record?'new-best':'')+'">'+delta+'</p>'+(!endless?'<div class="result-route"><i style="width:'+Math.min(100,r.shown/BANK*100)+'%"></i></div>':'')+'<div class="result-stats"><div><small>タイム</small><b>'+r.timeTaken.toFixed(2)+' 秒</b></div><div><small>PERFECT</small><b>'+r.rate+'%</b></div><div><small>跳躍回数</small><b>'+r.skips+'</b></div><div><small>最大コンボ</small><b>'+r.maxChain+'</b></div></div><p>最高速度 '+(r.topSpeed*FLIGHT_RATE).toFixed(1)+' m/s</p>'+resultXPMarkup(r)+(r.unlockEndless?'<div class="award-notice">エンドレス解放！</div>':'')+(r.awards.length?'<div class="award-notice new-trophy-notice"><b>🏆 トロフィー '+r.awards.length+'個獲得</b><div class="new-trophy-list">'+r.awards.map(a=>'<span>'+a+'</span>').join('')+'</div></div>':'')+'</div><div class="result-actions"><button id="retrySame">もう一投<small>長押し → 離す</small></button><button class="secondary" id="retryResult">河原へ</button><button class="secondary" id="copyResult">結果コピー</button><button class="secondary" id="resultTrophies">トロフィー</button></div></div>');
 $('retrySame').onclick=e=>{if(e.detail===0&&mode==='over')readyWith(byId(lastResult.stoneId||selected.id))};$('retryResult').onclick=()=>showShore(true);$('resultTrophies').onclick=openTrophies;$('copyResult').onclick=async()=>{try{await navigator.clipboard.writeText(text+' https://kuronekogataloco-pixel.github.io/Mizukiri/v035/');$('copyResult').textContent='コピー済み'}catch(e){$('copyResult').textContent='コピー失敗'}};
}
function beginLanding(previousX,dt){
 fadeBgm();cutBeat();
 clearTime=(flightAge-dt+dt*clamp((BANK-previousX)/Math.max(.0001,stone.x-previousX),0,1))/FLIGHT_RATE;
 mode='landing';landingAge=0;landingStart=stone.y;stone.x=BANK;shown=BANK;$('distance').textContent='150.0';$('goal').textContent='対岸到達！';goalFlash=1.4;$('goalFlash').textContent='CLEAR!';comboFlash=.5;
 if(pending){settledCount++;pending=null}
 clearHarmony();
}
function step(dt){debugAutoStep();clock+=dt;time+=dt;const fxdt=mode==='flying'?dt/FLIGHT_RATE:dt;const target=mode==='flying'&&speedTier()===3?1:0;rainbowPower+=(target-rainbowPower)*(1-Math.exp(-fxdt*(target?13:4)));rainbowPhase+=fxdt*.24;edgePulse=Math.max(0,edgePulse-fxdt*1.7);for(const fx of impactEffects)fx.age+=fxdt;impactEffects=impactEffects.filter(fx=>fx.age<fx.life);comboPulse=Math.max(0,comboPulse-dt*2.2);milestonePulse=Math.max(0,milestonePulse-dt);flash=Math.max(0,flash-dt);comboFlash=Math.max(0,comboFlash-dt);if(mode==='charging')charge=powerAt(performance.now()-chargeStart);
if(mode==='flying'&&pending&&clock-pending.at>pending.windows.good)settle('MISS');
if(mode==='sinking'){sinkingAge+=dt;const u=clamp(sinkingAge/.32,0,1);stone.y=sinkingStart*(1-u)+(wave(stone.x,time)-.35)*u;camera+=(stone.x-camera)*Math.min(1,dt*12);if(u>=1)finish(false)}
if(mode==='landing'){landingAge+=dt;const u=clamp(landingAge/.48,0,1);stone.x=BANK+1.15*u;stone.y=landingStart*(1-u)+.30*u+.3*Math.sin(Math.PI*u);camera+=(stone.x-camera)*Math.min(1,dt*10);if(u>=1)finish(true)}
if(mode==='flying'){flightAge+=dt;const previousX=stone.x;stone.x+=stone.vx*dt;stone.y+=stone.vy*dt;stone.vy-=12*dt;stone.vx=dragVelocity(stone.vx,flightAge,dt);let surface=wave(stone.x,time);
if(runMode==='course'&&stone.x>=BANK){beginLanding(previousX,dt)}else if(stone.vx<=0){if(runMode==='endless')beginSinking();else finish(false)}else{
if(stone.x>=goal&&(runMode==='endless'||goal<BANK)){const reached=goal;goal=nextGoal(goal);goalFlash=1.8;$('goalFlash').textContent=reached+' m 突破！';$('goal').textContent='次の目標 '+goal+' m';/* milestone: visual only */}
if(stone.y<=surface){if(clock-impact<MIN_HOP){stone.y=surface+.08;}else{hit()}}}
if(mode==='flying'){camera+=(stone.x-camera)*Math.min(1,dt*25);shown=stone.x;if(trail.length===0||clock-trail[trail.length-1].t>.024){trail.push({x:stone.x,y:stone.y,t:clock});if(trail.length>32)trail.shift()}}}
for(let p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=12*dt;p.age+=dt}particles=particles.filter(p=>p.age<p.life);for(let r of ripples)r.t+=dt;ripples=ripples.filter(r=>r.t<1.1)}
function timingWindows(){
 let perfect=.08;
 if(runMode==='endless'){
  if(selected.id==='round'||selected.id==='ripple'&&traitState.hopLow)perfect=.11;
  else if(selected.id==='shard')perfect=.06;
 }
 return {perfect:perfect*FLIGHT_RATE,good:.18*FLIGHT_RATE};
}
function judgeTiming(dt,windows=timingWindows()){
 // Match original real-second comparisons in course mode exactly.
 if(runMode!=='endless'){const t=dt/FLIGHT_RATE;return t<=.08?'PERFECT':t<=.18?'GOOD':'MISS'}
 return dt<=windows.perfect?'PERFECT':dt<=windows.good?'GOOD':'MISS';
}
let predictionCache=null;
function contactPrediction(){
 const key=[clock,time,flightAge,stone.x,stone.y,stone.vx,stone.vy,impact,runMode,selected.id,selected.drag,traitState.slide];
 if(predictionCache&&key.every((v,i)=>v===predictionCache.key[i]))return predictionCache.value;
 const remember=value=>{predictionCache={key,value};return value};
 let x=stone.x,y=stone.y,vx=stone.vx,vy=stone.vy,t=time;
 const steps=runMode==='endless'||(debugProfile==='boost'&&(runBonuses.carry||runBonuses.spin))?480:240;
 for(let i=1;i<=steps;i++){t+=1/120;x+=vx/120;y+=vy/120;vy-=12/120;vx=dragVelocity(vx,flightAge+i/120,1/120);
 if(y<=wave(x,t)){if(clock+i/120-impact<MIN_HOP)y=wave(x,t)+.08;else return remember({eta:i/120,x,y:wave(x,t)});}}
 return remember({eta:steps/120,x,y:wave(x,t)});
}
function contactETA(){return contactPrediction().eta}
function ringRadius(eta){return (25+clamp(eta/.48,0,1)*40)*zoom}
// The palette and celestial positions follow the same continuous 90-second clock.
// Each neighboring palette uses smooth interpolation, including the midnight/dawn wrap.
const DAY_PALETTES=[
 [0, ['#536b99','#bd829d','#f3b48b','#c39194','#847f94','#536b83','#638b9b','#283b5b']],
 [.105,['#73a1bb','#c4dcd4','#f5dda8','#9dbeb0','#6f9d9b','#507f86','#58b2b7','#184d66']],
 [.25,['#5998c6','#bfdce4','#e6efda','#afc9b5','#77a5a7','#4c8392','#54b5c4','#195d78']],
 [.40,['#6c99c3','#e1c4b9','#ffdfac','#b0b8aa','#78989a','#557786','#60a4ad','#24516e']],
 [.50,['#695b8e','#d77b83','#ffb66e','#c1858b','#8a7489','#505573','#877a99','#3b405f']],
 [.60,['#283657','#706a95','#bd8292','#575a86','#404b71','#2a3e5e','#476b8c','#1a294b']],
 [.75,['#111d3c','#26395c','#405b74','#3c5270','#293e5b','#20354c','#315a77','#10243f']],
 [.90,['#243553','#655b86','#9b8fa9','#575a80','#43516c','#35445f','#4a6883','#233351']],
 [1,['#536b99','#bd829d','#f3b48b','#c39194','#847f94','#536b83','#638b9b','#283b5b']]
];
const rgbHex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const PALETTE_RGB=DAY_PALETTES.map(([t,colors])=>[t,colors.map(rgbHex)]);
const smooth01=x=>{let u=clamp(x,0,1);return u*u*(3-2*u)};
function dayScene(seconds){const phase=((seconds/90)%1+1)%1;let index=1;while(index<PALETTE_RGB.length-1&&phase>PALETTE_RGB[index][0])index++;
 const [a,colors]=PALETTE_RGB[index-1],[b,next]=PALETTE_RGB[index],u=smooth01((phase-a)/(b-a));const palette=colors.map((c,i)=>'rgb('+c.map((v,j)=>Math.round(v+(next[i][j]-v)*u)).join(',')+')');
 const celestial=(p)=>{const angle=p*2*Math.PI,alt=Math.sin(angle);return {xx:.06+.88*(1-Math.cos(angle))*.5,yy:.508-.365*alt,alt,alpha:smooth01((alt+.04)/.18)}};
 const sun=celestial(phase),moon=celestial((phase+.5)%1),night=smooth01((-sun.alt+.07)/.55);
 return {phase,palette,sun,moon,night};
}
const STAR_FIELD=Array.from({length:56},(_,i)=>({x:((i*73.347+19.3)%100)/100,y:.035+((i*37.83+8.91)%100)/100*.42,r:i%9===0?1.6:i%4===0?1.05:.65,phase:i*2.344}));
// Presentation-only throw pose. The actual launch always begins at x=0,y=1.2,
// on release, with the original velocities, physics and timing windows.
const launchProgress=()=>launchZoomDuration<=0?1:smooth01(flightAge/FLIGHT_RATE/launchZoomDuration);
function throwerHeight(scale){return clamp(scale*4.0,91,174)}
function stoneWidth(st){return Math.max(...st.points.map(p=>p[0]))-Math.min(...st.points.map(p=>p[0]))}
function legacyThrowerPose(sx,sy,scale){
 const h=throwerHeight(scale),flying=mode==='flying',age=flying?flightAge/FLIGHT_RATE:0,
  wind=mode==='charging'?chargePoseNow()/6:flying?releasedPose/6*(1-smooth01(age/.055)):0,
  release=flying?smooth01(age/.22):0,
  // Charge lowers the hips and draws the hand back. The underhand sweep
  // passes through the actual launch point without adding a gameplay delay.
  hand=[sx(0)-h*.18*wind+h*.14*release,sy(1.2)+h*.105*wind-h*.11*release],
  foot=[sx(-1.18),sy(.45)+9],lean=-.05*wind+.14*release;
 return {h,foot,hand,lean,wind,release}
}
function legacyDrawThrower(p){
 if(!p)return;const {h,foot,hand,lean,wind,release}=p,[x,y]=foot;if(x<-h*.68||x>W+h*.68)return;
 const P=(a,b)=>[x+a*h,y+b*h];
 // A stylized 3.5-head character: large head, compressed torso, bent knees.
 const dip=.065*wind+.01*(1-release),hip=P(-.075+lean*.55,-.33+dip),shoulder=P(.02+lean,-.56+dip),
 head=P(.09+lean,-.73+dip),neck=P(.045+lean,-.60+dip);
 const backFoot=P(-.235,-.016),frontFoot=P(.205,-.016),backKnee=P(-.205+release*.04,-.165),frontKnee=P(.17+.025*wind+release*.05,-.19);
 const ink='#233544',skin='#e2ae83',skinLight='#f7cc9f',skinShadow='#b77e62',hood='#427d91',hoodLight='#6ab3b5',hoodDark='#305465',pants='#344858',pantsLight='#566978',cap='#f29b54',capLight='#ffd184',capDark='#b66742',shoe='#f2e9d7';
 const line=(a,b,w,color)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=w*h;ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()};
 const chain=(pts,w,color)=>{ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.lineWidth=w*h;ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()};
 const oval=(pt,rx,ry,color,ang=0,outline=false)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(pt[0],pt[1],rx*h,ry*h,ang,0,Math.PI*2);ctx.fill();if(outline){ctx.strokeStyle=ink;ctx.lineWidth=h*.017;ctx.stroke()}};
 const shape=(points,color,outline=true)=>{ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=color;ctx.fill();if(outline){ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.lineWidth=h*.018;ctx.stroke()}};
 function shoeAt(pt,back){
  const xx=pt[0],yy=pt[1];const S=(a,b)=>[xx+a*h,yy+b*h];
  shape([S(-.075,-.038),S(.014,-.057),S(.045,-.025),S(.100,-.013),S(.112,.017),S(-.079,.017)],back?'#c8d2cf':shoe);
  line(S(-.067,.014),S(.105,.014),.023,'#f7f5e9');
  line(S(-.025,-.033),S(.017,-.024),.013,hoodDark);line(S(.006,-.028),S(.048,-.019),.012,hoodDark);
  line(S(-.052,-.027),S(-.018,-.028),.019,cap);
 }
 ctx.save();oval(P(-.005,.025),.35,.048,'rgba(23,40,48,.24)');
 // Bent knees and a planted wide stance; the hips transfer weight forward.
 chain([hip,backKnee,backFoot],.139,ink);chain([hip,backKnee,backFoot],.113,pants);
 chain([hip,frontKnee,frontFoot],.151,ink);chain([hip,frontKnee,frontFoot],.12,pantsLight);
 chain([hip,frontKnee],.051,pants);
 shoeAt(backFoot,true);shoeAt(frontFoot,false);
 // Counterbalancing arm and a visible lowered hood.
 const farShoulder=[shoulder[0]-h*.066,shoulder[1]+h*.025],farElbow=P(-.22-.055*wind,-.45+dip),farWrist=P(-.28-.025*release,-.35+dip);
 chain([farShoulder,farElbow,farWrist],.106,ink);chain([farShoulder,farElbow,farWrist],.083,hoodDark);oval(farWrist,.049,.038,skinShadow,.3,true);
 oval([shoulder[0]-h*.088,shoulder[1]+h*.033],.102,.083,hoodDark,-.6,true);
 // Rounded hoodie silhouette, pocket and drawstrings.
 const g=ctx.createLinearGradient(shoulder[0]-h*.12,shoulder[1],hip[0]+h*.16,hip[1]);g.addColorStop(0,hoodLight);g.addColorStop(.65,hood);g.addColorStop(1,hoodDark);
 ctx.fillStyle=g;ctx.strokeStyle=ink;ctx.lineWidth=h*.019;ctx.beginPath();ctx.moveTo(shoulder[0]-h*.102,shoulder[1]);ctx.quadraticCurveTo(shoulder[0],shoulder[1]-h*.074,shoulder[0]+h*.102,shoulder[1]+h*.001);ctx.quadraticCurveTo(hip[0]+h*.19,hip[1]-h*.09,hip[0]+h*.127,hip[1]+h*.027);ctx.quadraticCurveTo(hip[0],hip[1]+h*.062,hip[0]-h*.139,hip[1]+h*.023);ctx.quadraticCurveTo(hip[0]-h*.15,hip[1]-h*.10,shoulder[0]-h*.102,shoulder[1]);ctx.closePath();ctx.fill();ctx.stroke();
 line([hip[0]-h*.112,hip[1]+h*.013],[hip[0]+h*.11,hip[1]+h*.013],.028,hoodDark);
 line([hip[0]+h*.018,hip[1]-h*.071],[hip[0]+h*.073,hip[1]-h*.035],.016,hoodDark);
 line([shoulder[0]+h*.018,shoulder[1]+h*.013],[shoulder[0]+h*.043,shoulder[1]+h*.096],.011,'#ddecea');
 line([shoulder[0]+h*.053,shoulder[1]+h*.01],[shoulder[0]+h*.077,shoulder[1]+h*.077],.011,'#ddecea');
 oval(neck,.056,.048,skinShadow,0,true);
 // Soft, expressive profile and deliberately oversized cap.
 oval(head,.139,.138,skinShadow,-.11,true);oval([head[0]+h*.03,head[1]+h*.006],.115,.123,skinLight,-.1);
 oval([head[0]-h*.108,head[1]+h*.01],.043,.050,skin,-.1,true);oval([head[0]-h*.108,head[1]+h*.01],.019,.026,skinShadow,-.1);
 shape([[head[0]+h*.118,head[1]-h*.037],[head[0]+h*.156,head[1]+h*.015],[head[0]+h*.12,head[1]+h*.032]],skinLight,false);
 oval([head[0]+h*.063,head[1]-h*.026],.018,.027,'#263644',-.08);
 oval([head[0]+h*.069,head[1]-h*.037],.006,.008,'#fff8e8');
 line([head[0]+h*.036,head[1]-h*.064],[head[0]+h*.083,head[1]-h*.055],.014,ink);
 line([head[0]+h*.069,head[1]+h*.073],[head[0]+h*.101,head[1]+h*.065],.011,'#a76f57');
 oval([head[0]+h*.039,head[1]+h*.049],.029,.016,'#e9a18a',-.15);
 // Hair curls at the back and the distinctive sun-orange cap.
 oval([head[0]-h*.10,head[1]-h*.07],.056,.07,ink,-.2);oval([head[0]-h*.13,head[1]-h*.035],.029,.044,ink,-.3);
 ctx.beginPath();ctx.moveTo(head[0]-h*.142,head[1]-h*.056);ctx.bezierCurveTo(head[0]-h*.17,head[1]-h*.22,head[0]+h*.12,head[1]-h*.22,head[0]+h*.13,head[1]-h*.073);ctx.quadraticCurveTo(head[0],head[1]-h*.067,head[0]-h*.142,head[1]-h*.056);ctx.closePath();ctx.fillStyle=cap;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=h*.018;ctx.stroke();
 line([head[0]-h*.075,head[1]-h*.153],[head[0]+h*.018,head[1]-h*.163],.014,capLight);
 shape([[head[0]-h*.008,head[1]-h*.08],[head[0]+h*.146,head[1]-h*.084],[head[0]+h*.212,head[1]-h*.056],[head[0]+h*.143,head[1]-h*.044]],capDark);
 line([head[0]+h*.105,head[1]-h*.078],[head[0]+h*.195,head[1]-h*.055],.012,capLight);
 // The near sleeve and forearm swing below the shoulder and around the hip.
 const nearShoulder=[shoulder[0]+h*.048,shoulder[1]+h*.036],
 elbow=[nearShoulder[0]+(hand[0]-nearShoulder[0])*.46-h*(.035+.085*wind),nearShoulder[1]+(hand[1]-nearShoulder[1])*.67+h*(.04+.03*wind)];
 chain([nearShoulder,elbow],.13,ink);chain([nearShoulder,elbow],.106,hood);
 const cuff=[elbow[0]+(hand[0]-elbow[0])*.36,elbow[1]+(hand[1]-elbow[1])*.36];
 chain([elbow,cuff,hand],.085,ink);chain([elbow,cuff],.065,hoodLight);chain([cuff,hand],.062,skinLight);
 oval([hand[0]-h*.019,hand[1]+h*.012],.041,.034,skinLight,-.22,true);
 ctx.restore()
}
// The illustration frames have measured palm and planted-foot anchors.
// Collision coordinates are independent of the sprite animation.
const HERO_FRAMES=(Array.isArray(window.MIZUKIRI_HERO)?window.MIZUKIRI_HERO:[]).map(f=>{const img=new Image();img.src=f.src;return {...f,img}});
function heroReady(){return HERO_FRAMES.length===8&&HERO_FRAMES.every(f=>f.img.complete&&f.img.naturalWidth>0)}
const heroChargeFrame=q=>q<.22?0:q<.78?1:2;
function oldMotionPose(sx,sy,scale){
 if(!heroReady())return legacyThrowerPose(sx,sy,scale);
 const age=mode==='flying'?flightAge/FLIGHT_RATE:0,launching=mode==='flying';
 const prep=mode==='charging'?chargePoseNow()/6:releasedPose/6,
  frame=mode==='charging'?heroChargeFrame(prep):!launching?0:age<.018?heroChargeFrame(prep):age<.041?2:age<.108?3:age<.255?4:5;
 const f=HERO_FRAMES[frame],release=HERO_FRAMES[3],base=sy(.45)+9,
  k=(base-sy(1.2))/(release.foot[1]-release.hand[1]),
  anchor=[sx(0)-(release.hand[0]-release.foot[0])*k,base],
  h=HERO_FRAMES[0].h*k,
  angle=mode==='charging'?(frame===0?-.012*prep:frame===1?-.034*(prep-.22):.02*(prep-.78)):launching&&frame===4?.018*Math.sin(age*20):0,
  dx=(f.hand[0]-f.foot[0])*k,dy=(f.hand[1]-f.foot[1])*k,
  hand=[anchor[0]+dx*Math.cos(angle)-dy*Math.sin(angle),anchor[1]+dx*Math.sin(angle)+dy*Math.cos(angle)];
 return {sprite:f,anchor,hand,k,h,angle,age,frame};
}
function oldDrawThrower(p){
 if(!p)return;if(!p.sprite){legacyDrawThrower(p);return}
 const {sprite:f,anchor,k,h,angle}=p;
 if(anchor[0]<-h||anchor[0]>W+h)return;
 ctx.save();ctx.fillStyle='rgba(15,28,39,.20)';ctx.beginPath();ctx.ellipse(anchor[0]-h*.16,anchor[1]+1,h*.33,h*.04,0,0,Math.PI*2);ctx.fill();
 ctx.translate(...anchor);ctx.rotate(angle);
 ctx.shadowColor='rgba(210,241,255,.23)';ctx.shadowBlur=2;
 ctx.drawImage(f.img,-f.foot[0]*k,-f.foot[1]*k,f.w*k,f.h*k);ctx.restore();
}

// Twenty-four individually illustrated cels, with separately measured palms
// and boot anchors. Atlases are predecoded; the simulation never depends on them.
const MOTION_ATLASES=(Array.isArray(window.MIZUKIRI_MOTION)?window.MIZUKIRI_MOTION:[]).map(a=>{const img=new Image();img.src=a.src;return {img,frames:a.frames}});
const MOTION_FRAMES=MOTION_ATLASES.flatMap(a=>a.frames.map(f=>({...f,img:a.img,atlas:true})));
function motionReady(){return MOTION_FRAMES.length===24&&MOTION_ATLASES.every(a=>a.img.complete&&a.img.naturalWidth>0)}
const heroBlendCanvas=document.createElement('canvas');heroBlendCanvas.width=388;heroBlendCanvas.height=280;
const heroBlendCtx=heroBlendCanvas.getContext('2d'),heroBlendX=230,heroBlendY=253;
function motionSequence(age,charging){
 if(charging)return chargePoseNow();
 if(mode!=='flying')return 0;
 const start=releasedPose;
 // Physics begins on the release gesture as before. Only the decorative
 // arm sweep is completed during the original 45 ms visual transition.
 if(age<.045)return start+(12-start)*smooth01(age/.045);
 if(age<.245)return 12+6*smooth01((age-.045)/.20);
 return 18+5*smooth01((age-.245)/.245);
}
function throwerPose(sx,sy,scale){
 if(!motionReady())return oldMotionPose(sx,sy,scale);
 const age=mode==='flying'?flightAge/FLIGHT_RATE:0,
  position=clamp(motionSequence(age,mode==='charging'),0,23),
  frame=Math.floor(position),f=MOTION_FRAMES[frame],next=MOTION_FRAMES[Math.min(23,frame+1)],
  mix=frame===23?0:smooth01((position-frame-.12)/.76),
  release=MOTION_FRAMES[12],base=sy(.45)+9,
  // Frame 12's open palm coincides with the actual physical launch point.
  k=(base-sy(1.2))/(release.foot[1]-release.hand[1]),
  anchor=[sx(0)-(release.hand[0]-release.foot[0])*k,base],
  h=MOTION_FRAMES[0].h*k,
  dx=((f.hand[0]-f.foot[0])*(1-mix)+(next.hand[0]-next.foot[0])*mix)*k,
  dy=((f.hand[1]-f.foot[1])*(1-mix)+(next.hand[1]-next.foot[1])*mix)*k;
 return {sprite:f,next,mix,anchor,hand:[anchor[0]+dx,anchor[1]+dy],k,h,angle:0,age,frame,position};
}
function drawThrower(p){
 if(!p?.sprite?.atlas){oldDrawThrower(p);return}
 const {sprite:f,next,mix,anchor,k,h}=p;if(anchor[0]<-h||anchor[0]>W+h)return;
 ctx.save();ctx.fillStyle='rgba(15,28,39,.20)';ctx.beginPath();ctx.ellipse(anchor[0]-h*.16,anchor[1]+1,h*.33,h*.04,0,0,Math.PI*2);ctx.fill();
 ctx.translate(...anchor);ctx.shadowColor='rgba(210,241,255,.23)';ctx.shadowBlur=2;
 const direct=s=>ctx.drawImage(s.img,s.x,s.y,s.w,s.h,-s.foot[0]*k,-s.foot[1]*k,s.w*k,s.h*k);
 if(mix<=.015)direct(f);else if(mix>=.985)direct(next);else{
  // Blend only neighboring poses, using a small transparent scratch surface
  // anchored to the same planted boot, so the character never slides.
  heroBlendCtx.clearRect(0,0,heroBlendCanvas.width,heroBlendCanvas.height);
  heroBlendCtx.globalCompositeOperation='source-over';heroBlendCtx.globalAlpha=1-mix;
  heroBlendCtx.drawImage(f.img,f.x,f.y,f.w,f.h,heroBlendX-f.foot[0],heroBlendY-f.foot[1],f.w,f.h);
  heroBlendCtx.globalCompositeOperation='lighter';heroBlendCtx.globalAlpha=mix;
  heroBlendCtx.drawImage(next.img,next.x,next.y,next.w,next.h,heroBlendX-next.foot[0],heroBlendY-next.foot[1],next.w,next.h);
  heroBlendCtx.globalCompositeOperation='source-over';heroBlendCtx.globalAlpha=1;
  ctx.drawImage(heroBlendCanvas,-heroBlendX*k,-heroBlendY*k,heroBlendCanvas.width*k,heroBlendCanvas.height*k);
 }
 ctx.restore();
}
function clearHeroMarkup(){
 if(!heroReady())return '';
 return '<figure class="clear-hero" aria-label="主人公のガッツポーズ"><img class="hero-anticipation" src="'+HERO_FRAMES[6].src+'" alt=""><img class="hero-triumph" src="'+HERO_FRAMES[7].src+'" alt=""></figure>';
}

function comboTint(rank){return ['#eafcff','#7ee5f5','#ffdf8f','#c0a9ff','#a2fff1'][rank]}

function triggerImpact(count,perfect){
 const rank=comboRank(count),rain=speedTier()===3||rainbowPower>.5;
 impactEffects.push({x:stone.x,y:stone.y,age:0,life:perfect?.36+.035*rank:.22,rank,perfect,rain,seed:count});
 if(impactEffects.length>5)impactEffects.shift();
 if(perfect&&rain)edgePulse=1;
}
function rainbowColor(h,alpha=1){return 'hsla('+((h%360+360)%360)+',96%,69%,'+alpha+')'}
function rainbowGradient(x0,y0,x1,y1,phase,alpha=1){
 const g=ctx.createLinearGradient(x0,y0,x1,y1);for(let j=0;j<=8;j++)g.addColorStop(j/8,rainbowColor(phase+j*45,alpha));return g;
}
function drawRainbowReflection(base){
 if(rainbowPower<.015)return;const p=rainbowPower,phase=reducedMotion?0:rainbowPhase*360;
 ctx.save();const g=rainbowGradient(0,base,W,H,phase+40,.83);ctx.fillStyle=g;
 for(let j=0;j<16;j++){
  const t=j/15,yy=base+5+t*Math.max(12,H-base),spread=(.34+.61*t)*W,shift=reducedMotion?0:Math.sin(j*.82+rainbowPhase*7)*W*.055;
  ctx.globalAlpha=p*(.36-.18*t)*(.7+.3*Math.sin(j*2.1+rainbowPhase*5)**2);
  ctx.fillRect(W*.43+shift-spread/2,yy,spread,1.4+3*t);
 }
 ctx.restore();
}
function drawRainbowWind(sx,sy){
 const p=rainbowPower;if(p<.015||!['flying','landing'].includes(mode))return;
 const x=clamp(sx(stone.x),W*.18,W*.86),y=clamp(sy(stone.y),28,H-30),phase=reducedMotion?0:rainbowPhase*360,span=Math.max(W*.65,x+36);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 // Continuous chromatic ribbons fan out behind the stone, not floating dots.
 for(let j=0;j<(reducedMotion?3:6);j++){
  const spread=(j-2.5)*11,tailY=clamp(y+spread*2.5+Math.sin(j*1.8+rainbowPhase*4)*13,12,H-14);
  const y0=y+spread*.38,x0=x-24,x1=x-span;
  const gradient=ctx.createLinearGradient(x1,tailY,x0,y0);
  gradient.addColorStop(0,rainbowColor(phase+j*42,.02));gradient.addColorStop(.2,rainbowColor(phase+j*42+28,.50));gradient.addColorStop(.64,rainbowColor(phase+j*42+80,.84));gradient.addColorStop(1,rainbowColor(phase+j*42+135,.96));
  ctx.strokeStyle=gradient;
  const bend=reducedMotion?0:Math.sin(rainbowPhase*8+j)*13;
  ctx.beginPath();ctx.moveTo(x1,tailY);ctx.bezierCurveTo(x-span*.65,tailY-bend,x-span*.24,y0+spread*.9,x0,y0);
  ctx.globalAlpha=p*.16;ctx.lineWidth=14+j*.7;ctx.stroke();
  ctx.globalAlpha=p*.86;ctx.lineWidth=2.4+j*.45;ctx.stroke();
  ctx.globalAlpha=p*.36;ctx.strokeStyle='#faffff';ctx.lineWidth=.8;ctx.stroke();
 }
 // Slanted streaks stream across the peripheral sky and water as speed builds.
 if(!reducedMotion)for(let j=0;j<9;j++){
  const yy=(j*83+19)%H;if(Math.abs(yy-y)<56)continue;
  const xx=((j*133-rainbowPhase*W*3)%W+W)%W;
  ctx.globalAlpha=p*.40;ctx.strokeStyle=rainbowColor(phase+j*39,.84);ctx.lineWidth=1.8+j%3;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx-42-j%4*12,yy+5);ctx.stroke();
 }
 ctx.restore();
}
function drawInputImpacts(sx,sy){
 if(!['flying','landing','sinking'].includes(mode))return;
 for(const e of impactEffects){
  const u=clamp(e.age/e.life,0,1),a=(1-u)*(1-u),rank=e.rank;
  // The first frame is at the stone; the shock front peels away as it expands.
  const xx=sx(e.x),yy=sy(e.y);if(xx<-95||xx>W+95)continue;
  if(yy<-45||yy>H+45)continue;
  const color=e.rain?rainbowColor(rainbowPhase*360+80):e.perfect?(rank>=2?comboTint(rank):'#fff5ce'):'#9cecd9';
  ctx.save();ctx.lineCap='round';ctx.strokeStyle=color;ctx.globalAlpha=a*(e.perfect?.93:.57);
  const radius=(e.perfect?13:10)+u*(e.perfect?68+rank*5:32);
  ctx.lineWidth=e.perfect?3.5:2.2;ctx.beginPath();ctx.ellipse(xx,yy,radius,radius*.65,0,0,Math.PI*2);ctx.stroke();
  if(e.perfect&&!reducedMotion){
   ctx.globalAlpha=a*.22;ctx.lineWidth=10;ctx.stroke();
   ctx.globalAlpha=a*.85;ctx.lineWidth=1.7;ctx.strokeStyle='#f9ffff';ctx.beginPath();ctx.ellipse(xx,yy,radius*.62,radius*.42,0,0,Math.PI*2);ctx.stroke();
   // Localised starburst and a directional pressure front; no full-screen flash.
   ctx.strokeStyle=color;ctx.globalAlpha=a*.93;
   for(let k=0;k<7+rank*2;k++){
    const angle=k*2.399+e.seed*.35,inner=radius*.74,outer=radius*(1.2+.30*(k%3));
    ctx.lineWidth=k%3===0?2.8:1.3;ctx.beginPath();ctx.moveTo(xx+Math.cos(angle)*inner,yy+Math.sin(angle)*inner*.72);ctx.lineTo(xx+Math.cos(angle)*outer,yy+Math.sin(angle)*outer*.72);ctx.stroke();
   }
   ctx.globalAlpha=a*.48;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(xx+radius*.48,yy-radius*.40);ctx.quadraticCurveTo(xx+radius*1.12,yy,xx+radius*.48,yy+radius*.40);ctx.stroke();
  }
  ctx.restore();
 }
}
function edgePoint(d){
 const m=5,w=Math.max(1,W-2*m),h=Math.max(1,H-2*m),per=2*(w+h);d=((d%per)+per)%per;
 if(d<w)return [m+d,m];d-=w;if(d<h)return [W-m,m+d];d-=h;if(d<w)return [W-m-d,H-m];d-=w;return [m,H-m-d];
}
function drawRgbBorder(){
 const p=rainbowPower;if(p<.015||!['flying','landing','sinking'].includes(mode))return;
 const phase=reducedMotion?25:rainbowPhase*360;
 ctx.save();const w=W,h=H,depth=Math.min(18,w*.045,h*.045);
 // Saturated, smoothly cycling RGB rim and a narrow ambient spill.
 for(const [x0,y0,x1,y1,rx,ry,rw,rh,offset] of [[0,0,0,depth,0,0,w,depth,0],[w,0,w-depth,0,w-depth,0,depth,h,100],[0,h,0,h-depth,0,h-depth,w,depth,180],[0,0,depth,0,0,0,depth,h,270]]){
  const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,rainbowColor(phase+offset,.78));g.addColorStop(1,rainbowColor(phase+offset,0));ctx.globalAlpha=p*.53;ctx.fillStyle=g;ctx.fillRect(rx,ry,rw,rh);
 }
 const g=rainbowGradient(0,0,W,H,phase,.94);ctx.strokeStyle=g;ctx.lineJoin='round';
 function rim(){ctx.beginPath();ctx.moveTo(12,4);ctx.lineTo(W-12,4);ctx.quadraticCurveTo(W-4,4,W-4,12);ctx.lineTo(W-4,H-12);ctx.quadraticCurveTo(W-4,H-4,W-12,H-4);ctx.lineTo(12,H-4);ctx.quadraticCurveTo(4,H-4,4,H-12);ctx.lineTo(4,12);ctx.quadraticCurveTo(4,4,12,4);ctx.closePath();}
 rim();ctx.globalAlpha=p*.20;ctx.lineWidth=12;ctx.stroke();
 ctx.globalAlpha=p*.83;ctx.lineWidth=3;ctx.stroke();
 ctx.globalAlpha=p*.58;ctx.strokeStyle='#f4ffff';ctx.lineWidth=.9;ctx.stroke();
 if(edgePulse>0&&!reducedMotion){
  const per=2*(Math.max(1,W-10)+Math.max(1,H-10)),progress=1-edgePulse,head=progress*per;
  for(const dir of [1,-1])for(let j=0;j<10;j++){
   const a=edgePoint(dir*head-dir*j*8),b=edgePoint(dir*head-dir*(j+1)*8);
   // Crossing a corner must not paint a diagonal across the playfield.
   if(Math.hypot(a[0]-b[0],a[1]-b[1])>16)continue;
   ctx.globalAlpha=p*edgePulse*(1-j/10)*.86;ctx.strokeStyle=j<3?'#efffff':rainbowColor(phase+j*24);ctx.lineWidth=6-j*.34;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  }
 }
 ctx.restore();
}
function drawComboAtmosphere(base,sx,sy){
 if(mode!=='flying'||chain<10)return;
 const rank=comboRank(chain),tint=comboTint(rank),pulse=reducedMotion?0:comboPulse,edgeStrength=Math.min(.22,.055+rank*.026+pulse*.065+(milestonePulse>0?.035:0));
 ctx.save();
 // Peripheral light and reflections; the centre, prediction and hit ring stay untouched.
 const side=Math.min(W*.16,78);
 for(const right of [false,true]){
  const g=ctx.createLinearGradient(right?W:0,0,right?W-side:side,0);g.addColorStop(0,tint);g.addColorStop(1,'transparent');
  ctx.globalAlpha=edgeStrength;ctx.fillStyle=g;ctx.fillRect(right?W-side:0,0,side,H);
 }
 if(rank>=2){
  const n=8+rank*4,par=reducedMotion?0:time;
  for(let j=0;j<n;j++){
   const right=j%2===0,xx=right?W-(9+(j*31%Math.max(12,side-8))):9+(j*31%Math.max(12,side-8)),yy=base+7+(j*27%Math.max(15,H-base-8));
   ctx.globalAlpha=(.12+.06*pulse)*(.6+.4*Math.sin(j*2+par*2.3)**2);ctx.fillStyle=tint;
   ctx.fillRect(xx-4-rank*2,yy,8+rank*4,1.5+rank*.35);
  }
 }
 if(rank>=3&&!reducedMotion){
  for(let j=0;j<10;j++){const xx=j%2?W-8-(j*29%Math.max(10,side-8)):8+(j*29%Math.max(10,side-8)),yy=((j*91-time*27)%H+H)%H;ctx.globalAlpha=.18+pulse*.14;ctx.fillStyle=tint;ctx.beginPath();ctx.arc(xx,yy,1.3+rank*.3,0,Math.PI*2);ctx.fill()}
 }
 ctx.restore();
}
function drawMilestone(){
 if(mode!=='flying'||milestonePulse<=0||chain<10)return;
 const rank=comboRank(displayMilestone),a=Math.min(1,milestonePulse*3),label=displayMilestone+' CHAIN';
 ctx.save();ctx.globalAlpha=a;ctx.font='900 '+Math.round(clamp(W*.053,15,22))+'px system-ui';ctx.textAlign='right';ctx.textBaseline='top';ctx.lineWidth=4;ctx.strokeStyle='#143547';ctx.fillStyle=comboTint(rank);ctx.strokeText(label,W-14,H*.19);ctx.fillText(label,W-14,H*.19);ctx.restore();
}
/* Background art is purely visual. It never enters the wave or hit calculations. */
const terrainArt=new Image();terrainArt.src='../v025/landscape.webp';
const terrainShade=document.createElement('canvas');terrainShade.width=1086;terrainShade.height=362;
const terrainCtx=terrainShade.getContext('2d');let terrainTone='';
function drawTerrain(scene,base){
 if(!terrainArt.complete||!terrainArt.naturalWidth)return false;
 const {palette,night}=scene,tone=palette[4]+'|'+Math.round(night*25);
 if(tone!==terrainTone){
  terrainCtx.clearRect(0,0,1086,362);terrainCtx.drawImage(terrainArt,0,0,1086,362);
  terrainCtx.globalCompositeOperation='source-atop';terrainCtx.globalAlpha=.14+.21*(1-night);terrainCtx.fillStyle=palette[4];terrainCtx.fillRect(0,0,1086,362);
  terrainCtx.globalAlpha=.45*night;terrainCtx.fillStyle='#111c39';terrainCtx.fillRect(0,0,1086,362);
  terrainCtx.globalAlpha=1;terrainCtx.globalCompositeOperation='source-over';terrainTone=tone;
 }
 const h=H*.47,w=Math.max(W*1.4,h*2.8),offset=Math.sin(camera*.009)*Math.min(W*.10,(w-W)*.25);
 ctx.drawImage(terrainShade,(W-w)/2+offset,base-h+4,w,h+6);
 return true;
}
function paintClouds(scene){
 // Small painted cloud groups, deterministic and independent of collision.
 if(scene.night>.98)return;
 ctx.save();const n=scene.night;
 for(let i=0;i<24;i++){
  const x=((i*97.61+time*.28)%(W+180))-90,y=H*(.07+(i*13%35)/100),w=W*(.10+(i*17%32)/100),h=(1.6+i%5)*Math.min(1.3,H/600);
  ctx.fillStyle=i%3===0?scene.palette[1]:scene.palette[2];ctx.globalAlpha=(.15+.02*(i%4))*(1-n*.84);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w*.12,y-h*.3);ctx.lineTo(x+w*.26,y-h*1.9);ctx.lineTo(x+w*.43,y-h*.8);ctx.lineTo(x+w*.57,y-h*1.5);ctx.lineTo(x+w*.72,y-h*.35);ctx.lineTo(x+w,y-h*.7);ctx.lineTo(x+w*.7,y+h*.6);ctx.lineTo(x+w*.45,y+h*.4);ctx.lineTo(x+w*.25,y+h*.85);ctx.closePath();ctx.fill();
  if(i%3===0){ctx.globalAlpha*=.55;ctx.fillRect(x+w*.16,y+h*1.9,w*.31,Math.max(1,h*.29))}
 }
 ctx.restore();
}
function paintRiver(scene,base){
 const n=scene.night;ctx.save();
 for(let i=0;i<190;i++){
  const p=(i*53%191)/191,y=base-2+p*(H-base+2),w=4+(i*29%113)*(.12+p*.83),x=((i*73.17+camera*.11+time*(.7+(i%7)*.26))%(W+120))-60;
  const warm=i%7===0,dark=i%5===0;ctx.fillStyle=warm?scene.palette[2]:dark?scene.palette[7]:'#c0e3fa';
  ctx.globalAlpha=(warm?.27:dark?.18:.12+.055*(i%3))*(1-n*.41)*(.76+.24*Math.sin(i*5.3+time*.7));const ht=(.7+p*2.9)*(i%4===0?1.55:.85);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w*.18,y-ht*.5);ctx.lineTo(x+w*.35,y-ht);ctx.lineTo(x+w*.51,y-ht*.48);ctx.lineTo(x+w,y);ctx.lineTo(x+w*.76,y+ht*.38);ctx.lineTo(x+w*.4,y+ht*.25);ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
function paintLobbyBank(){
 const y=H*.73;ctx.save();const g=ctx.createLinearGradient(0,y,0,H);g.addColorStop(0,'#534e5d');g.addColorStop(.6,'#252d41');g.addColorStop(1,'#172132');
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,y+H*.027);for(let x=0;x<=W+4;x+=4)ctx.lineTo(x,y+Math.sin(x*.018)*H*.018+Math.sin(x*.09)*2);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
 for(let i=0;i<54;i++){const x=i*53.8%W,yy=y+8+(i*19.2%(Math.max(1,H-y-8))),w=5+i%8*3,h=2+i%5*2;ctx.fillStyle=['#77707a','#424858','#6a626a','#30394b','#999098'][i%5];ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(x-w,yy);ctx.lineTo(x-w*.3,yy-h);ctx.lineTo(x+w*.65,yy-h*.6);ctx.lineTo(x+w,yy+2);ctx.lineTo(x+w*.1,yy+h*.7);ctx.closePath();ctx.fill()}
 ctx.globalAlpha=1;
 for(let i=0;i<13;i++){const left=i<7,xx=left?i*6-2:W-(i-7)*7,yy=y+9+(i*11%14);ctx.strokeStyle=i%3===0?'#b49d6a':'#677c73';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(xx,yy+17);ctx.quadraticCurveTo(xx+(left?15:-15),yy-15,xx+(left?9:-9),yy-37-i%3*6);ctx.stroke()}
 ctx.restore();
}

// Opening portrait plate and full-height pose atlas. Rendering only: no change to launch or simulation.
const OPEN_ORIG=new Image(),OPEN_PLATE=new Image(),OPEN_MOTION=new Image(),OPEN_EXTRA=new Image();
OPEN_ORIG.src='../v025/shore-v026.webp';OPEN_PLATE.src='../v025/shore-v030-clean.webp';OPEN_MOTION.src='../v025/shore-v030-motion.webp';OPEN_EXTRA.src='../v025/shore-v031-inbetween.webp';
const openingLayer=document.createElement('canvas');
const openingLoaded=img=>img.complete&&img.naturalWidth>0;
const openingAtlasReady=()=>openingLoaded(OPEN_PLATE)&&openingLoaded(OPEN_MOTION);
// Anchor the feet of each drawing to the same rocky ledge; preserve proportions using one common scale.
const OPEN_POSES=[
 {x:0,y:0,foot:316,base:601,anchor:.28},
 {x:627,y:0,foot:310,base:600,anchor:.355},
 {x:0,y:627,foot:272,base:600,anchor:.385},
 {x:627,y:627,foot:316,base:600,anchor:.36},
 // New hand-drawn-in-style intermediate poses, preserving original four frames.
 {x:0,y:0,foot:295,base:612,anchor:.352,extra:true},
 {x:627,y:0,foot:290,base:611,anchor:.37,extra:true},
 {x:0,y:627,foot:282,base:611,anchor:.39,extra:true}
];
const openingExtraReady=()=>openingLoaded(OPEN_EXTRA);
const openingVisualDuration=()=>Math.min(.30,launchZoomDuration+.07);
function openingPose(c,index,alpha=1,drift=0){
 if(alpha<=0)return;
 const p=OPEN_POSES[index],k=H*.436/593,anchor=W*p.anchor+drift;
 c.save();c.globalAlpha=alpha;
 const sw=index===2?552:627;c.drawImage(p.extra?OPEN_EXTRA:OPEN_MOTION,p.x,p.y,sw,627,anchor-p.foot*k,H*.598-p.base*k,sw*k,627*k);
 c.restore();
}
function openingComposite(a,b,mix,drift=0){
 const pixelW=Math.ceil(W*dpr),pixelH=Math.ceil(H*dpr);
 if(openingLayer.width!==pixelW||openingLayer.height!==pixelH){openingLayer.width=pixelW;openingLayer.height=pixelH}
 const c=openingLayer.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
 c.drawImage(OPEN_PLATE,0,0,W,H);openingPose(c,a,1-mix,drift);openingPose(c,b,mix,drift);
}
function drawOpening(){
 ctx.clearRect(0,0,W,H);
 if(openingLoaded(OPEN_ORIG))ctx.drawImage(OPEN_ORIG,0,0,W,H);
 if(mode==='charging'&&openingAtlasReady()){
  const ms=Math.max(0,performance.now()-chargeStart);
  const transition=smooth01(ms/95);
  // Two in-between transitions during the one-way wind-up, then hold the low stance.
  if(openingExtraReady()){
   if(ms<205)openingComposite(0,4,smooth01((ms-125)/32));
   else openingComposite(4,1,smooth01((ms-205)/35));
  }else openingComposite(0,1,smooth01((ms-178)/58));
  ctx.save();ctx.globalAlpha=openingLoaded(OPEN_ORIG)?transition:1;ctx.drawImage(openingLayer,0,0,W,H);ctx.restore();
 }
 const gx=W*.74,gy=clamp(H*.697,45,H-46),r=clamp(W*.105,26,41),q=mode==='charging'?charge:0;
 ctx.save();ctx.fillStyle='rgba(15,30,48,.72)';ctx.beginPath();ctx.arc(gx,gy,r+7,0,Math.PI*2);ctx.fill();
 ctx.lineWidth=4.5;ctx.strokeStyle='rgba(200,238,233,.32)';ctx.beginPath();ctx.arc(gx,gy,r,0,Math.PI*2);ctx.stroke();
 if(mode==='ready'){ctx.strokeStyle='rgba(255,248,200,'+(.50+.28*Math.sin(time*4))+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(gx,gy,r,0,Math.PI*2);ctx.stroke()}
 else {ctx.lineCap='round';ctx.strokeStyle=q>=.92?'#fff2a5':'#c8ffeb';ctx.beginPath();ctx.arc(gx,gy,r,-Math.PI/2,-Math.PI/2+q*2*Math.PI);ctx.stroke()}
 ctx.fillStyle=q>=.92?'#fff2a5':'#edfdf8';ctx.font='bold '+Math.round(r*.56)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Math.round(q*100)+'%',gx,gy+1);ctx.restore();
}
function drawOpeningRelease(){
 const age=flightAge/FLIGHT_RATE,duration=openingExtraReady()?openingVisualDuration():Math.min(.17,launchZoomDuration);
 if(!openingAtlasReady()||duration<=0||age>=duration)return;
 // Four distinct release poses: winding hip, release, follow-through, recovery. No ghosted bodies.
 const progress=age/duration,extra=openingExtraReady();
 const frame=extra?(progress<.18?5:progress<.43?2:progress<.69?6:3):(progress<.45?2:3);
 openingComposite(frame,frame,0);
 // Give the follow-through room before blending into the unmodified flight view.
 ctx.save();ctx.globalAlpha=1-smooth01((progress-.40)/.60);ctx.drawImage(openingLayer,0,0,W,H);ctx.restore();
}

// 0.35 presentation. All geometry and timing come from existing simulation.
const flightArt=new Image();flightArt.src='flight-v035.webp';
const finishArt=new Image();finishArt.src='bank-v035.webp';
let artLayout=null;
function drawFlightArt(scene){
 if(!flightArt.complete||!flightArt.naturalWidth)return false;
 const iw=flightArt.naturalWidth,ih=flightArt.naturalHeight,sourceH=ih*625/1024,h=H*.56;
 const sw=Math.min(iw,W*sourceH/h*1.22),range=Math.max(0,(iw-sw)*.46);
 const left=clamp((iw-sw)/2+Math.sin(camera*.0045)*range,0,iw-sw);
 ctx.drawImage(flightArt,left,0,sw,sourceH,0,0,W,h+.75);
 const below=ih-sourceH,waterSourceW=Math.min(iw,W*below/(H-h)*1.45);
 const waterLeft=clamp((iw-waterSourceW)/2+Math.sin(camera*.0085+time*.021)*Math.max(0,(iw-waterSourceW)*.44),0,iw-waterSourceW);
 ctx.drawImage(flightArt,waterLeft,sourceH,waterSourceW,below,0,h,W,H-h);
 artLayout={iw,ih,sourceH,h,left,sw};
 const day=smooth01((scene.sun.alt-.10)/.80),night=scene.night;
 if(day>.001){
  ctx.save();const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'rgba(89,180,232,.84)');g.addColorStop(.37,'rgba(230,241,240,.74)');g.addColorStop(.56,'rgba(94,155,167,.62)');g.addColorStop(1,'rgba(20,105,126,.67)');
  ctx.globalAlpha=day*.78;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();
  ctx.save();ctx.globalAlpha=day*.15;ctx.globalCompositeOperation='screen';ctx.fillStyle='#b0d9ea';ctx.fillRect(0,0,W,h);ctx.restore();
 }
 if(night>.001){
  ctx.save();const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#06152e');g.addColorStop(.54,'#102945');g.addColorStop(1,'#071a30');
  ctx.globalAlpha=night*.79;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();
 }
 const vignette=ctx.createRadialGradient(W*.52,H*.46,Math.min(W,H)*.24,W*.52,H*.50,H*.63);
 vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'rgba(8,19,35,.28)');
 ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);return true;
}
function clipPaintedSky(){
 if(!artLayout)return;
 const {iw,ih,h,sourceH,left,sw}=artLayout;
 const ridge=[434,408,398,414,443,434,466,458,449,475,451,424,417,418];
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);
 for(let x=W;x>=-1;x-=3){const u=clamp((left+x/W*sw)/iw,0,1)*(ridge.length-1),i=Math.min(ridge.length-2,Math.floor(u)),sy=(ridge[i]*(1-(u-i))+ridge[i+1]*(u-i))*ih/1024;ctx.lineTo(x,h*sy/sourceH-2)}
 ctx.lineTo(0,0);ctx.closePath();ctx.clip();
}
function drawWaterGlints(scene,base){
 ctx.save();ctx.lineCap='round';
 for(let i=0;i<32;i++){
  const p=(i*37%47)/47,yy=base+9+p*(H-base-6),w=(4+(i*47%29))*(.35+.95*p);
  const raw=i*87.73-camera*(1.1+p*3.2)-time*(4+i%5),x=((raw%(W+80))+W+80)%(W+80)-40;
  ctx.globalAlpha=(.10+.065*Math.sin(i*2.4+time*.9)**2)*(1-scene.night*.4);ctx.strokeStyle=i%8===0?'#ffe2b5':'#c9e9ff';
  ctx.lineWidth=.7+p*1.2;ctx.beginPath();ctx.moveTo(x-w,yy+1);ctx.quadraticCurveTo(x,yy-2-p*2,x+w,yy);ctx.stroke();
 }
 for(const [body,moon] of [[scene.sun,false],[scene.moon,true]]){
  if(body.alpha<=0)continue;const x=body.xx*W;ctx.strokeStyle=moon?'#b6dfff':'#ffe1ab';
  for(let i=0;i<25;i++){const p=i/24,y=base+(H-base)*p,w=(5+W*.17*p)*(.4+.6*Math.sin(i*2.1+time*1.1)**2);ctx.globalAlpha=body.alpha*(moon?.19:.25)*(1-p*.62);ctx.lineWidth=1+p*1.5;ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+w,y+.6);ctx.stroke()}
 }
 ctx.restore();
}
function drawFinishArt(x,y,scene){
 if(!finishArt.complete||!finishArt.naturalWidth)return false;
 const iw=finishArt.naturalWidth,ih=finishArt.naturalHeight,w=Math.max(W*1.35,(W-x+30)/.58),h=Math.max((H-y+8)/.40,w*.50);
 ctx.save();if(scene.night>.03)ctx.filter='brightness('+(1-.36*scene.night).toFixed(3)+')';
 ctx.drawImage(finishArt,0,0,iw,ih,x-w*.42,y-h*.60,w,h);
 ctx.restore();return true;
}
function drawRiverMarker(x,y,m,passed){
 const top=Math.max(H*.21,y-Math.min(H*.16,116)),a=passed?.50:.93;
 ctx.save();ctx.globalAlpha=a;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle='#183449';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,y+2);ctx.stroke();
 ctx.strokeStyle='#ffe5a1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,y+2);ctx.stroke();
 ctx.fillStyle='#ffda83';ctx.beginPath();ctx.moveTo(x+1,top);ctx.lineTo(x+26,top+8);ctx.lineTo(x+1,top+16);ctx.closePath();ctx.fill();
 ctx.fillStyle='#0d3048';ctx.beginPath();ctx.ellipse(x,y+2,9,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffdda0';ctx.beginPath();ctx.ellipse(x,y,7,3,0,0,Math.PI*2);ctx.fill();
 ctx.font='700 '+Math.max(11,Math.min(15,W*.038))+'px system-ui';ctx.textAlign='center';ctx.strokeStyle='#14283d';ctx.lineWidth=3;ctx.fillStyle='#fff1c4';const lx=clamp(x,30,W-30);ctx.strokeText(m+' m',lx,top-8);ctx.fillText(m+' m',lx,top-8);ctx.restore();
}
function drawFlightTrail(sx,sy,tier){
 if(trail.length<2)return;const opacity=openingAtlasReady()&&openingExtraReady()?smooth01((flightAge/FLIGHT_RATE/openingVisualDuration()-.40)/.60):1;
 if(opacity<.01)return;
 const hue=tier===3?rainbowPhase*360:0;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(let i=1;i<trail.length;i++){
  const p=trail[i-1],q=trail[i],a=clamp(1-(clock-q.t)/.65,0,1)*opacity;
  if(a<.01)continue;
  const x=sx(p.x),y=sy(p.y),xx=sx(q.x),yy=sy(q.y);
  if((x<-30&&xx<-30)||(x>W+30&&xx>W+30))continue;
  const color=tier===3?rainbowColor(hue+i*15):tier===2?'#ffe199':tier===1?'#aef4ff':'#f2efe1';
  ctx.strokeStyle=color;ctx.globalAlpha=a*(tier>=2?.30:.19);ctx.lineWidth=(2.3+5*tier)*a;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
  ctx.globalAlpha=a*.88;ctx.lineWidth=(1.2+tier*.85)*a;ctx.stroke();
 }
 ctx.restore();
}
function drawContactIndicator(sx,sy){
 if(attempted&&!pending)return;
 const prediction=pending?{x:pending.ripple?.x??stone.x,y:wave(pending.ripple?.x??stone.x,time),eta:clock-pending.at}:contactPrediction();
 const px=sx(prediction.x),py=sy(prediction.y),windows=pending?.windows||timingWindows(),gradeNow=judgeTiming(prediction.eta,windows);
 const color=gradeNow==='PERFECT'?'#ffe5a0':gradeNow==='GOOD'?'#a5fff0':'#a2deff';
 if(!pending&&gradeNow==='MISS'&&openingAtlasReady()&&flightAge/FLIGHT_RATE<openingVisualDuration()*.63)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(px>=0&&px<=W){
  const a=clamp(1-prediction.eta/.8,0,1),w=clamp(W*.052,14,22);
  ctx.strokeStyle='#153041';ctx.lineWidth=4;ctx.globalAlpha=.9;ctx.beginPath();ctx.ellipse(px,py,w,6.2,0,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle=color;ctx.fillStyle='rgba(116,220,244,.16)';ctx.lineWidth=2;ctx.globalAlpha=.78+a*.22;ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(px-w*.42,py);ctx.lineTo(px+w*.42,py);ctx.stroke();
 }else if(!pending){
  const edge=px>W?W-13:13,yy=clamp(py,60,H-26),dir=px>W?1:-1;
  ctx.strokeStyle='#17364b';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(edge-dir*9,yy-6);ctx.lineTo(edge,yy);ctx.lineTo(edge-dir*9,yy+6);ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
 }
 ctx.restore();
}
function drawTimingRing(x,y,eta){
 // Late window sits on the actual previous contact marker, rather than the next stone.
 if(pending){
  const dt=clock-pending.at,win=pending.windows,valid=judgeTiming(dt,win);
  if(valid==='MISS')return;
  const scale=clamp(Math.min(W/13,H/8),18,45)*zoom,base=H*.68,px=W*.42+((pending.ripple?.x??stone.x)-camera)*scale;
  const py=base-wave(pending.ripple?.x??stone.x,time)*Math.min(scale*1.35,Math.max(10,(base-70)/(selected.viewHeight+.75*waveIntensity(stone.x))));
  if(px<0||px>W)return;
  ctx.save();ctx.strokeStyle=valid==='PERFECT'?'#ffe6a2':'#a7f7e8';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.ellipse(px,py,20+dt/win.good*16,8+dt/win.good*7,0,0,Math.PI*2);ctx.stroke();ctx.restore();return;
 }
 if(attempted||clock-impact<=.30*FLIGHT_RATE)return;
 if(judgeTiming(eta)==='MISS'&&openingAtlasReady()&&flightAge/FLIGHT_RATE<openingVisualDuration()*.63)return;
 const target=25*zoom,r=ringRadius(eta),win=timingWindows(),g=judgeTiming(eta,win),color=g==='PERFECT'?'#ffe4a1':g==='GOOD'?'#a6f9ec':'#edf8ff';
 ctx.save();ctx.lineCap='round';ctx.strokeStyle='#142d40';ctx.lineWidth=3.4;ctx.beginPath();ctx.arc(x,y,target,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#d1e9ef9b';ctx.lineWidth=1.25;ctx.stroke();
 ctx.strokeStyle='#142a3dcb';ctx.lineWidth=g==='MISS'?4:5.3;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle=color;ctx.lineWidth=g==='MISS'?1.9:3.1;ctx.stroke();
 // Distinct double ring rather than color alone identifies the PERFECT window.
 if(g==='PERFECT'){ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,target-4,0,Math.PI*2);ctx.stroke()}
 ctx.restore();
}

function draw(){if(W<=0||H<=0||['shore','player','stoneInfo','collection','trophies','data','upgrade','over'].includes(mode))return;if(mode==='ready'||mode==='charging'){drawOpening();return;}const scale=clamp(Math.min(W/13,H/8),18,45)*zoom,base=H*(mode==='shore'?.58:.68),sx=x=>W*.42+(x-camera)*scale,sy=y=>base-y*Math.min(scale*1.35,Math.max(10,(base-70)/(selected.viewHeight+.75*waveIntensity(stone.x))));
const scene=dayScene(flightAge/FLIGHT_RATE+43.65),colors=scene.palette,night=scene.night;
// Shift only the painted scene colors, keeping the original continuously changing day phase.
const tint=(color,target,a)=>'rgb('+color.match(/\d+/g).slice(0,3).map((v,i)=>Math.round(Number(v)*(1-a)+target[i]*a)).join(',')+')';
colors[0]=tint(colors[0],[43,48,91],.22*(1-night));
colors[6]=tint(colors[6],[39,91,135],.31*(1-night)+.09);
colors[7]=tint(colors[7],[22,42,74],.20);
const sky=ctx.createLinearGradient(0,0,0,H*.67);sky.addColorStop(0,mode==='shore'?'#303b63':colors[0]);sky.addColorStop(.52,mode==='shore'?'#9a789e':colors[1]);sky.addColorStop(1,colors[2]);ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);

function orb(body,moon){if(body.alpha<=0)return;const x=body.xx*W,y=(.42-.315*body.alt)*H,r=Math.min(moon?25:34,W*(moon?.065:.09));ctx.save();ctx.globalAlpha=body.alpha;const halo=ctx.createRadialGradient(x,y,r*.5,x,y,r*2.6);halo.addColorStop(0,moon?'rgba(181,219,255,.26)':'rgba(255,218,141,.38)');halo.addColorStop(1,'rgba(255,225,175,0)');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,r*2.6,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=moon?'#e0efff':'#ffe8ad';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 if(moon){ctx.save();ctx.clip();ctx.fillStyle='#aac1d8';ctx.globalAlpha=body.alpha*.34;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(x+Math.sin(i*2.4)*r*.62,y+Math.cos(i*3.4)*r*.62,r*(.12+i%3*.055),0,Math.PI*2);ctx.fill()}ctx.restore()}ctx.restore()}
const painted=drawFlightArt(scene);if(!painted)paintClouds(scene);ctx.save();if(painted)clipPaintedSky();if(night>0){for(const st of STAR_FIELD){ctx.globalAlpha=night*(.56+.22*Math.sin(time*.8+st.phase));ctx.fillStyle='#e0f3ff';ctx.beginPath();ctx.arc(st.x*W,st.y*H,st.r*.8,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}orb(scene.sun,false);orb(scene.moon,true);ctx.restore();
function hills(color,level,amp, speed){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,H);for(let i=0;i<=W+5;i+=5){let v=i/W*8+camera*speed;ctx.lineTo(i,level+Math.sin(v)*amp+Math.sin(v*.56+2)*amp*.7)}ctx.lineTo(W,H);ctx.fill()}
const horizon=Math.max(H*.30,Math.min(base-H*.12,H*.56));
if(!painted&&!drawTerrain(scene,horizon)){hills(colors[3],horizon-H*.23,H*.045,.013);hills(colors[4],horizon-H*.17,H*.055,.024);hills(colors[5],horizon-H*.095,H*.037,.04)}
// The lake is one continuous plane behind the local collision wave.
const farWater=ctx.createLinearGradient(0,horizon,0,H);farWater.addColorStop(0,colors[6]);farWater.addColorStop(.36,colors[6]);farWater.addColorStop(1,colors[7]);if(!painted){ctx.fillStyle=farWater;ctx.fillRect(0,horizon,W,H-horizon)}
ctx.save();ctx.beginPath();ctx.rect(0,horizon,W,H-horizon);ctx.clip();
if(!painted)paintRiver(scene,horizon);
if(!painted)for(const [body,moon] of [[scene.sun,false],[scene.moon,true]]){if(body.alpha<=0)continue;const x=body.xx*W,span=Math.max(16,base-horizon+18);ctx.fillStyle=moon?'#d2eaff':'#ffd8a1';for(let i=0;i<25;i++){const q=i/25,yy=horizon+q*span,w=3+(6+W*.16*q)*(.45+.55*Math.sin(i*2.17+time*1.4)**2);ctx.globalAlpha=body.alpha*(moon?.20:.38)*(.55+.45*Math.sin(i*3.1+time*1.3)**2);ctx.fillRect(x+Math.sin(i*1.9+time*.7)*4-w/2,yy,w,1+q*1.4)}}
ctx.restore();
let grad=ctx.createLinearGradient(0,base-20,0,H);grad.addColorStop(0,mode==='shore'?'#4c6889':colors[6]);grad.addColorStop(1,mode==='shore'?'#1b304e':colors[7]);ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W+3;x+=3){ctx.lineTo(x,sy(wave(camera+(x-W*.42)/scale,time)))}ctx.lineTo(W,H);ctx.closePath();if(!painted)ctx.fill();else{ctx.save();ctx.globalAlpha=.13;ctx.fill();ctx.restore()}
ctx.save();ctx.clip();
// Shimmering elongated reflections, clipped to the actual moving water surface.
function reflection(body,moon){if(body.alpha<=0)return;const x=body.xx*W,y0=sy(wave(camera+(x-W*.42)/scale,time)),strength=body.alpha*(moon?.40:.68)*(1-.35*Math.max(0,body.alt));
 ctx.fillStyle=moon?'#c1e7ff':'#ffe2aa';for(let i=0;i<45;i++){const p=i/44,y=y0+(H-y0)*p,w=(6+W*.30*p)*(.55+.45*Math.sin(i*2.137+time*1.65)**2);const shift=Math.sin(i*.58-time*1.15)*W*.022*(.3+p);ctx.globalAlpha=strength*(1-p*.72)*(.54+.46*Math.sin(i*1.82+time*2.1)**2);ctx.fillRect(x+shift-w/2,y,w,1.4+p*2.8)}
}
if(!painted){paintRiver(scene,base);reflection(scene.sun,false);reflection(scene.moon,true)}else drawWaterGlints(scene,base);drawRainbowReflection(base);ctx.restore();drawComboAtmosphere(base,sx,sy);
ctx.strokeStyle='rgba(213,245,255,'+(painted?.38-night*.11:.77-night*.24)+')';ctx.lineWidth=painted?1.5:2;ctx.beginPath();for(let x=0;x<=W;x+=3){let y=sy(wave(camera+(x-W*.42)/scale,time));x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();
for(let j=0;j<(painted?2:6);j++){ctx.strokeStyle='rgba(177,230,245,'+(.08+j*.012)*(1-night*.35)+')';ctx.lineWidth=1;ctx.beginPath();for(let x=0;x<=W;x+=6){let y=base+20+j*H*.061+Math.sin(x*.035+j*2+time*(.4+j*.08)+camera*.13)*4; x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}
for(let r of ripples){
 const rank=comboRank(r.combo||0),xx=sx(r.x),yy=sy(wave(r.x,time))+2;
 if(r.quality&&r.t<.38){
  ctx.save();ctx.globalAlpha=Math.max(0,1-r.t/.38)*.76;ctx.strokeStyle=rank?comboTint(rank):'#fff0a6';ctx.lineWidth=2.5+rank*.35;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=rank?6+rank:3;ctx.beginPath();ctx.ellipse(xx,yy,12+r.t*85,4+r.t*20,0,0,Math.PI*2);ctx.stroke();
  if(rank&&!reducedMotion){ctx.globalAlpha*=.65;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(xx,yy,21+r.t*112,6+r.t*29,0,0,Math.PI*2);ctx.stroke();for(let j=0;j<5+rank*3;j++){const angle=j*2.4,rad=10+r.t*82,px=xx+Math.cos(angle)*rad,py=yy-Math.abs(Math.sin(angle))*rad*.54;ctx.fillStyle=comboTint(rank);ctx.fillRect(px,py,2+rank*.25,2+rank*.25)}}
  ctx.restore();
 }
 ctx.strokeStyle='rgba(230,255,246,'+(1-r.t/1.1)+')';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(xx,yy,3+r.t*54,2+r.t*6,0,0,Math.PI*2);ctx.stroke()
}
for(let p of particles){ctx.fillStyle='rgba(221,255,250,'+(1-p.age/p.life)+')';ctx.beginPath();ctx.arc(sx(p.x),sy(p.y),p.r,0,Math.PI*2);ctx.fill()}
// Procedural gravel shoreline at the actual launch point.
const launchEdge=sx(.45);if(mode==='shore'){paintLobbyBank()}else if(launchEdge>-40&&!openingAtlasReady()){
 ctx.save();const edge=sy(.45),bottom=sy(.02);const rockGrad=ctx.createLinearGradient(0,edge-18,0,H);rockGrad.addColorStop(0,'#667080');rockGrad.addColorStop(.33,'#39485c');rockGrad.addColorStop(1,'#202c40');
 ctx.fillStyle=rockGrad;ctx.beginPath();ctx.moveTo(0,edge-16);ctx.lineTo(launchEdge-scale*.35,edge-8);ctx.lineTo(launchEdge,bottom);ctx.lineTo(launchEdge+scale*.2,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();ctx.clip();
 for(let i=0;i<55;i++){const wx=-.12-(i*1.73%18),xx=sx(wx),yy=edge+7+(i*29%100);if(xx<-15||xx>launchEdge+10||yy>H)continue;const w=3+i%6*2.4,h=2+i%3*3;ctx.fillStyle=['#7c7b88','#536176','#91909a','#374658','#686d7c'][i%5];ctx.beginPath();ctx.moveTo(xx-w,yy);ctx.lineTo(xx-w*.4,yy-h);ctx.lineTo(xx+w*.55,yy-h*.75);ctx.lineTo(xx+w,yy+1);ctx.lineTo(xx+w*.2,yy+h);ctx.lineTo(xx-w*.55,yy+h*.5);ctx.closePath();ctx.fill();}
 ctx.strokeStyle='#a0a8ad';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,edge-16);ctx.lineTo(launchEdge-scale*.35,edge-8);ctx.lineTo(launchEdge,bottom);ctx.stroke();ctx.restore();
}
// Character is anchored to the bank; the camera leaves the thrower behind.
const held=mode==='ready'||mode==='charging',showThrower=held||mode==='flying'&&flightAge/FLIGHT_RATE<.52;
const human=showThrower&&!openingAtlasReady()?throwerPose(sx,sy,scale):null;if(human)drawThrower(human);
// Near the finish, the real shore enters from the right; no extra obstacle.
const bankX=sx(BANK);if(mode!=='shore'&&runMode==='course'&&bankX<W+100){
 const edge=sy(.28);ctx.save();if(!drawFinishArt(bankX,edge,scene)){ctx.fillStyle='#455569';ctx.beginPath();ctx.moveTo(bankX,edge);ctx.lineTo(bankX+scale*.8,edge-10);ctx.lineTo(W+100,edge-11);ctx.lineTo(W+100,H);ctx.lineTo(bankX-scale*.15,H);ctx.closePath();ctx.fill();
 ctx.fillStyle='#77818b';ctx.beginPath();ctx.moveTo(bankX,edge);ctx.lineTo(bankX+scale*.8,edge-10);ctx.lineTo(W+100,edge-11);ctx.lineTo(W+100,edge+15);ctx.lineTo(bankX,edge+8);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#4a6770';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(bankX+scale*.8,edge-10);ctx.lineTo(W+100,edge-11);ctx.stroke();}
 const bx=bankX+12,by=edge-85;ctx.strokeStyle='#34524c';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx,edge);ctx.stroke();ctx.fillStyle='#ffdb8d';ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+50,by+10);ctx.lineTo(bx,by+20);ctx.closePath();ctx.fill();ctx.fillStyle='#fff1c9';ctx.font='bold 13px system-ui';ctx.textAlign='left';ctx.strokeStyle='#21354b';ctx.lineWidth=3;ctx.strokeText('150 m',bx+3,by-7);ctx.fillText('150 m',bx+3,by-7);ctx.restore()
}
// Smaller water markers keep their distance and visibility without suggesting obstacles.
for(const m of visibleGates(camera,W/scale)){
 const x=sx(m),y=sy(wave(m,time));if(x<-52||x>W+52)continue;
 drawRiverMarker(x,y,m,m<goal);
}
if(mode==='flying')drawOpeningRelease();drawRainbowWind(sx,sy);drawInputImpacts(sx,sy);
if(mode==='flying'){drawContactIndicator(sx,sy);if(usedCount()===0&&skips===0&&!attempted&&flightAge/FLIGHT_RATE>.36){ctx.save();ctx.font='700 '+clamp(W*.037,10,16)+'px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3c8';ctx.strokeStyle='#172b41';ctx.lineWidth=3;ctx.strokeText('円が重なる瞬間にタップ',W*.5,H*.82);ctx.fillText('円が重なる瞬間にタップ',W*.5,H*.82);ctx.restore()}}
const tier=mode==='flying'?speedTier():0;
if(tier>=2){ctx.save();ctx.strokeStyle=tier===3?'#e5fbff55':'#ffe7a344';ctx.lineWidth=1.5;for(let i=0;i<12;i++){let xx=((i*97-time*stone.vx*15)%W+W)%W,yy=(i*71)%H;if(Math.abs(yy-sy(stone.y))<85)continue;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx-25-tier*13,yy+2);ctx.stroke()}ctx.restore()}
if(mode==='flying'||mode==='landing')drawFlightTrail(sx,sy,tier);
if(['ready','charging','flying','landing','sinking'].includes(mode)){let x=held&&human?human.hand[0]:sx(stone.x),y=held&&human?human.hand[1]:sy(stone.y);if(mode==='flying'&&human){if(human.sprite&&human.age<.045){const blend=smooth01(human.age/.045);x=human.hand[0]+(x-human.hand[0])*blend;y=human.hand[1]+(y-human.hand[1])*blend}else if(!human.sprite&&human.wind>0){x-=human.h*.18*human.wind;y+=human.h*.105*human.wind}}if(mode==='flying'&&openingAtlasReady()){const extra=openingExtraReady(),duration=extra?openingVisualDuration():Math.min(.17,launchZoomDuration),age=flightAge/FLIGHT_RATE;if(duration>0&&age<duration){
 const progress=age/duration,swing=extra?smooth01(progress/.18):1;
 const blend=smooth01(extra?(progress-.18)/.82:progress),handX=W*(.05+.73*swing),handY=H*(.414-.104*swing);
 x=handX+(x-handX)*blend;y=handY+(y-handY)*blend;
}}let eta=mode==='flying'?contactETA():9;let near=eta<=timingWindows().good;
 const openingSwing=mode==='flying'&&openingAtlasReady()&&openingExtraReady()&&flightAge/FLIGHT_RATE<openingVisualDuration()*.18;
 const personH=human?.sprite?human.h/zoom:throwerHeight(scale/zoom),waitScale=personH/(12*stoneWidth(selected)),grow=held?0:mode==='flying'?launchProgress():1,artScale=waitScale+(zoom-waitScale)*grow;
 if(!openingSwing){ctx.save();if(mode==='sinking')ctx.globalAlpha=clamp(1-sinkingAge/.32,0,1);ctx.translate(x,y);ctx.scale(artScale,artScale);ctx.rotate(mode==='flying'?clamp(-stone.vy*.06+selected.irregular*.40*Math.sin(flightAge*10),-.55,.55):-.15);
 const art=stoneAsset(selected).canvas;
 if(night>.01){ctx.shadowColor='rgba(174,229,255,'+(.36+night*.52)+')';ctx.shadowBlur=2.8+night*3.2}ctx.drawImage(art,-22,-16,44,32);ctx.restore();}
if(mode==='flying'){
 if(!openingSwing)drawTimingRing(x,y,eta);
 $('hint').textContent=pending?'着水直後もタップ可能':attempted||clock-impact<=.30*FLIGHT_RATE?'次の着水を待つ':'円が重なったらタップ';
}
// Stationary launch gauge: only the power changes, not its position or the held stone.
if(mode==='ready'||mode==='charging'){
 const gx=W*.74,gy=clamp(H*.68-54,45,H-46),r=clamp(W*.10,26,36),q=mode==='charging'?charge:0;
 ctx.save();ctx.fillStyle='rgba(15,40,52,.72)';ctx.beginPath();ctx.arc(gx,gy,r+7,0,Math.PI*2);ctx.fill();
 ctx.lineWidth=4.5;ctx.strokeStyle='rgba(200,238,233,.28)';ctx.beginPath();ctx.arc(gx,gy,r,0,Math.PI*2);ctx.stroke();
 if(mode==='ready'){ctx.strokeStyle='rgba(255,248,200,'+(.50+.28*Math.sin(time*4))+')';ctx.lineWidth=2;ctx.beginPath();ctx.arc(gx,gy,r,0,Math.PI*2);ctx.stroke()}
 else{ctx.lineCap='round';ctx.strokeStyle=q>=.92?'#fff2a5':'#c8ffeb';ctx.beginPath();ctx.arc(gx,gy,r,-Math.PI/2,-Math.PI/2+q*2*Math.PI);ctx.stroke()}
 ctx.fillStyle=q>=.92?'#fff2a5':'#edfdf8';ctx.font='bold '+Math.round(r*.56)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Math.round(q*100)+'%',gx,gy+1);ctx.restore();
}}
if(comboFlash>0&&!reducedMotion){ctx.save();ctx.globalAlpha=Math.min(.40,comboFlash*1.2);ctx.strokeStyle=comboTint(comboRank(chain));ctx.lineWidth=3;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8;ctx.strokeRect(3,3,W-6,H-6);ctx.restore()}drawRgbBorder();drawMilestone();
updateTraitHud();updateRunHud();
if(mode==='flying'){
 const remaining=Math.max(0,Math.ceil(goal-stone.x));$('goal').textContent=(runMode==='course'&&goal===BANK?'対岸 150 m':'次の目標 '+goal+' m')+(remaining<=35?' / あと '+remaining+' m':'');$('goal').classList.toggle('approach',remaining<=35);
}else{$('goal').classList.remove('approach')}
const fx=clamp(sx(stone.x),Math.min(W/2,feedback.offsetWidth/2+8),Math.max(W/2,W-feedback.offsetWidth/2-8));
const ring=mode==='flying'?(attempted?26*zoom:Math.min(ringRadius(contactETA()),55*zoom)):31;
const fy=clamp(sy(stone.y)-ring-9,38,H-15);
feedback.style.left=fx+'px';feedback.style.top=fy+'px';feedback.style.opacity=String(mode==='over'?0:Math.min(1,flash*5));const pop=reducedMotion?1:1+.10*Math.min(1,Math.max(0,(flash-.20)/.12));feedback.style.transform='translate(-50%,-100%) scale('+pop.toFixed(3)+')';
$('goalFlash').style.opacity=String(mode==='over'?0:Math.min(1,goalFlash*3));
}
// Shared by the live debug build and the isolated comparison engine.
// Grade is chosen by the actual 0.35 judge, never directly assigned.
let debugAuto='manual',debugAutoHop=-1,debugNextCheck=0;
function debugAutoReset(){debugAutoHop=-1;debugNextCheck=0}
function debugTarget(n,pattern){
 if(pattern==='perfect')return 'PERFECT';
 if(pattern==='good')return 'GOOD';
 if(pattern==='miss')return 'MISS';
 // repeating 4 perfect, 2 good, 1 miss (including both early and late GOOD)
 return ['PERFECT','PERFECT','GOOD','PERFECT','PERFECT','LATE','MISS'][n%7];
}
function debugAutoStep(){
 if(mode!=='flying'||debugAuto==='manual'||holdId!==null)return;
 const n=pending?Math.max(0,pending.contact.number-1):skips, target=debugTarget(n,debugAuto);
 if(n===debugAutoHop||target==='MISS')return;
 const tap=()=>{debugAutoHop=n;inputDown({target:{closest:()=>null},pointerId:-91,button:0,currentTarget:{setPointerCapture(){}},preventDefault(){},cancelable:true});inputUp({pointerId:-91});debugNextCheck=0};
 if(pending){
  const g=judgeTiming(clock-pending.at,pending.windows);
  if(target==='LATE'&&g==='GOOD'||target==='GOOD'&&g==='GOOD'||target==='PERFECT'&&g==='PERFECT')tap();
  return;
 }
 if(target==='LATE'||attempted||clock-impact<=.30*FLIGHT_RATE||clock<debugNextCheck)return;
 const eta=contactETA(),windows=timingWindows(),g=judgeTiming(eta,windows);
 debugNextCheck=clock+Math.max(FIXED_DT,eta-(target==='PERFECT'?windows.perfect:windows.good)-FIXED_DT);
 if(g===target)tap();
}

function frame(t){if(!prev)prev=t;const elapsed=Math.min(.06,(t-prev)/1000);goalFlash=Math.max(0,goalFlash-elapsed);prev=t;advanceFrame(elapsed);zoom=mode==='flying'?1+.48*launchProgress():mode==='landing'||mode==='sinking'||mode==='over'?1.48:1;draw();windUpdate();approachUpdate();updateBgm();requestAnimationFrame(frame)}if(awardTrophies().length)saveCollection();if(growth.player.pending.length||growth.player.maxPending)showUpgrade();else if(usedCount()>0)showShore(true);requestAnimationFrame(frame);

function compareOne(cfg,label,lv,sl,counts,profile=cfg.profile||'classic'){
 debugProfile=profile;
 sound=false;growthEnabled=cfg.growth;runMode=cfg.mode;
 Object.assign(growth.player,{level:lv,xp:0,pending:[],maxPending:false},counts);
 growth.stones={};growth.stones[cfg.stone]={level:sl,xp:0};
 growth.records={};growth.endless={};collection.records={};collection.endless={};collection.trophies={};collection.boostRecords={records:{},endless:{}};
 clock=time=acc=0;holdId=null;lastResult=null;predictionCache=null;
 debugAuto=cfg.auto==='manual'?'perfect':cfg.auto;
 begin(byId(cfg.stone));launch(cfg.charge*10.5);
 const initial=stone.vx*FLIGHT_RATE;
 let height=stone.y,first=null,steps=0,lastContact=null,minInterval=null,at30=null;
 const maxSteps=Math.ceil(90*FLIGHT_RATE/FIXED_DT);
 while(!['over','upgrade'].includes(mode)&&steps<maxSteps){
  const before=skips;
  step(FIXED_DT);steps++;
  height=Math.max(height,stone.y);
  if(skips>before){if(!before&&first===null)first=stone.x;if(lastContact!==null){const t=(flightAge-lastContact)/FLIGHT_RATE;minInterval=minInterval===null?t:Math.min(minInterval,t)}lastContact=flightAge}
  if(at30===null&&flightAge/FLIGHT_RATE>=30)at30=stone.vx*FLIGHT_RATE;
 }
 const r=lastResult,done=!!r;
 return {label,profile,lv,sl,minInterval,at30,distance:done?r.shown:stone.x,initial,top:topSpeed*FLIGHT_RATE,height,first,seconds:done?r.timeTaken:flightAge/FLIGHT_RATE,skips,perfect:settledCount?100*perfectCount/settledCount:0,status:done?(r.cleared?'CLEAR':'終了'):'計測打切り'};
}
self.onmessage=({data:cfg})=>{
 try{
  if(!STONES.some(s=>s.id===cfg.stone)||!['course','endless'].includes(cfg.mode)||!['manual','perfect','good','miss','mixed'].includes(cfg.auto)||![25,50,75,100].includes(cfg.charge)||!Number.isInteger(cfg.level)||cfg.level<1||cfg.level>50||!Number.isInteger(cfg.stoneLevel)||cfg.stoneLevel<1||cfg.stoneLevel>50||!['force','carry','spin'].every(k=>Number.isInteger(cfg.counts[k])&&cfg.counts[k]>=0&&cfg.counts[k]<=16))throw Error('設定値が不正です');
  const rows=[];
  for(const [label,lv,sl,counts] of [...[1,10,25,40,50].map(lv=>['Lv.'+lv,lv,lv,allocateCounts({},Math.min(48,lv-1))]),['現在 '+cfg.level+'/'+cfg.stoneLevel,cfg.level,cfg.stoneLevel,cfg.counts]]){
   for(const profile of ['classic','boost']){rows.push(compareOne(cfg,label,lv,sl,counts,profile));self.postMessage({type:'progress',done:rows.length})}
  }
  self.postMessage({type:'result',rows});
 }catch(e){self.postMessage({type:'error',message:e.message})}
};
