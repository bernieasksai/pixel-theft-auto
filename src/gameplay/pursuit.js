// ---------------- wanted level: a fair chase at 1 star, more units per star, foot cops go back to their car
const W8={foot:[0,2,3,5,7,9,12],perCar:[0,1,2,2,2,2,2],deploys:[0,1,2,3,3,4,4],lostT:4,lostD:320,stats:{deploy:0,skip:0,trim:0,back:0,reboard:0,convBlock:0}};
const w8Foot=()=>peds.filter(p=>p.cop&&!p.dead&&!p.off&&!p.job&&!p.medic&&!p.w8back).length;
const w8Units=()=>{let n=0;for(const c of cars)if(!c.wreck&&c.type==='police'&&((c.ai&&c.ai.mode==='chase'&&c.driver==='cop')||(c.deployed&&(c.w8crew|0)>0)))n++;return n;};
function w8CanChase(){return w8Units()<(MAXCOPS[stars]||0)||(W8.stats.convBlock++,false);}
deployCops=hookify('deployCops',deployCops);
hookWrap('deployCops','v6p.deployCops',(o=>function(c){const room=W8.foot[stars]-w8Foot(),want=Math.min(W8.perCar[stars]||2,room);c.w8dep=(c.w8dep|0);
  if(want<=0||c.w8dep>=(W8.deploys[stars]||2)){W8.stats.skip++;c.deployed=true;c.w8hold=gtime+4;return;}// stay in the car and keep the pressure on
  const n0=peds.length;o(c);c.w8dep++;W8.stats.deploy++;const mine=peds.slice(n0).filter(p=>p.cop);
  for(let i=mine.length-1;i>=want;i--){peds.splice(peds.indexOf(mine[i]),1);mine.pop();W8.stats.trim++;}
  for(const p of mine){p.w8car=c;p.w8lost=0;}c.w8crew=mine.length;if(!mine.length){c.deployed=false;c.driver='cop';c.ai.mode='chase';}}));
function w8Reboard(c){c.w8crew=0;c.deployed=false;c.driver='cop';c.ai.mode=stars>0?'chase':'idle';c.ai.stuck=0;c.ai.rev=0;c.ai.navT=0;W8.stats.reboard++;try{sfx('door',c.x,c.y);}catch(e){}}
hookWrap('updatePed','v6p.updatePed.2',(o=>function(p,dt){
  if(!p.cop||!p.w8car||p.dead)return o(p,dt);
  const c=p.w8car,ok=cars.includes(c)&&!c.wreck&&!c.driver;
  if(!ok){p.w8car=null;p.w8back=false;return o(p,dt);}
  const P=plChaseTarget(p),tg=plBody(P),d=Math.hypot(tg.x-p.x,tg.y-p.y),see=d<W8.lostD&&los(p.x,p.y,tg.x,tg.y)&&((P&&(P.lvl|0))===(p.lvl|0));
  p.w8lost=see?Math.max(0,p.w8lost-dt*2):p.w8lost+dt;
  if(!p.w8back&&(stars===0||p.w8lost>W8.lostT||d>W8.lostD*1.6)){p.w8back=true;W8.stats.back++;}
  else if(p.w8back&&stars>0&&see&&d<200){p.w8back=false;p.w8lost=0;p.w8bt=0;}
  if(!p.w8back)return o(p,dt);
  const s0=stars;stars=0;try{o(p,dt);}finally{stars=s0;}
  const dx=c.x-p.x,dy=c.y-p.y,dd=Math.hypot(dx,dy)||1;p.a=Math.atan2(dy,dx);p.bust=0;
  if(carDist(c,p.x,p.y)<9||dd<c.L/2+6){p.w8gone=true;p.dead=true;p.deadT=99;p.hp=0;p.state='dead';p.noBody=true;c.w8crew=Math.max(0,(c.w8crew|0)-1);if(c.w8crew<=0)w8Reboard(c);return;}
  p.w8bt=(p.w8bt||0)+dt;const far=p.w8bt>25||(p.w8bt>10&&outOfSightAll(p.x,p.y,20)&&outOfSightAll(c.x,c.y,20));// stuck somewhere off screen: count them as back in
  if(far||walkTo(p,c.x,c.y,stars>=3?100:90,dt,c.L/2+6)){p.w8gone=true;p.dead=true;p.deadT=99;p.hp=0;p.state='dead';p.noBody=true;c.w8crew=Math.max(0,(c.w8crew|0)-1);if(c.w8crew<=0)w8Reboard(c);}p.moving=true;}));
