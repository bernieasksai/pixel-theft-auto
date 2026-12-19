// entities that belong to (or are chasing) another player run in that player's window
function mpOwnerOfCar(c){for(const q of players)if(q&&q!==player&&q.inCar===c)return q;
  if(c.driver==='cop'){const t=mpChaseTarget(c);if(t&&t!==player)return t;}return null;}
hookWrap('updateCar','v9mp.updateCar',(o=>function(c,dt){if(!MP.on||!mpBase()||players.length<2)return o.apply(this,arguments);
  const q=mpOwnerOfCar(c);if(!q)return o.apply(this,arguments);const a=arguments;return mpRun(q,()=>o.apply(this,a),q.inCar===c);}));
function mpPedTarget(p){if(p.cop)return mpChaseTarget(p);
  if(!(p.hostile||p.state==='flee')){if(p.mpTgt)p.mpTgt=0;return null;}
  let q=p.mpTgt?mpByEid(p.mpTgt):null;if(!q||!plAlive(q))q=nearestPlayer(p.x,p.y);return q;}
hookWrap('updatePed','v9mp.updatePed',(o=>function(p,dt){if(!MP.on||!mpBase()||players.length<2)return o.apply(this,arguments);
  const q=mpPedTarget(p);if(!q||q===player)return o.apply(this,arguments);const a=arguments;return mpRun(q,()=>o.apply(this,a));}));
// bullets: stamp the shooter's eid; run a player's bullets in its window; let enemy bullets hit other players
hookWrap('fire','v9mp.fire',(o=>function(x,y,a,wi,owner){const n=bullets.length,r=o.apply(this,arguments);
  if(MP.on&&owner==='player')for(let i=n;i<bullets.length;i++)if(!bullets[i].oe)bullets[i].oe=player.eid;return r;}));
function mpBulletHits(bl,q,dt){if(!q||!q.active||q.inCar||(q.lvl|0)!==(bl.lvl|0))return false;if(q.mpG&&q.mpG.state!=='play')return false;
  return segCircle(bl.x,bl.y,bl.x+bl.vx*dt,bl.y+bl.vy*dt,q.x,q.y,5)&&tileW(bl.x+bl.vx*dt,bl.y+bl.vy*dt)!==BLD;}
hookWrap('stepBullet','v9mp.stepBullet',(o=>function(i,dt){if(!MP.on||!mpBase()||players.length<2)return o.apply(this,arguments);
  const hw=!!MP.act;// screen-only host: the whole world steps inside one remote's window, so hits on other players are applied after it (mpHeadHits)
  const bl=bullets[i];if(!bl)return;const own=bl.owner==='player'?(mpByEid(bl.oe)||player):null;
  for(const q of players){if(q===own)continue;if(q===player&&!own)continue;// enemy bullets vs the local player: core code does it
    if(own&&!MP.ff)continue;if(!mpBulletHits(bl,q,dt))continue;
    const dmg=bl.dmg;bullets.splice(i,1);if(hw){(MP.headHits||(MP.headHits=[])).push([q.eid,dmg]);return;}mpRun(q,()=>{hurtPlayer(dmg);player.hurtT=.25;sfx('hurt');for(let k=0;k<3;k++)addP(player.x,player.y,rr(-30,30),rr(-30,30),.3,2,'#b01010');});return;}
  const a=arguments;if(own&&own!==player){const oe=own.eid;return mpRun(own,()=>mpTagNear(bl.x,bl.y,oe,()=>o.apply(this,a)));}return o.apply(this,a);}));
// Reject impossible pairs before copying a driver's state. Read current positions on
// every pair because an earlier impact can push a car into the next one.
hookWrap('carCar','v9mp.carCar',(o=>function(a,c){
  const dx=c.x-a.x,dy=c.y-a.y,limit=(a.L+c.L)/2;
  if(dx*dx+dy*dy>limit*limit||(a.lvl|0)!==(c.lvl|0)||a._fly||c._fly)return;
  if(!!a.boat!==!!c.boat||a.sink>2||c.sink>2||a.rest&&c.rest||a.tow===c||c.tow===a)return;
  if(MP.on&&players.length>1&&mpBase()){
    // Keep the original driver priority. The towing test inside the chain needs
    // player.inCar from this window, so it must run after choosing the driver.
    for(const q of players)if(q&&q!==player&&(q.inCar===a||q.inCar===c))
      return mpRun(q,()=>o(a,c));
  }
  return o(a,c);
}));
// explosions: whoever last damaged the car (c.byEid) gets the kills, money and heat
// a stable player id: eids are re-issued when a guest closes and rejoins (same actor object, new eid), so a stored shooter is kept by uid
function mpUidOf(q){if(q&&!q.mpUid)q.mpUid=MP.uidN=(MP.uidN|0)+1;return q?q.mpUid:0;}
function mpByUid(u){if(!u)return null;for(const q of players)if(q&&q.mpUid===u)return q;return null;}
// is actor x in the blast's room and on its level? (a shop interior or the other garage deck can have overlapping coordinates)
function mpInBlast(x,c){return !plInsideOf(x)&&(x.lvl|0)===(c.lvl|0);}
hookWrap('damageCar','v9mp.damageCar',(o=>function(c,amt,by){if(MP.on&&by&&c&&!c.wreck&&c.hp>0){c.byEid=player.eid;c.byUid=mpUidOf(player);}   // the blow that kills the car keeps the credit (later crash damage while it burns must not steal it)
  return o.apply(this,arguments);}));
