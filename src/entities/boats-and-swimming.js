// ======================================================================
//  v5m: MIAMI - coastline, causeways, marina, port, water, swimming,
//  boats + jet skis, police boats, new shops (video store, pharmacy,
//  fast food, restaurants, courthouse, hotel, nightclub ...)
// ======================================================================
const V5={stats:{sunk:0,bails:0,boatsSpawned:0,copBoats:0,cruisers:0,fines:0,meals:0,drown:0},log:[]};
const wakes5=[];
// ---------------------------------------------------------------- vehicles
Object.assign(CAR_TYPES,{speedboat:{L:34,W:13,max:420,acc:250,hp:110,m:1.1,name:'SPEEDBOAT'},fishing:{L:38,W:15,max:250,acc:150,hp:170,m:1.9,name:'FISHING BOAT'},
  policeboat:{L:38,W:15,max:410,acc:280,hp:210,m:1.7,name:'POLICE BOAT'},jetski:{L:18,W:8,max:390,acc:340,hp:60,m:.55,name:'JET SKI'}});
Object.assign(CAR_VALUE,{speedboat:2500,fishing:900,policeboat:2000,jetski:1200});
const BP5={speedboat:{turn:2.3,drag:.42,grip:2.1},fishing:{turn:1.5,drag:.6,grip:2.8},policeboat:{turn:2.1,drag:.42,grip:2.2},jetski:{turn:3.5,drag:.55,grip:2.5}};
const BOATCOL5={speedboat:['#f4f4f0','#e8e8e0','#ff4a6a','#30b0e0','#ffd040'],fishing:['#2a6a8a','#3a7a5a','#e0e0d8','#8a3a2a'],policeboat:['#f0f0f0'],jetski:['#ff3070','#30e0c0','#ffe030','#ff8020','#a040ff']};
function makeBoat(kind,x,y,a){const c=makeCar('sedan',x,y,a),t=CAR_TYPES[kind];
  Object.assign(c,{type:kind,L:t.L,W:t.W,max:t.max,acc:t.acc,hp:t.hp,maxHp:t.hp,m:t.m,boat:true,keep:true,alarmR:0,wakeT:0,bob:R()*TAU});
  c.color=pick(BOATCOL5[kind]);c.roof=shade(c.color,1.12);c.dark=shade(c.color,.65);c.trim=pick(['#ff4060','#2060d0','#20a0a0','#202020','#ffb020']);
  V5.stats.boatsSpawned++;return c;}
const waterAt5=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<0||ty<0||tx>=N||ty>=N)return false;const k=ty*N+tx,t=map[k];return t===SEA||(t===ROAD&&BRIDGE5[k]===1);};
const seaAt5=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<0||ty<0||tx>=N||ty>=N)return false;return map[ty*N+tx]===SEA;};
function openWater5(x,y,r){for(const [dx,dy] of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]])if(!waterAt5(x+dx,y+dy))return false;return true;}
function playerOnWater5(p=player){return p.inCar?!!p.inCar.boat&&!p.inCar.wreck:!!p.swim;}
function waterSuspect5(p){
  return plAlive(p)&&!plInsideOf(p)&&plStars(p)>=2&&playerOnWater5(p);
}
// Keep pursuit and arrest progress on one suspect. A boat must reacquire
// a real waterborne target when a suspect swims ashore or disconnects.
function boatTarget5(c){
  const cb=c.cb;
  if(!cb||cb.leave)return null;
  let target=mpByEid(cb.tgtEid);
  if(waterSuspect5(target))return target;
  target=null;
  let best=Infinity;
  for(const p of players){
    if(!waterSuspect5(p))continue;
    const b=plBody(p),d=(b.x-c.x)**2+(b.y-c.y)**2;
    if(d<best){best=d;target=p;}
  }
  cb.tgtEid=target?.eid||0;
  cb.bust=0;
  return target;
}
// boat vs tiles: like carTiles but soft on sand and no damage for gentle bumps
function boatTiles5(c){const fx=Math.cos(c.a),fy=Math.sin(c.a),o=c.L/2-c.W/2,r=c.W/2;let hit=false;
  for(const s of[o,-o,0]){const p={x:c.x+fx*s,y:c.y+fy*s};const n=resolveCircleTiles(p,r);if(!n)continue;hit=true;
    c.x=p.x-fx*s;c.y=p.y-fy*s;const l=Math.hypot(n.x,n.y)||1,nx=n.x/l,ny=n.y/l,vn=c.vx*nx+c.vy*ny;
    if(vn<0){const soft=tileW(p.x-nx*(r+3),p.y-ny*(r+3))===SAND;const e=soft?.05:.25,jx=-(1+e)*vn*nx,jy=-(1+e)*vn*ny;c.vx+=jx;c.vy+=jy;
      const f=soft?.7:.9;c.vx*=f;c.vy*=f;c.av+=((fx*s)*jy-(fy*s)*jx)/(soft?900:500);const imp=-vn;
      if(!soft&&imp>120){damageCar(c,(imp-120)*.08,c.driver==='player');sfx('crash',c.x,c.y);if(c===player.inCar)shakeA=Math.max(shakeA,Math.min(6,imp/50));}
      else if(soft&&imp>40&&c===player.inCar&&!c._beachT){c._beachT=1.5;msg('BEACHED','#fc8',1);}}}
  if(c._beachT>0)c._beachT-=1/60;return hit;}
