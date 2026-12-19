// keep entities that the original manage() dropped only because they sat near a remote player
hookWrap('manage','v9id.manage',(o=>function(){if(players.length<=1)return o.apply(this,arguments);
  const vr=Math.hypot(LW,LH)/2/S,r0=vr+30,r1=r0+300,dr=r1+260,keepC=new Set(),keepP=new Set(),keepK=new Set();
  for(const p of players){if(p===localPlayer||p===player||!plAlive(p))continue;const t=plBody(p);
    for(const c of cars)if(c===p.inCar||Math.hypot(c.x-t.x,c.y-t.y)<dr+240)keepC.add(c);
    for(const q of peds)if(Math.hypot(q.x-t.x,q.y-t.y)<dr+40)keepP.add(q);
    for(const k of pickups)if(Math.hypot(k.x-t.x,k.y-t.y)<dr+500)keepK.add(k);}
  const oldC=cars.slice(),oldP=peds.slice(),oldK=pickups.slice();
  const r=o.apply(this,arguments);
  for(const c of oldC)if(keepC.has(c)&&!cars.includes(c))cars.push(c);
  for(const q of oldP)if(keepP.has(q)&&!peds.includes(q))peds.push(q);
  for(const k of oldK)if(keepK.has(k)&&!pickups.includes(k))pickups.push(k);
  try{plTopUp();}catch(e){EID.err=String(e);}return r;}));

function plTopUp(){if(players.length<=1)return;const fx=focus.x,fy=focus.y,vr=Math.hypot(LW,LH)/2/S,r0=vr+30;
  for(const p of players){if(p===localPlayer||p===player||!plAlive(p))continue;const t=plBody(p);
    let np=0,nc=0,npark=0;for(const q of peds)if(!q.dead&&!q.cop&&Math.hypot(q.x-t.x,q.y-t.y)<vr+240)np++;
    for(const c of cars){const d=Math.hypot(c.x-t.x,c.y-t.y);if(d>vr+400)continue;if(c.driver==='ai'||(c.driver==='cop'&&c.ai&&c.ai.mode==='traffic'))nc++;else if(!c.driver&&!c.wreck)npark++;}
    focus.x=t.x;focus.y=t.y;
    if(typeof pzSpawnOne==='function'){if(np<12){const n0=peds.length;try{pzSpawnOne(r0);}catch(e){if(np<8)spawnPed(r0,r0+220);}if(peds.length===n0&&np<8)spawnPed(r0,r0+220);}}
    else if(np<12)spawnPed(r0,r0+220);
    if(nc<Math.max(4,TRAFFIC/3))spawnTraffic(r0,r0+450,false);
    if(npark<Math.max(3,PARKED/4))spawnParked(r0,r0+500);}
  focus.x=fx;focus.y=fy;}

// pickup collection for non-local players (updatePlayer only runs for the human)
hookWrap('updatePlayer','v9id.updatePlayer',(o=>function(dt){const r=o.apply(this,arguments);if(players.length>1)for(const p of players){if(p===localPlayer||p===player||!plAlive(p))continue;plCollect(p);}return r;}));
function plCollect(p){const body=plBody(p);for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];if(Math.hypot(k.x-body.x,k.y-body.y)>(p.inCar?22:15))continue;
  let took=true;if(k.type==='cash')p.money=(p.money|0)+(k.val||0);else if(k.type==='health'){if(p.hp>=100)took=false;else p.hp=Math.min(100,p.hp+40);}
  else if(k.type==='smg'||k.type==='shotgun'||k.type==='pistol'){const wi=k.type==='smg'?4:k.type==='shotgun'?5:3,n=k.type==='smg'?90:k.type==='shotgun'?16:24;   // same amounts as P1 (v2b updatePlayer)
    if(p.ammo)p.ammo[wi]=(p.ammo[wi]|0)+n;if(wi!==3){p.owned=p.owned||[];p.owned[wi]=true;}}
  if(took)pickups.splice(i,1);}}

// cop bullets / explosions can hit any player (SP: same as hitting `player`)
hookWrap('updateWorld','v9id.updateWorld',(o=>function(dt){const r=o.apply(this,arguments);if(players.length>1)plHitExtra();return r;}));
function plHitExtra(){for(const p of players){if(p===localPlayer||p===player||!plAlive(p)||p.inCar)continue;
  for(let i=bullets.length-1;i>=0;i--){const bl=bullets[i];if(bl.owner==='cop'&&Math.hypot(bl.x-p.x,bl.y-p.y)<8){p.hp-=bl.dmg;p.hurtT=.25;bullets.splice(i,1);}}}}

function plAddDummy(x,y){const d={x:x,y:y,a:0,vx:0,vy:0,hp:100,inCar:null,wp:0,ammo:(player.ammo?player.ammo.slice():[Infinity,0,0]),
  owned:(player.owned?player.owned.slice():[]),money:0,lives:3,active:true,shootT:0,walk:0,hurtT:0,wantEnter:false,
  skin:player.skin,shirt:player.shirt,pants:player.pants,hair:player.hair,gun:false,cop:false,dead:false,
  dummy:true,local:false,inv:[]};eidAlloc(d);players.push(d);return d;}
function plRemoveDummy(d){const i=players.indexOf(d);if(i>0){players.splice(i,1);eidDrop(d);}return i>0;}
