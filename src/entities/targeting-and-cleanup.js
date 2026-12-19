// a traffic cop who sights any wanted player switches to chase (covers remote players; local already did this)
if(typeof updateCar==='function')hookWrap('updateCar','v9id.updateCar',(o=>function(c,dt){const r=o.apply(this,arguments);
  if(c&&c.driver==='cop'&&c.ai&&c.ai.mode==='traffic'&&stars>0){const P=nearestPlayer(c.x,c.y);if(plAlive(P)){const tg=plBody(P);
    if(Math.hypot(tg.x-c.x,tg.y-c.y)<380&&los(c.x,c.y,tg.x,tg.y)){c.ai.mode='chase';c.ai.tgtEid=P.eid;c.ai.stuck=0;c.ai.rev=0;c.ai.navT=0;}}}
  return r;}));

window.__game=window.__game||{};
window.__game.pl={players:()=>players,local:()=>localPlayer,addDummy:plAddDummy,removeDummy:plRemoveDummy,
  nearest:nearestPlayer,body:plBody,near:nearAnyPlayer,outOfSight:outOfSightAll,dist:plDist,chase:plChaseTarget,
  eid:{alloc:eidAlloc,get:eidGet,next:()=>EID.next,stamp:eidStampAll,reset:eidReset,stats:EID.stats,map:EID.map}};
window.PTA=window.PTA||{};PTA.players={list:()=>players,local:()=>localPlayer,nearest:nearestPlayer,near:nearAnyPlayer,outOfSight:outOfSightAll,eid:eidGet};

// expired projectiles leave the registry (bullets are removed by splice in many places): drop any registered bullet no longer in bullets[]
const EID_BUL=new Set();
if(typeof fire==='function')hookWrap('fire','v9id.fireReg',(o=>function(){const n=bullets.length;const r=o.apply(this,arguments);for(let i=n;i<bullets.length;i++)if(bullets[i]&&bullets[i].eid)EID_BUL.add(bullets[i]);return r;}));
function eidIsBullet(e){return !!e&&typeof e==='object'&&e.vx!==undefined&&e.dmg!==undefined&&e.life!==undefined&&e.owner!==undefined&&e.hp===undefined;}
// every registered projectile that is no longer in bullets[] (player AND cop/thug rounds, incl. ones stamped by snapshots) is freed; swept every 6 ticks
let EID_BT=0;
function eidPruneBullets(){EID_BT=(EID_BT+1)%6;if(EID_BT&&!EID_BUL.size)return;if(EID_BT)return pruneKnown();const live=new Set(bullets);let n=0;for(const [id,e] of EID.map)if(eidIsBullet(e)&&!live.has(e)){EID.map.delete(id);EID_BUL.delete(e);n++;}if(n)EID.stats.bulFreed=(EID.stats.bulFreed|0)+n;}
function pruneKnown(){if(!EID_BUL.size)return;const live=new Set(bullets);for(const b of EID_BUL)if(!live.has(b)){if(EID.map.get(b.eid)===b)EID.map.delete(b.eid);EID_BUL.delete(b);EID.stats.bulFreed=(EID.stats.bulFreed|0)+1;}}
hookWrap('update','v9id.bulPrune',(o=>function(){const r=o.apply(this,arguments);eidPruneBullets();return r;}));
hookWrap('startGame','v9id.bulReset',(o=>function(){EID_BUL.clear();return o.apply(this,arguments);}));