function boatPhys5(c,dt){const B=BP5[c.type]||BP5.speedboat,fx=Math.cos(c.a),fy=Math.sin(c.a);let vf=c.vx*fx+c.vy*fy,vr=-c.vx*fy+c.vy*fx;
  const th=c.wreck?0:clamp(c.th,-1,1);
  if(th>0)vf+=c.acc*th*dt*(1-Math.max(0,vf)/c.max*.55);else if(th<0)vf+=th*c.acc*(vf>10?.9:.45)*dt;
  vf-=vf*B.drag*dt;if(!th&&Math.abs(vf)<8)vf*=Math.exp(-3*dt);vf=clamp(vf,-c.max*.3,c.max);
  const grip=c.hb?B.grip*.35:B.grip;vr*=Math.exp(-grip*dt);if(c.hb)vf*=Math.exp(-.7*dt);
  const tf=clamp(Math.abs(vf)/110,.2,1)*(vf<-2?-1:1),tr=c.st*B.turn*tf*(c.hb?1.3:1);
  c.av*=Math.exp(-4*dt);c.a+=(tr+c.av)*dt;
  c.vx=fx*vf-fy*vr;c.vy=fy*vf+fx*vr;c.vf=vf;c.vr=vr;c.x+=c.vx*dt;c.y+=c.vy*dt;c.braking=th<0&&vf>5;c.skid=false;}