// explosions. ONE rule set, every host config and window:
//  * the blast's WORLD effects (reward, chained damage to other cars, NPC kills, XP) run in the window of the ATTACKER (c.byEid), nested on top of whatever
//    window is current (owner / base / screen-only window), so a whole chain stays credited to whoever started it (single player: byPlayer -> cash + heat);
//  * the occupants' death/ejection and the splash on other players are separate effects queued for each actor's OWN window (mpFlushFx);
//  * splash on players: a player-caused blast only hurts the attacker (as in single player) and everyone else only with friendly fire on; any other blast hurts everyone.
hookWrap('explode','v9mp.explode',(o=>function(c){if(!MP.on||!c||c.wreck)return o.apply(this,arguments);
  // only one player left: still run the multiplayer logic when the car carries a stored shooter (they may have left during the fuse), so a departed shooter is not credited to whoever remains
  if(players.length<2&&!(c.byPlayer&&c.byUid))return o.apply(this,arguments);
  // attacker = the stable uid of the last player who damaged the car. If that player is gone (left and not back), the blast is a NON-player blast: nobody is credited, everyone near is hurt.
  const att=c.byPlayer&&c.byUid?mpByUid(c.byUid):null,lost=!!(c.byPlayer&&c.byUid&&!att),pl=!!c.byPlayer&&!lost,fx=MP.fx||(MP.fx=[]),A=arguments,self=this;
  const R=att||player;   // core explode() splashes exactly this actor (the window it runs in); everybody else is queued - never both
  for(const x of players)if(x&&x.inCar===c)fx.push({e:x.eid,t:'kill',car:c});
  if(!pl||MP.ff)for(const x of players){if(!x||x===R||!x.active||x.inCar||!mpInBlast(x,c))continue;const d=Math.hypot(x.x-c.x,x.y-c.y);if(d<85)fx.push({e:x.eid,t:'hurt',amt:(1-d/85)*95});}
  const run=()=>{const had=player.active,off=!!interior||(player.lvl|0)!==(c.lvl|0),bp=c.byPlayer;if(off)player.active=false;if(lost)c.byPlayer=false;   // core's own splash: same room/level test
    try{return o.apply(self,A);}finally{if(off)player.active=had;if(lost)c.byPlayer=bp;}};
  if(att&&att!==player&&att.eid!==player.eid){MP.nestOk=true;return mpRun(att,run);}
  return run();}));
function mpFlushFx(){const L=MP.fx;if(!L||!L.length)return;MP.fx=[];
  for(const f of L){const q=mpByEid(f.e);if(!q){MP.stats.fxMissing=(MP.stats.fxMissing|0)+1;continue;}MP.stats['fx_'+f.t]=(MP.stats['fx_'+f.t]|0)+1;
    mpRun(q,()=>{if(f.t==='reward'){addHeat(f.cop?120:40);addMoney(f.cop?250:100);msg(f.cop?'COP CAR TOASTED! +$250':'+$100','#7f7');}
      else if(f.t==='kill'){if(player.inCar===f.car){player.inCar=null;f.car.driver=null;player.hp=0;wasted();}}
      else if(f.t==='hurt'){if(player.active&&!player.inCar){hurtPlayer(f.amt);player.hurtT=.4;}}});}}
hookWrap('exitCar','v9mp.exitCar',(o=>function(){const c=player.inCar;const r=o.apply(this,arguments);if(MP.on&&c){c.lastEid=player.eid;if(!player.inCar&&mpSeatTaken(c))c.driver='player';}return r;}));
// dispatcher: a unit sent for a player chases that player
hookWrap('w9Dispatch','v9mp.w9Dispatch',(o=>function(){const c=o.apply(this,arguments);if(MP.on&&c&&c.ai&&players.length>1)c.ai.tgtEid=player.eid;return c;}));
// another player's window never fades, opens menus or the phone on the local screen
hookWrap('startFade','v9mp.startFade',(o=>function(text,mid){if(MP.act){if(mid)mid();return;}return o.apply(this,arguments);}));
hookWrap('openMenu','v9mp.openMenu',(o=>function(){if(MP.act){msg('MENUS ARE P1-ONLY FOR NOW','#fa0',1.6);return;}return o.apply(this,arguments);}));
hookWrap('openPhone','v9mp.openPhone',(o=>function(){if(MP.act)return;return o.apply(this,arguments);}));
// cop totals: MAXCOPS of the highest wanted level among players (split by mpChaseTarget, never added)
hookWrap('manage','v9mp.manage',(o=>function(){if(!MP.on||MP.act||players.length<2)return o.apply(this,arguments);
  let mx=stars;for(const q of mpOthers())if(plAlive(q))mx=Math.max(mx,plStars(q));if(mx<=stars)return o.apply(this,arguments);
  const s0=stars,h0=heat;stars=mx;heat=Math.max(heat,STAR[mx]);try{return o.apply(this,arguments);}finally{stars=s0;heat=h0;}}));
