from pathlib import Path
import re,hashlib
root=Path(__file__).resolve().parent
base=root.parent/'mizukiri-v035/v035/index.html'
s=base.read_text()
assert hashlib.sha1(b'blob '+str(len(base.read_bytes())).encode()+b'\0'+base.read_bytes()).hexdigest()=='374c60589de059610f6811d133c16deaecf7f6ac'
d=root/'debug'
def get(name):return (d/name).read_text()
def rep(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a))
 return s.replace(a,b)
def shared(s):
 s=re.sub(r'// Copy the stable save once\..*?\n}catch\(e\)\{console\.warn\(\'Trial save initialization:\',e\)\}\n','// Isolated debug build: no migration from normal saves.\n',s,flags=re.S,count=1)
 assert 'skip-v025-initialized' not in s
 s=s.replace('skip-v035-','skip-debug-v035-')
 s=rep(s,"function launch(){if(mode!=='charging')return;const heldMs=performance.now()-chargeStart;", "function launch(debugHeldMs=null){if(mode!=='charging')return;const heldMs=debugHeldMs??(performance.now()-chargeStart);")
 s=rep(s,'function reset(){traitState=', 'function reset(){debugAutoReset();traitState=')
 s=rep(s,'function step(dt){clock+=dt;', 'function step(dt){debugAutoStep();clock+=dt;')
 s=rep(s,'const GROWTH_ABILITIES=[',get('growth-profile.js')+'\nconst GROWTH_ABILITIES=[')
 s=rep(s,"effect:'投擲時の初速',cap:.40","effect:'投擲時の初速',get cap(){return debugProfileConfig().force}")
 s=rep(s,"effect:'最初の飛距離',cap:.55","effect:'最初の飛距離',get cap(){return debugProfileConfig().carry}")
 s=rep(s,"effect:'着水後の跳躍高度',cap:.50","effect:'着水後の跳躍高度',get cap(){return debugProfileConfig().spin}")
 s=rep(s,"const base=stoneStats(byId(st.id),growthEnabled),x=runMode==='endless'?endlessStats(base):base;","const base=stoneStats(byId(st.id),growthEnabled),x=debugPlayerStone(runMode==='endless'?endlessStats(base):base,runBonuses.force);")
 s=rep(s,"function endlessSafetyLimit(reference){return Math.min(reference*ENDLESS_SAFETY_RATIO,ENDLESS_SAFETY_SPEED)}","function endlessSafetyLimit(reference,force=runBonuses.force){return Math.min(reference*ENDLESS_SAFETY_RATIO,ENDLESS_SAFETY_SPEED*debugCapMultiplier(force,'endless'))}")
 s=rep(s,"const base=stoneStats(st,growthEnabled),endless=runMode==='endless',effective=endless?endlessStats(base):base,level=stoneProgress(st.id),pct=v=>Math.round(v*100)+'%';","const base=stoneStats(st,growthEnabled),endless=runMode==='endless',pf=growthEnabled?playerBonuses().force:0,effective=debugPlayerStone(endless?endlessStats(base):base,pf),level=stoneProgress(st.id),pct=v=>Math.round(v*100)+'%';")
 s=rep(s,"endlessSafetyLimit(effective.cap),endlessSafetyLimit(lastReference)","endlessSafetyLimit(effective.cap,pf),endlessSafetyLimit(lastReference,pf)")
 s=rep(s,"const steps=runMode==='endless'?480:240;","const steps=runMode==='endless'||(debugProfile==='boost'&&(runBonuses.carry||runBonuses.spin))?480:240;")
 s=rep(s,"let collection={records:{},endless:{},trophies:{},growth:newGrowth(),failStreak:restoreStreak(null)};","let collection={records:{},endless:{},trophies:{},growth:newGrowth(),failStreak:restoreStreak(null),boostRecords:{records:{},endless:{}}};")
 s=rep(s,"collection.growth=restoreGrowth(saved.growth);","collection.growth=restoreGrowth(saved.growth);for(const st of STONES)for(const k of ['records','endless']){const r=saved.boostRecords?.[k]?.[st.id];if(r&&Number.isFinite(r.best))collection.boostRecords[k][st.id]=r}")
 s=rep(s,"const knownStone=id=>!!(collection.records[id]||collection.endless[id]||growth.records[id]||growth.endless[id]);","const knownStone=id=>!!(collection.records[id]||collection.endless[id]||growth.records[id]||growth.endless[id]||collection.boostRecords.records[id]||collection.boostRecords.endless[id]);")
 s=rep(s,"const stoneCleared=id=>!!(collection.records[id]?.cleared||growth.records[id]?.cleared);","const stoneCleared=id=>!!(collection.records[id]?.cleared||growth.records[id]?.cleared||collection.boostRecords.records[id]?.cleared);")
 s=rep(s,"const modeRecords=(m=runMode,enhanced=growthEnabled)=>enhanced?growth[m==='endless'?'endless':'records']:collection[m==='endless'?'endless':'records'];","const modeRecords=(m=runMode,enhanced=growthEnabled,profile=debugProfile)=>enhanced?(profile==='boost'?collection.boostRecords:growth)[m==='endless'?'endless':'records']:collection[m==='endless'?'endless':'records'];")
 s=rep(s,"const allModeRecords=m=>[...Object.values(modeRecords(m,false)),...Object.values(modeRecords(m,true))];","const allModeRecords=m=>[...Object.values(modeRecords(m,false)),...Object.values(modeRecords(m,true,'classic')),...Object.values(modeRecords(m,true,'boost'))];")
 s=rep(s,"growth:restoreGrowth({...g,stones,records:canonicalRecords(g.records),endless:canonicalRecords(g.endless)})","boostRecords:{records:canonicalRecords(c.boostRecords?.records||{}),endless:canonicalRecords(c.boostRecords?.endless||{})},growth:restoreGrowth({...g,stones,records:canonicalRecords(g.records),endless:canonicalRecords(g.endless)})")
 s=rep(s,"record,first,firstClear,runMode,awards,exp,enhanced:growthEnabled,unlockEndless:","record,first,firstClear,runMode,awards,exp,enhanced:growthEnabled,profile:debugProfile,unlockEndless:")
 s=rep(s,"(r.enhanced?'育成':'腕試し')","(r.enhanced?(r.profile==='boost'?'強化案':'従来育成'):'腕試し')") if s.count("(r.enhanced?'育成':'腕試し')")==1 else s.replace("(r.enhanced?'育成':'腕試し')","(r.enhanced?(r.profile==='boost'?'強化案':'従来育成'):'腕試し')")
 s=rep(s,"$('bestKind').textContent=growthEnabled?'育成BEST':'腕試しBEST';","$('bestKind').textContent=growthEnabled?(debugProfile==='boost'?'強化案BEST':'従来BEST'):'腕試しBEST';")
 s=rep(s,"[true,false].reduce((v,e)=>v+(modeRecords(m,e)[st.id]?.attempts||0),0)","[[true,'classic'],[true,'boost'],[false,'classic']].reduce((v,[e,p])=>v+(modeRecords(m,e,p)[st.id]?.attempts||0),0)")
 s=rep(s,"c.records[st.id]||c.endless[st.id]||g.records[st.id]||g.endless[st.id]).length,clear=STONES.filter(st=>c.records[st.id]?.cleared||g.records[st.id]?.cleared)","c.records[st.id]||c.endless[st.id]||g.records[st.id]||g.endless[st.id]||c.boostRecords.records[st.id]||c.boostRecords.endless[st.id]).length,clear=STONES.filter(st=>c.records[st.id]?.cleared||g.records[st.id]?.cleared||c.boostRecords.records[st.id]?.cleared)")
 # Book displays both distinct tables, not just the selected profile.
 s=rep(s,"const lines=[];for(const enhanced of [true,false])for(const m of ['course','endless']){\n  const r=modeRecords(m,enhanced)[st.id];","const lines=[];for(const [enhanced,profile] of [[true,'classic'],[true,'boost'],[false,'classic']])for(const m of ['course','endless']){\n  const r=modeRecords(m,enhanced,profile)[st.id];")
 s=rep(s,"(enhanced?'育成':'腕試し')","(enhanced?(profile==='boost'?'強化案':'従来育成'):'腕試し')")
 s=rep(s,'function frame(t){',get('auto.js')+'\nfunction frame(t){')
 return s
