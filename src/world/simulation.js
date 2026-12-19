// ---------- world update ----------
function manage(){manageExtras();const vr=Math.hypot(LW,LH)/2/S,r0=vr+30,r1=r0+300,dr=r1+260;
  cars=cars.filter(c=>{if(c===player.inCar||((c.keep||c.missionCar||c.r7keep)&&!c.wreck))return true;const d=Math.hypot(c.x-focus.x,c.y-focus.y);if(d>dr+200)return false;
    if(c.ai&&c.ai.mode==='idle'&&d>vr+60)return false;return true;});
  peds=peds.filter(p=>{if(p.keep&&!p.dead)return true;const d=Math.hypot(p.x-focus.x,p.y-focus.y);if(d>dr)return false;if(p.dead&&p.deadT>30&&d>vr)return false;if(p.cop&&stars===0&&d>vr+60)return false;return true;});
  pickups=pickups.filter(k=>Math.hypot(k.x-focus.x,k.y-focus.y)<dr+500&&k.t<k.life);
  let np=0,nc=0,npark=0,npk=0,nchase=0,ndead=0;
  for(const p of peds){if(p.dead)ndead++;else if(!p.cop&&p.gar==null)np++;}
  for(const c of cars){if(c.driver==='ai'||(c.driver==='cop'&&c.ai.mode==='traffic'))nc++;else if(!c.driver&&!c.wreck&&c.gar==null)npark++;if(c.ai&&c.ai.mode==='chase')nchase++;}
  for(const k of pickups)if(k.type!=='cash')npk++;
  pzSpawn(r0,np);
  if(nc<TRAFFIC*dnCarMul())spawnTraffic(r0,r1+150,R()<.12);
  if(npark<PARKED)spawnParked(r0,r1+400);
  if(npk<7)spawnPickup(r0,r1+500);
  if(ndead>30){const i=peds.findIndex(p=>p.dead);if(i>=0)peds.splice(i,1);}
  if(state==='play'&&stars>0){policeT-=.2;if(policeT<=0&&nchase<MAXCOPS[stars]){spawnChase(r0,r0+260);policeT=Math.max(.8,3.6-stars*.5);}}}
// p1a: one bullet's step, hookable so MP can run it in its owner's context
function stepBullet(i,dt){const bl=bullets[i],ox=bl.x,oy=bl.y;bl.x+=bl.vx*dt;bl.y+=bl.vy*dt;bl.life-=dt;let dead=bl.life<=0;LVC=bl.lvl|0;
    if(!dead&&(tileW(bl.x,bl.y)===BLD||tileW((bl.x+ox)/2,(bl.y+oy)/2)===BLD)){dead=true;for(let k=0;k<4;k++)addP(ox,oy,rr(-60,60),rr(-60,60),.2,1.5,'#ffd070');}
    if(!dead)for(const c of cars){if(c===bl.ignore||c.wreck||(c.lvl|0)!==LVC)continue;if(Math.abs(c.x-bl.x)>24||Math.abs(c.y-bl.y)>24)continue;if(pointInCar(c,bl.x,bl.y,1)){
      bulletHitCar(c,bl);dead=true;for(let k=0;k<3;k++)addP(bl.x,bl.y,rr(-50,50),rr(-50,50),.2,1.5,'#ffe080');
      if(bl.owner==='player'&&c.driver&&c.driver!=='player'){if(c.driver==='cop')addHeat(10);else if(c.ai)c.ai.panic=5;}break;}}
    if(!dead)for(const p of peds){if(p.dead||(p.lvl|0)!==LVC)continue;if(Math.abs(p.x-bl.x)>20||Math.abs(p.y-bl.y)>20)continue;if(segCircle(ox,oy,bl.x,bl.y,p.x,p.y,5.5)){
      if(bl.owner==='cop'&&p.cop)continue;if(bl.owner==='thug'&&(p.kind==='thug'||p.kind==='target'))continue;p.hp-=bl.dmg;dead=true;for(let k=0;k<4;k++)addP(p.x,p.y,bl.vx*.05+rr(-30,30),bl.vy*.05+rr(-30,30),.3,2,'#b01010');
      if(p.hp<=0)killPed(p,bl.owner==='player');else if(bl.owner==='player'&&(sevShot(p),!p.cop)&&(p.kind==='thug'||p.kind==='target'||(p.brave&&p.gun))){p.hostile=true;p.hostT=12;}else if(!p.cop){p.state='flee';p.fx=ox;p.fy=oy;p.t=5;}else if(bl.owner==='player')addHeat(30);break;}}
    if(!dead&&bl.owner!=='player'&&player.active&&!player.inCar&&(player.lvl|0)===LVC&&segCircle(ox,oy,bl.x,bl.y,player.x,player.y,5)){hurtPlayer(bl.dmg);player.hurtT=.25;dead=true;sfx('hurt');for(let k=0;k<3;k++)addP(player.x,player.y,rr(-30,30),rr(-30,30),.3,2,'#b01010');}
    if(dead)bullets.splice(i,1);}
