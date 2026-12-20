const debugSettingsKey='skip-debug-v035-settings';
function debugLoadSettings(){try{return JSON.parse(localStorage.getItem(debugSettingsKey)||'{}')||{}}catch(_){return {}}}
let debugPrefs=debugLoadSettings(),debugXpMultiplier=[1,10,100].includes(debugPrefs.xp)?debugPrefs.xp:1,
 debugUnlock=['keep','used','clear','new'].includes(debugPrefs.unlock)?debugPrefs.unlock:'keep',
 debugEndless=debugPrefs.endless===true,debugSeen=new Set((Array.isArray(debugPrefs.seen)?debugPrefs.seen:[]).filter(id=>STONES.some(s=>s.id===id))),debugCleared=new Set((Array.isArray(debugPrefs.cleared)?debugPrefs.cleared:[]).filter(id=>STONES.some(s=>s.id===id)));
function debugSavePrefs(){
 try{localStorage.setItem(debugSettingsKey,JSON.stringify({...debugPrefs,xp:debugXpMultiplier,unlock:debugUnlock,endless:debugEndless,seen:[...debugSeen],cleared:[...debugCleared]}))}catch(_){}
}
function debugMarkRun(id,clear){if(debugUnlock==='new'){debugSeen.add(id);if(clear)debugCleared.add(id);debugSavePrefs()}}
