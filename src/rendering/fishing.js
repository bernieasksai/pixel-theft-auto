// ---------------------------------------------------------------- drawing: world
function drawBait6(){const b=BAIT6;if(!inView((b.x0+b.x1)/2,(b.y0+b.y1)/2,60))return;
  setWorld(0);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(b.x0+4,b.y0+4,b.x1-b.x0,b.y1-b.y0);
  setWorld(.07);g.fillStyle='#6a8a5a';g.fillRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);g.fillStyle='#2a8ab0';for(let x=b.x0;x<b.x1;x+=5)g.fillRect(x,b.y0,2.5,b.y1-b.y0);
  g.fillStyle='#f0e8d0';g.fillRect(b.x0-3,b.y0+5,4,b.y1-b.y0-10);g.fillStyle='#8a5a30';g.fillRect(b.x0-5,b.y0+9,3,b.y1-b.y0-18);
  const fl=.7+.3*Math.sin(gtime*4);g.globalCompositeOperation='lighter';g.globalAlpha=fl;g.fillStyle='#30e0ff';g.font='bold 7px '+FONT;g.textAlign='center';g.textBaseline='middle';
  g.save();g.translate(b.x0+8,(b.y0+b.y1)/2);g.rotate(-PI/2);g.fillText('BAIT',0,0);g.restore();g.globalAlpha=1;g.globalCompositeOperation='source-over';setWorld(0);}
