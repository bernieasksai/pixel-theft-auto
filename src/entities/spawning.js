// ---------- spawning ----------
// Room coordinates belong to their own small floor plan. A street job or a
// joining player needs the exterior doorway, even when the host is shopping.
function cityPosition(actor){
  const room=actor&&plInsideOf(actor);
  const point=room?(room.ret||room.poi?.spot):plBody(actor);
  if(point&&Number.isFinite(point.x)&&Number.isFinite(point.y))return point;
  // Screen-only hosts have no local body. Use the starting block.
  return {x:(5*P+.5)*T,y:(4*P+6.5)*T};
}

// Search the ground map in expanding tile rings. The random mission sampler
// can miss every sidewalk, especially at the coast. Prefer its requested
// distance band, then use the nearest available street if the band is empty.
function findCitySidewalk(cx,cy,min=0,max=Infinity,clear=null){
  const ox=Math.floor(cx/T),oy=Math.floor(cy/T);
  let fallback=null;
  function check(tx,ty){
    if(tx<1||ty<1||tx>=N-1||ty>=N-1||map[ty*N+tx]!==SIDE)return null;
    const x=(tx+.5)*T,y=(ty+.5)*T;
    if(clear&&!clear(x,y))return null;
    const d=Math.hypot(x-cx,y-cy);
    if(d>=min&&d<=max)return {x,y};
    if(!fallback)fallback={x,y};
    return null;
  }
  for(let r=0;r<N;r++){
    for(let k=-r;k<=r;k++){
      let spot=check(ox+k,oy-r)||check(ox+k,oy+r);
      if(!spot&&Math.abs(k)<r)spot=check(ox-r,oy+k)||check(ox+r,oy+k);
      if(spot)return spot;
    }
    if(fallback&&r*T>max+T)break;
  }
  return fallback;
}
function ringTile(r0,r1,pred){for(let i=0;i<24;i++){const a=R()*TAU,d=rr(r0,r1),x=focus.x+Math.cos(a)*d,y=focus.y+Math.sin(a)*d,tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<0||ty<0||tx>=N||ty>=N)continue;if(pred(tileAt(tx,ty),tx,ty))return{tx,ty,x:(tx+.5)*T,y:(ty+.5)*T};}return null;}
function carNear(x,y,d){for(const c of cars)if(Math.abs(c.x-x)<d&&Math.abs(c.y-y)<d)return true;return false;}
function spawnChase(r0,r1){const s=ringTile(r0,r1,t=>t===ROAD);if(!s||carNear(s.x,s.y,40))return;const tg=plBody(nearestPlayer(s.x,s.y));
  const c=makeCar('police',s.x,s.y,Math.atan2(tg.y-s.y,tg.x-s.x));c.driver='cop';c.ai={mode:'chase',stuck:0,rev:0,navT:0,nav:null,blockT:0,panic:0};
  c.vx=Math.cos(c.a)*120;c.vy=Math.sin(c.a)*120;cars.push(c);}
function spawnParked(r0,r1){if(!lotSlots.length)return;for(let i=0;i<10;i++){const s=pick(lotSlots);const d=Math.hypot(s.x-focus.x,s.y-focus.y);if(d<r0||d>r1||carNear(s.x,s.y,24))continue;
  cars.push(makeCar(pick(['sedan','sedan','sport','van','taxi']),s.x,s.y,s.a));return;}}
function spawnPed(r0,r1){const s=ringTile(r0,r1,t=>t===SIDE||t===ALLEY||t===GRASS);if(!s)return;peds.push(makePed(s.x+rr(-10,10),s.y+rr(-10,10),false));}
function spawnPickup(r0,r1){const s=ringTile(r0,r1,t=>t===SIDE||t===ALLEY);if(!s)return;const r=R();
  pickups.push({type:r<.35?'health':r<.7?'smg':'shotgun',x:s.x,y:s.y,t:R()*5,life:1e9,val:0});}
