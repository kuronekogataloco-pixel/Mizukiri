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