function v6Bob(F,t){return Math.sin(t*3.1)*1.2;}
hookWrap('drawWorldOverlays','v5f.drawWorldOverlays',(o=>function(){o();setWorld(0);
  for(const s of FSPOT6){const wx=s.x+Math.cos(s.a)*26,wy=s.y+Math.sin(s.a)*26;if(!inView(wx,wy,30))continue;
    for(let i=0;i<2;i++){const ph=(gtime*.55+s.ph+i*.5)%1;g.strokeStyle='rgba(235,250,255,'+(.55*(1-ph))+')';g.lineWidth=1.1;g.beginPath();g.ellipse(wx,wy,3+ph*11,2+ph*7,0,0,TAU);g.stroke();}
    if(Math.sin(gtime*.9+s.ph*3)>.985){g.fillStyle='#cfe';g.beginPath();g.ellipse(wx+3,wy-2,3,1.4,.5,0,TAU);g.fill();}
    g.save();g.translate(s.x,s.y);g.globalAlpha=.85;drawFishShape6(g,0,0,9,{col:'#5ee0ff',b:'#bff'},true);g.restore();}
  drawBait6();
  if(v6FinderOn())for(const sc of SCH6){if(!inView(sc.x,sc.y,40))continue;for(let i=0;i<5;i++){const a=i*1.3+sc.ph+gtime*.6,r=6+((i*7)%9),x=sc.x+Math.cos(a)*r,y=sc.y+Math.sin(a)*r*.7;g.fillStyle='rgba(10,40,60,.45)';g.beginPath();g.ellipse(x,y,3.2,1.4,a+PI/2,0,TAU);g.fill();}
    const ph=(gtime*.9+sc.ph)%1;g.strokeStyle='rgba(120,255,170,'+(.5*(1-ph))+')';g.lineWidth=1.2;g.beginPath();g.ellipse(sc.x,sc.y,6+ph*16,4+ph*10,0,0,TAU);g.stroke();
    if(Math.sin(gtime*2.3+sc.ph*5)>.9){g.fillStyle='#e8fff0';g.beginPath();g.arc(sc.x+Math.sin(gtime*7)*6,sc.y,1.4,0,TAU);g.fill();}}
  if(F6&&F6.big&&F6.st==='reel'&&F6.run>0&&!interior){const F=F6,j=(gtime*1.3)%1;if(j<.45){const q=j/.45;setWorld(.04+Math.sin(q*PI)*.06);g.globalAlpha=.95;drawFishShape6(g,F.bx,F.by-Math.sin(q*PI)*10,clamp(18+F.catch.lb*.04,18,46),F.catch.f,false,F.fa+Math.sin(q*PI)*.4);g.globalAlpha=1;setWorld(0);}
    g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1.2;for(let i=0;i<2;i++){const ph=(gtime*2+i*.5)%1;g.beginPath();g.ellipse(F.bx,F.by,5+ph*18,3+ph*11,0,0,TAU);g.stroke();}}
  const F=F6;if(F&&!interior){const o=v6Origin(),ca=Math.cos(F.a),sa=Math.sin(F.a),pr=-sa,pq=ca;let tip={x:o.x+ca*(F.mode==='boat'?14:11)+pr*4,y:o.y+sa*(F.mode==='boat'?14:11)+pq*4};
    if(F.st==='charge'){const k=-F.pow*.9;tip={x:o.x+Math.cos(F.a+PI+k)*3+pr*4,y:o.y+Math.sin(F.a+PI+k)*3+pq*4};const b2=F.a+PI*.85-F.pow*.6;tip={x:o.x+Math.cos(b2)*11,y:o.y+Math.sin(b2)*11};}
    setWorld(.02);g.strokeStyle=typeof rodCol8==='function'?rodCol8():'#5a3a1c';g.lineWidth=typeof rodCol8==='function'&&I8().eq.rod!=='rod0'?2:1.6;g.beginPath();g.moveTo(o.x+pr*3,o.y+pq*3);g.lineTo(tip.x,tip.y);g.stroke();
    let bx,by,bz=0,show=true;
    if(F.st==='charge')show=false;
    else if(F.st==='cast'){const u=Math.min(1,F.t/.55);bx=tip.x+(F.bx-tip.x)*u;by=tip.y+(F.by-tip.y)*u;bz=Math.sin(u*PI)*24;}
    else if(F.st==='reel'){const u=clamp(F.prog,0,1)*.7;bx=F.bx+(tip.x-F.bx)*u+Math.sin(gtime*23)*1.5;by=F.by+(tip.y-F.by)*u+Math.cos(gtime*19)*1.5;}
    else if(F.st==='card'){bx=tip.x;by=tip.y+4;}
    else{bx=F.bx;by=F.by+v6Bob(F,gtime)+(F.jigT>0?2:0);}
    if(show){g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=.7;g.beginPath();g.moveTo(tip.x,tip.y);const mx=(tip.x+bx)/2,my=(tip.y+by-bz)/2+(F.st==='reel'?0:5);g.quadraticCurveTo(mx,my,bx,by-bz);g.stroke();
      if(F.st==='bite'){const ph=(gtime*3)%1;g.strokeStyle='rgba(255,255,255,'+(1-ph)+')';g.lineWidth=1.4;g.beginPath();g.ellipse(bx,by,4+ph*14,3+ph*9,0,0,TAU);g.stroke();
        g.fillStyle='#e02020';g.beginPath();g.arc(bx,by+1,1.6,0,TAU);g.fill();}
      else if(F.st==='card'){drawFishShape6(g,bx,by+6,F.card.f.junk||F.card.f.pkg?8:clamp(6+F.card.lb*.12,7,26),F.card.f,false,F.a+PI/2);}
      else{if(F.st==='wait'){const ph=(gtime*.8)%1;g.strokeStyle='rgba(255,255,255,'+(.5*(1-ph))+')';g.lineWidth=.8;g.beginPath();g.ellipse(bx,by,3+ph*6,2+ph*4,0,0,TAU);g.stroke();}
        g.fillStyle='#f4f4f4';g.beginPath();g.arc(bx,by-bz,2.6,0,TAU);g.fill();g.fillStyle='#e02020';g.beginPath();g.arc(bx,by-bz,2.6,PI,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=.5;g.stroke();}}
    setWorld(0);}}));
// generic fish (also used for junk icons); c = 2d context, L = length
function drawFishShape6(c,x,y,L,f,simple,rot){c.save();c.translate(x,y);if(rot)c.rotate(rot);const h=L*(f.fat?.38:f.slim?.15:f.id==='grouper'?.32:f.id==='mahi'?.28:f.id==='tuna'?.3:.24);c.lineJoin='round';
  if(f.id==='boot'){c.fillStyle=f.col;c.beginPath();c.moveTo(-L*.2,-L*.45);c.lineTo(L*.1,-L*.45);c.lineTo(L*.1,L*.05);c.lineTo(L*.48,L*.12);c.lineTo(L*.48,L*.3);c.lineTo(-L*.2,L*.3);c.closePath();c.fill();
    c.fillStyle='#2a1a10';c.fillRect(-L*.24,L*.27,L*.74,L*.08);c.strokeStyle='#d8c8a0';c.lineWidth=L*.03;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-L*.12,-L*.3+i*L*.12);c.lineTo(L*.06,-L*.3+i*L*.12);c.stroke();}c.restore();return;}
  if(f.id==='tire'){c.strokeStyle=f.col;c.lineWidth=L*.2;c.beginPath();c.arc(0,0,L*.32,0,TAU);c.stroke();c.strokeStyle='#4a4a4a';c.lineWidth=L*.04;c.beginPath();c.arc(0,0,L*.42,0,TAU);c.stroke();c.fillStyle='#3a6a3a';c.fillRect(-L*.1,-L*.46,L*.08,L*.12);c.restore();return;}
  if(f.pkg){c.fillStyle=f.col;c.fillRect(-L*.42,-L*.28,L*.84,L*.56);c.fillStyle='#b89860';c.fillRect(-L*.42,L*.12,L*.84,L*.16);c.fillStyle='#e8e0c0';c.fillRect(-L*.06,-L*.28,L*.12,L*.56);c.fillRect(-L*.42,-L*.05,L*.84,L*.1);
    c.strokeStyle='#000';c.lineWidth=Math.max(.5,L*.025);c.strokeRect(-L*.42,-L*.28,L*.84,L*.56);if(!simple){c.fillStyle='#c02020';c.font='bold '+Math.round(L*.16)+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('?',L*.24,-L*.15);}c.restore();return;}
  c.fillStyle=f.col;c.beginPath();c.moveTo(-L*.36,0);c.lineTo(-L*.52,-h*.95);c.lineTo(-L*.46,0);c.lineTo(-L*.52,h*.95);c.closePath();c.fill();
  if(f.id==='sailfish'&&!simple){c.fillStyle='#1a3a80';c.beginPath();c.moveTo(-L*.25,-h*.6);c.quadraticCurveTo(-L*.05,-h*3.2,L*.2,-h*.7);c.closePath();c.fill();c.strokeStyle=f.col;c.lineWidth=L*.025;c.beginPath();c.moveTo(L*.38,0);c.lineTo(L*.62,-h*.1);c.stroke();}
  if(f.sail&&!simple){c.fillStyle=shade(f.col,.75);c.beginPath();c.moveTo(-L*.12,-h*.7);c.quadraticCurveTo(L*.02,-h*2.2,L*.16,-h*.75);c.closePath();c.fill();}
  if(f.bill&&!simple){c.strokeStyle=shade(f.col,.8);c.lineWidth=Math.max(1,L*(f.id==='swordfish'?.04:.025));c.lineCap='round';c.beginPath();c.moveTo(L*.36,-h*.05);c.lineTo(L*(.4+f.bill),-h*.12);c.stroke();c.lineCap='butt';}
  if(f.fins&&!simple){c.fillStyle=f.fins;for(const sgn of[-1,1]){c.beginPath();c.moveTo(-L*.02,sgn*h*.8);c.quadraticCurveTo(-L*.12,sgn*h*2.1,-L*.2,sgn*h*1.9);c.lineTo(-L*.14,sgn*h*.75);c.closePath();c.fill();}for(let i=0;i<5;i++){c.fillRect(-L*.3+i*L*.035,-h*.95,L*.018,L*.03);c.fillRect(-L*.3+i*L*.035,h*.85,L*.018,L*.03);}}
  if(f.id==='shark'&&!simple){c.fillStyle=f.col;c.beginPath();c.moveTo(-L*.08,-h*.8);c.lineTo(L*.02,-h*2.1);c.lineTo(L*.14,-h*.8);c.closePath();c.fill();}
  c.fillStyle=f.col;c.beginPath();c.ellipse(0,0,L*.4,h,0,0,TAU);c.fill();
  if(!simple){c.fillStyle=f.b;c.beginPath();c.ellipse(L*.02,h*.38,L*.32,h*.5,0,0,PI);c.fill();
    if(f.stripe){c.strokeStyle='#1a1a1a';c.lineWidth=L*.02;c.beginPath();c.moveTo(-L*.36,0);c.lineTo(L*.32,-h*.1);c.stroke();}
    if(f.spots){c.fillStyle='rgba(40,20,10,.5)';for(let i=0;i<7;i++)c.fillRect(-L*.25+i*L*.08,-h*.5+(i%2)*h*.4,L*.04,L*.04);}
    if(f.bars){c.fillStyle='rgba(20,30,70,.55)';for(let i=0;i<9;i++)c.fillRect(-L*.3+i*L*.065,-h*.9,L*.025,h*1.1);}
    if(f.legend){c.fillStyle='rgba(30,20,10,.35)';for(let i=0;i<14;i++)c.fillRect(-L*.3+(i%7)*L*.09,-h*.6+Math.floor(i/7)*h*.45,L*.05,L*.05);c.fillStyle='#d8c8a0';c.fillRect(L*.3,h*.05,L*.08,h*.12);}
    if(f.id==='mahi'){c.fillStyle='#2080e0';for(let i=0;i<6;i++)c.fillRect(-L*.2+i*L*.07,-h*.35,L*.025,L*.025);}
    if(f.id==='shark'){c.strokeStyle='#333';c.lineWidth=L*.012;for(let i=0;i<3;i++){c.beginPath();c.moveTo(L*.14+i*L*.03,-h*.3);c.lineTo(L*.12+i*L*.03,h*.2);c.stroke();}}
    c.fillStyle='#fff';c.beginPath();c.arc(L*.26,-h*.22,Math.max(1,L*.05),0,TAU);c.fill();c.fillStyle='#000';c.beginPath();c.arc(L*.275,-h*.22,Math.max(.6,L*.028),0,TAU);c.fill();
    c.strokeStyle='rgba(0,0,0,.7)';c.lineWidth=Math.max(.6,L*.018);c.beginPath();c.ellipse(0,0,L*.4,h,0,0,TAU);c.stroke();}
  else{c.fillStyle='#000';c.fillRect(L*.2,-h*.35,Math.max(1,L*.08),Math.max(1,L*.08));}
  c.restore();}
