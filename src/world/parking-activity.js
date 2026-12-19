// ---------------- per-car hooks ----------------
function w4PushPeds(c){for(const p of peds){if(p.dead)continue;const dx=p.x-c.x,dy=p.y-c.y;if(dx*dx+dy*dy>(c.L/2+8)**2)continue;if(pointInCar(c,p.x,p.y,4))pushOutOfCarsSingle(c,p,4);}
  if(player.active&&!player.inCar&&Math.abs(player.x-c.x)<30&&Math.abs(player.y-c.y)<30&&pointInCar(c,player.x,player.y,4.5))pushOutOfCarsSingle(c,player,4.5);}
function w4GasCollide(c){for(const gs of W4.gas){if(!w4In(gs.bb,c.x,c.y))continue;const fx=Math.cos(c.a),fy=Math.sin(c.a),r=c.W/2,off=c.L/2-r;
  for(const s of gs.isl)for(const k of[-1,0,1]){const px=c.x+fx*k*off,py=c.y+fy*k*off,qx=clamp(px,s.x0,s.x1),qy=clamp(py,s.y0,s.y1);let dx=px-qx,dy=py-qy,d=Math.hypot(dx,dy);if(d>=r)continue;
    if(d<.01){const cx=(s.x0+s.x1)/2,cy=(s.y0+s.y1)/2;if(Math.abs(px-cx)/(s.x1-s.x0)>Math.abs(py-cy)/(s.y1-s.y0)){dx=Math.sign(px-cx)||1;dy=0;}else{dx=0;dy=Math.sign(py-cy)||1;}d=0;}else{dx/=d;dy/=d;}
    c.x+=dx*(r-d);c.y+=dy*(r-d);const vn=c.vx*dx+c.vy*dy;if(vn<0){c.vx-=1.3*vn*dx;c.vy-=1.3*vn*dy;if(-vn>130)damageCar(c,(-vn-130)*.05,c===player.inCar);}}}}
function w4Hydrants(c){const sp=Math.abs(c.vx)+Math.abs(c.vy);if(sp<70)return;for(const h of W4.hyd){if(h.broken>gtime||Math.abs(h.x-c.x)>30||Math.abs(h.y-c.y)>30)continue;
  if(pointInCar(c,h.x,h.y,2.5)){h.broken=gtime+24;W4.stats.hydrant++;sfx('crash',h.x,h.y);c.vx*=.85;c.vy*=.85;}}}
// traffic treats the parking strip as a kerb: never let an AI car's body sit in it
function w4KeepOut(c){const fx=Math.cos(c.a),fy=Math.sin(c.a),hl=c.L/2,hw=c.W/2;let pen=0,S=null;
  for(const u of[hl,-hl])for(const v of[hw,-hw]){const sa=w4StripAt(c.x+fx*u-fy*v,c.y+fy*u+fx*v);if(sa&&sa.lat>0&&sa.lat<W4_SW+4&&sa.lat>pen){pen=sa.lat;S=sa.S;}}
  if(!S)return;W4.stats.keepOut=(W4.stats.keepOut||0)+1;if(S.ax==='v'){c.x-=S.s*pen;if(c.vx*S.s>0)c.vx=0;}else{c.y-=S.s*pen;if(c.vy*S.s>0)c.vy=0;}}
hookWrap('updateCar','v4w.updateCar',(o=>function(c,dt){
  if(c.towed){const t=c.towed;if(!cars.includes(t)||t.wreck||c.wreck)w4Release(t,c);else{w4PushPeds(c);return;}}
  if(c.rest){if(c.driver||c.wreck||c.fire>0||c.hp<c.maxHp||Math.abs(c.vx)+Math.abs(c.vy)>1||Math.abs(c.av)>.05)w4Detach(c);else{w4PushPeds(c);return;}}
  o(c,dt);
  const ai=c.ai;if(ai&&(c.driver==='ai'||c.driver==='cop')&&ai.mode==='traffic'&&!ai.pull&&!ai.park&&W4.stripT)w4KeepOut(c);
  if(c.tow)w4TowPos(c,dt);
  if(W4.gas.length&&!c.towed)w4GasCollide(c);
  if(W4.hyd.length&&!c.wreck)w4Hydrants(c);}));
