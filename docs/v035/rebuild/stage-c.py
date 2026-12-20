# C/D: rendering and sound - no integrator or judgement changes.
rep("function draw(){if(W<=0||H<=0||mode==='shore')return;",(p/'draw-p35.js').read_text()+"\nfunction draw(){if(W<=0||H<=0||['shore','player','stoneInfo','collection','trophies','data','upgrade','over'].includes(mode))return;")
rep("const scene=dayScene(flightAge/FLIGHT_RATE),colors=scene.palette,night=scene.night;","const scene=dayScene(flightAge/FLIGHT_RATE+43.65),colors=scene.palette,night=scene.night;")
rep("if(night>0){ctx.save();for(const st of STAR_FIELD){ctx.globalAlpha=night*(.66+.25*Math.sin(time*.8+st.phase));ctx.fillStyle='#e0f3ff';ctx.beginPath();ctx.arc(st.x*W,st.y*H,st.r,0,Math.PI*2);ctx.fill()}ctx.restore()}","")
rep("y=body.yy*H,r=Math.min(moon?25:34,W*(moon?.065:.09));","y=(.42-.315*body.alt)*H,r=Math.min(moon?25:34,W*(moon?.065:.09));")
rep("paintClouds(scene);orb(scene.sun,false);orb(scene.moon,true);","const painted=drawFlightArt(scene);if(!painted)paintClouds(scene);ctx.save();if(painted)clipPaintedSky();if(night>0){for(const st of STAR_FIELD){ctx.globalAlpha=night*(.56+.22*Math.sin(time*.8+st.phase));ctx.fillStyle='#e0f3ff';ctx.beginPath();ctx.arc(st.x*W,st.y*H,st.r*.8,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}orb(scene.sun,false);orb(scene.moon,true);ctx.restore();")
rep("if(!drawTerrain(scene,horizon)){","if(!painted&&!drawTerrain(scene,horizon)){")
rep("farWater.addColorStop(1,colors[7]);ctx.fillStyle=farWater;ctx.fillRect(0,horizon,W,H-horizon);","farWater.addColorStop(1,colors[7]);if(!painted){ctx.fillStyle=farWater;ctx.fillRect(0,horizon,W,H-horizon)}")
rep("paintRiver(scene,horizon);","if(!painted)paintRiver(scene,horizon);")
rep("for(const [body,moon] of [[scene.sun,false],[scene.moon,true]]){if(body.alpha<=0)continue;const x=body.xx*W,span=","if(!painted)for(const [body,moon] of [[scene.sun,false],[scene.moon,true]]){if(body.alpha<=0)continue;const x=body.xx*W,span=")
rep("ctx.lineTo(W,H);ctx.closePath();ctx.fill();\nctx.save();ctx.clip();\n// Shimmering","ctx.lineTo(W,H);ctx.closePath();if(!painted)ctx.fill();else{ctx.save();ctx.globalAlpha=.13;ctx.fill();ctx.restore()}\nctx.save();ctx.clip();\n// Shimmering")
rep("paintRiver(scene,base);reflection(scene.sun,false);reflection(scene.moon,true);drawRainbowReflection(base);","if(!painted){paintRiver(scene,base);reflection(scene.sun,false);reflection(scene.moon,true)}else drawWaterGlints(scene,base);drawRainbowReflection(base);")
rep("ctx.strokeStyle='rgba(210,250,255,'+(.77-night*.24)+')';ctx.lineWidth=2;","ctx.strokeStyle='rgba(213,245,255,'+(painted?.38-night*.11:.77-night*.24)+')';ctx.lineWidth=painted?1.5:2;")
rep("for(let j=0;j<6;j++){ctx.strokeStyle=","for(let j=0;j<(painted?2:6);j++){ctx.strokeStyle=")
rep("else if(launchEdge>-40){","else if(launchEdge>-40&&!openingAtlasReady()){")
rep("const human=showThrower?throwerPose(sx,sy,scale):null;","const human=showThrower&&!openingAtlasReady()?throwerPose(sx,sy,scale):null;")
# use bank art if loaded, otherwise use original geometry; first painted edge exactly at the physical bank.
rep("const edge=sy(.28);ctx.save();ctx.fillStyle='#455569';","const edge=sy(.28);ctx.save();if(!drawFinishArt(bankX,edge,scene)){ctx.fillStyle='#455569';")
rep("ctx.lineTo(W+100,edge-11);ctx.stroke();\n const bx=bankX+12","ctx.lineTo(W+100,edge-11);ctx.stroke();}\n const bx=bankX+12")
rep("ctx.fillStyle='#ffe292';ctx.fillRect(bx,by,70,32);ctx.fillStyle='#234341';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText('150 m',bx+35,by+20);","ctx.fillStyle='#ffdb8d';ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+50,by+10);ctx.lineTo(bx,by+20);ctx.closePath();ctx.fill();ctx.fillStyle='#fff1c9';ctx.font='bold 13px system-ui';ctx.textAlign='left';ctx.strokeStyle='#21354b';ctx.lineWidth=3;ctx.strokeText('150 m',bx+3,by-7);ctx.fillText('150 m',bx+3,by-7);")
span('// Distance gates:', "if(mode==='flying')drawOpeningRelease();","""// Smaller water markers keep their distance and visibility without suggesting obstacles.
for(const m of visibleGates(camera,W/scale)){
 const x=sx(m),y=sy(wave(m,time));if(x<-52||x>W+52)continue;
 drawRiverMarker(x,y,m,m<goal);
}
""")
span("if(mode==='flying'){const prediction=contactPrediction(),px=", "const tier=mode==='flying'?", "if(mode==='flying')drawContactIndicator(sx,sy);\n")
span("for(let p of trail){let a=", "if(['ready','charging','flying','landing','sinking'].includes(mode))", "if(mode==='flying'||mode==='landing')drawFlightTrail(sx,sy,tier);\n")
span("if(!openingSwing){const target=25*zoom,r=ringRadius(eta);", " $('hint').textContent=pending?", "if(!openingSwing)drawTimingRing(x,y,eta);\n")
rep("$('chainHud').textContent=chain;updateTraitHud();","updateTraitHud();updateRunHud();")
rep(" $('distance').textContent=shown.toFixed(1);\n const remaining"," const remaining")
rep("const ring=mode==='flying'?ringRadius(contactETA()):31;","const ring=mode==='flying'?(attempted?26*zoom:Math.min(ringRadius(contactETA()),55*zoom)):31;")
rep("feedback.style.opacity=String(mode==='over'?0:Math.min(1,flash*5));","feedback.style.opacity=String(mode==='over'?0:Math.min(1,flash*5));const pop=reducedMotion?1:1+.10*Math.min(1,Math.max(0,(flash-.20)/.12));feedback.style.transform='translate(-50%,-100%) scale('+pop.toFixed(3)+')';")
rep("const xx=clamp(sx(stone.x)-Math.min(95,e.age*230),-30,W+30),yy=sy(e.y);","const xx=sx(e.x),yy=sy(e.y);if(xx<-95||xx>W+95)continue;")
rep("const radius=(e.perfect?18:11)+u*(e.perfect?78+rank*7:37);","const radius=(e.perfect?13:10)+u*(e.perfect?68+rank*5:32);")
rep("for(let k=0;k<9+rank*2;k++)","for(let k=0;k<7+rank*2;k++)")
rep("const gx=W*.74,gy=clamp(H*.697,45,H-46),r=clamp(W*.10,26,36),q=mode==='charging'?charge:0;","const gx=W*.74,gy=clamp(H*.697,45,H-46),r=clamp(W*.105,26,41),q=mode==='charging'?charge:0;")
# Memoize only exactly identical simulation states. No change to returned number.
rep("function contactPrediction(){\n let x=stone.x","let predictionCache=null;\nfunction contactPrediction(){\n const key=[clock,time,flightAge,stone.x,stone.y,stone.vx,stone.vy,impact,runMode,selected.id,selected.drag,traitState.slide];\n if(predictionCache&&key.every((v,i)=>v===predictionCache.key[i]))return predictionCache.value;\n const remember=value=>{predictionCache={key,value};return value};\n let x=stone.x")
rep("else return {eta:i/120,x,y:wave(x,t)};","else return remember({eta:i/120,x,y:wave(x,t)});")
rep("return {eta:steps/120,x,y:wave(x,t)};","return remember({eta:steps/120,x,y:wave(x,t)});")
# control response remains immediate; C6 is in supplied BGM F minor, GOOD F5.
span("function makeSnapPCM(sampleRate,perfect,rank){","function prepareSnapCues(){","""function makeSnapPCM(sampleRate,perfect,rank){
 const duration=perfect?.108+rank*.009:.084+rank*.003,len=Math.ceil(sampleRate*duration),pcm=new Float32Array(len);
 const f=perfect?1046.502:698.456,seed=perfect?0x24148d33:0x2c4ead15;
 let phase=0,low=0,band=0,state=seed,peak=0;
 for(let i=0;i<len;i++){
  const t=i/sampleRate;
  phase+=2*Math.PI*f*(1+.017*Math.exp(-t/.004))/sampleRate;
  const attack=1-Math.exp(-t/.0009),tail=Math.max(0,Math.min(1,(duration-t)/.016));
  const root=Math.sin(phase)*Math.exp(-t/(perfect?.030+rank*.002:.023));
  const overtone=Math.sin(2*phase)*(perfect?.31+rank*.055:.14+rank*.020)*Math.exp(-t/(.013+rank*.002));
  const edge=Math.sin(3*phase)*(perfect?.09+rank*.012:.035)*Math.exp(-t/.006);
  const harmony=perfect&&rank>0?Math.sin(phase*1.5)*rank*.025*Math.exp(-t/(.020+rank*.003)):0;
  state^=state<<13;state^=state>>>17;state^=state<<5;
  const white=(state>>>0)/4294967296*2-1;low+=.17*(white-low);band+=.65*((white-low)-band);
  const splash=band*(perfect?.26:.20)*Math.exp(-t/.0065);
  const v=(root+overtone+edge+harmony+splash)*attack*tail;pcm[i]=v;peak=Math.max(peak,Math.abs(v));
 }
 const norm=(perfect?.90:.76)/Math.max(.001,peak);
 for(let i=0;i<len;i++)pcm[i]*=norm;
 return pcm;
}
""")
rep("gain.gain.value=perfect?Math.min(.76,.62+.024*rank+(milestone?.018:0)):.46+.018*rank;","gain.gain.value=perfect?Math.min(.87,.76+.020*rank+(milestone?.02:0)):.55+.015*rank;")
rep("bgmDuckUntil=performance.now()+(perfect?100:70);","bgmDuckUntil=performance.now()+(perfect?145:90);")
rep("setBgmTarget(ordinaryBgmTarget()*.78,.012);","setBgmTarget(ordinaryBgmTarget()*.62,.009);")
# Add a light first-use cue only in flight, until first input or first contact.
rep("if(mode==='flying')drawContactIndicator(sx,sy);","if(mode==='flying'){drawContactIndicator(sx,sy);if(usedCount()===0&&skips===0&&!attempted&&flightAge/FLIGHT_RATE>.36){ctx.save();ctx.font='700 '+clamp(W*.037,10,16)+'px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3c8';ctx.strokeStyle='#172b41';ctx.lineWidth=3;ctx.strokeText('円が重なる瞬間にタップ',W*.5,H*.82);ctx.fillText('円が重なる瞬間にタップ',W*.5,H*.82);ctx.restore()}}")
# Stop duplicate visual draws when a panel is displayed; clear transient overlay when over.
rep("mode='over';shown=endless?stone.x:cleared?BANK:Math.min(BANK,stone.x);","mode='over';feedback.style.opacity='0';$('goalFlash').style.opacity='0';shown=endless?stone.x:cleared?BANK:Math.min(BANK,stone.x);")

rep("function say(s){feedback.textContent=s;", "function say(s){feedback.textContent=/^(PERFECT|GOOD)(?:[! ·]|$)/.test(s)?s.split(/[! ·]/)[0]:s;")
rep("ctx.strokeText(label,W-12,14);ctx.fillText(label,W-12,14);","ctx.strokeText(label,W-14,H*.19);ctx.fillText(label,W-14,H*.19);")
rep("ctx.globalAlpha=p*.96;ctx.lineWidth=4;ctx.stroke();","ctx.globalAlpha=p*.83;ctx.lineWidth=3;ctx.stroke();")
rep("ctx.globalAlpha=p*.66;ctx.fillStyle=g;ctx.fillRect(rx,ry,rw,rh);","ctx.globalAlpha=p*.53;ctx.fillStyle=g;ctx.fillRect(rx,ry,rw,rh);")

rep("flash=0.65}","flash=s.startsWith('MAX')?.38:.28}")
