// ======================================================================
//  v9id (CN-19 / p0e stages 11-12): entity IDs, a players list, and
//  'near any player' / 'out of sight of all players' helpers.
//  IDs come from a monotonic allocator (no Math.random, no R()), so a
//  seeded game still plays the same.  In single-player the local player's
//  real camera frustum is used, so spawn / despawn / AI sight matches the
//  old inView checks exactly.  Other players get a same-size virtual view
//  centred on them.  HUD and the camera stay on localPlayer.
// ======================================================================
const EID={next:1,map:new Map(),remote:false,stats:{alloc:0,stamp:0}};
// Guests receive the host ID at creation. Local scenery in a guest's interior
// must never claim an ID the host could later use in an outdoor snapshot.
function eidAlloc(e,hostId){
  if(!e)return 0;
  if(hostId&&hostId!==e.eid){eidDrop(e);e.eid=hostId;}
  if(e.eid){EID.map.set(e.eid,e);if(e.eid>=EID.next)EID.next=e.eid+1;return e.eid;}
  if(EID.remote)return 0;
  const id=EID.next++;e.eid=id;EID.map.set(id,e);EID.stats.alloc++;return id;}
function eidGet(id){return id?EID.map.get(id)||null:null;}
function eidDrop(e){if(e&&e.eid&&EID.map.get(e.eid)===e)EID.map.delete(e.eid);}
function eidReset(remote=false){EID.next=1;EID.map.clear();EID.remote=remote;}
function eidStampAll(){if(typeof player!=='undefined')eidAlloc(player);
  if(typeof players!=='undefined')for(const p of players)eidAlloc(p);
  for(const a of[typeof cars!=='undefined'?cars:null,typeof peds!=='undefined'?peds:null,typeof pickups!=='undefined'?pickups:null,typeof bullets!=='undefined'?bullets:null,typeof explosions!=='undefined'?explosions:null])
    if(a)for(const e of a)eidAlloc(e);EID.stats.stamp++;}

let players=typeof player!=='undefined'?[player]:[];
let localPlayer=typeof player!=='undefined'?player:null;
if(localPlayer){localPlayer.local=true;eidAlloc(localPlayer);}

function plBody(p){return(p&&p.inCar)||p;}
function plAlive(p){return !!(p&&p.active!==false&&!p.dead)&&!(players.length>1&&typeof plInsideOf==='function'&&plInsideOf(p));}// MP: a player inside an interior isn't in the outdoor world
function forPlayers(fn){for(const p of players)if(plAlive(p))fn(p);}
function nearestPlayer(x,y){let b=localPlayer,bd=1e15;for(const p of players){if(!plAlive(p))continue;const t=plBody(p),d=Math.hypot(t.x-x,t.y-y);if(d<bd){bd=d;b=p;}}return b||player;}// a host with no player of its own still returns an object
function plChaseTarget(c){if(players.length>1&&typeof mpChaseTarget==='function')return mpChaseTarget(c);const ai=c&&c.ai;let p=ai&&ai.tgtEid?eidGet(ai.tgtEid):null;
  if(!plAlive(p))p=nearestPlayer(c?c.x:(typeof focus!=='undefined'?focus.x:0),c?c.y:(typeof focus!=='undefined'?focus.y:0));
  if(ai&&p)ai.tgtEid=p.eid;return p;}
function eidSetRef(o,key,ent){if(!ent){o[key]=null;o[key+'Eid']=0;return null;}
  if(typeof ent==='number'){o[key+'Eid']=ent;o[key]=eidGet(ent);return o[key];}
  eidAlloc(ent);o[key]=ent;o[key+'Eid']=ent.eid;return ent;}
function eidResolve(o,key){const e=o[key];if(e&&e.eid&&EID.map.get(e.eid)===e)return e;
  if(o[key+'Eid']){const f=eidGet(o[key+'Eid']);if(f)o[key]=f;return f||null;}return e||null;}

// local player: the real camera (vx* from render). everyone else: same-size box on their body.
function plInView(p,x,y,m){if(!plAlive(p))return false;m=m||0;if(p===localPlayer||p===player)return inView(x,y,m);
  const t=plBody(p),hw=LW/2/S,hh=LH/2/S;return x>t.x-hw-m&&x<t.x+hw+m&&y>t.y-hh-m&&y<t.y+hh+m;}
function nearAnyPlayer(x,y,m){m=m||0;if(inView(x,y,m))return true;if(players.length<=1)return false;
  for(const p of players)if(p!==localPlayer&&p!==player&&plInView(p,x,y,m))return true;return false;}
function outOfSightAll(x,y,m){return !nearAnyPlayer(x,y,m);}
// distance used like hypot(., focus) in single-player (identical); min distance to any other player's body too
function plDist(x,y){let d=Math.hypot(x-focus.x,y-focus.y);if(players.length<=1)return d;
  for(const p of players){if(p===localPlayer||p===player||!plAlive(p))continue;const t=plBody(p);d=Math.min(d,Math.hypot(t.x-x,t.y-y));}return d;}

function plInit(fresh){if(fresh||!players.length){players.length=0;players.push(player);localPlayer=player;player.local=true;}
  eidAlloc(player);eidStampAll();}

makeCar=hookify('makeCar',makeCar);
hookWrap('makeCar','v9id.makeCar',(o=>function(type,x,y,a,hostId){const c=o(type,x,y,a);eidAlloc(c,hostId);return c;}));
makePed=hookify('makePed',makePed);
hookWrap('makePed','v9id.makePed',(o=>function(x,y,cop,hostId){const p=o(x,y,cop);eidAlloc(p,hostId);return p;}));
if(typeof makeBoat==='function')makeBoat=hookify('makeBoat',makeBoat);
if(typeof makeBoat==='function')hookWrap('makeBoat','v9id.makeBoat',(o=>function(){const c=o.apply(this,arguments);eidAlloc(c);return c;}));
if(typeof fire==='function')hookWrap('fire','v9id.fire',(o=>function(){const n=bullets.length;const r=o.apply(this,arguments);for(let i=n;i<bullets.length;i++)eidAlloc(bullets[i]);return r;}));
if(typeof spawnPickup==='function')spawnPickup=hookify('spawnPickup',spawnPickup);
if(typeof spawnPickup==='function')hookWrap('spawnPickup','v9id.spawnPickup',(o=>function(){const n=pickups.length;const r=o.apply(this,arguments);for(let i=n;i<pickups.length;i++)eidAlloc(pickups[i]);return r;}));

hookWrap('startGame','v9id.startGame',(o=>function(fresh){if(fresh!==false){eidReset();if(typeof player!=='undefined')player.eid=0;if(typeof players!=='undefined')for(const q of players)if(q)q.eid=0;eidAlloc(player);}const r=o.apply(this,arguments);try{plInit(fresh!==false);}catch(e){EID.err=String(e);}return r;}));