// minimap: fish icons + the bait shop
function drawMiniFish6(M,u,mx0,my0,mw,mh){if(v6FinderOn()){const ph=(rtNow()*.7)%1,cx=mx0+mw/2,cy=my0+mh/2;ctx.strokeStyle='rgba(80,255,140,'+(.6*(1-ph))+')';ctx.lineWidth=2*u;ctx.beginPath();ctx.arc(cx,cy,ph*Math.max(mw,mh)*.6,0,TAU);ctx.stroke();
    for(const s of SCH6){const [x,y]=M(s.x,s.y);if(x<mx0-6||x>mx0+mw+6||y<my0-6||y>my0+mh+6)continue;const pu=1+.25*Math.sin(rtNow()*5+s.ph);ctx.fillStyle='rgba(0,0,0,.6)';ctx.beginPath();ctx.arc(x,y,5*u*pu,0,TAU);ctx.fill();
      ctx.fillStyle='#50ff8c';for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x+Math.cos(i*2.1+s.ph)*2.2*u,y+Math.sin(i*2.1+s.ph)*2.2*u,1.6*u,0,TAU);ctx.fill();}}}
for(const s of FSPOT6){const [x,y]=M(s.x,s.y);if(x<mx0-8||x>mx0+mw+8||y<my0-8||y>my0+mh+8)continue;
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(0,0,5.4*u,3.4*u,0,0,TAU);ctx.fill();ctx.beginPath();ctx.moveTo(-3*u,0);ctx.lineTo(-7*u,-4*u);ctx.lineTo(-7*u,4*u);ctx.closePath();ctx.fill();
    ctx.fillStyle='#5ee0ff';ctx.beginPath();ctx.ellipse(.5*u,0,4*u,2.2*u,0,0,TAU);ctx.fill();ctx.beginPath();ctx.moveTo(-2.5*u,0);ctx.lineTo(-5.8*u,-2.8*u);ctx.lineTo(-5.8*u,2.8*u);ctx.closePath();ctx.fill();ctx.restore();}
  const [x,y]=M(BAIT6.spot.x,BAIT6.spot.y);if(x>mx0-10&&x<mx0+mw+10&&y>my0-10&&y<my0+mh+10){ctx.fillStyle='#000';ctx.fillRect(x-6*u,y-6*u,12*u,12*u);ctx.fillStyle='#30e0a0';ctx.fillRect(x-5*u,y-5*u,10*u,10*u);
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(.8*u,0,3*u,1.8*u,0,0,TAU);ctx.fill();ctx.beginPath();ctx.moveTo(-1.5*u,0);ctx.lineTo(-4*u,-2.4*u);ctx.lineTo(-4*u,2.4*u);ctx.closePath();ctx.fill();ctx.restore();}}
// ---------------------------------------------------------------- drawing: HUD
function fu6(){const base=TOUCHUI?DPRS*clamp(Math.min(W,H)/DPRS/390,.9,1.25):U*1.12;const s=base*clamp(Math.max(DISP.hud,DISP.text),.75,1.5);return Math.min(s,W*.94/400,H*.9/340);}
function v6Pill(txt,key,col,cx,cy,u){ctx.font='bold '+Math.round(16*u)+'px '+FONT;const kw=key?Math.max(24*u,(ctx.measureText(key).width+10*u)):0;fitText(txt,W*.8-kw);const tw=ctx.measureText(txt).width+kw+(key?30*u:22*u);
  ctx.fillStyle='rgba(0,0,0,.75)';uiRRect(ctx,cx-tw/2,cy-16*u,tw,32*u,15*u);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2*u;ctx.stroke();
  let x=cx-tw/2+10*u;if(key){ctx.fillStyle=col;ctx.fillRect(x,cy-11*u,kw,22*u);ctx.fillStyle='#000';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(key,x+kw/2,cy+1*u);x+=kw+8*u;}
  ctx.textAlign='left';ctx.textBaseline='middle';outline(txt,x,cy+1*u,'#fff',3*u);}