hookWrap('carCar','v4w.carCar',(o=>function(a,b){if(a.rest&&b.rest)return;if(a.tow===b||b.tow===a)return;
  if((a.towed&&b!==player.inCar)||(b.towed&&a!==player.inCar))return;
  const m=(a.ai&&(a.ai.pull||a.ai.park))||(b.ai&&(b.ai.pull||b.ai.park));if(!m)return o(a,b);
  const ra=a.vx-b.vx,rb=a.vy-b.vy,ha=a._hitT,hb=b._hitT;o(a,b);if((a._hitT!==ha||b._hitT!==hb)&&W4.hitLog){const M=(a.ai&&(a.ai.pull||a.ai.park))?a:b,Oo=M===a?b:a,pp=M.ai.pull?'pull:'+(M.ai.pull.go?'go':M.ai.pull.ph||'wait'):'park:'+M.ai.park.ph;
    W4.hitLog.push([pp,Oo.rest?'parked':Oo.driver||'none',Oo.ai&&Oo.ai.mode,Math.round(Math.hypot(ra,rb)),Math.round(M.vf),Math.round(Oo.vf),M.id,Math.round(M.x),Math.round(M.y),(M.a*57|0),Oo.id,Math.round(Oo.x),Math.round(Oo.y),(Oo.a*57|0),Oo.ai&&Oo.ai.lo,Oo.ai&&Oo.ai.ov]);}}));
hookWrap('manage','v4w.manage',(o=>function(){const hide=[];for(const c of cars)if((c.curb&&c.rest)||c.towed)hide.push(c);
  if(hide.length){const hs=new Set(hide);cars=cars.filter(c=>!hs.has(c));}
  o();
  for(const c of hide){if(c.towed&&!cars.includes(c.towed)){if(c.everPlayer&&state==='play'){W4.stats.impound++;notify('YOUR CAR WAS TOWED TO THE IMPOUND LOT','warn');}continue;}cars.push(c);}}));
// peds keep to the inner sidewalk next to parked cars; tow operators stay at work
hookWrap('updatePed','v4w.updatePed',(o=>function(p,dt){
  if(p.exitT>0&&!p.dead){p.exitT-=dt;return;}
  if(p.goCar&&!p.dead&&w4PedToCar(p,dt))return;
  if(p.towOp&&!p.dead){const S=p.towOp;if(S===true||p.state==='flee'||p.hp<(p.hp0||p.hp)){p.towOp=null;}else{const c=S.car;p.a=Math.atan2(c.y-p.y,c.x-p.x);p.walk+=dt*3*(Math.sin(gtime*2.2)>0?1:0);
      if(R()<dt*3)addP(p.x+Math.cos(p.a)*6,p.y+Math.sin(p.a)*6,rr(-20,20),rr(-20,20),.18,1.5,'#ffe070',true);return;}}
  o(p,dt);
  if(!p.dead&&W4.stripT&&p.state==='wander'&&!p.cop){const sa=w4StripAt(p.x,p.y);if(sa&&sa.lat>-2&&sa.lat<W4_SW+4){const S=sa.S,hx=Math.cos(p.a),hy=Math.sin(p.a),nc=Math.abs(S.ax==='v'?hx:hy);
    if(nc<.55){const push=Math.min(W4_SW+4-sa.lat,40*dt)*S.s;if(S.ax==='v')p.x+=push;else p.y+=push;}}}}));
