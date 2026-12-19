// ======================================================================
//  v6h: GARAGE hooks (outermost wrappers) - per-level update context,
//  cross-level isolation, cops using ramps / waiting at the exit, deck
//  population, roof jump, and the layered fake-3D garage renderer.
// ======================================================================
// Reuse a deck's membership and reference snapshot until the clock advances,
// the world arrays change, or a ramp changes an actor's deck.
let _gL=null;
function garLists(){
  if(_gL&&_gL.time===gtime&&_gL.cars===cars&&_gL.peds===peds&&
     _gL.nc===cars.length&&_gL.np===peds.length)return _gL;
  const P=[[],[],[]],C=[[],[],[]];
  for(const p of peds)P[Math.min(2,p.lvl|0)].push(p);
  for(const c of cars)C[Math.min(2,c.lvl|0)].push(c);
  return _gL={P,C,time:gtime,cars,peds,np:peds.length,nc:cars.length,
    originalP:[],originalC:[]};
}
function garStepDeck(e){
  const before=e.lvl|0;
  garRampTick(e);
  if(before!==(e.lvl|0))_gL=null;
}
function garNear(e){let b=null,bd=1e18;for(const G of GAR.list){const d=(e.x-G.cx)**2+(e.y-G.cy)**2;if(d<bd){bd=d;b=G;}}return b&&bd<700*700?b:null;}
function garMerge(orig,list,snap,now,level,height){
  // A remove and a spawn can leave the length unchanged. Compare identities
  // against the shared snapshot before taking the fast path.
  if(now===list&&now.length===snap.length){
    let i=0;
    while(i<snap.length&&now[i]===snap[i])i++;
    if(i===snap.length)return orig;
  }
  _gL=null;
  const prior=new Set(snap),present=new Set(now);
  const removed=snap.some(e=>!present.has(e));
  const out=removed?orig.filter(e=>!prior.has(e)||present.has(e)):orig;
  for(const e of now)if(e&&!prior.has(e)){
    if(e.lvl==null){e.lvl=level;e._gz=height;}
    out.push(e);
  }
  return out;
}
// run fn as entity e (isP: the player) on its own level
function garCall(e,isP,fn){if(!GAR.active)return fn();
  const me=player.inCar||player,L=Math.min(2,(isP?me.lvl:e.lvl)|0),G=garNear(isP?me:e);if(!G&&!L)return fn();
  const lists=garLists(),sp=peds,sc=cars,lp=lists.P[L],lc=lists.C[L],PL=me.lvl|0;
  const lp0=lists.originalP[L]||(lists.originalP[L]=lp.slice());
  const lc0=lists.originalC[L]||(lists.originalC[L]=lc.slice());
  let fk=null;
  if(!isP&&e!==player.inCar&&PL!==L&&G&&player.active){
    const chase=(e.cop&&stars>0)||e.hostile||(e.driver==='cop'&&e.ai&&e.ai.mode==='chase');let f=null;
    if(chase){if(e.L){if(L===0){f=G.exits.reduce((a,b)=>Math.hypot(b.x-e.x,b.y-e.y)<Math.hypot(a.x-e.x,a.y-e.y)?b:a);}else f=garRoute(G,e,L,0);}else f=garRoute(G,e,L,PL);}
    if(!f)f={x:me.x+5e4,y:me.y+5e4};fk=[player.x,player.y,player.inCar&&player.inCar.x,player.inCar&&player.inCar.y];
    player.x=f.x;player.y=f.y;if(player.inCar){player.inCar.x=f.x;player.inCar.y=f.y;}if(e.cop||e.hostile||e.gun)e.shootT=Math.max(e.shootT||0,.25);GAR.stats.routed=(GAR.stats.routed||0)+1;}
  else if(!isP&&e!==player.inCar&&PL===L&&G&&player.active&&((e.cop&&stars>0)||e.hostile)){const f=garLaneOut(G,e,L,me);
    if(f){fk=[player.x,player.y,player.inCar&&player.inCar.x,player.inCar&&player.inCar.y];player.x=f.x;player.y=f.y;if(player.inCar){player.inCar.x=f.x;player.inCar.y=f.y;}e.shootT=Math.max(e.shootT||0,.25);}}
  const nb=bullets.length,previous=LVC;LVC=L;peds=lp;cars=lc;
  try{fn();}finally{LVC=previous;
    peds=garMerge(sp,lp,lp0,peds,L,e._gz||0);
    cars=garMerge(sc,lc,lc0,cars,L,e._gz||0);
    if(fk){player.x=fk[0];player.y=fk[1];if(player.inCar){player.inCar.x=fk[2];player.inCar.y=fk[3];}}
    for(let i=nb;i<bullets.length;i++)if(bullets[i].lvl==null)bullets[i].lvl=L;}}
