from pathlib import Path
import hashlib
root=Path(__file__).resolve().parent
base=root.parent/'mizukiri-v035/v035/index.html'
raw=base.read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='374c60589de059610f6811d133c16deaecf7f6ac'
s=raw.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b)
# Exactly the accepted test profile; no debug setting or automatic input in release.
rep('const GROWTH_ABILITIES=[','''const RELEASE_GROWTH={course:{force:.60,carry:.65,spin:.65},endless:{force:.80,carry:1.20,spin:1.00}};
const releaseGrowthConfig=(kind=runMode)=>RELEASE_GROWTH[kind]||RELEASE_GROWTH.course;
function growthSpeedMultiplier(force,kind=runMode){
 return kind==='endless'?1+Math.max(0,Math.min(1,force/RELEASE_GROWTH.endless.force))*.35:1;
}
function applyPlayerSpeed(st,force,kind=runMode){
 const multiplier=growthSpeedMultiplier(force,kind);
 return multiplier===1?st:{...st,cap:st.cap*multiplier};
}
const GROWTH_ABILITIES=[''')
for k,old in [('force','.40'),('carry','.55'),('spin','.50')]:
 text={'force':'投擲時の初速','carry':'最初の飛距離','spin':'着水後の跳躍高度'}[k]
 rep("effect:'"+text+"',cap:"+old,"effect:'"+text+"',get cap(){return releaseGrowthConfig()."+k+"}")
rep("const base=stoneStats(byId(st.id),growthEnabled),x=runMode==='endless'?endlessStats(base):base;","const base=stoneStats(byId(st.id),growthEnabled),x=applyPlayerSpeed(runMode==='endless'?endlessStats(base):base,runBonuses.force);")
rep('function endlessSafetyLimit(reference){return Math.min(reference*ENDLESS_SAFETY_RATIO,ENDLESS_SAFETY_SPEED)}','function endlessSafetyLimit(reference,force=runBonuses.force){return Math.min(reference*ENDLESS_SAFETY_RATIO,ENDLESS_SAFETY_SPEED*growthSpeedMultiplier(force,\'endless\'))}')
rep("const base=stoneStats(st,growthEnabled),endless=runMode==='endless',effective=endless?endlessStats(base):base,level=stoneProgress(st.id),pct=v=>Math.round(v*100)+'%';","const base=stoneStats(st,growthEnabled),endless=runMode==='endless',pf=growthEnabled?playerBonuses().force:0,effective=applyPlayerSpeed(endless?endlessStats(base):base,pf),level=stoneProgress(st.id),pct=v=>Math.round(v*100)+'%';")
rep('endlessSafetyLimit(effective.cap),endlessSafetyLimit(lastReference)','endlessSafetyLimit(effective.cap,pf),endlessSafetyLimit(lastReference,pf)')
rep("const steps=runMode==='endless'?480:240;","const steps=runMode==='endless'||runBonuses.carry||runBonuses.spin?480:240;")
rep('<title>水切り / SKIP Ver.0.35</title>','<title>MIZUKIRI 水切り Ver.1.0</title>')
rep('<small>0.35 試験版</small>','<small>1.0</small>')
rep('class="trial-ver">0.35</span>','class="trial-ver">1.0</span>')
rep('試験版データ管理','データ管理')
rep('Ver.0.24のデータには影響しません。','完成版のプレイデータを管理できます。')
rep('MIZUKIRI-v035-save-','MIZUKIRI-v1-save-')
rep('水切り SKIP 0.35 | ','水切り MIZUKIRI 1.0 | ')
rep('https://kuronekogataloco-pixel.github.io/Mizukiri/v035/','https://kuronekogataloco-pixel.github.io/Mizukiri/')
# Keep every normal save key, migration marker, record table, and backup format as before.
assert 'skip-debug-' not in s and 'DEBUG・設定' not in s and 'debugAuto' not in s
(root/'v035/index.html').write_text(s)
# Keep the very first public URL, loading the same relative asset URLs without redirecting.
(root/'index.html').write_text(s.replace('<head>','<head><base href="./v035/">',1))
print('Release and root generated.')