// officers who got back in are removed from the street (no body)
hookWrap('manage','v6p.manage.1',(o=>function(){peds=peds.filter(p=>!p.w8gone);for(const c of cars)if(c.w8hold&&gtime>c.w8hold){c.w8hold=0;if(c.driver==='cop'&&(c.w8crew|0)===0)c.deployed=false;}const k=stars;if(!(k>=1))return o();
  let dep=0;for(const c of cars)if(c.deployed&&!c.wreck&&(c.w8crew|0)>0&&c.type==='police')dep++;
  const v=MAXCOPS[k];MAXCOPS[k]=Math.max(0,v-dep);try{o();}finally{MAXCOPS[k]=v;}
  // any other route into a chase (dispatch, patrol) still respects the per-star unit cap: the farthest extra cars peel off
  let extra=w8Units()-(MAXCOPS[k]||0);if(extra>0){const tg=player.inCar||player;const ch=cars.filter(c=>c.type==='police'&&c.driver==='cop'&&!c.wreck&&c.ai&&c.ai.mode==='chase'&&c!==player.inCar).sort((a,b)=>Math.hypot(b.x-tg.x,b.y-tg.y)-Math.hypot(a.x-tg.x,a.y-tg.y));
    for(const c of ch){if(extra<=0)break;c.ai.mode='traffic';c.ai.w8peel=gtime;extra--;W8.stats.peel=(W8.stats.peel|0)+1;}}}));
__game.sev8={SEV8,SEVS,W8,w8Foot,w8Units,sevGun,sevShot,sevKill,sevMelee};
// ---------------- sneak never sticks: any scene change drops it (the STAND button also stays up whenever sneak is on, indoors too)
const SNK={stats:{cleared:0,last:''}};
function stClearSneak(why){if(!ST.crouch)return;ST.crouch=false;SNK.stats.cleared++;SNK.stats.last=why;}
enterInterior=hookify('enterInterior',enterInterior);
hookWrap('enterInterior','v6p.enterInterior',(o=>function(){stClearSneak('enterInterior');return o.apply(this,arguments);}));
exitInterior=hookify('exitInterior',exitInterior);
hookWrap('exitInterior','v6p.exitInterior',(o=>function(){stClearSneak('exitInterior');return o.apply(this,arguments);}));
hookWrap('wasted','v6p.wasted',(o=>function(){stClearSneak('wasted');return o.apply(this,arguments);}));
hookWrap('busted','v6p.busted',(o=>function(){stClearSneak('busted');return o.apply(this,arguments);}));
hookWrap('loadGame','v6p.loadGame',(o=>function(){stClearSneak('loadGame');return o.apply(this,arguments);}));
startFade=hookify('startFade',startFade);
hookWrap('startFade','v6p.startFade',(o=>function(){stClearSneak('startFade');return o.apply(this,arguments);}));
hookWrap('tryEnter','v6p.tryEnter.2',(o=>function(){const r=o.apply(this,arguments);if(player.inCar)stClearSneak('car');return r;}));
// ---------------- v6q: every star gets a responding unit.  A 911 call used to give a star that burned off (5 s unseen, 32 heat/s)
// long before any car was allowed to spawn (dispatch gate ETA 16-30 s, busy units zeroing the 1-star cap, stale foot-crews holding the only slot).
const W9={susDecay:.25,delay:[4,8],spawnR:[480,800],patrolR:900,arriveR:260,searchT:10,maxEnroute:28,
  st:{phase:'none',t:0,unit:null,due:0,ep:0},stats:{dispatch:0,patrol:0,spawn:0,arrive:0,arriveT:[],hold:0,staleCrew:0,fail:0}};
function w9Crew(){// crews that were culled or died no longer hold a unit slot; an abandoned car drives on
  for(const c of cars){if(!c.deployed||c.wreck||c.driver)continue;const n=peds.filter(p=>p.w8car===c&&!p.dead&&!p.w8gone).length;
    if(n!==(c.w8crew|0)){W9.stats.staleCrew++;c.w8crew=n;}if(n===0&&c.type==='police'&&c.ai)w8Reboard(c);}}
function w9Responding(){const mp=players.length>1;for(const c of cars)if(c.type==='police'&&c.driver==='cop'&&!c.wreck&&c.ai&&c.ai.mode==='chase'&&(!mp||plChaseTarget(c)===player))return c;
  for(const p of peds)if(p.cop&&!p.dead&&!p.off&&!p.w8back&&!p.w8gone&&p.w8car&&(!mp||plChaseTarget(p)===player))return p.w8car;return null;}
function w9Dispatch(){const tg=plBody(nearestPlayer(focus.x,focus.y));let c=null,best=W9.patrolR;
  for(const k of cars){if(k.type!=='police'||k.driver!=='cop'||k.wreck||k.deployed||!k.ai||k.ai.mode==='chase'||k.ai.job)continue;const d=Math.hypot(k.x-tg.x,k.y-tg.y);if(d<best){best=d;c=k;}}
  if(c){c.ai.mode='chase';c.ai.stuck=0;c.ai.rev=0;c.ai.navT=0;W9.stats.patrol++;}
  else{const n0=cars.length;for(let i=0;i<6&&cars.length===n0;i++)spawnChase(W9.spawnR[0],W9.spawnR[1]);if(cars.length>n0){c=cars[cars.length-1];W9.stats.spawn++;}}
  if(!c){W9.stats.fail++;return null;}c.siren=true;c.w9resp=true;W9.stats.dispatch++;try{if(typeof AL!=='undefined')AL.gate=null;}catch(e){}return c;}