function v6Txt(t,x,y,sz,col,u,al){ctx.font='bold '+Math.round(sz*u)+'px '+FONT;ctx.textAlign=al||'center';ctx.textBaseline='middle';outline(t,x,y,col,Math.max(2,sz*u*.2));}
hookWrap('drawHUD','v5f.drawHUD',(o=>function(){o();if(state!=='play'||interior||menu||phone.open||fade)return;const F=F6,u=fu6();ctx.save();
  try{const kk=TOUCHUI?'':KL('fish');
  if(V6.lvlUp)v6DrawLvl(u);
  if(!F){const av=V6.avail;if(av){const pu=U*TXS(),y=(TS.promptTop||H-90*U)-30*pu;v6Pill(av.troll?'Troll: put lines out (keep it slow)'+(av.zone==='deep'?' - deep':''):av.mode==='boat'?'Fish from the boat'+(av.zone==='deep'?(PK('license')&&player.inCar&&v6Offshore(player.inCar.x,player.inCar.y)?' (OFFSHORE)':' (deep water)'):''):'Fish here ('+ZN6[av.zone]+')',kk||'FISH','#30d0ff',W/2,y,pu);}ctx.restore();return;}
  let [sx,sy]=playerScreen();sx=clamp(sx,40*u,W-40*u);sy=clamp(sy,120*u,H-40*u);
  if(F.st==='charge'){const w=260*u,h=28*u,x=clamp(sx-w/2,8*u,W-w-8*u),y=clamp(sy-96*u,46*u,H-120*u);ctx.fillStyle='rgba(0,0,0,.78)';uiRRect(ctx,x-10*u,y-34*u,w+20*u,h+66*u,12*u);ctx.fill();
    v6Txt('CAST POWER',x+w/2,y-17*u,17,'#7df',u);const gr=ctx.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,'#30d060');gr.addColorStop(.6,'#f0e040');gr.addColorStop(1,'#ff5030');
    ctx.fillStyle='#123';ctx.fillRect(x,y,w,h);ctx.fillStyle=gr;ctx.fillRect(x,y,w*F.pow,h);ctx.strokeStyle='#fff';ctx.lineWidth=2*u;ctx.strokeRect(x,y,w,h);
    ctx.fillStyle='#fff';ctx.fillRect(x+w*F.pow-2*u,y-5*u,4*u,h+10*u);v6Txt(TOUCHUI?'RELEASE CAST TO THROW':'RELEASE '+kk+' TO CAST',x+w/2,y+h+16*u,14,'#fff',u);}
  else if(F.st==='wait'||F.st==='cast'){const L=FL(),bt=[F.bait.shrimp&&'shrimp',F.bait.lure&&'lure'].filter(Boolean).join(' + ');
    if(F.troll){const sp=F.car?Math.hypot(F.car.vx,F.car.vy):0;v6Pill('TROLLING - lines out'+(bt?' ('+bt+')':'')+(F.school?'  - ON A SCHOOL!':''),null,sp>150?'#f66':'#7df',sx,clamp(sy-80*u,30*u,H-60*u),u);
      v6Txt(sp>150?'SLOW DOWN OR THE LINES COME IN':(TOUCHUI?'STOP':KL('interact'))+': lines in    drive slowly',sx,clamp(sy-50*u,60*u,H-30*u),13,sp>150?'#f88':'#cde',u);}
    else v6Pill('Waiting for a bite...'+(bt?'  ('+bt+')':'')+(F.school?'  - ON A SCHOOL!':''),null,'#7df',sx,clamp(sy-80*u,30*u,H-60*u),u);
    if(F.st==='wait'&&!F.troll)v6Txt((TOUCHUI?'JIG':kk)+': jig the lure    '+(TOUCHUI?'STOP':KL('interact'))+': stop',sx,clamp(sy-50*u,60*u,H-30*u),13,'#cde',u);}
  else if(F.st==='bite'){const s=1+.15*Math.sin(gtime*30),y=clamp(sy-110*u,70*u,H-80*u);ctx.save();ctx.translate(sx,y);ctx.scale(s,s);v6Txt('!',0,0,96,'#ff3030',u);ctx.restore();
    const left=1-F.t/F.win;ctx.strokeStyle='#ffd23a';ctx.lineWidth=7*u;ctx.beginPath();ctx.arc(sx,y,62*u,-PI/2,-PI/2+TAU*left);ctx.stroke();
    if(F.troll){v6DrawHolder(sx+76*u,y,u);v6Pill('FISH ON! ROD HOLDER ALARM - '+(TOUCHUI?'TAP HOOK!':'PRESS '+kk),null,'#ff5050',sx,clamp(y+84*u,40*u,H-30*u),u);}
    else v6Pill(TOUCHUI?'TAP HOOK!':'PRESS '+kk+' - HOOK IT!',null,'#ff5050',sx,clamp(y+84*u,40*u,H-30*u),u);}
  else if(F.st==='reel')v6DrawReel(F,sx,sy,u);
  else if(F.st==='card')v6DrawCard(F,u);}catch(e){console.error(e);}
  ctx.restore();}));
