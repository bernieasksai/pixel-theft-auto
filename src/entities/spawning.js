// ---------- spawning ----------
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
