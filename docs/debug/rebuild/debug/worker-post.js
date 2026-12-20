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