hookWrap('updateCar','v6h.updateCar',(o=>function(c,dt){if(c._fly){try{garFlyStep(c,dt);}catch(e){c._fly=null;c._gz=0;}return;}garCall(c,false,()=>o(c,dt));if(GAR.active||c.lvl){garStepDeck(c);if(c===player.inCar){player.lvl=c.lvl;player._gz=c._gz;}}}));
hookWrap('updatePed','v6h.updatePed',(o=>function(p,dt){garCall(p,false,()=>o(p,dt));if((GAR.active||p.lvl)&&!p.dead)garStepDeck(p);}));
hookWrap('updatePlayer','v6h.updatePlayer',(o=>function(dt){garCall(player,true,()=>o(dt));if(GAR.active||player.lvl){if(player.inCar){player.lvl=player.inCar.lvl|0;player._gz=player.inCar._gz||0;}else garStepDeck(player);}}));
hookWrap('carCar','v6h.carCar',(o=>function(a,c){if((a.lvl|0)!==(c.lvl|0)||a._fly||c._fly)return;return o(a,c);}));
// ---------------------------------------------------------------- deck population + roof jump
GAR.dim=.16;const GAR_TYPES=['sedan','sport','taxi','van','pickup','compact'];
function garOutdoor(p){
  return plAlive(p)&&!plInsideOf(p)&&(p.mpG?p.mpG.state:state)==='play';
}
function garDistance(G){
  let distance=Infinity;
  for(const p of players)if(garOutdoor(p)){
    const b=plBody(p);
    distance=Math.min(distance,Math.hypot(b.x-G.cx,b.y-G.cy));
  }
  return distance;
}
function garManage(){for(const G of GAR.list){
  const d=garDistance(G),vis=players.some(p=>garOutdoor(p)&&plInView(p,G.cx,G.cy,200));
  if(d<1500){for(const s of G.stalls){const c=s.car;if(c&&cars.includes(c)&&!c.wreck&&c.gar===G.id&&Math.hypot(c.x-s.x,c.y-s.y)<60)continue;
      if(c&&c.gar===G.id&&(c.driver||c.wreck)){c.gar=null;if(!c.missionCar)c.keep=false;}s.car=null;if(vis&&s.filled)continue;
      if(cars.some(q=>(q.lvl|0)===s.lvl&&Math.hypot(q.x-s.x,q.y-s.y)<26))continue;
      const ty=GAR_TYPES.filter(k=>CAR_TYPES[k]),k=ty[Math.floor(R()*ty.length)],nc=makeCar(k,s.x,s.y,s.a);nc.lvl=s.lvl;nc._gz=G.H[s.lvl];nc.keep=true;nc.gar=G.id;cars.push(nc);s.car=nc;s.filled=true;}
    for(const s of G.pedSpots){const p=s.ped;if(p&&peds.includes(p)&&!p.dead&&p.lvl===s.lvl)continue;s.ped=null;if(vis&&s.filled)continue;if(R()<.35&&s.filled)continue;
      const np=makePed(s.x,s.y,false);np.lvl=s.lvl;np._gz=G.H[s.lvl];np.keep=true;np.gar=G.id;peds.push(np);s.ped=np;s.filled=true;}}
  else if(d>1900){cars=cars.filter(c=>!(c.gar===G.id&&!c.driver&&c!==player.inCar));peds=peds.filter(p=>!(p.gar===G.id));for(const s of G.stalls){s.car=null;s.filled=false;}for(const s of G.pedSpots){s.ped=null;s.filled=false;}}}}
