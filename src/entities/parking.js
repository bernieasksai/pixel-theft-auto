// ======================================================================
//  v9pk (p0k): parking lots come alive.
//  * Lots (8x8 LOT blocks with stall rows 1 and 6) get pre-seeded parked
//    cars at game start near the players and kept topped up out of sight.
//  * Now and then a traffic car on a road beside a lot turns in, drives the
//    aisle, noses into a free stall and its driver gets out as a normal ped.
//  * The reverse: a ped walks to a parked lot car, gets in, backs out, drives
//    to the road and joins traffic.
//  Only lots near a player (nearAnyPlayer), capped, seeded R() for every
//  choice; lot cars despawn by the normal manage() rule (far / out of view).
//  Scripted cars run kinematically (ai.mode 'pk'; physics sees zero velocity)
//  and hand back to traffic if blocked, hit, carjacked or damaged.
// ======================================================================
const PK9={maxActive:2,inT:[4,9],outT:[6,13],inP:.9,outP:.6,near:720,seedCap:12,prefill:.38,seedR:950,spdIn:58,spdAisle:34,spdBack:20,
  turnR:24,waitMax:8,stats:{lots:0,parkIn:0,parkDone:0,leave:0,leaveDone:0,abort:0,seeded:0,popped:0},lots:null,inTm:3,outTm:5,seedTm:1};
function pk9Build(){const L=[];if(typeof lotSlots==='undefined'||!lotSlots.length)return L;const byB=new Map();
  for(const s of lotSlots){const bx=Math.floor(s.x/T/P),by=Math.floor(s.y/T/P),k=bx*1000+by;if(!byB.has(k))byB.set(k,[]);byB.get(k).push(s);}
  for(const sl of byB.values()){let ox=1e9,oy=1e9;for(const s of sl){ox=Math.min(ox,Math.floor(s.x/T));}
    oy=Math.min(...sl.map(s=>Math.floor(s.y/T)));
    // the stall rows are oy+1 / oy+6 of the 8x8 block; re-anchor oy to the block row 0
    const rows=[...new Set(sl.map(s=>Math.floor(s.y/T)))].sort((a,b)=>a-b);if(!rows.length)continue;const top=rows[0]-1;oy=top;
    let ok=true;for(let y=oy;y<oy+8&&ok;y++)for(let x=ox;x<ox+8;x++)if(tileAt(x,y)!==LOT){ok=false;break;}if(!ok)continue;
    const ay=(oy+4)*T,sides=[];
    for(const s of[-1,1]){const ex=s<0?ox:ox+8;let road=null;for(let i=0;i<5;i++){const tx=s<0?ex-1-i:ex+i,t0=tileAt(tx,oy+4),t1=tileAt(tx,oy+3);
        if(t0===BLD||t1===BLD||t0===WATER)break;const kk=(oy+4)*N+tx;if(t0===ROAD&&vAt[kk]>=0){road={tx,L:VL[vAt[kk]]};break;}}
      if(road)sides.push({s,ex:ex*T,inX:(ex*T)-s*T*.6,L:road.L,tx:road.tx});}
    if(!sides.length)continue;L.push({ox,oy,ay,cx:(ox+4)*T,cy:(oy+4)*T,sides,slots:sl.map(s=>({s,row:Math.floor(s.y/T)-oy}))});}
  PK9.stats.lots=L.length;return L;}
function pk9Lots(){if(!PK9.lots||PK9._n!==lotSlots.length){PK9.lots=pk9Build();PK9._n=lotSlots.length;}return PK9.lots;}
// Both legs of a parking maneuver can be interrupted. Keep the reservation
// on the vehicle too, so dropping its AI on takeover cannot orphan the stall.
function pk9Reserve(st,c){st.pkRes=c;c.pkStall=st;}
function pk9Release(st,c){
  if(st&&st.pkRes===c)st.pkRes=null;
  if(c.pkStall===st)c.pkStall=null;
}
function pk9ReleaseActor(e){
  if(e.pkGo)pk9Release(e.pkGo.st,e.pkGo.c);
  const stall=e.pkStall||(e.ai&&e.ai.pk&&e.ai.pk.st);
  if(stall)pk9Release(stall,e);
}
const pk9Free=sl=>!carNear(sl.x,sl.y,22)&&!sl.pkRes;
function pk9Active(){let n=0;for(const c of cars)if(c.ai&&c.ai.pk)n++;for(const p of peds)if(p.pkGo)n++;return n;}
function pk9Spawn(sl,type){const c=makeCar(type||pick(['sedan','sedan','sport','van','taxi','sedan']),sl.x,sl.y,sl.a);c.driver=null;c.lotCar=true;try{alRoll(c);}catch(e){}cars.push(c);PK9.stats.seeded++;return c;}
// ---- lot car seeding: a full-ish lot at start, topped up only where no player can see
function pk9Prefill(){for(const lot of pk9Lots()){if(!nearAnyPlayer(lot.cx,lot.cy,PK9.seedR))continue;for(const o of lot.slots)if(pk9Free(o.s)&&R()<PK9.prefill)pk9Spawn(o.s);}}
function pk9TopUp(){let n=0;for(const c of cars)if(c.lotCar&&!c.driver&&!c.wreck&&nearAnyPlayer(c.x,c.y,PK9.seedR))n++;if(n>=PK9.seedCap)return;
  const L=pk9Lots().filter(l=>nearAnyPlayer(l.cx,l.cy,PK9.seedR));if(!L.length)return;const lot=L[Math.floor(R()*L.length)],o=lot.slots[Math.floor(R()*lot.slots.length)];
  if(o&&pk9Free(o.s)&&outOfSightAll(o.s.x,o.s.y,40))pk9Spawn(o.s);}
