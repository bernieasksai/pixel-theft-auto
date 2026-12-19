// ======================================================================
//  v9cp (CN-17): police arrival timing after a 911 call.
//  Bernie: a nearby free unit gets there in ~5-7 s; with nobody free nearby the dispatched cruiser
//  arrives ~15-20 s after the call goes through (random in that range); busy units stay on their jobs.
//  Root cause of the v6p..v7w regression: the v6q "every star gets a responder" dispatcher (W9) ran its
//  own 4-8 s timer from the moment the star appeared, ignored the 911 dispatcher's ETA gate, grabbed any
//  free patrol car up to 900 px away (the 911 dispatcher only counts 480 px as "nearby") and then wiped
//  the gate, so the cruiser came in ~9-12 s while the ticker still promised 45-60 s.
//  Now both dispatchers share one plan per call: one ETA, shown in the ticker, and the unit is sent and
//  paced so it rolls up at that ETA.
// ======================================================================
ALCFG.etaMin=15;ALCFG.etaMax=20;ALCFG.nearMin=5;ALCFG.nearMax=7;
const CP={lead:6,k:2,stats:{paced:0,held:0,nearSent:0,farSent:0},log:[]};
const cpInt=(a,b)=>a+Math.floor(R()*(b-a+1));
function alEta(){return cpInt(ALCFG.etaMin,ALCFG.etaMax);};
const cpNearEta=()=>cpInt(ALCFG.nearMin,ALCFG.nearMax);
// pace a unit so it reaches its arrival radius rIn at time tA (it is only ever slowed, never sped up)
// rHold/tHold: a unit chasing the player is held back out of sight (400 px, beyond a cop's 380 px line of sight) until the last ~1.6 s
function cpPace(c,tA,tgt,rIn,far){if(!c||c.type!=='police')return;const pl=tgt==='player';c.pace={tA,tgt,rIn,rOut:pl?400:rIn+12,tFree:pl?tA-1.6:tA-.25};c.cpPlan=far?{tA,tgt,n:0,t:1}:null;CP.stats.paced++;}
// a responder that is lost in the one-way grid while still out of sight is re-routed: moved (unseen) to a street that leads to the scene
CP.stats.relocated=0;

const cpTgtPos=P=>P.tgt==='player'?(player.inCar||player):P.tgt;
const cpEarly=c=>c.pace&&gtime<c.pace.tFree;
hookWrap('updateCar','v9cp.updateCar',(o=>function(c,dt){o(c,dt);const P=c.pace;if(!P)return;
  if(c.wreck||c.driver!=='cop'||!c.ai||(P.tgt!=='player'&&P.tgt.done)||(P.tgt==='player'&&stars<1)||gtime>=P.tFree){c.pace=null;if(P.w9)c.w9resp=true;return;}
  const tg=cpTgtPos(P),sd=Math.hypot(tg.x-c.x,tg.y-c.y);P.rc=(P.rc||0)-dt;if(P.rc<=0){P.rc=.5;P.ratio=c.ai.mode==='respond'&&sd>1?clamp(cpRouteEst(c,tg.x,tg.y)*120/sd,1,3):1;}
  const d=sd*(P.ratio||1)-P.rOut,rt=Math.max(.05,P.tFree-gtime),want=d<=0?0:Math.max(40,d*CP.k/rt),sp=Math.hypot(c.vx,c.vy);
  if(sp>want){const s=sp>0?want/sp:0;c.vx*=s;c.vy*=s;if(c.vf)c.vf*=s;CP.stats.held++;}}));