// ---------------- world tick ----------------
hookWrap('updateWorld','v4w.updateWorld',(o=>function(dt){o(dt);if(!W4.ready)return;
  for(const c of cars){const ai=c.ai;if(ai&&(c.driver==='ai'||c.driver==='cop')&&ai.mode==='traffic'&&!ai.pull&&!ai.park)w4KeepOut(c);if(c.doorT>0)c.doorT-=dt;}
  if(peds.some(p=>p._rm))peds=peds.filter(p=>!p._rm);
  for(const st of W4.stalls)if(st.res&&!(st.res.ai&&st.res.ai.park&&st.res.ai.park.st===st&&cars.includes(st.res)))st.res=null;
  W4.streamT-=dt;if(W4.streamT<=0){W4.streamT=.4;w4Stream();}
  const pc=player.inCar;if(pc){W4.lastPlayerCar=pc;W4.leftT=gtime;}
  if(state==='play'&&!W4.off){
    W4.towT-=dt;if(W4.towT<=0){W4.towT=w4TrySceneAuto()?rr(45,85):rr(8,14);}
    W4.pullT-=dt;if(W4.pullT<=0)W4.pullT=w4TryLeave()?rr(14,28):rr(3,6);
    W4.parkT-=dt;if(W4.parkT<=0)W4.parkT=w4TryPark()?(w4NearFill()<.36?rr(5,10):w4NearFill()<.44?rr(9,16):rr(16,30)):rr(2,5);
  }
  if(state==='play'){w4TickScene(dt);
    if(pc&&pc.type==='tow'&&W4.prevCar!==pc){let seen=false;try{seen=localStorage.getItem('pta_towhint')==='1';}catch(e){}
      if(!seen){notify('TOW TRUCK: back up to a car and press '+(TOUCHUI?'HOOK':KL('tow'))+' to hook it up. Drop it at a chop shop for cash.','info');try{localStorage.setItem('pta_towhint','1');}catch(e){}}}
    W4.prevCar=pc;W4.hookCand=pc&&pc.type==='tow'&&!pc.tow?w4HookTarget(pc):null;}
  // The last painted viewport may belong to a different player or an
  // interpolated frame. Use the current camera and cosmetic randomness.
  for(const h of W4.hyd){
    if(h.broken<=gtime||Math.abs(h.x-cam.x)>LW/(2*S)+30||Math.abs(h.y-cam.y)>LH/(2*S)+30)continue;
    for(let i=0;i<2;i++)addP(h.x+fxR()*4-2,h.y+fxR()*4-2,fxR()*70-35,fxR()*70-35,
      .4+fxR()*.4,2+fxR()*1.5,fxR()<.5?'#cfeaff':'#8cc8f0',true,5);
  }
}));
// ---------------- drawing ----------------
function w4DrawTow(c){motorDraw(c);
  const S=W4.scene;if(S&&S.truck===c&&cars.includes(S.car)){const h=w4Hitch(c),k=S.car,e=S.end,ex=k.x+Math.cos(k.a)*e*k.L/2,ey=k.y+Math.sin(k.a)*e*k.L/2;
    g.strokeStyle='#202020';g.lineWidth=1.6;g.beginPath();g.moveTo(h[0],h[1]);g.lineTo(ex,ey);g.stroke();g.strokeStyle='#e8c020';g.setLineDash([2,2]);g.lineWidth=.9;g.beginPath();g.moveTo(h[0],h[1]);g.lineTo(ex,ey);g.stroke();g.setLineDash([]);}
  if(c===player.inCar&&(W4.hookCand||c.tow)){g.font='bold 7px '+FONT;g.textAlign='center';g.textBaseline='middle';const t=(TOUCHUI?'':KL('tow')+': ')+(c.tow?'DROP':'HOOK');
    const w=g.measureText(t).width+6;const lx=c.x,ly=c.y-26;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(lx-w/2,ly-5,w,10);g.fillStyle='#ffb020';g.fillText(t,lx,ly);
    if(W4.hookCand){const k=W4.hookCand.c,e=W4.hookCand.end;g.strokeStyle='rgba(255,176,32,.8)';g.lineWidth=1.2;g.beginPath();g.arc(k.x+Math.cos(k.a)*e*k.L/2,k.y+Math.sin(k.a)*e*k.L/2,4+Math.sin(gtime*8),0,TAU);g.stroke();}}}
function w4DrawExtras(c){const ai=c.ai,hl=c.L/2,hw=c.W/2;let bl=0;if(ai&&ai.pull)bl=ai.pull.side||-1;else if(ai&&ai.park)bl=1;
  if(!bl&&!(c.doorT>0))return;g.save();g.translate(c.x,c.y);g.rotate(c.a);
  if(bl&&Math.floor(gtime*3)%2){g.fillStyle='#ffb020';g.fillRect(hl-2.5,bl*(hw-1.2)-1.2,2.5,2.4);g.fillRect(-hl,bl*(hw-1.2)-1.2,2.5,2.4);g.globalAlpha=.3;g.beginPath();g.arc(hl-1,bl*hw,4,0,TAU);g.arc(-hl+1,bl*hw,4,0,TAU);g.fill();g.globalAlpha=1;}
  if(c.doorT>0){const k=Math.sin(clamp(1-c.doorT/1.1,0,1)*PI),th=k*1.05,sd=c.doorSide||1,hx=c.L*.16,hy=sd*hw;g.strokeStyle=c.dark||'#333';g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(hx,hy);g.lineTo(hx-Math.cos(th)*9,hy+sd*Math.sin(th)*9);g.stroke();g.lineCap='butt';}
  g.restore();}