// reel panel placement: beside the player, away from the status box, phone hub, money and touch buttons
function v6Place(pw,ph,sx,sy,u){const HL=hudLayout(),ob=[[HL.bx,HL.by,HL.bw,HL.bh+30*U]];if(HL.hub)ob.push([HL.hub.x,HL.hub.y,HL.hub.w,HL.hub.h]);else ob.push([HL.mm.x,HL.mm.y,HL.mm.s,HL.mm.s]);
  if(HL.mon)ob.push([HL.mon.x-HL.mon.f*2.6,HL.mon.y,HL.mon.f*5.2,HL.mon.f*1.6]);if(HL.st)ob.push([W-6*HL.st.step-10*U,0,6*HL.st.step+10*U,HL.st.y+HL.st.r+4*U]);
  if(TOUCHUI)for(const b of TS.btns||[]){if(b.rect)ob.push(b.rect);else ob.push([b.x-b.r,b.y-b.r,2*b.r,2*b.r]);}
  const pr=[sx-40*u,sy-40*u,80*u,80*u];
  const m=6*u,cx=[sx+56*u,sx-56*u-pw,sx-pw/2,m,W-pw-m];let best=null,bs=1e18;
  for(const x0 of cx){const x=clamp(x0,m,W-pw-m);for(let y=m;y<=H-ph-m+.1;y+=Math.max(6,(H-ph-2*m)/14)){let o=0;const ov=(r,w)=>{const ix=Math.max(0,Math.min(x+pw,r[0]+r[2])-Math.max(x,r[0])),iy=Math.max(0,Math.min(y+ph,r[1]+r[3])-Math.max(y,r[1]));o+=ix*iy*w;};for(const r of ob)ov(r,1);ov(pr,12);
      const sc=o*4+Math.abs(y+ph/2-sy)*u*2+Math.abs(x+pw/2-sx)*u;if(sc<bs){bs=sc;best=[x,y];}}}
  return best||[m,m];}