// One cooldown per kicker, irrespective of the number of drivers. Switch
// actor windows only on launch, so camera shake and audio stay with the driver.
function garJump(dt){
  for(const G of GAR.list){
    const K=G.kick;
    K.cd=Math.max(0,K.cd-dt);
    if(K.cd>0)continue;
    for(const p of players){
      if(!garOutdoor(p)||(p!==player&&!p.mpG))continue;
      const c=p.inCar;
      if(!c||c._fly||c.boat||(c.lvl|0)!==2||c._rmp)continue;
      if(Math.abs(c.x-K.x)>=K.w/2||Math.abs(c.y-K.y)>=K.h/2)continue;
      const sp=Math.hypot(c.vx,c.vy);
      if(sp<=110||c.vx*K.dx+c.vy*K.dy<=sp*.55)continue;
      if(p===player)garLaunch(c,G,sp);
      else mpRun(p,()=>garLaunch(c,G,sp));
      break;
    }
  }
}
function garLaunch(c,G,sp){const v=Math.max(190,sp),T=.32+Math.min(v,520)/700;const ux=c.vx/sp,uy=c.vy/sp;
  c._fly={t:0,T,z0:G.H[2],vx:ux*v,vy:uy*v,G,pay:true};c._jumped=true;c._air=T;c._airT=T;c.lvl=0;c._rmp=null;_gL=null;G.kick.cd=4;GAR.stats.launches=(GAR.stats.launches||0)+1;
  if(c===player.inCar){player.lvl=0;}shakeA=Math.max(shakeA,3);try{sfx('crash');}catch(e){}}
// flight step (replaces car physics while airborne): straight line, parabola-ish height, bonk + drop if it meets a wall at street level
function garFlyStep(c,dt){const f=c._fly;f.t+=dt;const u=Math.min(1,f.t/f.T);
  const nx=c.x+f.vx*dt,ny=c.y+f.vy*dt,fx=nx+Math.cos(c.a)*c.L*.45,fy=ny+Math.sin(c.a)*c.L*.45;
  const sol=(x,y)=>{if(garAt(x,y,0))return false;const tx=Math.floor(x/T),ty=Math.floor(y/T);return tileAt(tx,ty)===BLD;};// water and park edges don't stop a car in the air// above the garage itself nothing is in the way
  if(sol(nx,ny)||sol(fx,fy)){f.vx*=-.15;f.vy*=-.15;f.bonk=(f.bonk||0)+1;if(f.t<f.T*.7)f.t=f.T*.7;}else{c.x=nx;c.y=ny;}
  c.vx=f.vx;c.vy=f.vy;c.lvl=0;c._rmp=null;c._gz=Math.max(0,f.z0*(1-u*u)+.06*Math.sin(Math.PI*u));c._air=Math.max(0,f.T-f.t);c._airT=f.T;
  if(c===player.inCar){player.x=c.x;player.y=c.y;player.lvl=0;player._gz=c._gz;}
  if(u>=1){c._fly=null;c._gz=0;c._air=0;c.vx*=.7;c.vy*=.7;shakeA=Math.max(shakeA,6);try{sfx('crash');}catch(e){}
    try{damageCar(c,f.bonk?6:3,true);}catch(e){}
    // never come down inside a wall: nudge out to the nearest open street tile
    const solL=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);return tileAt(tx,ty)===BLD||!!garAt(x,y,0);};// landing in the pond is allowed (the car sinks)
    if(solL(c.x,c.y)){let best=null,bd=1e9;for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const x=c.x+dx*T,y=c.y+dy*T;if(solL(x,y))continue;const d=dx*dx+dy*dy;if(d<bd){bd=d;best=[x,y];}}if(best){c.x=best[0];c.y=best[1];}}
    const okLand=!c.wreck&&!garAt(c.x,c.y,0),pondLand=tileW(c.x,c.y)===WATER||tileW(c.x,c.y)===SEA;GAR.stats.lastLand={x:c.x,y:c.y,ok:okLand,bonk:f.bonk||0,water:pondLand};
    if(pondLand){GAR.stats.splash=(GAR.stats.splash||0)+1;c.pond8=true;for(let i=0;i<26;i++)addP(c.x+rr(-16,16),c.y+rr(-10,10),rr(-110,110),rr(-110,110),rr(.35,.9),rr(2,5),i%3?'#e6f6ff':'#9fd8ff',false);c.vx*=.3;c.vy*=.3;}
    if(f.pay&&okLand&&c===player.inCar){GAR.stats.jumps=(GAR.stats.jumps||0)+1;const n=GAR.stats.jumps;if(n<=1){addMoney(500);msg('ROOF JUMP!  UNIQUE STUNT BONUS +$500','#ffd23a',2.6);try{sfx('cash');}catch(e){}}else{msg(pondLand?'STUNT!  SPLASHDOWN!':'STUNT!','#ffd23a',1.6);}}
    if(c===player.inCar){player.lvl=0;player._gz=0;}}}