hookWrap('drawCar','v4w.drawCar',(o=>function(c){if(c.type==='tow'&&!c.wreck)return w4DrawTow(c);
  if(c.towed&&!c.wreck){g.save();g.translate(c.x,c.y);g.rotate(c.a);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(-c.L/2+3,-c.W/2+3,c.L,c.W);g.restore();setWorld(.022);o(c);setWorld(0);return;}
  o(c);if(!c.wreck)w4DrawExtras(c);}));
function w4DrawCanopies(){for(const gs of W4.gas){const cn=gs.can;if(cn.x1<vx0-40||cn.x0>vx1+40||cn.y1<vy0-40||cn.y0>vy1+40)continue;const CH=W4.CH;
  for(const p of gs.pumps)box3(p.x0,p.y0,p.x1,p.y1,0,.022,'#a01818','#701010','#901616','#781212','#e8e8e8');
  for(const p of gs.pil)box3(p.x0,p.y0,p.x1,p.y1,0,CH-.006,'#c8c8c8','#909090','#b8b8b8','#a0a0a0',null);
  const tg=player.inCar||player,under=w4In(cn,tg.x,tg.y,6),near=w4In(cn,tg.x,tg.y,70);g.globalAlpha=under?.34:near?.62:.9;
  box3(cn.x0,cn.y0,cn.x1,cn.y1,CH-.007,CH,gs.col,shade(gs.col,.6),shade(gs.col,.85),shade(gs.col,.7),'#efefef');
  setWorld(CH);const w=cn.x1-cn.x0,h=cn.y1-cn.y0,horiz=w>=h;g.fillStyle=gs.col;
  if(horiz){g.fillRect(cn.x0,cn.y0,w,3);g.fillRect(cn.x0,cn.y1-3,w,3);}else{g.fillRect(cn.x0,cn.y0,3,h);g.fillRect(cn.x1-3,cn.y0,3,h);}
  g.save();g.translate((cn.x0+cn.x1)/2,(cn.y0+cn.y1)/2);if(!horiz)g.rotate(-PI/2);g.font='bold 10px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle=gs.col;g.fillText(gs.o.name,0,.5);g.restore();
  g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);}}
// (p0b) canopy drawing now lives in v6n.js drawBuildings
hookWrap('drawPOIGround','v4w.drawPOIGround',(o=>function(){o();for(const h of W4.hyd){if(!inView(h.x,h.y,20))continue;const br=h.broken>gtime;
  g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(h.x+1.5,h.y+1.5,3.4,0,TAU);g.fill();
  if(br){g.fillStyle='rgba(120,180,230,.35)';g.beginPath();g.arc(h.x,h.y,9,0,TAU);g.fill();g.fillStyle='#6a6a6a';g.beginPath();g.arc(h.x,h.y,2.2,0,TAU);g.fill();continue;}
  g.fillStyle='#b82018';g.beginPath();g.arc(h.x,h.y,3.3,0,TAU);g.fill();g.fillStyle='#e04030';g.beginPath();g.arc(h.x-.5,h.y-.5,2,0,TAU);g.fill();
  g.fillStyle='#d8d8d0';g.fillRect(h.x-4.4,h.y-.8,1.6,1.6);g.fillRect(h.x+2.8,h.y-.8,1.6,1.6);}}));
// ---------------- reset + debug ----------------
evReset=hookify('evReset',evReset);
hookWrap('evReset','v4w.evReset',(o=>function(){o();w4ResetStalls();}));
if(window.__game&&window.__game.ev)window.__game.ev.reset=evReset;
window.__game.tow={W4,reset:()=>w4ResetStalls(),stream:w4Stream,startScene:w4StartScene,tickScene:w4TickScene,towAction:w4TowAction,hookTarget:w4HookTarget,attach:w4Attach,release:w4Release,
  drop:w4Drop,makeTow:w4MakeTow,haul:w4Haul,toTow:w4ToTow,pullOut:w4PullOut,startLeave:w4StartLeave,tryLeave:w4TryLeave,tryPark:w4TryPark,gaps:w4Gaps,stripAt:w4StripAt,hitch:w4Hitch,free:w4Free,trySceneAuto:w4TrySceneAuto};