// ---- kinematic driving along waypoints
function pk9Blocked(c,back){const f=back?-1:1,ax=c.x+Math.cos(c.a)*f*(c.L/2+10),ay=c.y+Math.sin(c.a)*f*(c.L/2+10);
  for(const k of cars){if(k===c||k.towed)continue;if(Math.abs(k.x-ax)<40&&Math.abs(k.y-ay)<40&&pointInCar(k,ax,ay,5))return true;}
  for(const p of peds){if(p.dead||p.pkGo)continue;if(Math.abs(p.x-ax)<12&&Math.abs(p.y-ay)<12)return true;}
  for(const pl of players)if(plAlive(pl)&&!pl.inCar&&Math.abs(pl.x-ax)<12&&Math.abs(pl.y-ay)<12)return true;return false;}
function pk9ToTraffic(c,dir){c.ai={mode:'traffic',dir:dir!=null?dir:0,cruise:rr(95,140),blockT:0,panic:0,stuck:0,rev:0,navT:0,nav:null};if(dir!=null)c.a=dir*PI/2;trafficInit(c);}
function pk9Abort(c,why){const P=c.ai.pk;const reserved=P&&P.st&&P.st.pkRes===c;pk9ReleaseActor(c);PK9.stats.abort++;(PK9.log=PK9.log||[]).push([why,P&&P.ph,P&&P.wi,Math.round(gtime)]);if(PK9.log.length>20)PK9.log.shift();
  if(c.driver==='ai'&&outOfSightAll(c.x,c.y,60)){const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);return;}
  if(c.driver==='ai'){if(reserved&&P.ph==='in'&&P.wi>=3){pk9Done(c);return;}pk9ToTraffic(c,P&&P.dir);}else c.ai=null;}
function pk9Done(c){const P=c.ai.pk,st=P.st;c.x=st.x;c.y=st.y;c.a=P.fa;c.vx=c.vy=c.vf=c.av=0;c.th=c.st=0;c.driver=null;c.ai=null;c.lotCar=true;pk9Release(st,c);st.a=P.fa;
  const sd=R()<.5?1:-1,nx=Math.sin(c.a)*sd,ny=-Math.cos(c.a)*sd,p=makePed(c.x+nx*(c.W/2+6),c.y+ny*(c.W/2+6),false);p.exitT=.75;p.a=Math.atan2(ny,nx);peds.push(p);
  c.doorT=1.1;c.doorSide=sd;PK9.stats.parkDone++;sfx('door',c.x,c.y);}
