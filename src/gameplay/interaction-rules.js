// ---------------- garage decks: anything the player reaches for (enter / carjack / lock-pick target / tow / key and button actions)
// only sees cars and people on the player's own deck. Prompts are already worked out per deck inside updatePlayer, but the actions
// re-searched the global lists at key-press time, so on the roof E could put you in the car parked right underneath.
let GARP_IN=false;
function garPlayer(fn){if(GARP_IN||typeof garCall!=='function'||!GAR.active)return fn();GARP_IN=true;let r;try{garCall(player,true,()=>{r=fn();});}finally{GARP_IN=false;}return r;}
hookWrap('tryEnter','v6p.tryEnter.1',(o=>function(){const a=arguments,t=this;return garPlayer(()=>o.apply(t,a));}));
stNearCar=hookify('stNearCar',stNearCar);
hookWrap('stNearCar','v6p.stNearCar',(o=>function(){return garPlayer(()=>o());}));
hookWrap('onPress','v6p.onPress',(o=>function(code){return garPlayer(()=>o(code));}));
if(typeof pressBtn==='function')pressBtn=hookify('pressBtn',pressBtn);
if(typeof pressBtn==='function')hookWrap('pressBtn','v6p.pressBtn',(o=>function(b,t){return garPlayer(()=>o(b,t));}));
hookWrap('updatePlayer','v6p.updatePlayer.1',(o=>function(dt){if(GARP_IN)return o(dt);GARP_IN=true;try{return o(dt);}finally{GARP_IN=false;}}));
// ---------------- park pond: the player can swim in it, and a car that comes down in it sinks like it would in the sea
hookWrap('updatePlayer','v6p.updatePlayer.2',(o=>function(dt){const k=PONDOK;PONDOK=!player.inCar;try{return o(dt);}finally{PONDOK=k;}}));
hookWrap('updateCar','v6p.updateCar',(o=>function(c,dt){if(!c.pond8)return o(c,dt);const k=PONDOK;PONDOK=true;try{return o(c,dt);}finally{PONDOK=k;}}));
carSink5=hookify('carSink5',carSink5);
hookWrap('carSink5','v6p.carSink5',(o=>function(c,dt){const k=Math.floor(c.y/T)*N+Math.floor(c.x/T);if(map[k]!==WATER)return o(c,dt);c.pond8=true;map[k]=SEA;try{o(c,dt);}finally{map[k]=WATER;}const f=Math.exp(-16*dt);c.vx*=f;c.vy*=f;c.av=(c.av||0)*f;/* a sinking car goes nowhere */}));
// ---------------- crime severity: one table drives heat, witness reaction and cop response
// incident heat (what a crime is worth on its own).  Stealth crimes (mug/theft/carjack/break-in/assault) go through the
// witness system: a civilian witness has to get the call through (ST_CFG.heat), a cop who sees it adds ST_CFG.copHeat at once.
const SEV8={order:['traffic','mug','theft','carjack','breakin','assault','gunfire','shootPed','killPed','shootCop','killCop'],
  traffic:{civ:0,cop:30},mug:{civ:ST_CFG.heat.mug,cop:ST_CFG.copHeat.mug},theft:{civ:ST_CFG.heat.theft,cop:ST_CFG.copHeat.theft},
  carjack:{civ:ST_CFG.heat.carjack,cop:ST_CFG.copHeat.carjack},breakin:{civ:ST_CFG.heat.breakin,cop:ST_CFG.copHeat.breakin},
  assault:{civ:ST_CFG.heat.assault,cop:ST_CFG.copHeat.assault},
  gunfire:{civ:85,cop:120,more:10,moreCop:14,cap:180},      // first shot heard by people; sustained fire keeps adding (capped at 2 stars unless a cop hears it)
  woundPed:35,killPed:105,woundCop:175,woundCopAgain:30,killCop:260,hitCop:100,hitCopAgain:30,hostileKill:45,
  panic:{assault:0,gunfire:260,shootPed:280,killPed:320,killCop:380}};
