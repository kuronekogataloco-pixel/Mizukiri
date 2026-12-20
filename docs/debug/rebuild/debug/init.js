debugProfile=debugPrefs.profile==='classic'?'classic':'boost';
debugAuto=['manual','perfect','good','miss','mixed'].includes(debugPrefs.auto)?debugPrefs.auto:'manual';
const db=$('debug-dialog'), dbFields=['force','carry','spin'];
let dbDraft={},dbWorker=null,dbReport='',debugSelected=STONES.some(s=>s.id===debugPrefs.stone)?debugPrefs.stone:selected.id;
const dbGet=id=>$('db-'+id),dbNum=id=>Number(dbGet(id).value);
function dbStatus(s){$('debug-status').textContent=s}
function dbBalance(lv){
 const n=Math.min(48,Math.max(0,lv-1));const counts=allocateCounts({},n);
 dbGet('level').value=String(lv);
 for(const a of dbFields)dbGet(a).value=String(counts[a]);
 dbRefresh();
}
function dbRefresh(){
 const lv=dbNum('level');dbGet('level-out').textContent='Lv.'+lv+(lv===50?' MAX':'');
 const profile=dbGet('profile').value||debugProfile,cfg=debugProfileConfig(profile,dbGet('mode').value);
 for(const a of GROWTH_ABILITIES)dbGet(a.id+'-out').textContent=dbNum(a.id)+'/16 · '+bonusText(bonusFor(dbNum(a.id),cfg[a.id],lv===50));
 const force=bonusFor(dbNum('force'),cfg.force,lv===50);
 dbGet('profile-note').textContent=profile==='boost'?'Lv.50: 初速 +'+Math.round(cfg.force*100)+'% · 初回 +'+Math.round(cfg.carry*100)+'% · 跳躍 +'+Math.round(cfg.spin*100)+'%。現在の速度基準 '+bonusText(debugCapMultiplier(force,dbGet('mode').value,profile)-1):'従来の育成効果で遊べます（速度基準の追加成長なし）。';
 dbGet('stone-level-out').textContent='Lv.'+dbNum('stone-level');
}
function dbRead(){
 return {profile:dbGet('profile').value,level:dbNum('level'),counts:Object.fromEntries(dbFields.map(a=>[a,dbNum(a)])),stone:dbGet('stone').value,stoneLevel:dbNum('stone-level'),mode:dbGet('mode').value,growth:dbGet('growth').value==='on',xp:dbNum('xp'),unlock:dbGet('unlock').value,endless:dbGet('endless').checked,trophies:dbGet('trophies').value,near:dbGet('near').checked,auto:dbGet('auto').value,charge:dbNum('charge')};
}
function dbApply(){
 const cfg=dbRead(),p=growth.player;
 const changed=p.level!==cfg.level||dbFields.some(k=>p[k]!==cfg.counts[k]);
 if(p.level!==cfg.level)p.xp=0;
 p.level=cfg.level;Object.assign(p,cfg.counts);if(changed){p.pending=[];p.maxPending=false;}p.xp=p.level===50?0:Math.min(p.xp,xpNeed(p.level,true)-1);
 if(cfg.near&&p.level<50)p.xp=xpNeed(p.level,true)-1;
 dbDraft[cfg.stone]=cfg.stoneLevel;
 for(const [id,lv] of Object.entries(dbDraft)){
  const st=stoneProgress(id);growth.stones[id]={level:lv,xp:lv===50?0:st.level===lv?Math.min(st.xp,xpNeed(lv,false)-1):0};
 }
 const st=growth.stones[cfg.stone];if(cfg.near&&st.level<50)st.xp=xpNeed(st.level,false)-1;
 if(cfg.unlock!==debugUnlock&&cfg.unlock==='new'){debugSeen.clear();debugCleared.clear()}
 debugProfile=cfg.profile==='classic'?'classic':'boost';debugUnlock=cfg.unlock;debugEndless=cfg.endless||cfg.mode==='endless';debugXpMultiplier=cfg.xp;debugAuto=cfg.auto;debugSelected=cfg.stone;
 if(cfg.trophies==='all')for(const [id] of TROPHIES)collection.trophies[id]=true;
 if(cfg.trophies==='none')collection.trophies={};
 debugPrefs={...debugPrefs,profile:debugProfile,stone:cfg.stone,mode:cfg.mode,auto:cfg.auto,charge:cfg.charge};
 runMode=cfg.mode;setGrowthEnabled(cfg.growth);debugSavePrefs();saveCollection();
 return cfg;
}
function dbOpen(){
 if(db.open)return;
 // Opening during play explicitly abandons this throw without granting XP/records.
 if(['flying','charging','landing','sinking'].includes(mode)){holdId=null;shoreHold=false;shoreKey=null;resultHold=false;readyWith(byId(selected.id))}
 dbDraft={};
 dbGet('profile').value=debugProfile;
 dbGet('level').value=String(growth.player.level);
 for(const a of dbFields)dbGet(a).value=String(growth.player[a]);
 dbGet('stone').value=debugSelected;dbGet('stone-level').value=String(stoneProgress(debugSelected).level);
 dbGet('mode').value=runMode;dbGet('growth').value=growthEnabled?'on':'off';dbGet('xp').value=String(debugXpMultiplier);
 dbGet('unlock').value=debugUnlock;dbGet('endless').checked=debugEndless;dbGet('trophies').value='keep';dbGet('near').checked=false;
 dbGet('auto').value=debugAuto;dbGet('charge').value=String([25,50,75,100].includes(debugPrefs.charge)?debugPrefs.charge:100);
 dbGet('stone').dataset.last=debugSelected;
 dbRefresh();dbStatus('');db.showModal();db.scrollTop=0;
}
function dbClose(){db.close()}
function dbLaunch(kind){
 const cfg=dbApply();dbClose();
 if(kind==='shore'){showShore(true);return}
 readyWith(byId(cfg.stone));
 if(kind==='throw'){begin(byId(cfg.stone));launch(cfg.charge*10.5)}
}
function dbCancelCompare(){
 if(dbWorker){dbWorker.terminate();dbWorker=null;dbGet('compare').disabled=false;dbStatus('比較を中断しました')}
}
function dbRenderReport(rows,cfg){
 const names=['設定','性能','距離 m','初速 m/s','最高速 m/s','最大高さ m','初着水 m','30秒速度 m/s','最短間隔 s','秒','跳躍','P率 %','終了'];
 const fmt=n=>Number.isFinite(n)?n.toFixed(1):'—';
 const values=r=>[r.label,r.profile==='boost'?'強化案':'従来',fmt(r.distance),fmt(r.initial),fmt(r.top),fmt(r.height),fmt(r.first),fmt(r.at30),fmt(r.minInterval),fmt(r.seconds),r.skips,fmt(r.perfect),r.status];
 dbGet('comparison').innerHTML='<table class="db-table"><thead><tr>'+names.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(r.profile==='boost'?' class="current"':'')+'>'+values(r).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table><p class="db-note">時間はゲーム内計測値。90秒打切りはエンドレス継続中の比較値です。スクロールで全項目を表示。</p>';
 dbReport=[byId(cfg.stone).name+' / '+cfg.mode+' / '+(cfg.growth?'強化あり':'腕試し')+' / '+(cfg.auto==='manual'?'perfect':cfg.auto)+' / チャージ'+cfg.charge+'%',names.join('\t'),...rows.map(r=>values(r).join('\t'))].join('\n');
 dbGet('copy').disabled=false;
}
function dbCompare(){
 dbCancelCompare();const cfg=dbRead();dbGet('compare').disabled=true;dbGet('copy').disabled=true;dbGet('comparison').textContent='計算中…';dbStatus('従来・強化案を同じ条件で計算中');
 try{
  const worker=new Worker('compare-worker.js?v=boost1');dbWorker=worker;
  worker.onmessage=({data})=>{
   if(dbWorker!==worker)return;
   if(data.type==='progress'){dbStatus(data.done+' / 12 条件 計算完了');return}
   dbWorker=null;worker.terminate();dbGet('compare').disabled=false;
   if(data.type==='result'){dbRenderReport(data.rows,cfg);dbStatus('12条件の比較完了（セーブ変更なし）')}
   else{dbGet('comparison').textContent='計算エラー';dbStatus(data.message||'比較できませんでした')}
  };
  worker.onerror=e=>{if(dbWorker!==worker)return;dbWorker=null;worker.terminate();dbGet('compare').disabled=false;dbGet('comparison').textContent='計算エラー';dbStatus('比較処理を読み込めませんでした')};
  worker.postMessage(cfg);
 }catch(e){dbGet('compare').disabled=false;dbStatus('比較処理を開始できませんでした')}
}
dbGet('stone').innerHTML=STONES.map(st=>'<option value="'+st.id+'">'+st.name+'</option>').join('');
dbGet('profile').onchange=dbRefresh;dbGet('mode').onchange=dbRefresh;
dbGet('level').oninput=()=>dbBalance(dbNum('level'));
for(const a of dbFields)dbGet(a).oninput=()=>{const n=dbFields.reduce((s,k)=>s+dbNum(k),0);dbGet('level').value=String(Math.min(49,n+1));dbRefresh()};
dbGet('level-presets').onclick=e=>{if(e.target.dataset.lv)dbBalance(Number(e.target.dataset.lv))};
dbGet('stone-level').oninput=()=>{dbDraft[dbGet('stone').value]=dbNum('stone-level');dbRefresh()};
dbGet('stone-presets').onclick=e=>{if(e.target.dataset.lv){dbGet('stone-level').value=e.target.dataset.lv;dbDraft[dbGet('stone').value]=dbNum('stone-level');dbRefresh()}};
dbGet('stone').onchange=()=>{const last=dbGet('stone').dataset.last;dbDraft[last]=dbNum('stone-level');const id=dbGet('stone').value;dbGet('stone').dataset.last=id;dbGet('stone-level').value=String(dbDraft[id]??stoneProgress(id).level);dbRefresh()};
dbGet('close').onclick=dbClose;dbGet('ready').onclick=()=>dbLaunch('ready');dbGet('throw').onclick=()=>dbLaunch('throw');dbGet('shore').onclick=()=>dbLaunch('shore');
dbGet('reset').onclick=()=>{if(!confirm('検証版のレベル・石・記録・設定だけを初期化します。通常版には影響しません。よろしいですか？'))return;try{for(const k of [...GAME_SAVE_KEYS,debugSettingsKey])localStorage.removeItem(k);location.reload()}catch(e){dbStatus('初期化できませんでした')}};
dbGet('compare').onclick=dbCompare;dbGet('copy').onclick=async()=>{try{await navigator.clipboard.writeText(dbReport);dbStatus('比較結果をコピーしました')}catch(_){dbStatus('コピーできませんでした。表を選択してコピーしてください')}};
db.addEventListener('close',dbCancelCompare);
$('debug-access').onclick=dbOpen;
function debugRefreshAccess(){const active=['flying','charging','sinking','landing'].includes(mode),el=$('debug-access');el.textContent=active?'DEBUG・中断':('DEBUG・設定');el.classList.toggle('active',active)}
if(debugPrefs.mode==='endless'&&endlessUnlocked())runMode='endless';