function v6DrawReel(F,sx,sy,u0){const u=Math.min(u0,(H-12*u0)/300,W*.45/180),pw=180*u,ph=300*u,[px,py]=v6Place(pw,ph,sx,sy,u);
  ctx.fillStyle='rgba(0,0,0,.82)';uiRRect(ctx,px,py,pw,ph,14*u);ctx.fill();ctx.strokeStyle=F.ten>.75&&Math.floor(gtime*8)%2?'#ff4040':'#30d0ff';ctx.lineWidth=3*u;ctx.stroke();
  {const run=F.big&&F.run>0,t=run?'RUNNING! LET GO':F.big?'FIGHT! RUN '+F.runs:'REEL IT IN!';ctx.font='bold '+Math.round(19*u)+'px '+FONT;fitText(t,pw-12*u);const fs=+(/(\d+)px/.exec(ctx.font)[1])/u;v6Txt(t,px+pw/2,py+19*u,fs,run?(Math.floor(gtime*6)%2?'#ff4040':'#ffffff'):'#ffd23a',u);}
  const tx=px+16*u,ty=py+40*u,tw=58*u,th=(F.big?172:200)*u,Y=v=>ty+th*(1-v);
  const gr=ctx.createLinearGradient(0,ty,0,ty+th);gr.addColorStop(0,'#2a7ac0');gr.addColorStop(1,'#0a2a50');ctx.fillStyle=gr;ctx.fillRect(tx,ty,tw,th);
  const z0=Y(F.zc+F.zh),z1=Y(F.zc-F.zh);ctx.fillStyle=F.inz?'rgba(80,240,110,.85)':'rgba(60,200,90,.55)';ctx.fillRect(tx+3*u,z0,tw-6*u,z1-z0);ctx.strokeStyle='#bfffcf';ctx.lineWidth=2*u;ctx.strokeRect(tx+3*u,z0,tw-6*u,z1-z0);
  drawFishShape6(ctx,tx+tw/2,(z0+z1)/2,34*u,F.inz?F.catch.f.junk||F.catch.f.pkg?F.catch.f:{col:'#203040',b:'#405060'}:{col:'#203040',b:'#405060'},true,Math.sin(gtime*12)*.2);
  const my=Y(F.m);ctx.fillStyle=F.inz?'#ffffff':'#ffd23a';ctx.fillRect(tx-6*u,my-5*u,tw+12*u,10*u);ctx.strokeStyle='#000';ctx.lineWidth=2*u;ctx.strokeRect(tx-6*u,my-5*u,tw+12*u,10*u);
  ctx.strokeStyle='#fff';ctx.lineWidth=2*u;ctx.strokeRect(tx,ty,tw,th);
  const bw=24*u,cx1=tx+tw+16*u,cx2=cx1+bw+14*u;ctx.fillStyle='#132';ctx.fillRect(cx1,ty,bw,th);ctx.fillStyle='#40e070';const pr=clamp(F.prog,0,1);ctx.fillRect(cx1,ty+th*(1-pr),bw,th*pr);ctx.strokeStyle='#fff';ctx.strokeRect(cx1,ty,bw,th);
  ctx.fillStyle='#301010';ctx.fillRect(cx2,ty,bw,th);const tn=clamp(F.ten,0,1);ctx.fillStyle=tn>.75?(Math.floor(gtime*10)%2?'#ff2020':'#ffa020'):tn>.45?'#ffa020':'#e0d040';ctx.fillRect(cx2,ty+th*(1-tn),bw,th*tn);ctx.strokeStyle='#fff';ctx.strokeRect(cx2,ty,bw,th);
  v6Txt('CATCH',cx1+bw/2,ty+th+12*u,11,'#8f8',u);v6Txt('LINE',cx2+bw/2,ty+th+12*u,11,tn>.75?'#f66':'#fc8',u);
  if(F.big){const aw=pw-28*u,ax=px+14*u,ay=py+ph-48*u;ctx.fillStyle='#1a1a2a';ctx.fillRect(ax,ay,aw,10*u);ctx.fillStyle=F.astam>.3?'#60c0ff':(Math.floor(gtime*6)%2?'#ff5050':'#ffb040');ctx.fillRect(ax,ay,aw*F.astam,10*u);ctx.strokeStyle='#fff';ctx.lineWidth=1.5*u;ctx.strokeRect(ax,ay,aw,10*u);
    v6Txt((PK('chair')?'CHAIR ':'')+'ARMS',ax+aw/2,ay-8*u,11,'#bdf',u);v6Txt(F.run>0?'FISH RUNNING - EASE OFF!':(TOUCHUI?'HOLD REEL = UP':'HOLD '+KL('fish')+' = UP'),px+pw/2,py+ph-18*u,13,F.run>0?'#f88':'#fff',u);}
  else{v6Txt(TOUCHUI?'HOLD REEL = UP':'HOLD '+KL('fish')+' = UP',px+pw/2,py+ph-30*u,15,'#fff',u);v6Txt('keep the bar on the fish',px+pw/2,py+ph-12*u,11,'#bdf',u);}}