function pk9Drive(c,dt){const P=c.ai.pk;P.t+=dt;
  if(P.ph==='in'&&P.st.pkRes!==c)return pk9Abort(c,'stall');
  if(P.ph==='back'){const tx=P.bx,ty=P.by,d=Math.hypot(tx-c.x,ty-c.y);if(pk9Blocked(c,true)){P.wait+=dt;if(P.wait>PK9.waitMax)return pk9Abort(c,'wait');return;}P.wait=0;
    const m=Math.min(d,PK9.spdBack*dt);if(d>.5){c.x+=(tx-c.x)/d*m;c.y+=(ty-c.y)/d*m;}const u=1-clamp(d/P.bd,0,1);c.a=P.a0+angDiff(P.ea,P.a0)*u;
    if(d<1){P.ph='go';P.wi=0;}return;}
  const wp=P.wp[P.wi];if(!wp){if(P.ph==='in')return pk9Done(c);// out: join traffic
    PK9.stats.leaveDone++;pk9ToTraffic(c,P.dir);c.vx=Math.cos(c.a)*30;c.vy=Math.sin(c.a)*30;return;}
  const last=P.wi===P.wp.length-1&&P.ph==='in';const dx=wp[0]-c.x,dy=wp[1]-c.y,d=Math.hypot(dx,dy);
  if(last&&d<26){const k=Math.min(1,dt*3.2);c.x+=(wp[0]-c.x)*k;c.y+=(wp[1]-c.y)*k;c.a+=angDiff(P.fa,c.a)*k;if(d<1.2&&Math.abs(angDiff(P.fa,c.a))<.05)P.wi++;return;}
  if(pk9Blocked(c,false)){P.wait+=dt;P.spd=Math.max(0,P.spd-120*dt);if(P.wait>PK9.waitMax)return pk9Abort(c,'wait');return;}P.wait=0;
  const tgt=P.wi===0&&P.ph==='in'?PK9.spdIn:PK9.spdAisle;P.spd+=clamp(tgt-P.spd,-90*dt,60*dt);
  const want=Math.atan2(dy,dx),df=angDiff(want,c.a),tr=P.spd/PK9.turnR*dt;c.a+=clamp(df,-tr,tr);
  const m=P.spd*dt*(Math.abs(df)>1.2?.5:1);c.x+=Math.cos(c.a)*m;c.y+=Math.sin(c.a)*m;if(d<(last?2:14))P.wi++;if(P.t>40)pk9Abort(c,'slow');}
// ---- a traffic car turns into a lot
function pk9TryIn(){if(pk9Active()>=PK9.maxActive||R()>PK9.inP)return false;
  const cand=[];for(const lot of pk9Lots()){if(!nearAnyPlayer(lot.cx,lot.cy,PK9.near))continue;
    for(const sd of lot.sides){const rx=(sd.tx+.5)*T;for(const c of cars){if(c.driver!=='ai'||!c.ai||c.ai.mode!=='traffic'||c.ai.pull||c.ai.park||c.ai.job||c.ai.scene||c.ai.panic>0||c.everPlayer||c.tow||c.towed)continue;
        if(c.type==='police'||c.type==='ambulance'||c.type==='tow'||c.type==='bus'||c.type==='taxi'||c.boat)continue;if(Math.abs(c.x-rx)>T*1.4||Math.abs(Math.cos(c.a))>.25)continue;
        const al=(lot.ay-c.y)*Math.sin(c.a);if(al<45||al>320||Math.hypot(c.vx,c.vy)>170)continue;cand.push({c,lot,sd});}}}
  if(!cand.length)return false;const k=cand[Math.floor(R()*cand.length)],{c,lot,sd}=k;
  const free=lot.slots.filter(o=>pk9Free(o.s));if(!free.length)return false;const o=free[Math.floor(R()*free.length)],st=o.s;
  const fa=o.row<4?-PI/2:PI/2;pk9Reserve(st,c);const old=c.ai;
  c.ai={mode:'pk',dir:old.dir,L:old.L,cruise:old.cruise,pk:{ph:'in',st,fa,t:0,wait:0,wi:0,spd:Math.min(Math.hypot(c.vx,c.vy),PK9.spdIn+20),dir:old.dir,
    wp:[[c.x,lot.ay],[sd.inX,lot.ay],[st.x,lot.ay],[st.x,st.y]]}};c.vx=c.vy=c.vf=0;PK9.stats.parkIn++;return true;}
// ---- a ped walks to a parked lot car and drives it away
function pk9TryOut(){if(pk9Active()>=PK9.maxActive||R()>PK9.outP)return false;const cand=[];
  for(const lot of pk9Lots()){if(!nearAnyPlayer(lot.cx,lot.cy,PK9.near))continue;
    for(const o of lot.slots){const st=o.s;if(st.pkRes)continue;const c=cars.find(k=>Math.abs(k.x-st.x)<5&&Math.abs(k.y-st.y)<5);
      if(!c||c.driver||c.wreck||c.everPlayer||c.alarmOn||c.towed||c.fire>0||c.hp<c.maxHp*.9||c.gar!=null)continue;cand.push({c,lot,o});}}
  if(!cand.length)return false;const {c,lot,o}=cand[Math.floor(R()*cand.length)],sd=lot.sides[Math.floor(R()*lot.sides.length)];
  let p=null,bd=260;for(const q of peds){if(q.dead||q.cop||q.kind&&q.kind!=='ped'||q.gang||q.hostile||q.state!=='wander'||q.mugV||q.pkGo||q.down>0||q.off||q.medic)continue;const d=Math.hypot(q.x-c.x,q.y-c.y);if(d<bd){bd=d;p=q;}}
  if(!p){const sx=sd.inX,sy=lot.ay+(R()<.5?-1:1)*T*.5;if(!outOfSightAll(sx,sy,30))return false;p=makePed(sx,sy,false);peds.push(p);}
  pk9Reserve(o.s,c);p.pkGo={c,st:o.s,lot,sd,row:o.row,t:0};PK9.stats.leave++;return true;}