function boatUpdate5(c,dt){
  if(c.wreck||!c.driver){c.th=0;c.st=0;c.hb=false;}
  else if(c.driver==='boatai')boatAI5(c,dt);else if(c.driver==='copboat')copBoatAI5(c,dt);
  boatPhys5(c,dt);WMODE=2;boatTiles5(c);WMODE=0;c.x=clamp(c.x,16,WORLD-16);c.y=clamp(c.y,16,WORLD-16);
  const fx=Math.cos(c.a),fy=Math.sin(c.a),sp=Math.hypot(c.vx,c.vy);
  if(sp>35&&!c.wreck){c.wakeT-=dt;if(c.wakeT<=0){c.wakeT=c.type==='jetski'?.045:.06;if(inView(c.x,c.y,200)){wakes5.push({x:c.x-fx*c.L*.45,y:c.y-fy*c.L*.45,a:c.a,t:0,w:c.W*.55,s:Math.min(1,sp/320)});if(wakes5.length>240)wakes5.splice(0,20);}}
    if(sp>140&&R()<ch60(.35,dt)&&inView(c.x,c.y,40))addP(c.x-fx*c.L*.5+rr(-3,3),c.y-fy*c.L*.5+rr(-3,3),-fx*40+rr(-30,30),-fy*40+rr(-30,30),rr(.2,.4),rr(1.5,3),'#e8f6ff',false);}
  if(c.fire>0){c.fire-=dt;if(R()<ch60(.7,dt))addP(c.x+rr(-6,6),c.y+rr(-5,5),rr(-10,10),rr(-10,10),rr(.3,.6),rr(3,6),pick(['#ffb030','#ff6010','#ffe060']),true,6);if(c.fire<=0)explode(c);}
  else if(!c.wreck&&c.hp<c.maxHp*.45){c.smokeT-=dt;if(c.smokeT<=0){c.smokeT=.12;addP(c.x+fx*c.L*.2,c.y+fy*c.L*.2,rr(-8,8),rr(-8,8),rr(.6,1.2),rr(3,5),'#777',true,8);}}
  if(c.wreck){c.sinkT=(c.sinkT||0)+dt;if(c===player.inCar)v5Bail(c,'THE BOAT IS GOING DOWN!');if(c.sinkT>5)c._gone=true;}
  vehicleContacts(c,sp);}
// pick a heading near `want` that stays on open water for `look` px
function waterHeading5(c,want,look){const offs=[0,.3,-.3,.6,-.6,.95,-.95,1.35,-1.35,1.8,-1.8,2.4,-2.4];
  for(const o of offs){const a=want+o;let ok=true;for(let d=18;d<=look;d+=16){const x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;if(!waterAt5(x,y)||!waterAt5(x-Math.sin(a)*c.W*.6,y+Math.cos(a)*c.W*.6)||!waterAt5(x+Math.sin(a)*c.W*.6,y-Math.cos(a)*c.W*.6)){ok=false;break;}}if(ok)return a;}
  return c.a+PI;}
// ---------------------------------------------------------------- NPC boats
const ROUTES5=[[[171.5,6],[174,30],[174,150],[171,166],[168.5,150],[168.5,100],[170.5,40]].map(p=>[p[0]*T,p[1]*T]),
  [[208,8],[214,40],[214,200],[208,210],[207,120]].map(p=>[p[0]*T,p[1]*T]),
  [[12,188],[90,184],[160,190],[200,200],[150,208],[60,206]].map(p=>[p[0]*T,p[1]*T])];
function boatAI5(c,dt){const ai=c.bai,R0=ROUTES5[ai.r],q=R0[ai.i];const dx=q[0]-c.x,dy=q[1]-c.y,d=Math.hypot(dx,dy);if(d<90)ai.i=(ai.i+1)%R0.length;
  const a=waterHeading5(c,Math.atan2(dy,dx),110),diff=angDiff(a,c.a);let th=ai.cruise;
  for(const o of cars){if(o===c||!o.boat)continue;const ox=o.x-c.x,oy=o.y-c.y,f=ox*Math.cos(c.a)+oy*Math.sin(c.a),l=Math.abs(-ox*Math.sin(c.a)+oy*Math.cos(c.a));if(f>0&&f<90&&l<22)th=Math.min(th,f<45?-.4:.15);}
  if(player.swim&&Math.hypot(player.x-c.x,player.y-c.y)<80)th=Math.min(th,0);
  c.th=Math.abs(diff)>1.4?Math.min(th,.25):th;c.st=clamp(diff*2.4,-1,1);c.hb=false;}