function w9Spotted(tg){for(const c of cars)if(c.driver==='cop'&&!c.wreck&&c.ai&&c.ai.mode==='chase'&&Math.hypot(c.x-tg.x,c.y-tg.y)<360&&los(c.x,c.y,tg.x,tg.y))return true;
  for(const p of peds)if(p.cop&&!p.dead&&!p.off&&Math.hypot(p.x-tg.x,p.y-tg.y)<300&&los(p.x,p.y,tg.x,tg.y))return true;return false;}
function w9Tick(dt,h0){if(state!=='play')return;const S=W9.st,tg=plBody(nearestPlayer(focus.x,focus.y));
  // below one star it's only suspicion: it fades slowly, so a string of small crimes adds up (3 quick witnessed muggings = 1 star)
  if(stars<1&&heat>0&&heat<h0&&h0-heat<4){heat=Math.max(0,h0-W9.susDecay*dt);}
  if(stars<1||!player.active){if(S.phase!=='none'){S.phase='none';S.unit=null;}return;}
  if(interior)return;
  const resp=w9Responding();
  if(S.phase==='none'){S.phase='due';S.t=0;S.due=rr(W9.delay[0],W9.delay[1]);S.ep++;S.seen=false;S.tAll=0;S.re=0;}
  if(!S.seen&&w9Spotted(tg))S.seen=true;// once a cop has had eyes on you it's a normal chase: lose them and the stars burn as usual
  if(S.phase==='due'){S.t+=dt;if(resp){S.unit=resp;S.phase='enroute';S.t=0;}else if(S.t>=S.due){const c=w9Dispatch();if(c){S.unit=c;S.phase='enroute';S.t=0;}else S.due=S.t+.5;}}
  else if(S.phase==='enroute'){S.t+=dt;const u=S.unit,ok=u&&cars.includes(u)&&!u.wreck;
    if(!ok){S.phase='due';S.t=0;S.due=1;}
    else{if(u.driver==='cop'&&u.ai&&u.ai.mode!=='chase'&&!u.deployed)u.ai.mode='chase';const d=Math.hypot(u.x-tg.x,u.y-tg.y);
      if(d<W9.arriveR||u.deployed){S.phase='search';W9.stats.arrive++;W9.stats.arriveT.push(+(S.tAll=(S.tAll||0)+S.t).toFixed(1));S.t=0;}
      else if(S.t>9&&d>W9.arriveR*2&&(S.re|0)<2&&outOfSightAll(u.x,u.y,40)&&u.w9resp){S.re=(S.re|0)+1;S.tAll=(S.tAll||0)+S.t;S.t=0;W9.stats.redispatch=(W9.stats.redispatch|0)+1;cars.splice(cars.indexOf(u),1);const sr=W9.spawnR;W9.spawnR=[420,600];let c;try{c=w9Dispatch();}finally{W9.spawnR=sr;}S.unit=c;if(!c){S.phase='due';S.due=S.t+.5;}}
      else if((S.tAll||0)+S.t>W9.maxEnroute){S.phase='search';S.t=0;}}}
  else if(S.phase==='search'){S.t+=dt;if(S.t>W9.searchT)S.phase='burn';}
  else if(S.phase==='burn'){if(!resp&&!peds.some(p=>p.cop&&!p.dead&&p.w8car)){S.phase='due';S.t=0;S.due=rr(4,8);}}// nobody left on it: send another
  // the star holds while the call is being answered and the area searched; after that it burns down as usual
  if(!S.seen&&stars<=2&&(S.phase==='due'||S.phase==='enroute'||S.phase==='search')&&heat>0&&heat<h0&&h0-heat<4){heat=h0;stars=Math.max(stars,calcStars());W9.stats.hold++;}}
// at 1 star the dispatcher sends the one unit (no instant spawn next to you before the call is even routed)
hookWrap('manage','v6p.manage.2',(o=>function(){if(stars===1&&W9.st.phase==='due'){const v=MAXCOPS[1];MAXCOPS[1]=0;try{return o();}finally{MAXCOPS[1]=v;}}return o();}));
hookWrap('update','v6p.w9',(o=>function(dt){const h0=heat;try{if(state==='play')w9Crew();}catch(e){}o(dt);try{w9Tick(dt,h0);}catch(e){console.error(e);}}));
__game.w9=W9;