// a responder that is early waits just short of the scene (brakes) instead of being marked on scene
hookWrap('unitUpdate','v9cp.unitUpdate.1',(o=>function(c,dt,o2){const ai=c.ai,job=ai&&ai.job;
  if(ai&&job&&ai.mode==='respond'&&!job.done&&cpEarly(c)&&c.pace.tgt===job){const dest=job.kind==='mug'&&livePed(job.mugger)?job.mugger:job;
    if(Math.hypot(dest.x-c.x,dest.y-c.y)<c.pace.rOut){ai.dest={x:dest.x,y:dest.y};c.siren=true;return o2(c,dt);}}
  // a car alarm / theft scene is "reached" once the unit has eyes on it from the next street (it used to loop the block when the lane passed 191 px away)
  if(ai&&job&&ai.mode==='respond'&&!job.done&&c.type==='police'&&(job.kind==='alarm'||job.kind==='theft')&&!cpEarly(c)&&(ai.respT||0)>1){const d=Math.hypot(job.x-c.x,job.y-c.y);
    if(d<260&&los(c.x,c.y,job.x,job.y)){ai.mode='onscene';ai.arrT=0;EV.stats.copArrive++;}}
  return o(c,dt,o2);}));
// "nearby" means it can get there in time by road (one-way streets and facing the wrong way count), not just as the crow flies
function cpRouteEst(c,x,y){const ai=c.ai,d=Math.hypot(x-c.x,y-c.y);if(!ai||ai.dir===undefined||typeof alDist!=='function')return d/120;let tn;try{tn=nearestNode(x,y);}catch(e){return d/120;}if(!tn)return d/120;
  const dx=DX[ai.dir],dy=DY[ai.dir];let nb=null,bf=1e9;for(const nd of NODES){const fx=nd.cx-c.x,fy=nd.cy-c.y,f=fx*dx+fy*dy,side=Math.abs(fx*dy-fy*dx);if(f>-8&&side<48&&f<bf){bf=f;nb=nd;}}
  if(!nb)return d/120;const D=alDist(tn.id),h=D[nb.id];if(h>=999)return 99;
  // straight down the same street towards it: no detour
  const tx=x-c.x,ty=y-c.y,along=tx*dx+ty*dy,off=Math.abs(tx*dy-ty*dx);if(along>0&&off<60&&along<bf+40)return d/120;
  let route=Math.max(0,bf)+h*P*T+Math.hypot(tn.cx-x,tn.cy-y);if(alUturnPlan(c,{x,y}))route=Math.min(route,d+40);return Math.max(d,route)/120;}
alNearFree=hookify('alNearFree',alNearFree);
hookWrap('alNearFree','v9cp.alNearFree',(o=>function(x,y,r){let best=null,be=1e9;for(const c of cars){if(!alFree(c))continue;const d=Math.hypot(x-c.x,y-c.y);if(d>=r)continue;
    const est=cpRouteEst(c,x,y);if(est>ALCFG.nearMax-.5)continue;if(est<be){be=est;best={c,d,est:+est.toFixed(1)};}}
  return best;}));
// ---- incidents called in by witnesses (EV jobs)
const cpInR=job=>job.kind==='alarm'||job.kind==='theft'?190:job.kind==='mug'?330:110;
alAssign=hookify('alAssign',alAssign);
hookWrap('alAssign','v9cp.alAssign',(o=>function(job,c){const u=o(job,c);const C=job.call;if(u&&C&&C.tD!=null&&C.eta&&!job.cpNoPace&&job.kind!=='pcall')cpPace(u,C.tD+C.eta,job,cpInR(job),!!job.cpFar&&!c.cpWasNear);return u;}));
function alDispatch(job){if(stars>=4||state!=='play'||job.done)return null;const nf=alNearFree(job.x,job.y,ALCFG.fastR);job.call.tD=gtime;
  if(nf){const eta=job.preNear||cpNearEta();job.call.fast=true;job.call.eta=eta;AL.stats.fast++;notify('UNIT NEARBY RESPONDING (ETA ~'+eta+'s)','cops',1);return alAssign(job,nf.c);}
  const eta=job.preEta||alEta();job.pend={t:0,eta,spawnAt:Math.max(1,eta-CP.lead)};job.call.fast=false;job.call.eta=eta;AL.stats.delayed++;
  notify('UNITS DISPATCHED (ETA ~'+eta+'s)','cops',1);return null;};