function copBoatAI5(c,dt){
  const cb=c.cb,target=boatTarget5(c),tg=plBody(target||nearestPlayer(c.x,c.y));
  const dx=tg.x-c.x,dy=tg.y-c.y,d=Math.hypot(dx,dy);
  if(!target)cb.leave=true;
  if(cb.leave){const a=waterHeading5(c,Math.atan2(-dy,-dx),110);c.st=clamp(angDiff(a,c.a)*2.4,-1,1);c.th=.8;c.siren=false;if(d>900&&outOfSightAll(c.x,c.y,80))c._gone=true;return;}
  c.siren=true;if(d<420&&los(c.x,c.y,tg.x,tg.y))lastSeen=0;
  const a=waterHeading5(c,Math.atan2(dy,dx),Math.min(120,d)),diff=angDiff(a,c.a);c.st=clamp(diff*2.6,-1,1);
  c.th=d>110?1:d>45?.45:(c.vf>30?-.6:0);if(Math.abs(diff)>1.7&&c.vf>160)c.th=-.6;c.hb=false;
  cb.shootT-=dt;if(d<270&&cb.shootT<=0&&los(c.x,c.y,tg.x,tg.y)&&player.active){cb.shootT=Math.max(.6,rr(1,1.6)-stars*.08);const aa=Math.atan2(dy,dx)+(R()-.5)*.2;
    bullets.push({x:c.x+Math.cos(aa)*12,y:c.y+Math.sin(aa)*12,vx:Math.cos(aa)*600,vy:Math.sin(aa)*600,life:.6,dmg:7,owner:'cop',ignore:c});sfx('shot',c.x,c.y);}
  const slow=Math.hypot(tg.vx||0,tg.vy||0)<25;
  if(!player.inCar&&player.swim&&d<30){cb.bust+=dt;if(cb.bust>1.2){V5.stats.boatBusts=(V5.stats.boatBusts||0)+1;busted();}}
  else if(player.inCar&&player.inCar.boat&&slow&&carDist(player.inCar,c.x,c.y)<c.L*.6){cb.bust+=dt;if(cb.bust>1.8){V5.stats.boatBusts=(V5.stats.boatBusts||0)+1;busted();}}
  else cb.bust=Math.max(0,cb.bust-dt);}
function spawnCopBoat5(force,target=nearestPlayer(focus.x,focus.y)){const p=plBody(target);for(let i=0;i<40;i++){const a=R()*TAU,d=force?rr(260,420):rr(480,720),x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;
    if(!openWater5(x,y,40))continue;if(!force&&nearAnyPlayer(x,y,60))continue;const c=makeBoat('policeboat',x,y,a+PI);c.driver='copboat';c.cb={shootT:2,bust:0,leave:false,tgtEid:target.eid};c.siren=true;c.keep=true;cars.push(c);V5.stats.copBoats++;return c;}return null;}
function spawnCruiser5(r){const R0=ROUTES5[r],p=focus;const opts=[];for(let i=0;i<R0.length;i++){const q=R0[i],q2=R0[(i+1)%R0.length];for(let s=0;s<1;s+=.25){const x=q[0]+(q2[0]-q[0])*s,y=q[1]+(q2[1]-q[1])*s,d=Math.hypot(x-p.x,y-p.y);
      if(d>420&&d<1300&&outOfSightAll(x,y,80)&&openWater5(x,y,30))opts.push({x,y,i:(i+1)%R0.length,a:Math.atan2(q2[1]-q[1],q2[0]-q[0])});}}
  if(!opts.length)return null;const o=pick(opts),c=makeBoat(pick(['speedboat','speedboat','fishing','jetski']),o.x,o.y,o.a);c.driver='boatai';c.bai={r,i:o.i,cruise:rr(.45,.7)};cars.push(c);V5.stats.cruisers++;return c;}
