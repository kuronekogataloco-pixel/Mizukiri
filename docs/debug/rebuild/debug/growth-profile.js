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