// ---- crimes by the player, reported by a witness: one plan for the 911 gate and the W9 responder.
// The responding car is routed by road like any 911 responder (a "pcall" job on the player's position) and switches to a normal
// chase when it has eyes on you; W9 then takes it over as its unit.
function cpPJ(){const tg=player.inCar||player;return{id:-(EV.nid++),kind:'pcall',x:tg.x,y:tg.y,t:0,dur:60,units:[],crew:[],patients:[],cars:[],done:false,reported:true};}
function alPlayerHeat(v,job){const s0=Math.max(stars,calcStars());AL.defer=false;const lc0=EV.lastCrime;addHeat(v);EV.lastCrime=lc0;// a phone report is not a crime a passing cop saw: busy units stay on their jobs
  const ns=calcStars();if(ns<1||ns>2||s0>=1)return;const tg=player.inCar||player;
  const nf=alNearFree(tg.x,tg.y,ALCFG.fastR);cpEndPJ();
  if(nf){const eta=cpNearEta();AL.near={t0:gtime,eta,pj:cpPJ()};AL.gate=null;if(job)job.preNear=eta;const pj=AL.near.pj;pj.call={tD:gtime,eta};
    alAssign(pj,nf.c);cpPace(nf.c,gtime+eta,'player',W9.arriveR);CP.stats.nearSent++;CP.log.push(['near',eta,+gtime.toFixed(1)]);return;}
  const eta=alEta();AL.gate={t0:gtime,eta};AL.near={t0:gtime,eta,pj:cpPJ(),far:true};AL.near.pj.call={tD:gtime,eta};AL.stats.gates++;if(job)job.preEta=eta;};
function cpEndPJ(){const N=AL.near;if(!N)return;N.pj.done=true;for(const u of N.pj.units.slice())if(u.ai&&u.ai.job===N.pj&&u.ai.mode==='respond')finishUnit(u,N.pj);AL.near=null;}
function alTickPlayer(dt){for(const q of AL.pq.slice()){q.t+=dt;if(q.t<q.dur)continue;AL.pq.splice(AL.pq.indexOf(q),1);if(state!=='play')continue;const s0=Math.max(stars,calcStars());alPlayerHeat(q.v,null);
    if(s0<1&&calcStars()>=1&&AL.near&&AL.near.t0===gtime)notify(AL.near.far?'UNITS DISPATCHED (ETA ~'+AL.near.eta+'s)':'UNIT NEARBY RESPONDING (ETA ~'+AL.near.eta+'s)','cops',1);}
  if(AL.gate){const cs=Math.max(stars,calcStars());if(cs<1||cs>=3||gtime-AL.gate.t0>AL.gate.eta)AL.gate=null;}
  const N=AL.near;if(N){const cs=Math.max(stars,calcStars()),tg=player.inCar||player;
    if(cs<1||cs>=3||state!=='play'||!player.active||gtime-N.t0>N.eta+25){cpEndPJ();return;}
    N.pj.x=tg.x;N.pj.y=tg.y;N.pj.t+=dt;
    // the far plan: a cruiser is sent from out of sight in time to arrive at the ETA
    if(N.far&&!N.pj.units.length&&!N.sent&&gtime>=N.t0+N.eta-10){const u=cpSpawnFor(N.pj);if(u){N.sent=true;cpPace(u,N.t0+N.eta,'player',W9.arriveR,true);CP.stats.farSent++;CP.log.push(['far',N.eta,+gtime.toFixed(1)]);}}
    // eyes on you (or the ETA is up and it is close): it becomes a normal chase
    for(const u of N.pj.units.slice()){if(!u.ai||u.ai.job!==N.pj)continue;const d=Math.hypot(u.x-tg.x,u.y-tg.y);
      if((d<380&&los(u.x,u.y,tg.x,tg.y))||d<140||(gtime>=N.t0+N.eta&&d<W9.arriveR+60)){releaseUnit(u,N.pj);u.siren=true;u.w9resp=true;if(u.ai)u.ai.mode='chase';}}
    if(N.sent&&!N.pj.units.length&&!cars.some(c=>c.pace&&c.pace.tgt==='player'))AL.near=null;else if(!N.far&&!N.pj.units.length&&!cars.some(c=>c.pace&&c.pace.tgt==='player'))AL.near=null;}};
