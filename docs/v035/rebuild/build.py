from pathlib import Path
import sys
p=Path(__file__).resolve().parent
s=(p/'baseline/index.html').read_text()
def rep(a,b,count=1):
 global s
 if s.count(a)<count: raise ValueError('missing anchor: '+a[:150])
 s=s.replace(a,b,count)
def span(a,b,value):
 global s
 i=s.index(a); j=s.index(b,i+len(a));s=s[:i]+value+s[j:]
# A: separate trial, unchanged originals and assets.
s=s.replace('0.34','0.35').replace('skip-v025-','skip-v035-').replace('MIZUKIRI-v027-save','MIZUKIRI-v035-save')
for f in ['shore-v026.webp','shore-v030-clean.webp','shore-v030-motion.webp','shore-v031-inbetween.webp','landscape.webp']:
 s=s.replace("'"+f+"'", "'../v025/"+f+"'")
rep("const from='skip-'+tail,to='skip-v035-'+tail,old=localStorage.getItem(from);","const from=(localStorage.getItem('skip-v025-initialized')==='1'||localStorage.getItem('skip-v025-collection-v011')!==null?'skip-v025-':'skip-')+tail,to='skip-v035-'+tail,old=localStorage.getItem(from);")
rep("['collection-v011','growth-enabled','audio','bgm-volume','sfx-volume']","['collection-v011','pre-v028','growth-enabled','audio','bgm-volume','sfx-volume']")
s=s.replace('https://kuronekogataloco-pixel.github.io/Mizukiri/v025/','https://kuronekogataloco-pixel.github.io/Mizukiri/v035/')
rep('</style>','\n'+(p/'polish.css').read_text()+'\n</style>')
rep('<strong id="best">0.0</strong> <small>m</small></div></div>','<strong id="best">0.0</strong> <small>m</small></div><div id="routeHud"><span><span id="routeLabel">対岸 150 m</span><span id="routeMeter"><i></i></span></span><span id="speedHud">0.0 m/s</span></div></div>')
rep('<div id="feedback"></div>','<div id="feedback"></div><div id="openingHint" class="hidden"></div>')
rep("function syncHeader(){updateTraitHud();","function syncHeader(){stage.classList.toggle('in-flight',['flying','landing','sinking'].includes(mode));stage.classList.toggle('detail-mode',['player','stoneInfo','collection','trophies','data','upgrade'].includes(mode));updateOpeningHint();updateRunHud();updateTraitHud();")
# Ensure above can be called during initial script setup: no later const dependencies.
rep("function syncHeader(){","""function updateOpeningHint(){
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
function syncHeader(){""")
rep('<small>水 切 り</small></div>','<small>水 切 り <span class="trial-ver">0.35</span></small></div>')
rep('id="startStone" disabled>長押しで投げる','id="startStone" disabled>石をひとつ選ぶ')
rep("start.disabled=!st;start.textContent=st?'▶ 長押しで投げる':'長押しで投げる';","start.disabled=!st;start.innerHTML=st?'投げる<small>長押し → 離す</small>':'石をひとつ選ぶ';")
rep("st?'石を拾った！':'未選択'","st?'石を拾った！':'石をタップして選択'")
# B: replay, result, focus losses. Keep finish() record logic (only append display metadata).
rep("lastResult={stone:selected.name,shown,","lastResult={stone:selected.name,stoneId:selected.id,priorBest:old?.best===undefined?null:prevBest,shown,")
rep("const r=old||{best:0,attempts:0,","const prevBest=old?.best??null;const r=old||{best:0,attempts:0,")
# old is mutated in place, use prevBest directly
rep("priorBest:old?.best===undefined?null:prevBest","priorBest:prevBest")
rep("function resultXPMarkup(r){if(!r.exp)return '';const e=r.exp;","function resultXPMarkup(r){if(!r.exp)return '';const e=r.exp;")
rep("</b></div><div class=\"xp-top\"><span>'+r.stone","</b></div><div class=\"xp-bar\"><i style=\"--exp:'+Math.min(100,growth.player.level===50?100:100*growth.player.xp/Math.max(1,xpNeed(growth.player.level,true)))+'%\"></i></div><div class=\"xp-top\"><span>'+r.stone")
rep("+' EXP')+'</b></div></div>'+(e.playerMax","+' EXP')+'</b></div><div class=\"xp-bar\"><i style=\"--exp:'+Math.min(100,stoneProgress(r.stoneId||selected.id).level===50?100:100*stoneProgress(r.stoneId||selected.id).xp/Math.max(1,xpNeed(stoneProgress(r.stoneId||selected.id).level,false)))+'%\"></i></div></div>'+(e.playerMax")
rep("const endless=r.runMode==='endless',title=","const endless=r.runMode==='endless',delta=r.priorBest===null?'最初の記録':r.record?'自己ベスト ＋'+(r.shown-r.priorBest).toFixed(1)+' m':'自己ベストまで '+Math.max(0,r.priorBest-r.shown).toFixed(1)+' m',title=")
rep('<div class="glass result-page"><div class="result-name">','<div class="glass result-page"><div class="result-scroll"><div class="result-name">')
rep("+'</div><div class=\"result-stats\"><div><small>タイム","+'</div><p id=\"recordDelta\" class=\"'+(r.record?'new-best':'')+'\">'+delta+'</p>'+(!endless?'<div class=\"result-route\"><i style=\"width:'+Math.min(100,r.shown/BANK*100)+'%\"></i></div>':'')+'<div class=\"result-stats\"><div><small>タイム")
rep("+'<div class=\"actions\"><button id=\"retryResult\">河原へ</button><button class=\"secondary\" id=\"copyResult\">結果コピー</button><button class=\"secondary\" id=\"resultTrophies\">🏆</button></div></div>');","+'</div><div class=\"result-actions\"><button id=\"retrySame\">もう一投<small>長押し → 離す</small></button><button class=\"secondary\" id=\"retryResult\">河原へ</button><button class=\"secondary\" id=\"copyResult\">結果コピー</button><button class=\"secondary\" id=\"resultTrophies\">トロフィー</button></div></div>');")
rep("$('retryResult').onclick=()=>showShore(true);","$('retrySame').onclick=e=>{if(e.detail===0&&mode==='over')readyWith(byId(lastResult.stoneId||selected.id))};$('retryResult').onclick=()=>showShore(true);")
rep('let shoreHold=false,shoreKey=null;','let shoreHold=false,shoreKey=null,resultHold=false;')
rep("const start=e.target?.closest?.('#startStone');\n if(mode!=='shore'||!start","const fromResult=mode==='over',start=e.target?.closest?.(fromResult?'#retrySame':'#startStone');\n if(!['shore','over'].includes(mode)||!start")
rep("const st=shoreChoices.find(st=>st.id===shoreSelectedId);if(!st)return false","const st=fromResult?byId(lastResult?.stoneId||selected.id):shoreChoices.find(st=>st.id===shoreSelectedId);if(!st)return false")
rep("holdId=e.pointerId??'key';shoreHold=true;shoreKey=","holdId=e.pointerId??'key';shoreHold=true;resultHold=fromResult;shoreKey=")
rep("if(mode==='shore'){beginShoreHold(e);return;}","if(mode==='shore'||mode==='over'){beginShoreHold(e);return;}")
rep("holdId=null;shoreHold=false;shoreKey=null;\n if(mode==='charging')launch()","holdId=null;shoreHold=false;shoreKey=null;resultHold=false;\n if(mode==='charging')launch()")
rep("const fromShore=shoreHold;shoreHold=false;shoreKey=null;","const fromShore=shoreHold,fromResult=resultHold;shoreHold=false;shoreKey=null;resultHold=false;")
rep("if(fromShore){showShore(false);return}","if(fromResult){mode='over';renderResult();return}if(fromShore){showShore(false);return}")
rep("e.code==='Enter'&&mode==='shore'&&e.target?.closest?.('#startStone')","e.code==='Enter'&&['shore','over'].includes(mode)&&e.target?.closest?.('#startStone,#retrySame')")
rep("holdId=null;if(mode==='charging')launch()","if(mode==='charging'){cancel({pointerId:holdId==='key'?undefined:holdId});return}holdId=null;")
# build to persistent path
if '--AB' not in sys.argv:
 exec((p/'stage-c.py').read_text())
(p/'v035/index.html').write_text(s)
(p/'tests/current.js').write_text(s.split('<script>')[-1].split('</script>')[0])
