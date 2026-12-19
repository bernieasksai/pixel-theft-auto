// ======================================================================
//  v9hc (p0k): peds hit by cars.  Outcome by impact speed (px/s, +/- a
//  seeded jitter): >= CH9.kill dead (old behaviour, cartoon gore kept),
//  >= CH9.ko knocked out (lies down CH9.koDown s, then gets up and runs),
//  >= old 55 px/s threshold mildly hurt (stumbles, limps off for a while).
//  Paramedics: dead or knocked-out car victims near a player get an
//  ambulance (existing v4e EMS: startMed / medics / ambulance), at most
//  CH9.maxCalls medical calls at once; the medics load them either way
//  (no "saved, walks off" roll for car victims), so no bodies stay in the
//  street.  Others fall back to the usual body cleanup.
//  Player as driver: a kill keeps the old scoring/heat (killPed byPlayer).
//  A knock-out is a witnessed 'assault' (stealth system, never "unreported");
//  a light hit is a 'hitrun' (smaller heat, also needs a witness).
//  No money/XP for non-lethal hits.
// ======================================================================
const CH9={kill:175,ko:112,jit:30,koDown:[16,24],limp:[8,14],limpK:.45,maxCalls:2,callR:700,callT:1.5,callAge:2,
  heat:{hitrun:20},copHeat:{hitrun:60},stats:{dead:0,ko:0,hurt:0,calls:0,loaded:0},ctx:null,boom:0,tm:1};
try{ST_CFG.heat.hitrun=CH9.heat.hitrun;ST_CFG.copHeat.hitrun=CH9.copHeat.hitrun;ST_CFG.callK.hitrun=1;ST_CFG.gang.hitrun=-2;}catch(e){}
hookWrap('explode','v9hc.explode',(o=>function(){CH9.boom++;try{return o.apply(this,arguments);}finally{CH9.boom--;}}));
hookWrap('updateCar','v9hc.updateCar',(o=>function(c,dt){const prev=CH9.ctx;CH9.ctx={c,sp:Math.hypot(c.vx,c.vy),by:c.driver==='player'||c===player.inCar};try{return o.apply(this,arguments);}finally{CH9.ctx=prev;}}));
hookWrap('killPed','v9hc.killPed',(o=>function(p,by){const X=CH9.ctx;if(!X||CH9.boom||!p||p.dead||p.carry||!pointInCar(X.c,p.x,p.y,6))return o.apply(this,arguments);
  if(p.carHit&&gtime-(p.hitT||-9)<1.2)return;// same contact, still under the car
  const sp=X.sp+(R()-.5)*CH9.jit,c=X.c;p.hitT=gtime;
  if(sp>=CH9.kill||(p.carHit==='ko'&&sp>=CH9.ko)){const r=o.apply(this,arguments);if(p.dead){p.carHit='dead';CH9.stats.dead++;}return r;}
  const ux=(p.x-c.x)||1,uy=(p.y-c.y),ul=Math.hypot(ux,uy)||1;try{pushOutOfCarsSingle(c,p,5);}catch(e){}p.x+=ux/ul*5;p.y+=uy/ul*5;
  for(let i=0;i<(sp>=CH9.ko?4:2);i++)addP(p.x,p.y,rr(-40,40),rr(-40,40),rr(.15,.35),2,'#a01010');sfx('splat',p.x,p.y);
  p.mugHeld=false;p.hostile=false;
  const oldHp=p.hp;
  if(sp>=CH9.ko){p.carHit='ko';p.hp=Math.max(1,p.hp-18);p.down=rr(CH9.koDown[0],CH9.koDown[1]);p.ko=true;p.inj=true;p.state='wander';CH9.stats.ko++;
    if(X.by){msg('HIT AND RUN - KNOCKED OUT','#ffd040',1.4);try{stCrime('assault',p.x,p.y,ST_CFG.heat.assault,{victim:p});}catch(e){}}}
  else{p.carHit='hurt';p.hp=Math.max(1,p.hp-8);p.down=rr(.8,1.4);p.limp=rr(CH9.limp[0],CH9.limp[1]);CH9.stats.hurt++;
    if(X.by){try{stCrime('hitrun',p.x,p.y,CH9.heat.hitrun,{victim:p});}catch(e){}}}
  if(X.by)r7PlayerHit(p,oldHp-p.hp);
  if(X.by&&c===player.inCar)shakeA=Math.max(shakeA,1.2);}));
hookWrap('updatePed','v9hc.updatePed',(o=>function(p,dt){if(p.dead||!p.carHit)return o(p,dt);
  if(p.carHit==='ko'){if(p.medBy||p.claimed&&!p.claimed.done&&p.down>0)p.down=Math.max(p.down,1.5);
    if(p.down>0){const r=o(p,dt);if(!(p.down>0)){p.inj=false;p.carHit=null;p.hostile=false;p.state='flee';p.fx=p.x+rr(-9,9);p.fy=p.y+rr(-9,9);p.t=4;}return r;}
    p.carHit=null;p.inj=false;return o(p,dt);}
  if(p.carHit==='hurt'){const wasDown=p.down>0,x0=p.x,y0=p.y;const r=o(p,dt);if(wasDown&&!(p.down>0)){p.hostile=false;p.state='flee';p.fx=p.x+rr(-9,9);p.fy=p.y+rr(-9,9);p.t=5;}
    if(!(p.down>0)&&p.limp>0){p.limp-=dt;const k=CH9.limpK*(.75+.25*Math.sin(gtime*9+p.x));p.x=x0+(p.x-x0)*k;p.y=y0+(p.y-y0)*k;if(p.limp<=0)p.carHit=null;}return r;}
  return o(p,dt);}));
// medics load car victims either way (no revive-and-walk roll)
hookWrap('crewUpdate','v9hc.crewUpdate',(o=>function(p,dt){const q=p.pat,ch=q&&q.carHit;const r=o.apply(this,arguments);
  if(ch&&q&&!p.carry&&p.pat!==q&&peds.includes(q)&&!q.dead&&q.state==='flee'&&q.medBy===null){p.carry=q;q.medBy=p;p.task='return';q.down=999;q.ko=true;q.state='wander';q.inj=false;notify('PARAMEDICS ARE TAKING THE VICTIM IN','news',0);}
  if(ch&&p.carry===q&&!q._ch9){q._ch9=1;CH9.stats.loaded++;}return r;}));
function ch9Tick(dt){CH9.tm-=dt;if(CH9.tm>0)return;CH9.tm=CH9.callT;if(typeof EV==='undefined'||EV.off||state!=='play'||interior)return;
  const act=EV.jobs.filter(j=>j.kind==='med'&&!j.done).length;if(act>=CH9.maxCalls)return;
  const vs=peds.filter(p=>p.carHit&&!p.claimed&&!p.medBy&&(p.dead?(p.deadT>CH9.callAge&&p.deadT<70):(p.carHit==='ko'&&p.down>0&&gtime-(p.hitT||0)>CH9.callAge))&&nearAnyPlayer(p.x,p.y,CH9.callR));
  if(!vs.length)return;const p0=vs[0],grp=vs.filter(p=>Math.hypot(p.x-p0.x,p.y-p0.y)<140).slice(0,3);if(startMed(grp)){CH9.stats.calls++;EV.lastMed=gtime;}}
hookWrap('updateWorld','v9hc.updateWorld',(o=>function(dt){o(dt);ch9Tick(dt);}));
hookWrap('startGame','v9hc.startGame',(o=>function(){for(const k in CH9.stats)CH9.stats[k]=0;CH9.tm=1;return o.apply(this,arguments);}));