let _garMT=0;
hookWrap('update','v6h.garage',(o=>function(dt){
  GAR.active=GAR.list.some(G=>garDistance(G)<1700);
  if(!GAR.active)_gL=null;
  for(const p of players)if(garOutdoor(p)){
    const me=plBody(p);
    if((me.lvl||me._gz)&&!me._fly&&!garAt(me.x,me.y,2)){
      me.lvl=0;me._gz=0;p.lvl=0;p._gz=0;_gL=null;
    }
  }
  o(dt);
  if(!GAR.list.length||!players.some(garOutdoor))return;
  _garMT-=dt;
  if(_garMT<=0){_garMT=.5;garManage();}
  garJump(dt);
}));
hookWrap('startGame','v6h.startGame',(o=>function(){_gL=null;_garMT=0;player.lvl=0;player._gz=0;for(const G of GAR.list){G.kick.cd=0;for(const s of G.stalls){s.car=null;s.filled=false;}for(const s of G.pedSpots){s.ped=null;s.filled=false;}}return o.apply(this,arguments);}));
// ---------------------------------------------------------------- drawing
hookWrap('drawCar','v6h.drawCar',(o=>function(c){if((c._gz||0)>.001&&!GAR.drawing)return;if(c._air>0&&GAR.drawing){const t=1-c._air/c._airT,k=1+.32*Math.sin(Math.PI*t);
    g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(c.x+6*k,c.y+6*k,c.L*.5,c.W*.5,c.a,0,TAU);g.fill();g.save();g.translate(c.x,c.y);g.scale(k,k);g.translate(-c.x,-c.y);o(c);g.restore();return;}return o(c);}));
hookWrap('drawPed','v6h.drawPed',(o=>function(p,G){if((p._gz||0)>.001&&!GAR.drawing&&(!G||G===g))return;return o(p,G);}));
function garQuad(a,b,c,d,col){g.fillStyle=col;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();}
// open side band between heights h0..h1: dark see-through bay, concrete columns, slab edge
function garBand(G,h0,h1){const S2=[];if(camY<G.y0)S2.push([G.x0,G.y0,G.x1,G.y0]);if(camY>G.y1)S2.push([G.x0,G.y1,G.x1,G.y1]);if(camX<G.x0)S2.push([G.x0,G.y0,G.x0,G.y1]);if(camX>G.x1)S2.push([G.x1,G.y0,G.x1,G.y1]);
  g.setTransform(1,0,0,1,0,0);for(const [ax,ay,bx,by] of S2){const p0=Pj(ax,ay,h0),p1=Pj(bx,by,h0),q0=Pj(ax,ay,h1),q1=Pj(bx,by,h1);garQuad(p0,p1,q1,q0,'rgba(16,18,24,.58)');
    const L=Math.hypot(bx-ax,by-ay),n=5;for(let i=0;i<=n;i++){const u=i/n,w=7/L,u0=Math.max(0,u-w/2),u1=Math.min(1,u+w/2),P2=(uu,h)=>Pj(ax+(bx-ax)*uu,ay+(by-ay)*uu,h);garQuad(P2(u0,h0),P2(u1,h0),P2(u1,h1),P2(u0,h1),i%n?'#8d9199':'#9ea2aa');}
    const e=h1-(h1-h0)*.2;garQuad(Pj(ax,ay,e),Pj(bx,by,e),q1,q0,'#b2b6bd');g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;g.beginPath();g.moveTo(q0[0],q0[1]);g.lineTo(q1[0],q1[1]);g.stroke();}}