function v6DrawHolder(x,y,u){ctx.save();ctx.translate(x,y);const w=Math.sin(gtime*40)*.25;ctx.strokeStyle='#8a5a30';ctx.lineWidth=5*u;ctx.beginPath();ctx.moveTo(0,30*u);ctx.lineTo(0,6*u);ctx.stroke();
  ctx.strokeStyle='#222';ctx.lineWidth=3*u;ctx.beginPath();ctx.moveTo(0,12*u);ctx.quadraticCurveTo(10*u,-14*u,30*u*Math.cos(-.9+w),-30*u+8*u*w);ctx.stroke();ctx.fillStyle=Math.floor(gtime*8)%2?'#ff3030':'#ffd23a';ctx.beginPath();ctx.arc(0,30*u,6*u,0,TAU);ctx.fill();ctx.restore();}
function v6DrawLvl(u){const l=V6.lvlUp,a=Math.min(1,l.t*4,(4.5-l.t)*2),w=Math.min(W*.9,430*u),h=96*u,x=W/2-w/2,y=H*.2-h/2;ctx.globalAlpha=Math.max(0,a);
  ctx.fillStyle='rgba(6,30,48,.92)';uiRRect(ctx,x,y,w,h,16*u);ctx.fill();ctx.strokeStyle='#30d0ff';ctx.lineWidth=4*u;ctx.stroke();
  const s=1+.08*Math.sin(l.t*8);ctx.save();ctx.translate(W/2,y+34*u);ctx.scale(s,s);v6Txt('ANGLER LEVEL '+l.L+'!',0,0,30,'#ffd23a',u);ctx.restore();
  v6Txt('+1 PERK POINT  -  PHONE > FISHING > PERKS',W/2,y+72*u,14,'#bff',u);ctx.globalAlpha=1;}