// sent from beyond a cop's line of sight (380 px) and off screen, so it is not seen crawling in
// candidate spots 2-3 junctions out by road, on a street that leads towards you (one-ways respected), out of sight;
// the one with the shortest drive wins (plain street spots as a fallback)
function cpPickSpot(pj){let sp=null,be=1e9;for(let k=0;k<3;k++){const u=upstreamSpot(pj.x,pj.y,470,640);if(u&&outOfSightAll(u.x,u.y,40)&&Math.hypot(u.x-pj.x,u.y-pj.y)>420)return{sp:u,est:Math.hypot(u.x-pj.x,u.y-pj.y)/120};}
  const tn=nearestNode(pj.x,pj.y),D=tn?alDist(tn.id):null;const cand=[];
  if(D)for(const nd of NODES){const h=D[nd.id];if(h<2||h>3)continue;const dd=Math.hypot(nd.cx-pj.x,nd.cy-pj.y);if(dd<450||dd>950)continue;
    for(let o2=0;o2<4;o2++){if(!canGo(nd,o2))continue;const m=alNb(nd,o2);if(!m||D[m.id]!==h-1)continue;const s=upstreamSpot(nd.cx+DX[o2]*150,nd.cy+DY[o2]*150,40,120);if(s&&s.dir===o2)cand.push(s);}}
  for(let k=0;k<6;k++){const s=(k<2&&upstreamSpot(pj.x,pj.y,470,640))||laneSpot(pj.x,pj.y,460+(k%4)*60,640+(k%4)*80,true,true);if(s)cand.push(s);}
  for(const s of cand){if(nearAnyPlayer(s.x,s.y,40)||Math.hypot(s.x-pj.x,s.y-pj.y)<=420)continue;const e=cpRouteEst({x:s.x,y:s.y,ai:{dir:s.dir,L:s.L}},pj.x,pj.y);if(e<be){be=e;sp=s;}}
  return sp?{sp,est:be}:null;}
function cpSpawnFor(pj){const r=cpPickSpot(pj);if(!r)return null;const sp=r.sp;const u=makeUnit('police',sp);u.siren=true;alAssign(pj,u);AL.stats.spawned++;return u;}
// W9 does not run its own 4-8 s timer while the 911 plan is in charge: it waits (no fresh spawns at 1 star) and adopts the planned unit once it is chasing
w9Tick=hookify('w9Tick',w9Tick);
hookWrap('w9Tick','v9cp.w9Tick',(o=>function(dt,h0){const S=W9.st;if(S.phase==='due'&&AL.near)S.due=Math.max(S.due,S.t+.5);return o(dt,h0);}));
w9Dispatch=hookify('w9Dispatch',w9Dispatch);
hookWrap('w9Dispatch','v9cp.w9Dispatch',(o=>function(){if(AL.near)return null;return o();}));
// a pcall responder never goes "on scene" (there is no scene to work): it is released into a chase instead
hookWrap('unitUpdate','v9cp.unitUpdate.2',(o=>function(c,dt,o2){const job=c.ai&&c.ai.job;if(job&&job.kind==='pcall'){const tg=player.inCar||player;if(job.done){finishUnit(c,job);return o2(c,dt);}
    if(Math.hypot(tg.x-c.x,tg.y-c.y)<140){releaseUnit(c,job);c.ai.mode='chase';return o2(c,dt);}
    if(c.ai.mode!=='respond')c.ai.mode='respond';}
  return o(c,dt,o2);}));
hookWrap('evReset','v9cp.evReset',(o=>function(){o();AL.near=null;for(const k in CP.stats)CP.stats[k]=0;CP.log=[];}));
window.__game.ev.reset=evReset;
rsClear=hookify('rsClear',rsClear);
hookWrap('rsClear','v9cp.rsClear',(o=>function(w){o(w);AL.near=null;}));
// far unit for an incident: the original spawn (upstream on the scene's own street, pointing at it, out of sight) - the most reliable route in
alSpawnUnit=hookify('alSpawnUnit',alSpawnUnit);
hookWrap('alSpawnUnit','v9cp.alSpawnUnit',(o=>function(job){job.cpFar=true;return o(job);}));
window.__game.cp=CP;Object.assign(window.__game.al,{nearFree:alNearFree,eta:alEta,dispatch:alDispatch,playerCall:alPlayerCall});
