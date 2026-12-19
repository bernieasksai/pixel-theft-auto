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
// Streaming, garage levels and actor windows temporarily replace the world
// arrays. Sweep after they have merged, at the existing six-tick interval.
// The lookup table never owns an entity's lifetime.
let EID_BT=0;
function eidRetainPlayer(live,p){
  if(p.inCar)live.add(p.inCar);
  const room=plInsideOf(p);
  if(room&&room.npcs)for(const npc of room.npcs)live.add(npc);
}
function eidPruneWorld(){
  EID_BT=(EID_BT+1)%6;
  if(EID_BT)return pruneKnown();
  const live=new Set(players);
  for(const p of players)if(p)eidRetainPlayer(live,p);
  if(NETH.left.size){
    netLeftPrune();
    for(const entry of NETH.left.values())eidRetainPlayer(live,entry.q);
  }
  for(const c of cars){
    live.add(c);
    // A suspect can leave the cruiser and rejoin the pedestrian list.
    if(c.perp)live.add(c.perp.ped);
  }
  for(const group of [peds,pickups,bullets,explosions])for(const e of group)live.add(e);
  for(const [id,e] of EID.map){
    if(e.eid===id&&live.has(e))continue;
    EID.map.delete(id);
    if(e.eid!==id)continue;
    if(eidIsBullet(e)){
      EID_BUL.delete(e);
      EID.stats.bulFreed=(EID.stats.bulFreed|0)+1;
    }
    pk9ReleaseActor(e);
  }
}
function pruneKnown(){if(!EID_BUL.size)return;const live=new Set(bullets);for(const b of EID_BUL)if(!live.has(b)){if(EID.map.get(b.eid)===b)EID.map.delete(b.eid);EID_BUL.delete(b);EID.stats.bulFreed=(EID.stats.bulFreed|0)+1;}}
hookWrap('update','v9id.bulPrune',(o=>function(){const r=o.apply(this,arguments);eidPruneWorld();return r;}));
hookWrap('startGame','v9id.bulReset',(o=>function(){EID_BUL.clear();return o.apply(this,arguments);}));