function v6DrawCard(F,u){const c=F.card,f=c.f,w=390*u,h=250*u,x=W/2-w/2,y=clamp(H*.42-h/2,8*u,H-h-8*u),a=Math.min(1,F.t*5);ctx.globalAlpha=a;
  ctx.fillStyle='rgba(8,20,32,.92)';uiRRect(ctx,x,y,w,h,16*u);ctx.fill();ctx.strokeStyle=f.legend?(Math.floor(gtime*4)%2?'#ffd23a':'#fff'):f.off?'#60e0ff':f.pkg?'#ff6':f.tier>=2?'#ffd23a':f.junk?'#999':'#30d0ff';ctx.lineWidth=(f.off?6:4)*u;ctx.stroke();
  v6Txt(f.legend?'\u2605 LEGENDARY CATCH! \u2605':f.off?'DEEP-SEA TROPHY!':f.pkg?'MYSTERY PACKAGE!':f.junk?'JUNK...':f.tier>=2?'WHAT A CATCH!':'NICE CATCH!',W/2,y+24*u,22,f.legend?'#ffd23a':f.off?'#60e0ff':f.pkg?'#ff6':f.junk?'#bbb':'#ffd23a',u);
  ctx.fillStyle='rgba(60,140,200,.25)';ctx.fillRect(x+20*u,y+44*u,w-40*u,96*u);drawFishShape6(ctx,W/2-(f.bill?14*u:0),y+(f.sail?102:92)*u,f.junk||f.pkg?90*u:clamp(120+c.lb*.4,120,f.sail?128:f.bill||f.fat?165:200)*u,f,false,Math.sin(gtime*3)*.08);
  v6Txt(f.name.toUpperCase(),W/2,y+160*u,24,'#fff',u);
  {const t=(f.pkg?'':c.lb+' LB   ')+'$'+c.val+'   +'+c.xp+' XP   ANGLER +'+(c.axp||0);ctx.font='bold '+Math.round(16*u)+'px '+FONT;fitText(t,w-20*u);const fs=+(/(\d+)px/.exec(ctx.font)[1])/u;v6Txt(t,W/2,y+188*u,fs,'#9ef',u);}
  const tags=[c.big&&c.runs&&c.runs+' RUNS, DRAGGED '+c.drag+'M',c.isNew&&'NEW SPECIES!',c.isBest&&'PERSONAL BEST!',f.pkg&&'+1 WANTED STAR',!c.kept&&'COOLER FULL - RELEASED'].filter(Boolean).join('   ');if(tags)v6Txt(tags,W/2,y+212*u,15,f.pkg||!c.kept?'#f88':'#8f8',u);
  v6Txt(TOUCHUI?'tap OK to continue':KL('fish')+': continue',W/2,y+h-12*u,12,'#aaa',u);ctx.globalAlpha=1;}
// ---------------------------------------------------------------- debug / tests
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get f6(){return{get F(){return F6;},set F(v){F6=v;},FISH6,FSPOT6,BAIT6,V6,COOLER6,start:v6Start,avail:v6Avail,cancel:v6Cancel,
  openBait:openBait6,PERKS6,PK,perkBuy:perkBuy6,perkWhy:perkWhy6,addAXP:addAXP6,axpNeed,cool6,SCH6,schoolNear:v6SchoolNear,offshore:v6Offshore,perksView:v6PerksView,log:FL,eat:v6Eat,sellItems:v6SellItems,tick:v6Tick,zone:v6BoatZone,K:F6K};}}));
