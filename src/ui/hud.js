// ---------- UI helpers ----------
let uiRects=[];
function uiRRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function wrapText(s,mw){const out=[];for(const para of String(s).split('\n')){let line='';for(const w of para.split(' ')){const t=line?line+' '+w:w;if(ctx.measureText(t).width>mw&&line){out.push(line);line=w;}else line=t;}out.push(line);}return out;}
function bar(x,y,w,h,f,col,bg,lbl){const u=U;ctx.fillStyle=bg||'#300';ctx.fillRect(x,y,w,h);ctx.fillStyle=col;ctx.fillRect(x,y,w*clamp(f,0,1),h);ctx.strokeStyle='#000';ctx.lineWidth=1.5*u;ctx.strokeRect(x,y,w,h);
  if(lbl){ctx.textAlign='left';ctx.font='bold '+Math.round(Math.max(8,h-2))+'px '+FONT;outline(lbl,x+4*u,y+.5*u,'#fff',2*u);}}
function w2s(x,y){return[(LW/2+(x-camX)*S)*PIX,(LH/2+(y-camY)*S)*PIX];}
// (routePts lives in a later module; the old copy here was never used)
const BUFF_DEF=[['regen','FEELING GOOD','#ff7ac8'],['dmg','PUMPED','#ff6040'],['stam','ENERGIZED','#60e0ff']];