SEV8.shootPed={civ:SEV8.gunfire.civ+SEV8.woundPed,cop:SEV8.gunfire.cop+SEV8.woundPed};
SEV8.killPed2={civ:SEV8.shootPed.civ+SEV8.killPed,cop:SEV8.shootPed.cop+SEV8.killPed};
SEV8.shootCop={civ:SEV8.gunfire.cop+SEV8.woundCop,cop:SEV8.gunfire.cop+SEV8.woundCop};
SEV8.killCop2={civ:SEV8.shootCop.civ+SEV8.killCop,cop:SEV8.shootCop.cop+SEV8.killCop};
const SEVS={gunT:-99,log:[],stats:{gun:0,gunMore:0,wound:0,kill:0,woundCop:0,killCop:0,assault:0,hitCop:0}};
function sevLog(k,v){SEVS.log.push([k,Math.round(v),Math.round(gtime*10)/10]);if(SEVS.log.length>30)SEVS.log.shift();}
const sevHostile=q=>q&&(q.hostile||q.kind==='thug'||q.kind==='target'||q.gangFight);
function sevCopHears(x,y,r){if(copWitness(x,y))return true;for(const q of peds)if(q.cop&&!q.dead&&!q.off&&Math.hypot(q.x-x,q.y-y)<(r||420))return true;
  for(const c of cars)if(c.driver==='cop'&&!c.wreck&&Math.hypot(c.x-x,c.y-y)<(r||420))return true;return false;}
function sevPanic(x,y,r){if(!r)return;for(const p of peds){if(p.dead||p.cop||p.hostile||p.job||p.medic||(p.kind&&p.kind!=='ped'))continue;if(Math.hypot(p.x-x,p.y-y)<r){p.state='flee';p.fx=x;p.fy=y;p.t=Math.max(p.t||0,rr(6,9));}}}
function sevGun(witness,x,y){const cop=sevCopHears(x,y,420);let civ=false;
  if(!cop){if(!witness)return;for(const p of peds){if(p.dead||p.cop||sevHostile(p)||(p.lvl|0)!==(player.lvl|0))continue;if(Math.hypot(p.x-x,p.y-y)<260){civ=true;break;}}if(!civ)return;}
  const G=SEV8.gunfire;if(gtime-SEVS.gunT>3&&heat<(cop?G.cop:G.civ)){SEVS.stats.gun++;const v=cop?G.cop:G.civ;sevLog('gunfire',v);addHeat(v);}
  else if(cop||heat<G.cap){SEVS.stats.gunMore++;addHeat(cop?G.moreCop:G.more);}SEVS.gunT=gtime;}
function sevShot(p){if(!p||p.dead)return;
  if(p.cop){if(!p.sev8w){p.sev8w=1;SEVS.stats.woundCop++;sevLog('shootCop',SEV8.woundCop);addHeat(SEV8.woundCop);}else addHeat(SEV8.woundCopAgain);return;}
  if(sevHostile(p)||p.sev8w)return;p.sev8w=1;SEVS.stats.wound++;sevLog('shootPed',SEV8.woundPed);addHeat(SEV8.woundPed);sevPanic(p.x,p.y,SEV8.panic.shootPed);}
function sevKill(p){if(p.cop){SEVS.stats.killCop++;sevLog('killCop',SEV8.killCop);addHeat(SEV8.killCop);sevPanic(p.x,p.y,SEV8.panic.killCop);return;}
  if(sevHostile(p)){addHeat(SEV8.hostileKill);return;}
  SEVS.stats.kill++;sevLog('killPed',SEV8.killPed);addHeat(SEV8.killPed);sevPanic(p.x,p.y,SEV8.panic.killPed);}
function sevMelee(q){if(!q||q.dead&&!q.cop)return;
  if(q.cop){if(!q.sev8a){q.sev8a=1;SEVS.stats.hitCop++;sevLog('hitCop',SEV8.hitCop);addHeat(SEV8.hitCop);}else addHeat(SEV8.hitCopAgain);return;}
  if(sevHostile(q)||q.sev8a)return;q.sev8a=1;SEVS.stats.assault++;
  const f=stFind(q.x,q.y,{victim:q});sevLog('assault',f?(f.cop?ST_CFG.copHeat.assault:ST_CFG.heat.assault):0);
  if(f)stResolve('assault',q.x,q.y,ST_CFG.heat.assault,f,{victim:q});else if(!q.dead&&!(q.down>0))stCall(q,'assault',ST_CFG.heat.assault,true);}
