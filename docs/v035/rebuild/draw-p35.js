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
