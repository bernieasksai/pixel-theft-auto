function renderWorld(){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0a0a0c';g.fillRect(0,0,LW,LH);
  const sh=shakeA>.2?shakeA:0;camX=cam.x+(fxR()-.5)*sh;camY=cam.y+(fxR()-.5)*sh;
  const hw=LW/2/S,hh=LH/2/S;vx0=camX-hw;vx1=camX+hw;vy0=camY-hh;vy1=camY+hh;
  const nC=Math.ceil(WORLD/CHP),cx0=Math.max(0,Math.floor(vx0/CHP)),cx1=Math.min(nC-1,Math.floor(vx1/CHP)),cy0=Math.max(0,Math.floor(vy0/CHP)),cy1=Math.min(nC-1,Math.floor(vy1/CHP));
  if(g.ensureTerrain)g.ensureTerrain((cx1-cx0+1)*(cy1-cy0+1));
  for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){const ch=getChunk(cx,cy),sx=Math.round(LW/2+(cx*CHP-camX)*S),ex=Math.round(LW/2+((cx+1)*CHP-camX)*S),sy=Math.round(LH/2+(cy*CHP-camY)*S),ey=Math.round(LH/2+((cy+1)*CHP-camY)*S);g.drawImage(ch,sx,sy,ex-sx,ey-sy);}
  setWorld(0);
  g.fillStyle='rgba(200,230,255,.35)';const tx0=Math.max(0,Math.floor(vx0/T)),tx1=Math.min(N-1,Math.floor(vx1/T)),ty0=Math.max(0,Math.floor(vy0/T)),ty1=Math.min(N-1,Math.floor(vy1/T));
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++)if(map[ty*N+tx]===WATER){const o=(gtime*12+hash2(tx,ty)*32)%32;g.fillRect(tx*T+o*.7,ty*T+(hash2(ty,tx)*28|0)+2,6,1);g.fillRect(tx*T+((o+16)%32)*.7,ty*T+(hash2(tx+9,ty)*28|0)+2,5,1);}
  drawSea5(tx0,tx1,ty0,ty1);
  g.fillStyle='rgba(15,10,8,.55)';for(const s of scorches)if(inView(s.x,s.y,40)){g.beginPath();g.arc(s.x,s.y,s.r,0,TAU);g.fill();}
  g.strokeStyle='rgba(10,10,10,.4)';g.lineWidth=2.2;g.beginPath();for(const s of skids){if(!inView(s[0],s[1],10))continue;g.moveTo(s[0],s[1]);g.lineTo(s[2],s[3]);}g.stroke();
  g.fillStyle='#6a0a0a';for(const s of bloods)if(inView(s.x,s.y,20)){g.beginPath();g.ellipse(s.x,s.y,s.r,s.r*.7,s.a,0,TAU);g.fill();}
  for(const k of pickups){if(!inView(k.x,k.y,20))continue;const bob=Math.sin(k.t*4)*1.5;g.save();g.translate(k.x,k.y+bob);
    if(k.type==='cash'){g.fillStyle='#1a5a1a';g.fillRect(-6,-4,12,8);g.fillStyle='#4ad04a';g.fillRect(-5,-3,10,6);g.fillStyle='#1a5a1a';g.fillRect(-1,-2,2,4);}
    else{const col=k.type==='health'?'#e03030':k.type==='smg'?'#3080e0':'#e09020';const pul=.5+.5*Math.sin(k.t*6);g.globalAlpha=.25+pul*.25;g.fillStyle=col;g.beginPath();g.arc(0,0,11,0,TAU);g.fill();g.globalAlpha=1;
      g.fillStyle='#6a4a20';g.fillRect(-7,-7,14,14);g.fillStyle='#a07a40';g.fillRect(-6,-6,12,12);
      if(k.type==='health'){g.fillStyle='#fff';g.fillRect(-5,-5,10,10);g.fillStyle='#e02020';g.fillRect(-1.5,-4,3,8);g.fillRect(-4,-1.5,8,3);}
      else if(k.type==='smg'){g.fillStyle='#222';g.fillRect(-5,-1.5,9,3);g.fillRect(-1,1,2,4);g.fillRect(3,-.8,3,1.6);}
      else{g.fillStyle='#222';g.fillRect(-6,-1,12,2.4);g.fillStyle='#6a3a10';g.fillRect(-6,-1.2,4,3);}}
    g.restore();}
  drawPOIGround();
  for(const p of peds)if(p.dead&&inView(p.x,p.y,20))drawPed(p);
  for(const p of peds)if(!p.dead&&inView(p.x,p.y,20))drawPed(p);
  if(player.active&&!player.inCar){
    const col=player.mpCol||'#ffda60';
    if(player.swim){drawPed(player);swimArt.mark(player,col);}
    else{playerHalo(player,11,col);drawPed(player);}
  }
  for(const c of cars)if(inView(c.x,c.y,40))drawCar(c);
  video.endBase();drawRoadProps();
  // Projected props may leave the overlay in screen space. Tracers, halos,
  // debris and tree shadows all consume unprojected world coordinates.
  setWorld(0);
  if(player.inCar){const c=player.inCar;playerHalo(c,c.L*.62,player.mpCol||'#ffda60');}
  g.strokeStyle='#fff6b0';g.lineWidth=1.6;g.beginPath();for(const b of bullets){g.moveTo(b.x,b.y);g.lineTo(b.x-b.vx*.012,b.y-b.vy*.012);}g.stroke();
  for(const p of parts)if(!p.hi&&inView(p.x,p.y,10)){g.globalAlpha=Math.min(1,p.life/p.max*1.5);g.fillStyle=p.col;g.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);}g.globalAlpha=1;
  drawStreetTrees();
  drawBuildings();drawWorldOverlays();
  setWorld(0);
  for(const p of parts)if(p.hi&&inView(p.x,p.y,20)){g.globalAlpha=clamp(p.life/p.max,0,1)*.9;g.fillStyle=p.col;g.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);}g.globalAlpha=1;
  for(const e of explosions){const k=e.t/.6;g.globalAlpha=1-k;g.fillStyle='#fff2a0';g.beginPath();g.arc(e.x,e.y,20+k*50,0,TAU);g.fill();g.fillStyle='#ff9020';g.beginPath();g.arc(e.x,e.y,12+k*34,0,TAU);g.fill();}g.globalAlpha=1;
  g.setTransform(1,0,0,1,0,0);
  dnLight();
  if(state!=='title'){const vg=g.createRadialGradient(LW/2,LH/2,LH*.35,LW/2,LH/2,LH*.95);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=vg;g.fillRect(0,0,LW,LH);}
  if(player.hurtT>0){g.fillStyle='rgba(255,0,0,'+player.hurtT*.6+')';g.fillRect(0,0,LW,LH);}
  if(flashT>0){g.fillStyle='rgba(255,240,200,'+flashT*3+')';g.fillRect(0,0,LW,LH);}
  video.present();
  }
function outline(s,x,y,col,lw){ctx.lineWidth=lw||4*U;ctx.strokeStyle='#000';ctx.strokeText(s,x,y);ctx.fillStyle=col;ctx.fillText(s,x,y);}
const FONT='"Courier New",Courier,monospace';
function bigText(t,col,sub){ctx.save();ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.font='bold '+Math.round(80*U)+'px '+FONT;outline(t,W/2,H*.4,col,10*U);
  if(sub){ctx.font='bold '+Math.round(22*U)+'px '+FONT;outline(sub,W/2,H*.4+80*U,'#fff',4*U);}ctx.restore();}