function garRamp(G,r){const H=G.H,hb=H[r.lo],ht=H[r.lo+1],yb=r.dir<0?r.y1:r.y0,yt=r.dir<0?r.y0:r.y1;g.setTransform(1,0,0,1,0,0);
  const b0=Pj(r.x0,yb,hb),b1=Pj(r.x1,yb,hb),t1=Pj(r.x1,yt,ht),t0=Pj(r.x0,yt,ht);garQuad(b0,b1,t1,t0,'#5f636b');
  const P2=(u,v)=>{const y=yb+(yt-yb)*v,h=hb+(ht-hb)*v;return Pj(r.x0+(r.x1-r.x0)*u,y,h);};
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=Math.max(1.5,2*S);for(const v of[.25,.55,.85]){const a=P2(.3,v-.08),m=P2(.5,v),b=P2(.7,v-.08);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(m[0],m[1]);g.lineTo(b[0],b[1]);g.stroke();}
  g.strokeStyle='#c4c8ce';g.lineWidth=Math.max(2,3*S);g.beginPath();g.moveTo(b0[0],b0[1]);g.lineTo(t0[0],t0[1]);g.moveTo(b1[0],b1[1]);g.lineTo(t1[0],t1[1]);g.stroke();}
function garFloor(G,k,dim){const H=G.H[k],gr=G.grid[k],hole=G.ramps.find(r=>r.lo===k-1);setWorld(H);const top=k===2;
  const pa=new Path2D();for(let y=0;y<10;y++)for(let x=0;x<10;x++){const X=G.x0+x*T,Y=G.y0+y*T;if(hole&&X>=hole.x0&&X<hole.x1&&Y>=hole.y0&&Y<hole.y1)continue;pa.rect(X,Y,T,T);}
  g.fillStyle=top?'#7c7f86':'#6c6f76';g.fill(pa);
  if(dim){g.strokeStyle='#c9ccd2';g.lineWidth=5;g.strokeRect(G.x0+2.5,G.y0+2.5,G.x1-G.x0-5,G.y1-G.y0-5);return;}
  // stall lines
  g.fillStyle='rgba(240,240,240,.75)';for(const s of G.stalls){if(s.lvl!==k)continue;const v=Math.abs(Math.sin(s.a))>.5;if(v){g.fillRect(s.x-12,s.y-17,1.6,34);g.fillRect(s.x+10.4,s.y-17,1.6,34);}else{g.fillRect(s.x-17,s.y-11,34,1.6);g.fillRect(s.x-17,s.y+9.4,34,1.6);}}
  // concrete barriers where the deck drops to a ramp
  for(let y=0;y<10;y++)for(let x=0;x<10;x++){if(!gr[y*10+x])continue;const X=G.x0+x*T,Y=G.y0+y*T;if(hole&&X>=hole.x0&&X<hole.x1&&Y>=hole.y0&&Y<hole.y1)continue;
    g.fillStyle='#5a5d63';g.fillRect(X,Y,T,T);g.fillStyle='#d8b030';for(let i=-T;i<T;i+=10){g.beginPath();g.moveTo(X+Math.max(0,i),Y+Math.max(0,-i));g.lineTo(X+Math.min(T,i+T),Y+Math.min(T,T-i));g.lineTo(X+Math.min(T,i+T+4),Y+Math.min(T,T-i-4));g.lineTo(X+Math.max(0,i+4),Y+Math.max(0,-i-4));g.closePath();g.fill();}
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.strokeRect(X+.5,Y+.5,T-1,T-1);}
  if(top){g.fillStyle='rgba(255,255,255,.22)';g.font='bold 44px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('P',G.x0+7.4*T,G.y0+8.6*T);
    const K=G.kick,RW=G.runway,dx=K.dx||0,dy=K.dy||0,chev=(cx,cy,sz,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(cx+dx*sz,cy+dy*sz);g.lineTo(cx-dy*sz-dx*sz*.2,cy+dx*sz-dy*sz*.2);g.lineTo(cx-dx*sz*.15,cy-dy*sz*.15);g.lineTo(cx+dy*sz-dx*sz*.2,cy-dx*sz-dy*sz*.2);g.closePath();g.fill();};
    if(RW){const mx=(RW.x0+RW.x1)/2;g.fillStyle='rgba(255,255,255,.55)';for(let y=RW.y1-14;y>RW.y0+40;y-=26)g.fillRect(mx-1.5,y-14,3,14);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(RW.x0+1,RW.y0,2,RW.y1-RW.y0-6);g.fillRect(RW.x1-3,RW.y0,2,RW.y1-RW.y0-6);
      for(let y=RW.y0+38;y>RW.y0;y-=16)chev(mx,y,8,'rgba(255,210,60,.6)');}
    g.fillStyle='#d8a018';g.fillRect(K.x-K.w/2,K.y-K.h/2,K.w,K.h);for(let i=-2;i<=2;i++)chev(K.x+i*15*(dy?1:0),K.y+i*15*(dx?1:0),8,'#2a2208');
    g.strokeStyle='#fff3b0';g.lineWidth=1.5;g.strokeRect(K.x-K.w/2,K.y-K.h/2,K.w,K.h);g.fillStyle='#fff3b0';g.font='bold 9px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('JUMP',K.x,K.y+K.h/2+7);}
  // parapet
  g.strokeStyle=top?'#c9ccd2':'#a6aab1';g.lineWidth=5;g.strokeRect(G.x0+2.5,G.y0+2.5,G.x1-G.x0-5,G.y1-G.y0-5);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.strokeRect(G.x0+5.5,G.y0+5.5,G.x1-G.x0-11,G.y1-G.y0-11);}
function garDraw(pb){const G=pb.garage,H=G.H,me=player.inCar||player,inside=garAt(me.x,me.y,6)===G&&player.active,pz=inside?(me._gz||0):-1;
  const ents=[];for(const c of cars)if(!c._fly&&(c._gz||0)>.001&&inView(c.x,c.y,60)&&garAt(c.x,c.y,10)===G)ents.push(c);for(const p of peds)if((p._gz||0)>.001&&inView(p.x,p.y,30)&&garAt(p.x,p.y,10)===G)ents.push(p);
  const pOn=player.active&&!player.inCar&&(player._gz||0)>.001&&garAt(player.x,player.y,10)===G;
  const R=typeof TKR==='function'?TKR():null,tk=typeof TK8!=='undefined'&&TK8.list?TK8.list.filter(k=>k.lvl&&garAt(k.x,k.y,0)===G&&!R.got[k.key]):[];
  let above=0;for(let k=1;k<=2;k++){const up=inside&&H[k]>pz+.004;if(up&&++above>1)break;const al=up?GAR.dim:1;g.globalAlpha=al;GAR.dimNow=up;
    garBand(G,H[k-1],H[k]);const r=G.ramps.find(r=>r.lo===k-1);if(r){g.globalAlpha=inside&&me._rmp===r?1:al;garRamp(G,r);g.globalAlpha=al;}garFloor(G,k,up);
    GAR.drawing=true;try{for(const e of ents){const z=e._gz;if(z>H[k-1]+.001&&z<=H[k]+.001){g.globalAlpha=(inside&&z>pz+.004)?GAR.dim:1;setWorld(z);if(e.L)drawCar(e);else drawPed(e);}}g.globalAlpha=1;
      if(pOn&&player._gz>H[k-1]+.001&&player._gz<=H[k]+.001){setWorld(player._gz);drawPed(player);g.strokeStyle='rgba(255,240,80,.6)';g.lineWidth=1;g.beginPath();g.arc(player.x,player.y,11,0,TAU);g.stroke();}
      const pc=player.inCar;if(pc&&!pc._fly&&(pc._gz||0)>H[k-1]+.001&&pc._gz<=H[k]+.001&&garAt(pc.x,pc.y,10)===G){setWorld(pc._gz);g.strokeStyle='rgba(255,240,80,'+(.35+.25*Math.sin(gtime*6))+')';g.lineWidth=1;g.beginPath();g.arc(pc.x,pc.y,pc.L*.62,0,TAU);g.stroke();}
      if(k===2&&tk.length){setWorld(H[2]);for(const t of tk)if(inView(t.x,t.y,30))drawTok8(t);}}finally{GAR.drawing=false;}}
  g.globalAlpha=1;g.setTransform(1,0,0,1,0,0);}
// minimap: a big readable P on the garage
hookWrap('drawMiniFish6','v6h.drawMiniFish6',(o=>function(M,u,mx0,my0,mw,mh){o(M,u,mx0,my0,mw,mh);try{for(const G of GAR.list){const [x,y]=M(G.cx,G.cy);if(x<mx0-8||x>mx0+mw+8||y<my0-8||y>my0+mh+8)continue;const s=7*u;
    ctx.fillStyle='#1f5fd0';ctx.strokeStyle='#fff';ctx.lineWidth=1.2*u;ctx.beginPath();ctx.rect(x-s,y-s,2*s,2*s);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold '+Math.round(11*u)+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('P',x,y+.5*u);}}catch(e){}}));
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get gar(){return{GAR,garAt,garTile,garRampTick,garRoute,garLists,garManage,garDraw};}}));
// HUD: which deck you are on (big, readable)
const GAR_LVN=['GROUND LEVEL','LEVEL 2','ROOF'];
hookWrap('drawHUD','v6h.drawHUD',(o=>function(){o();try{if(state!=='play'||interior||menu||phone.open||fade)return;const me=player.inCar||player,G=garAt(me.x,me.y,0);if(!G)return;
  const u=U*(TOUCHUI?1.15:1),L=me.lvl|0,txt=(me._rmp?'RAMP':GAR_LVN[L]),sub=G.label;let fs=Math.round(24*u);ctx.save();ctx.font='bold '+fs+'px '+FONT;
  while(ctx.measureText(sub+'  '+txt).width>W*.8&&fs>12){fs--;ctx.font='bold '+fs+'px '+FONT;}
  const t2=sub+'  \u2022  '+txt,w=ctx.measureText(t2).width+34*u,h=fs*1.6,x=W/2,y=H*(TOUCHUI?.21:.19);
  ctx.fillStyle='rgba(8,16,40,.78)';ctx.strokeStyle='#5aa0ff';ctx.lineWidth=2.5*u;ctx.beginPath();ctx.roundRect?ctx.roundRect(x-w/2,y-h/2,w,h,10*u):ctx.rect(x-w/2,y-h/2,w,h);ctx.fill();ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';outline(t2,x,y+1*u,'#ffffff',4*u);ctx.restore();}catch(e){}}));

// v6j: cars in the air are drawn after the buildings (they are above the roof line), shadow on the ground
hookWrap('drawWorldOverlays','v6h.drawWorldOverlays',(o=>function(){o();if(interior)return;try{for(const c of cars){if(!c._fly||!inView(c.x,c.y,80))continue;setWorld(0);const u=Math.min(1,c._fly.t/c._fly.T),d=(1-u)*14+4;
    g.fillStyle='rgba(0,0,0,'+(.18+.2*u)+')';g.beginPath();g.ellipse(c.x+d*.4,c.y+d*.4,c.L*.5,c.W*.55,c.a,0,TAU);g.fill();
    setWorld(c._gz||0);GAR.drawing=true;try{drawCar(c);}finally{GAR.drawing=false;}
    if(c===player.inCar){g.strokeStyle='rgba(255,240,80,.5)';g.lineWidth=1;g.beginPath();g.arc(c.x,c.y,c.L*.62,0,TAU);g.stroke();}}setWorld(0);}catch(e){GAR.drawing=false;}}));