function updateWorld(dt){
  if(V9C.ham.length||V9C.pk.length)tickHam9(dt);
  for(const c of cars)updateCar(c,dt);
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)carCar(cars[i],cars[j]);
  for(const p of peds)updatePed(p,dt);
  for(let i=bullets.length-1;i>=0;i--)stepBullet(i,dt);LVC=0;
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;const k=Math.exp(-3*dt);p.vx*=k;p.vy*=k;p.size+=p.grow*dt;}
  for(let i=explosions.length-1;i>=0;i--){explosions[i].t+=dt;if(explosions[i].t>.6)explosions.splice(i,1);}
  for(const k of pickups)k.t+=dt;
  for(let i=msgs.length-1;i>=0;i--){msgs[i].t-=dt;if(msgs[i].t<=0)msgs.splice(i,1);}
  manageT-=dt;if(manageT<=0){manageT=.2;manage();}}
function updateWanted(dt){
  if(state==='play'){let spotted=false;const tg=plBody(nearestPlayer(focus.x,focus.y));
    for(const c of cars)if(c.ai&&c.ai.mode==='chase'&&c.driver==='cop'&&Math.hypot(c.x-tg.x,c.y-tg.y)<420&&los(c.x,c.y,tg.x,tg.y)){spotted=true;break;}
    if(!spotted)for(const p of peds)if(p.cop&&!p.dead&&Math.hypot(p.x-tg.x,p.y-tg.y)<360&&los(p.x,p.y,tg.x,tg.y)){spotted=true;break;}
    if(spotted)lastSeen=0;else lastSeen+=dt;
    if(lastSeen>5&&heat>0)heat=Math.max(0,heat-(stars>=4?22:32)*dt);
    const ns=calcStars();if(ns>stars)msg(ns===1?'THE COPS ARE ON TO YOU':'WANTED LEVEL '+ns,'#f66',1.6);if(ns===0&&stars>0){msg('YOU LOST THE COPS','#8f8',2);gainXP(stars*15);}stars=ns;
    const d=districtAt(focus.x,focus.y);if(d!==district){district=d;districtT=3;}}
  districtT=Math.max(0,districtT-dt);}
function updateCamera(dt){const tg=player.inCar||player;let tx=tg.x,ty=tg.y,sp=0;
  if(state==='title'){tx=focus.x;ty=focus.y;sp=120;}
  else if(player.inCar){tx+=tg.vx*.35;ty+=tg.vy*.35;sp=Math.hypot(tg.vx,tg.vy);}
  const k=1-Math.exp(-4*dt);cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;
  const S0=baseS(),tS=S0*(1-.38*clamp(sp/330,0,1));S+=(tS-S)*(1-Math.exp(-1.6*dt));shakeA*=Math.exp(-6*dt);flashT=Math.max(0,flashT-dt);}