# create isolated worker with exact gameplay code
script=s.rsplit('<script>',1)[1].split('</script>')[0]
w=shared(script)
# no debug UI or debug settings; worker has separate dummy storage.
(d/'compare-worker.js').write_text(get('worker-pre.js')+'\n'+w+'\n'+get('worker-post.js'))
# live debug build
s=shared(s)
s=s.replace('src=\'bank-v035.webp\'',"src='../v035/bank-v035.webp'").replace('src=\'flight-v035.webp\'',"src='../v035/flight-v035.webp'").replace("url('flight-v035.webp')","url('../v035/flight-v035.webp')")
s=s.replace('MIZUKIRI_SAVE','MIZUKIRI_DEBUG_SAVE').replace('MIZUKIRI-v035-save-','MIZUKIRI-debug-v035-save-')
s=s.replace('試験版データ管理','検証版データ管理').replace('Ver.0.24のデータには影響しません。','通常版・旧版のデータには影響しません。').replace('Ver.0.24のデータ','通常版のデータ')
s=s.replace('水切り / SKIP Ver.0.35','水切り / SKIP DEBUG Ver.0.35').replace('0.35 試験版','0.35 DEBUG').replace('class="trial-ver">0.35','class="trial-ver">DEBUG')
s=s.replace('https://kuronekogataloco-pixel.github.io/Mizukiri/v035/','https://kuronekogataloco-pixel.github.io/Mizukiri/debug/')
s=rep(s,'</head><body>','<link rel="stylesheet" href="panel.css?v=3"></head><body>')
s=rep(s,'</main>\n<script src=',get('panel.html').split('<dialog')[0]+'</main>\n<dialog'+get('panel.html').split('<dialog',1)[1]+'\n<script src=')
s=rep(s,'const byId=id=>',get('panel.js')+'\nconst byId=id=>')
s=rep(s,'const knownStone=id=>!!(collection.records[id]||collection.endless[id]||growth.records[id]||growth.endless[id]||collection.boostRecords.records[id]||collection.boostRecords.endless[id]);',"const knownStone=id=>debugUnlock==='used'||debugUnlock==='clear'?true:debugUnlock==='new'?debugSeen.has(id):!!(collection.records[id]||collection.endless[id]||growth.records[id]||growth.endless[id]||collection.boostRecords.records[id]||collection.boostRecords.endless[id]);")
s=rep(s,'const stoneCleared=id=>!!(collection.records[id]?.cleared||growth.records[id]?.cleared||collection.boostRecords.records[id]?.cleared);',"const stoneCleared=id=>debugUnlock==='clear'?true:debugUnlock==='new'?debugCleared.has(id):!!(collection.records[id]?.cleared||growth.records[id]?.cleared||collection.boostRecords.records[id]?.cleared);")
s=rep(s,'const endlessUnlocked=()=>clearedCount()>0;','const endlessUnlocked=()=>debugEndless||clearedCount()>0;')
s=rep(s,'*10*(.85+','*10*debugXpMultiplier*(.85+')
s=rep(s,'records[selected.id]=r;','records[selected.id]=r;debugMarkRun(selected.id,cleared);')
s=rep(s,"if(e.repeat)return;\n if(e.code", "if(e.repeat||$('debug-dialog')?.open)return;\n if(e.code")
s=rep(s,"window.addEventListener('keyup',e=>{\n if(e.code", "window.addEventListener('keyup',e=>{\n if($('debug-dialog')?.open)return;\n if(e.code")
s=rep(s,'function frame(t){',get('init.js')+'\nfunction frame(t){')
s=rep(s,'updateBgm();requestAnimationFrame(frame)}','updateBgm();debugRefreshAccess();requestAnimationFrame(frame)}')
s=rep(s,'else if(usedCount()>0)showShore(true);requestAnimationFrame(frame);','else if(usedCount()>0)showShore(true);debugRefreshAccess();dbOpen();requestAnimationFrame(frame);')
(d/'index.html').write_text(s)
print('Generated',len(s),'characters; worker',len(w),'characters')