// ---------------------------------------------------------------- moorings
function berthClear5(m,ignore){
  // Allow for the longest replacement hull. A drifting or returning boat
  // can physically block a berth even if it has no mooring link.
  for(const c of cars){
    if(!c.boat||c===ignore)continue;
    if((c.x-m.x)**2+(c.y-m.y)**2<((CAR_TYPES.fishing.L+c.L)/2)**2)return false;
  }
  return true;
}
function releaseBerth5(m){
  if(m.c?.moor===m)m.c.moor=null;
  m.c=null;
}
function berthAvailable5(m){
  // An untouched display boat can be exchanged for a rental. Player boats,
  // including a rental not yet boarded, cannot be replaced.
  const c=m.c;
  if(c&&cars.includes(c)&&(c.moor!==m||c.everPlayer||c.wreck||c.driver||c.towed||
    hasPlayerDriver(c)||Math.hypot(c.x-m.x,c.y-m.y)>8))return false;
  return berthClear5(m,c);
}
function moorBoat5(m,kind){
  const c=makeBoat(kind,m.x,m.y,m.a);
  const index=cars.indexOf(m.c);
  if(index>=0)cars.splice(index,1);
  releaseBerth5(m);
  c.moor=m;
  m.c=c;
  m.spawned=true;
  cars.push(c);
  return c;
}
function v5Moor(){
  if(!V4READY)return;
  for(const m of M5.moor){
    if(m.c){
      const c=m.c;
      if(cars.includes(c)){
        const away=Math.hypot(c.x-m.x,c.y-m.y);
        if(away<(CAR_TYPES.fishing.L+c.L)/2)continue;
        if(!c.everPlayer&&!c.driver&&!hasPlayerDriver(c)){
          if(away<=200||nearAnyPlayer(c.x,c.y,80)||plDist(c.x,c.y)<=1500)continue;
          c._gone=true;
        }
      }
      releaseBerth5(m);
    }
    if(nearAnyPlayer(m.x,m.y,80)&&state==='play'&&m.spawned)continue;
    if(!berthClear5(m,null))continue;
    moorBoat5(m,m.kind==='police'?'policeboat':m.kind||pick(['speedboat','speedboat','fishing','jetski']));
  }
}
function v5Tick(dt){
  for(let i=wakes5.length-1;i>=0;i--){wakes5[i].t+=dt;if(wakes5[i].t>1.8)wakes5.splice(i,1);}
  V5.tick=(V5.tick||0)-dt;if(V5.tick>0)return;V5.tick=.5;
  v5Moor();
  // A single fleet covers all players. Match the highest wanted level
  // without multiplying the cap by player count.
  const suspects=state==='title'?[]:players.filter(waterSuspect5).sort((a,b)=>plStars(b)-plStars(a));
  const want=suspects.length?(plStars(suspects[0])>=4?2:1):0;
  const cops=cars.filter(c=>c.driver==='copboat'&&!c.wreck&&c.cb&&!c.cb.leave);
  for(let i=want;i<cops.length;i++)cops[i].cb.leave=true;
  if(cops.length<want&&(V5.copT||0)<gtime){
    const target=suspects.find(p=>!cops.some(c=>c.cb.tgtEid===p.eid))||suspects[0];
    if(spawnCopBoat5(false,target))V5.copT=gtime+4;
  }
  for(let r=0;r<ROUTES5.length;r++){const has=cars.some(c=>c.driver==='boatai'&&c.bai&&c.bai.r===r);if(has)continue;
    const near=ROUTES5[r].some(q=>Math.hypot(q[0]-focus.x,q[1]-focus.y)<1800);if(near&&R()<ch60(.25,dt))spawnCruiser5(r);}
  for(const c of cars){if(c.driver==='boatai'&&plDist(c.x,c.y)>2000&&outOfSightAll(c.x,c.y,80))c._gone=true;
    if(c.boat&&!c.moor&&!c.driver&&c.everPlayer&&plDist(c.x,c.y)>2600&&!hasPlayerDriver(c))c._gone=true;}
  if(cars.some(c=>c._gone)){for(const c of cars)if(c._gone&&c.moor&&c.moor.c===c&&!hasPlayerDriver(c))releaseBerth5(c.moor);cars=cars.filter(c=>!c._gone||hasPlayerDriver(c));}}