function drawHUD(){const u=U,p=player;ctx.save();ctx.textBaseline='top';ctx.lineJoin='round';
  const HL=hudLayout();
  // money / bank
  if(!TOUCHUI){
    const fg=HL.mon.f,half=fg*2.6;
    ctx.fillStyle='rgba(10,16,29,.86)';ctx.fillRect(HL.mon.x-half,HL.mon.y-3*u,half*2,fg+HL.bank.f+12*u);
    ctx.fillStyle='#ffcf58';ctx.fillRect(HL.mon.x-half,HL.mon.y-3*u,half*2,1.5*u);
  }
  ctx.textAlign=HL.mon.align;ctx.font='bold '+Math.round(HL.mon.f)+'px '+FONT;outline('$'+String(Math.floor(p.money)).padStart(7,'0'),HL.mon.x,HL.mon.y,'#ffd15c',HL.mon.f/11);
  ctx.font='bold '+Math.round(HL.bank.f)+'px '+FONT;outline('BANK $'+bank,HL.bank.x,HL.bank.y,'#65f0ca',2*u);
  ctx.textAlign='center';ctx.font='bold '+Math.round(13*u*TXS())+'px '+FONT;
  
  floaters=floaters.filter(f=>f.until>gtime);
  // stars
  if(TOUCHUI)drawStarBack(HL);
  else{ctx.fillStyle='#0b1124ba';ctx.fillRect(HL.st.x(0)-HL.st.step*.55,HL.st.y-HL.st.r*1.33,HL.st.step*6.1,HL.st.r*2.66);}
  for(let i=0;i<6;i++){const x=HL.st.x(i),y=HL.st.y,on=i<stars,fl=on&&lastSeen<1&&Math.floor(gtime*6)%2;drawStarPath(ctx,x,y,HL.st.r);ctx.lineWidth=1.5*u;ctx.strokeStyle=on?'#0c1426':'#7c92a7';ctx.stroke();ctx.fillStyle=on?(fl?'#ff6564':'#ffd15c'):'#283548';ctx.fill();}
  // buffs
  ctx.textAlign='right';ctx.font='bold '+Math.round(13*u*TXS())+'px '+FONT;let by=HL.buffY;for(const [k,n,c] of BUFF_DEF)if(buffs[k]>0){outline(n+'  '+Math.floor(buffs[k]/60)+':'+String(Math.floor(buffs[k]%60)).padStart(2,'0'),W-14*u,by,c,3*u);by+=18*u*TXS();}
  // status box
  drawStatusBox(HL);ctx.textAlign='left';ctx.textBaseline='top';
  // mission
  let my=HL.missY;if(mission){ctx.textAlign='center';ctx.font='bold '+Math.round(16*u*TXS())+'px '+FONT;const tm=mission.timer>0?'  '+Math.floor(mission.timer/60)+':'+String(Math.floor(mission.timer%60)).padStart(2,'0'):'';
    fitText('\u25ba '+mission.obj+tm,W*.94);outline('\u25ba '+mission.obj+tm,W/2,my,mission.timer>0&&mission.timer<10&&Math.floor(gtime*4)%2?'#f55':'#ffd23a',3*u);my+=22*u;}
  // gps arrow
  const t=interior?null:gpsTarget();if(t&&state==='play'){const d=Math.hypot(t.x-focus.x,t.y-focus.y);if(d>60){const a=Math.atan2(t.y-focus.y,t.x-focus.x),[sx,sy]=w2s(focus.x,focus.y),r=64*u;
      ctx.save();ctx.translate(sx+Math.cos(a)*r,sy+Math.sin(a)*r);ctx.rotate(a);ctx.fillStyle=t.mission?'#ffd23a':'#4af';ctx.strokeStyle='#000';ctx.lineWidth=2*u;ctx.beginPath();ctx.moveTo(14*u,0);ctx.lineTo(-8*u,-9*u);ctx.lineTo(-3*u,0);ctx.lineTo(-8*u,9*u);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
      ctx.textAlign='center';ctx.font='bold '+Math.round(12*u)+'px '+FONT;outline((t.mission?'':t.label+'  ')+Math.round(d/8)+'m',sx+Math.cos(a)*(r+26*u),sy+Math.sin(a)*(r+26*u)-6*u,t.mission?'#ffd23a':'#9cf',3*u);}}
  // car panel
  ctx.textAlign='left';
  if(p.inCar){const c=p.inCar,sp=Math.hypot(c.vx,c.vy),hasN=c.up&&c.up.nitro,ph=hasN?74*u:58*u;ctx.fillStyle='rgba(0,0,0,.55)';const cp=carPanelPos(HL,ph),cpy=cp.y;ctx.save();ctx.translate(cp.x-12*u,0);ctx.fillRect(12*u,cpy,230*u,ph);ctx.strokeStyle='#9cf';ctx.lineWidth=2*u;ctx.strokeRect(12*u,cpy,230*u,ph);
    const y0=cpy+6*u;ctx.font='bold '+Math.round(15*u)+'px '+FONT;outline(CAR_TYPES[c.type].name,22*u,y0,'#9cf',3*u);outline(Math.round(sp*.45)+' MPH',160*u,y0,c.boost?'#6cf':'#fff',3*u);
    bar(22*u,y0+24*u,210*u,10*u,c.hp/c.maxHp,c.fire>0?(Math.floor(gtime*8)%2?'#ff3000':'#ffa000'):c.hp/c.maxHp>.45?'#40c040':'#e0a020','#222');
    ctx.font='bold '+Math.round(10*u)+'px '+FONT;outline(c.fire>0?'ON FIRE! ['+KL('interact')+'] TO BAIL':c.flat?'FLAT TIRE! GET TO A GARAGE':'CAR CONDITION',22*u,y0+37*u,c.fire>0||c.flat?'#f66':'#aaa',2*u);
    if(hasN)bar(22*u,y0+52*u,210*u,8*u,c.nos,'#3af','#0a1a2a','NITRO ['+KL('sprint')+']');ctx.restore();}
  else if(!interior&&!TOUCHUI){ctx.font=Math.round(12*u)+'px '+FONT;const hint=hintBarText();ctx.fillStyle='#0c1324cf';ctx.fillRect(9*u,H-30*u,Math.min(ctx.measureText(hint).width+15*u,W*.57),23*u);
    ctx.fillStyle='#d1e2f4';ctx.fillText(hint,16*u,H-24*u,W*.57-16*u);}
  // minimap
  drawHubBack(HL);
  if(!interior){const mw=HL.mm.w||HL.mm.s,mh=HL.mm.h||HL.mm.s,mx0=HL.mm.x,my0=HL.mm.y,k=Math.max(2.6*u*clamp(Math.min(mw,mh)/(130*u),.85,1.3),mw/N*1.6);ctx.save();ctx.beginPath();ctx.rect(mx0,my0,mw,mh);ctx.clip();ctx.fillStyle='#000';ctx.fillRect(mx0,my0,mw,mh);
    const ox=mx0+mw/2-focus.x/T*k,oy=my0+mh/2-focus.y/T*k,M=(x,y)=>[ox+x/T*k,oy+y/T*k];ctx.globalAlpha=.9;ctx.drawImage(mini,ox,oy,N*k,N*k);ctx.globalAlpha=1;
    {const [rx,ry]=M(redZone.cx,redZone.cy);ctx.strokeStyle='rgba(255,60,180,.5)';ctx.lineWidth=1.5*u;ctx.beginPath();ctx.arc(rx,ry,redZone.r/T*k*.8,0,TAU);ctx.stroke();}
    if(t){const pts=routePts(t);ctx.strokeStyle=t.mission?'rgba(255,210,58,.9)':'rgba(80,170,255,.9)';ctx.lineWidth=3*u;ctx.beginPath();pts.forEach((q,i)=>{const [x,y]=M(q.x,q.y);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
    for(const q of pickups){if(q.type==='cash')continue;ctx.fillStyle=q.type==='health'?'#f44':'#fa4';const [x,y]=M(q.x,q.y);ctx.fillRect(x-2*u,y-2*u,4*u,4*u);}
    for(const c of cams){if(c.dead>0)continue;const [x,y]=M(c.x,c.y);ctx.fillStyle=c.sees?'#f22':'#ddd';ctx.fillRect(x-2*u,y-2*u,4*u,4*u);ctx.fillStyle='#f22';ctx.fillRect(x-.8*u,y-.8*u,1.6*u,1.6*u);}
    for(const a of atms){const [x,y]=M(a.x,a.y);ctx.fillStyle='#2c2';ctx.fillRect(x-2.5*u,y-2.5*u,5*u,5*u);}
    drawMiniFish6(M,u,mx0,my0,mw,mh);
    ctx.font='bold '+Math.round(9*u)+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';
    for(const o of pois){const [x,y]=M(o.spot.x,o.spot.y);if(x<mx0-10||x>mx0+mw+10||y<my0-10||y>my0+mh+10)continue;if(o.type==='house'){ctx.fillStyle=o.empty>gtime?'#5a4a3a':'#c09060';ctx.fillRect(x-2.5*u,y-2.5*u,5*u,5*u);continue;}ctx.fillStyle='#000';ctx.fillRect(x-6*u,y-6*u,12*u,12*u);ctx.fillStyle=POI_DEF[o.type].col;ctx.fillRect(x-5*u,y-5*u,10*u,10*u);ctx.fillStyle='#000';ctx.fillText(POI_DEF[o.type].glyph,x,y+.5*u);}
    const fl=Math.floor(gtime*6)%2;for(const c of cars)if(c.type==='police'&&c.driver==='cop'){ctx.fillStyle=c.ai.mode==='chase'?(fl?'#f33':'#36f'):'#88f';const [x,y]=M(c.x,c.y);ctx.fillRect(x-3*u,y-3*u,6*u,6*u);}
    for(const q of peds)if(q.cop&&!q.dead){ctx.fillStyle=fl?'#36f':'#f33';const [x,y]=M(q.x,q.y);ctx.fillRect(x-1.5*u,y-1.5*u,3*u,3*u);}
    if(t){let [x,y]=M(t.x,t.y);x=clamp(x,mx0+5*u,mx0+mw-5*u);y=clamp(y,my0+5*u,my0+mh-5*u);ctx.fillStyle=t.mission?'#ffd23a':'#4af';ctx.strokeStyle='#000';ctx.beginPath();ctx.arc(x,y,5*u,0,TAU);ctx.fill();ctx.stroke();}
    const pa=p.inCar?p.inCar.a:p.a;ctx.translate(mx0+mw/2,my0+mh/2);ctx.rotate(pa);ctx.fillStyle='#ff0';ctx.strokeStyle='#000';ctx.lineWidth=1.5*u;ctx.beginPath();ctx.moveTo(7*u,0);ctx.lineTo(-5*u,-5*u);ctx.lineTo(-2*u,0);ctx.lineTo(-5*u,5*u);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();ctx.textBaseline='top';}
  else drawHubInterior(HL);
  tickNotes();drawHubFront(HL);ctx.textBaseline='top';
  // robbery progress
  if(interior&&interior.rob){const r=interior.rob,bw=320*u;bar(W/2-bw/2,H*.3,bw,18*u,r.t/r.dur,'#4c4','#132','ROBBING... $'+Math.floor(r.got)+'  (STAY CLOSE)');}
  // prompts
  if(!menu&&!phone.open&&state==='play'&&!fade){ctx.textAlign='center';ctx.textBaseline='middle';const pu=u*TXS();ctx.font='bold '+Math.round(16*pu)+'px '+FONT;let py=H-(p.inCar?120:interior&&!TOUCHUI?37:70)*u-(TXS()-1)*30*u;
    for(const k of['R','E']){const pr=prompts[k];if(!pr)continue;ctx.font='bold '+Math.round(16*pu)+'px '+FONT;const txt=pr.label;const kb_=kbBadge(k,pu),need=ctx.measureText(txt).width+56*pu+kb_.ex;let bd=freeBand(py-17*pu,py+17*pu);
      while(bd[1]-bd[0]<Math.min(need+8*u,W*.86)&&py>H*.45){py-=8*u;bd=freeBand(py-17*pu,py+17*pu);}
      let cx=(bd[0]+bd[1])/2;
      if(interior){
        const px=(player.x*interior._sc+interior._ox)*PIX,py0=(player.y*interior._sc+interior._oy)*PIX;
        const delta=need/2+Math.max(32*u,15*interior._sc*PIX);
        if(Math.abs(py-py0)<Math.max(52*u,22*interior._sc*PIX)||py>H-50*u){
          if(px-delta-need/2>bd[0]+6*u)cx=px-delta;
          else if(px+delta+need/2<bd[1]-6*u)cx=px+delta;
          else if(Math.abs(py-py0)<50*u)py=py0-Math.max(58*u,22*interior._sc*PIX);
        }
      }
      fitText(txt,Math.min(W*.86,bd[1]-bd[0]-8*u)-56*pu);const tw=ctx.measureText(txt).width+56*pu+kb_.ex;{const u=pu;ctx.fillStyle='rgba(10,16,31,.94)';uiRRect(ctx,cx-tw/2,py-15*u,tw,30*u,4*u);ctx.fill();ctx.strokeStyle=k==='R'?'#f66':'#ffd23a';ctx.lineWidth=2*u;ctx.stroke();
      ctx.fillStyle=k==='R'?'#f66':'#ffd23a';ctx.fillRect(cx-tw/2+8*u,py-10*u,kb_.w,20*u);ctx.fillStyle='#000';{const f_=ctx.font;ctx.font=kb_.fs;ctx.fillText(kb_.kk,cx-tw/2+8*u+kb_.w/2,py+1*u);ctx.font=f_;}outline(txt,cx+14*u+kb_.ex/2,py+1*u,'#fff',3*u);py-=38*u;}}
    TS.promptTop=py+38*u-15*pu;
    ctx.textBaseline='top';}
  // messages, district, dead
  drawNoteBeat();ctx.textAlign='center';ctx.textBaseline='top';
  if(!interior&&districtT>0&&district>=0){ctx.globalAlpha=Math.min(1,districtT);ctx.font='bold italic '+Math.round(28*u)+'px '+FONT;outline(DISTRICTS[district].name,W/2,districtY(),'#9ef',5*u);ctx.globalAlpha=1;}
  if(state==='dead'){const big=deadMsg==='WASTED';ctx.font='bold '+Math.round(90*u)+'px '+FONT;ctx.textBaseline='middle';const s=1+Math.max(0,deadT-3)*.6;ctx.save();ctx.translate(W/2,H*.42);ctx.scale(s,s);outline(deadMsg,0,0,big?'#d81818':'#3a6aff',10*u);ctx.restore();}
  ctx.restore();}
drawHUD=hookify('drawHUD',drawHUD);