function pk9PedGo(p,dt){const G=p.pkGo,c=G.c;G.t+=dt;
  if(G.st.pkRes!==c||p.dead||p.down>0||p.state==='flee'||p.hostile||G.t>30||!cars.includes(c)||c.driver||c.wreck||Math.abs(c.x-G.st.x)>6||Math.abs(c.y-G.st.y)>6){pk9Release(G.st,c);p.pkGo=null;return false;}
  const nx=Math.sin(c.a),ny=-Math.cos(c.a),door=[c.x+nx*(c.W/2+5),c.y+ny*(c.W/2+5)];
  if(walkTo(p,door[0],door[1],38,dt,2.5)){c.doorT=1.1;c.doorSide=1;p._pkIn=true;sfx('door',c.x,c.y);
    // in the car: back out into the aisle facing the exit side, drive out, join traffic on the near lane
    const lot=G.lot,s=G.sd,ea=s.s<0?PI:0,nose=Math.sin(c.a)*(lot.ay-c.y)>0;
    let dir=s.s<0?3:1;if(!s.L.lanes[dir])dir=s.s<0?1:3;const lanes=s.L.lanes[dir]||[];const pos=(s.tx+.5)*T,oo=Math.floor(pos/T)-s.L.i*P;
    const lo=lanes.length?lanes.reduce((b,v)=>Math.abs(v-oo)<Math.abs(b-oo)?v:b,lanes[0]):oo,lx=lanes.length?laneXY(s.L,lo):pos;
    c.driver='ai';c.lotCar=false;c.ai={mode:'pk',dir,pk:{ph:nose?'go':'back',st:G.st,t:0,wait:0,wi:0,spd:0,dir,a0:c.a,ea:nose?c.a:ea,bx:c.x,by:lot.ay,bd:Math.max(1,Math.abs(lot.ay-c.y)),
      wp:[[s.inX,lot.ay],[s.ex+s.s*T*.5,lot.ay],[lx,lot.ay+DY[dir]*30],[lx,lot.ay+DY[dir]*90]]}};pk9Release(G.st,c);p.pkGo=null;p._rm=true;return true;}
  return true;}
updateCar=hookify('updateCar',updateCar);
hookWrap('updateCar','v9pk.updateCar',(o=>function(c,dt){const ai=c.ai;
  if(c.pkStall&&(c.towed||c.wreck||c.fire>0||c.driver==='player'))pk9ReleaseActor(c);
  if(ai&&ai.pk){
    if(c.driver!=='ai'||c.wreck||c.fire>0||c.hp<(ai.pk.hp0==null?(ai.pk.hp0=c.hp):ai.pk.hp0)-8||c.towed){pk9Abort(c,'hit');return o(c,dt);}
    pk9Drive(c,dt);if(c.ai&&c.ai.pk){c.vx=c.vy=c.vf=c.av=0;c.th=c.st=0;c.hb=false;}}
  return o(c,dt);}));
hookWrap('updatePed','v9pk.updatePed',(o=>function(p,dt){if(p.pkGo&&pk9PedGo(p,dt))return;return o(p,dt);}));
hookWrap('updateWorld','v9pk.updateWorld',(o=>function(dt){o(dt);if(state!=='play'||interior||typeof lotSlots==='undefined')return;
  if(peds.some(p=>p._pkIn))peds=peds.filter(p=>!p._pkIn);
  PK9.inTm-=dt;if(PK9.inTm<=0)PK9.inTm=pk9TryIn()?rr(PK9.inT[0]+4,PK9.inT[1]+6):rr(PK9.inT[0],PK9.inT[1]);
  PK9.outTm-=dt;if(PK9.outTm<=0)PK9.outTm=pk9TryOut()?rr(PK9.outT[0]+4,PK9.outT[1]+6):rr(PK9.outT[0],PK9.outT[1]);
  PK9.seedTm-=dt;if(PK9.seedTm<=0){PK9.seedTm=1.5;pk9TopUp();}}));
hookWrap('startGame','v9pk.startGame',(o=>function(){const r=o.apply(this,arguments);PK9.lots=null;for(const k in PK9.stats)PK9.stats[k]=0;PK9.inTm=3;PK9.outTm=5;
  if(typeof lotSlots!=='undefined'){for(const s of lotSlots)s.pkRes=null;try{pk9Prefill();}catch(e){}}return r;}));