hookWrap('update','v5m.v5Tick',(o=>function(dt){o(dt);if(state==='play'||state==='title'||(MP.on&&state==='dead'))v5Tick(dt);}));
// ---------------------------------------------------------------- car physics hook: boats, sinking cars, water modes
function v5Bail(c,txt){if(player.inCar!==c)return;player.inCar=null;c.driver=null;c.th=c.st=0;c.hb=false;player.x=c.x;player.y=c.y;player.swim=true;
  V5.stats.bails++;msg(txt||'YOU BAILED OUT - SWIM!','#7cf',2.2);sfx('door');for(let i=0;i<10;i++)addP(c.x+rr(-10,10),c.y+rr(-10,10),rr(-40,40),rr(-40,40),rr(.3,.6),rr(2,3),'#dff',false);}
function carSink5(c,dt){const tx=Math.floor(c.x/T),ty=Math.floor(c.y/T),k=ty*N+tx;
  if(map[k]===SEA){const first=!(c.sink>0);c.sink=(c.sink||0)+dt;const f=Math.exp(-2.4*dt);c.vx*=f;c.vy*=f;c.av*=f;c.th=0;
    if(first){V5.stats.sunk++;for(let i=0;i<16;i++)addP(c.x+rr(-12,12),c.y+rr(-8,8),rr(-70,70),rr(-70,70),rr(.3,.7),rr(2,4),'#e6f6ff',false);sfx('crash',c.x,c.y);
      if(c===player.inCar)msg('YOUR CAR IS SINKING!  '+(TOUCHUI?'TAP ENTER':'PRESS E')+' TO BAIL OUT','#6cf',2.4);}
    if(R()<ch60(.4)&&inView(c.x,c.y,30))addP(c.x+rr(-c.L/3,c.L/3),c.y+rr(-5,5),0,0,rr(.4,.8),rr(1.5,3),'rgba(220,245,255,.9)',false,4);
    if(c===player.inCar&&c.sink>2.6)v5Bail(c);
    if(c.sink>4.4&&c!==player.inCar)c._gone=true;}
  else if(c.sink>0)c.sink=Math.max(0,c.sink-dt*3);}
hookWrap('updateCar','v5m.updateCar',(o=>function(c,dt){if(c.boat)return boatUpdate5(c,dt);
  if(c===player.inCar)WMODE=3;o(c,dt);WMODE=0;carSink5(c,dt);}));
hookWrap('carCar','v5m.carCar',(o=>function(a,b){if(!!a.boat!==!!b.boat)return;if(a.sink>2||b.sink>2)return;return o(a,b);}));
hookWrap('tryEnter','v5m.tryEnter',(o=>function(){const p=player;if(!p.inCar){let best=null,bd=14;for(const c of cars){if(c.wreck)continue;const d=carDist(c,p.x,p.y);if(d<bd){bd=d;best=c;}}
    if(best&&p.swim&&!best.boat)return;
    if(best&&best.boat&&(best.driver==='boatai'||best.driver==='copboat')){const cop=best.driver==='copboat';best.driver=null;best.bai=null;best.cb=null;best.siren=false;addHeat(cop?90:22);msg(cop?'POLICE BOAT JACKED!':'BOAT JACKED!','#ff8');}
    else if(best&&best.boat&&best.type==='policeboat'&&!best.everPlayer)addHeat(40);
    if(best&&best.boat)best.everPlayer=true;}
  return o();}));
exitCar=hookify('exitCar',exitCar);
hookWrap('exitCar','v5m.exitCar',(o=>function(){const c=player.inCar;if(!c||!c.boat)return o();
  // step onto the nearest dock / beach if there is one, otherwise into the water
  let best=null,bd=1e9;for(let r=c.W/2+8;r<=c.W/2+34;r+=6)for(let i=0;i<16;i++){const a=i*TAU/16,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r,t=tileW(x,y);
    if(walkable(t)){const d=r;if(d<bd){bd=d;best={x,y};}}}
  if(!best){const f=Math.cos(c.a),s=Math.sin(c.a);best={x:c.x+s*(c.W/2+7),y:c.y-f*(c.W/2+7)};}
  player.x=best.x;player.y=best.y;c.driver=null;c.th=c.st=0;c.hb=false;player.inCar=null;sfx('door');}));
