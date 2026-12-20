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
s=rep(s,'</head><body>','<link rel="stylesheet" href="panel.css?v=2"></head><body>')
s=rep(s,'</main>\n<script src=',get('panel.html').split('<dialog')[0]+'</main>\n<dialog'+get('panel.html').split('<dialog',1)[1]+'\n<script src=')
s=rep(s,'const byId=id=>',get('panel.js')+'\nconst byId=id=>')
s=rep(s,'const knownStone=id=>!!(collection.records[id]||collection.endless[id]||growth.records[id]||growth.endless[id]);',"const knownStone=id=>debugUnlock==='used'||debugUnlock==='clear'?true:debugUnlock==='new'?debugSeen.has(id):!!(collection.records[id]||collection.endless[id]||growth.records[id]||growth.endless[id]);")
s=rep(s,'const stoneCleared=id=>!!(collection.records[id]?.cleared||growth.records[id]?.cleared);',"const stoneCleared=id=>debugUnlock==='clear'?true:debugUnlock==='new'?debugCleared.has(id):!!(collection.records[id]?.cleared||growth.records[id]?.cleared);")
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