// ---------------------------------------------------------------- swimming
player.breath=1;
// Give the isolated swim preview time to load before its first stroke.
let waitForSwimInput=artTour==='swim';
hookWrap('updatePlayer','v5m.updatePlayer',(o=>function(dt){const p=player,x0=p.x,y0=p.y,foot0=!p.inCar;WMODE=1;o(dt);WMODE=0;
  if(p.inCar||!p.active||interior||state!=='play'){p.swim=false;swimArt.track(p,dt);p.breath=Math.min(1,(p.breath==null?1:p.breath)+dt/3);return;}
  const tx=Math.floor(p.x/T),ty=Math.floor(p.y/T),sw=map[ty*N+tx]===SEA||map[ty*N+tx]===WATER;
  if(sw){if(!p.swim){for(let i=0;i<8;i++)addP(p.x+rr(-6,6),p.y+rr(-6,6),rr(-40,40),rr(-40,40),rr(.2,.4),2,'#dff',false);if(!V5.swimHint){V5.swimHint=1;msg('SWIMMING - FIND A BOAT OR GET TO SHORE','#7cf',2.2);}}
    p.swim=true;if(foot0){p.x=x0+(p.x-x0)*.45;p.y=y0+(p.y-y0)*.45;}
    if(waitForSwimInput&&(p.x!==x0||p.y!==y0))waitForSwimInput=false;
    if(!waitForSwimInput)p.breath=Math.max(0,p.breath-dt/28);
    if(p.breath<=0){p.hp-=11*dt;p.hurtT=Math.max(p.hurtT,.08);if(p.hp<=0){V5.stats.drown++;deadMsg='WASTED';}}}
  else{p.swim=false;p.breath=Math.min(1,p.breath+dt/4);}
  swimArt.track(p,dt);
}));
computePrompts=hookify('computePrompts',computePrompts);
hookWrap('computePrompts','v5m.computePrompts',(o=>function(){o();const p=player;if(!p.swim||p.inCar||!prompts.E||prompts.E.act!==tryEnter)return;let best=null,bd=14;for(const c of cars){if(c.wreck)continue;const d=carDist(c,p.x,p.y);if(d<bd){bd=d;best=c;}}
  if(best&&!best.boat)prompts.E=null;}));
shootPlayer=hookify('shootPlayer',shootPlayer);
hookWrap('shootPlayer','v5m.shootPlayer',(o=>function(x,y,a,car){if(player.swim&&!player.inCar)return;return o(x,y,a,car);}));
function landNear5(x,y){const tx0=Math.floor(x/T),ty0=Math.floor(y/T);for(let r=1;r<80;r++)for(let k=-r;k<=r;k++)for(const [tx,ty] of[[tx0+k,ty0-r],[tx0+k,ty0+r],[tx0-r,ty0+k],[tx0+r,ty0+k]]){
    if(tx<1||ty<1||tx>=N-1||ty>=N-1)continue;const t=map[ty*N+tx];if(t===SIDE||t===SAND)return{x:(tx+.5)*T,y:(ty+.5)*T};}return null;}
respawn=hookify('respawn',respawn);
hookWrap('respawn','v5m.respawn',(o=>function(){player.swim=false;player.breath=1;const r=o.apply(this,arguments);const p=player;if(!p.inCar&&seaAt5(p.x,p.y)){const q=landNear5(p.x,p.y);if(q){p.x=q.x;p.y=q.y;cam.x=p.x;cam.y=p.y;}}return r;}));
hookWrap('drawHUD','v5m.drawHUD',(o=>function(){o();
  if(state!=='play'||interior||!player.swim||player.inCar||player.breath>.20)return;
  ctx.save();ctx.font='bold '+Math.round(16*U)+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';
  outline(player.breath>0?'LOW AIR':'DROWNING!',W/2,H*.38,Math.floor(gtime*4)%2?'#ffd05b':'#ff7873',3*U);ctx.restore();
}));
