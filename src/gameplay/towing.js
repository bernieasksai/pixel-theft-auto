// ---------------- tow trucks ----------------
function w4ToTow(c){const t=CAR_TYPES.tow;c.type='tow';c.L=t.L;c.W=t.W;c.max=t.max;c.acc=t.acc;c.hp=c.maxHp=t.hp;c.m=t.m;c.color=pick(TOW_COLS);c.roof=shade(c.color,1.15);c.dark=shade(c.color,.7);return c;}
function w4Hitch(t){const fx=Math.cos(t.a),fy=Math.sin(t.a);return[t.x-fx*(t.L/2+1),t.y-fy*(t.L/2+1)];}
function hasPlayerDriver(c){return c.driver==='player'||c===player.inCar||mpSeatTaken(c);}
function w4Attach(t,c,end){
  if(hasPlayerDriver(c))return false;
  if(c.curb)w4Detach(c);c.rest=false;c.curb=null;c.driver=null;c.ai=null;c.towed=t;c.towEnd=end;t.tow=c;
  if(!t._max0)t._max0=t.max;t.max=t._max0*.75;if(t.ai&&t.ai.cruise)t.ai.cruise*=.85;w4TowPos(t,0,true);}
function w4Release(t,c){c=c||(t&&t.tow);if(t){t.tow=null;if(t._max0){t.max=t._max0;t._max0=0;}}if(c){c.towed=null;c.vx=(t?t.vx:0)*.5;c.vy=(t?t.vy:0)*.5;c.av=0;}}
// trailer constraint: hooked end sits on the wheel-lift, the free end trails behind
function w4TowPos(t,dt,snap){const c=t.tow;if(!c)return;if(c.wreck||t.wreck||!cars.includes(c)){w4Release(t,c);return;}
  const h=w4Hitch(t),back=t.a+PI;let ux=c.x-h[0],uy=c.y-h[1];const d=Math.hypot(ux,uy);let ang=d>.5&&!snap?Math.atan2(uy,ux):(c.towEnd>0?c.a+PI:c.a);
  if(snap)ang=back+clamp(angDiff(ang,back),-.6,.6);
  ang=back+clamp(angDiff(ang,back),-1.15,1.15);const L2=c.L/2+2;
  c.x=h[0]+Math.cos(ang)*L2;c.y=h[1]+Math.sin(ang)*L2;c.a=c.towEnd>0?ang+PI:ang;c.vx=t.vx;c.vy=t.vy;c.vf=t.vf*(c.towEnd>0?1:-1);c.av=0;c.th=0;c.st=0;c.braking=false;}
function w4MakeTow(x,y,a,mode){const c=w4ToTow(makeCar('sedan',x,y,a));c.driver='ai';c.ai={mode:mode||'traffic',dir:0,cruise:rr(105,135),blockT:0,panic:0,stuck:0,rev:0,navT:0,nav:null};trafficInit(c);cars.push(c);return c;}
function w4Haul(t){const fx=Math.cos(t.a),fy=Math.sin(t.a),h=w4Hitch(t),c=makeCar(pick(W4_TYPES),0,0,t.a),end=R()<.6?1:-1;const L2=c.L/2+2;c.x=h[0]-fx*L2;c.y=h[1]-fy*L2;c.a=end>0?t.a:t.a+PI;
  for(const o of cars)if(o!==t&&Math.abs(o.x-c.x)<24&&Math.abs(o.y-c.y)<24)return null;cars.push(c);w4Attach(t,c,end);W4.stats.haulSpawn++;return c;}
spawnTraffic=hookify('spawnTraffic',spawnTraffic);
hookWrap('spawnTraffic','v4w.spawnTraffic',(o=>function(r0,r1,police){const n=cars.length;o(r0,r1,police);if(W4.off||police||cars.length<=n)return;const c=cars[cars.length-1];
  if(c.driver!=='ai'||!c.ai||isRuralT(Math.floor(c.x/T),Math.floor(c.y/T))||R()>=W4.TOWP)return;w4ToTow(c);W4.stats.towSpawn++;if(R()<W4.HAULP)w4Haul(c);}));
// footprint free of walls / other cars?
function w4Free(x,y,a,L,Wd,ignore){const fx=Math.cos(a),fy=Math.sin(a);for(const [u,v] of[[0,0],[.5,.5],[.5,-.5],[-.5,.5],[-.5,-.5],[.5,0],[-.5,0]]){const px=x+fx*u*L-fy*v*Wd,py=y+fy*u*L+fx*v*Wd;if(solid(tileW(px,py)))return false;}
  for(const o of cars){if(o===ignore)continue;if(Math.abs(o.x-x)<(L+o.L)/2&&Math.abs(o.y-y)<(L+o.L)/2){const lx=(o.x-x)*fx+(o.y-y)*fy,ly=-(o.x-x)*fy+(o.y-y)*fx;if(Math.abs(lx)<L/2+o.L/2-2&&Math.abs(ly)<Wd/2+o.W/2+1)return false;}}return true;}
// hook-up scene: the truck parks against a car, an operator works on it, then it hauls it off
function w4StartScene(c,opt){opt=opt||{};if(W4.scene||!c||c.towed||c.driver||c.leaving)return null;const fx=Math.cos(c.a),fy=Math.sin(c.a),TL=CAR_TYPES.tow.L,gap=c.L/2+5+TL/2;
  let pos=null;for(const e of(opt.end?[opt.end]:[1,-1])){const x=c.x+fx*gap*e,y=c.y+fy*gap*e,a=e>0?c.a:c.a+PI;if(c.curb&&c.curb.kind==='curb'){const sa=w4StripAt(x,y);if(!sa)continue;}
    if(!opt.force&&nearAnyPlayer(x,y,24))continue;if(w4Free(x,y,a,TL,17,c)){pos={x,y,a,e};break;}}
  if(!pos)return null;const t=w4MakeTow(pos.x,pos.y,pos.a,'towhook');
  const hx=c.x+fx*pos.e*(c.L/2-4),hy=c.y+fy*pos.e*(c.L/2-4);let px=hx,py=hy;
  const st=c.curb&&c.curb.strip;if(st){const nrm=st.s*(c.W/2+9);if(st.ax==='v')px+=nrm;else py+=nrm;}
  else{let bs=-1e9;for(const sd of[1,-1]){const x=hx-fy*sd*(c.W/2+7),y=hy+fx*sd*(c.W/2+7),tt=tileW(x,y);if(solid(tt))continue;const sa=w4StripAt(x,y),sc=(tt===ROAD?-10:0)+(sa?5:0)+(tt===SIDE?3:0);if(sc>bs){bs=sc;px=x;py=y;}}}
  const p=makePed(px,py,false);p.shirt='#f0a020';p.pants='#2a3a5a';p.towOp=true;p.hp0=p.hp;peds.push(p);
  if(c.curb)w4Detach(c);c.rest=false;
  const S={truck:t,car:c,op:p,end:pos.e,t:opt.dur||(c.everPlayer?rr(13,17):rr(9,15)),player:!!c.everPlayer,t0:gtime};p.towOp=S;W4.scene=S;W4.stats.scenes++;
  if(S.player){W4.stats.snatch++;notify('YOUR CAR IS BEING TOWED!','warn');}
  return S;}
function w4EndScene(S,ok){const t=S.truck,c=S.car,p=S.op;W4.scene=null;
  if(p){p.towOp=null;if(ok){const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);}else if(!p.dead){p.state='wander';p.t=rr(1,3);}}
  if(cars.includes(t)&&!t.wreck&&t.driver==='ai'&&t.ai){if(ok&&cars.includes(c)&&!c.wreck&&!c.driver&&!hasPlayerDriver(c)){w4Attach(t,c,S.end);W4.stats.hooked++;}else W4.stats.aborted++;
    t.ai.mode='traffic';t.ai.pull={wait:0,go:false,t:0};t.ai.init=false;}else W4.stats.aborted++;}
function w4TickScene(dt){const S=W4.scene;if(!S)return;const t=S.truck,c=S.car,p=S.op;
  const tOk=cars.includes(t)&&!t.wreck&&t.driver==='ai'&&t.ai&&t.ai.mode==='towhook',cOk=cars.includes(c)&&!c.wreck&&!c.driver&&!c.towed,pOk=p&&!p.dead&&peds.includes(p)&&p.towOp===S;
  if(!tOk||!cOk||!pOk){w4EndScene(S,false);return;}
  S.t-=dt;if(S.t<=0)w4EndScene(S,true);}
function w4TrySceneAuto(){const vr=Math.hypot(LW,LH)/2/S,fx=focus.x,fy=focus.y;
  const pc=W4.lastPlayerCar;
  if(pc&&pc!==player.inCar&&cars.includes(pc)&&!pc.driver&&!pc.wreck&&!pc.towed&&gtime-W4.leftT>25&&Math.hypot(pc.vx,pc.vy)<4){const d=Math.hypot(pc.x-fx,pc.y-fy);if(d>vr+20&&d<1100&&R()<.45&&w4StartScene(pc))return true;}
  const cand=[];for(const st of W4.stalls){if(st.kind!=='curb'||!st.car||!st.car.rest||st.car.leaving)continue;const d=Math.hypot(st.x-fx,st.y-fy);if(d>vr*.5&&d<vr+260)cand.push(st.car);}
  for(let i=0;i<8&&cand.length;i++){const c=cand.splice(Math.floor(R()*cand.length),1)[0];if(w4StartScene(c))return true;}return false;}
// car pulling out of a curb space: wait for a gap, then merge into the lane
function w4PullOut(c,sig){const st0=c.curb;if(c.curb)w4Detach(c);c.rest=false;c.leaving=null;c.driver='ai';c.ai={mode:'traffic',dir:0,cruise:rr(95,140),blockT:0,panic:0,stuck:0,rev:0,navT:0,nav:null};trafficInit(c);c.ai.pull={wait:0,go:false,t:0,sig:sig===undefined?1.4:sig,st0};W4.stats.pull++;}
// gaps (px) to the nearest car ahead / behind in the car's own footprint lane
function w4Gaps(c){const fx=Math.cos(c.a),fy=Math.sin(c.a);let ga=99,gb=99;
  for(const o of cars){if(o===c||o.towed===c||c.towed===o)continue;const dx=o.x-c.x,dy=o.y-c.y;if(Math.abs(dx)>90||Math.abs(dy)>90)continue;const lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;
    if(Math.abs(ly)>(c.W+o.W)/2-2)continue;const g2=Math.abs(lx)-(c.L+o.L)/2;if(lx>0)ga=Math.min(ga,g2);else gb=Math.min(gb,g2);}return[ga,gb];}
function w4Pull(c,dt){const ai=c.ai,pl=ai.pull;if(!ai.init)trafficInit(c);ai.pull=pl;pl.t+=dt;const L=ai.L,d=ai.dir,lane=laneXY(L,ai.lo),per=isV(d)?c.x:c.y,sg=sgn(d);
  if(pl.side===undefined)pl.side=Math.sign(latOf(c,L,ai.lo))||-1;
  if(!pl.go){c.st=0;c.hb=false;if(pl.t>16){const st0=pl.st0;if(st0&&!st0.car&&!st0.res&&Math.hypot(c.x-st0.x,c.y-st0.y)<24){W4.stats.pullBack++;w4ParkDone(c,st0);W4.stats.parkDone--;return;}}
    if(pl.ph!=='back'){c.th=c.vf>4?-1:0;pl.wait+=dt;
      if(pl.wait>(pl.sig||0)&&(laneClear(c,latOf(c,L,ai.lo),175,40)||(pl.wait>10&&laneClear(c,latOf(c,L,ai.lo),20,30)))){const g2=c.tow?[99,0]:w4Gaps(c);if(g2[0]<30&&g2[1]>8){pl.ph='back';pl.bx=c.x;pl.by=c.y;pl.bt=0;}else pl.go=true;}}
    else{pl.bt+=dt;const g2=w4Gaps(c);c.th=c.vf>-12?-1:0;if(g2[1]<6||Math.hypot(c.x-pl.bx,c.y-pl.by)>16||pl.bt>2){pl.go=true;pl.wait=Math.max(pl.wait,pl.sig||0);if(!laneClear(c,latOf(c,L,ai.lo),175,40)){pl.go=false;pl.ph='wait2';}}}
    return;}
  const tx=isV(d)?lane:c.x+sg*30,ty=isV(d)?c.y+sg*30:lane,diff=angDiff(Math.atan2(ty-c.y,tx-c.x),c.a),off=Math.abs(per-lane),cap=c.tow?34:off>10?30:46;
  let cp=cap;const ld=laneAhead(c,40+Math.max(0,c.vf)*.6,off>8?latOf(c,L,ai.lo):0,true);if(ld)cp=Math.min(cp,Math.max(0,(ld.gap-8)*1.8+(ld.sp>0?ld.sp:0)));if(off>10&&cp<2&&c.vf<3){pl.blk=(pl.blk||0)+dt;if(pl.blk>2.5){pl.blk=0;pl.go=false;pl.ph='wait2';pl.wait=0;c.th=0;c.st=0;return;}}else pl.blk=0;
  c.st=clamp(diff*3,-1,1);c.th=cp<2?(c.vf>3?-1:0):(c.vf<cp?1:(c.vf>cp+8?-1:0));c.hb=false;
  if(off<5&&Math.abs(angDiff(c.a,d*PI/2))<.3){W4.stats.pullDone++;c._pullEnd=[gtime,+pl.t.toFixed(1),Math.round(per-lane)];ai.pull=null;ai.init=false;}
  else if(pl.t>16){const st0=pl.st0;if(off>10&&st0&&!st0.car&&!st0.res&&Math.hypot(c.x-st0.x,c.y-st0.y)<24){W4.stats.pullBack++;w4ParkDone(c,st0);W4.stats.parkDone--;}else{W4.stats.pullTO++;ai.pull=null;ai.init=false;}}}
// ---- a pedestrian walks to a parked car, gets in, and drives off ----
const w4PedOk=p=>!p.dead&&!p.cop&&p.state==='wander'&&(!p.kind||p.kind==='ped')&&!p.inj&&!p.medic&&!p.off&&!p.mugger&&!p.towOp&&!p.goCar&&!(p.exitT>0)&&!p.hook&&!p.claimed;
function w4SideOf(c){const st=c.curb&&c.curb.strip;if(!st)return 1;const wx=st.ax==='v'?st.s:0,wy=st.ax==='v'?0:st.s;return Math.sign(-wx*Math.sin(c.a)+wy*Math.cos(c.a))||1;}
function w4Door(c,side,m){const fx=Math.cos(c.a),fy=Math.sin(c.a),k=c.W/2+(m||4);return[c.x+fx*3-fy*side*k,c.y+fy*3+fx*side*k];}
function w4LeaveOk(c){if(!c||!c.rest||c.towed||c.leaving||c.everPlayer||c.type==='tow')return false;if(W4.scene&&(W4.scene.car===c))return false;
  const g2=w4Gaps(c);return g2[0]+Math.min(14,Math.max(0,g2[1]-6))>=28;}
function w4StartLeave(c,force){if(!w4LeaveOk(c))return null;const side=w4SideOf(c),door=w4Door(c,side,4);let ped=null,bd=170;
  const S0=c.curb.strip,v0=S0.ax==='v';for(const p of peds){if(!w4PedOk(p))continue;const lt=((v0?p.x:p.y)-S0.curb)*S0.s;if(lt<19||lt>34)continue;const d=Math.hypot(p.x-door[0],p.y-door[1]);if(d<bd&&los(p.x,p.y,door[0],door[1])){bd=d;ped=p;}}
  if(!ped){const S=c.curb.strip,v=S.ax==='v';for(const k of R()<.5?[1,-1]:[-1,1])for(const dd of[150,120,95]){const al=(v?c.y:c.x)+k*dd,pp=S.curb+S.s*25,x=v?pp:al,y=v?al:pp;
      if(tileW(x,y)!==SIDE||(!force&&nearAnyPlayer(x,y,10))||!los(x,y,door[0],door[1]))continue;ped=makePed(x,y,false);peds.push(ped);break;}if(!ped)return null;}
  ped.goCar={c,side,t:0,et:-1};c.leaving=ped;W4.stats.leave++;return ped;}
function w4NearFill(){const vr=Math.hypot(LW,LH)/2/S;let n=0,o=0;for(const st of W4.stalls){if(st.kind!=='curb'||!st.near)continue;if(Math.hypot(st.x-focus.x,st.y-focus.y)>vr+120)continue;n++;if(st.car||st.res)o++;}return n?o/n:.5;}
function w4TryLeave(){if(w4NearFill()<.3)return false;const vr=Math.hypot(LW,LH)/2/S;let n=0;for(const c of cars)if(c.driver==='ai')n++;if(n>=TRAFFIC+4)return false;
  const cand=[];for(const st of W4.stalls){if(st.kind!=='curb'||!st.car||!st.car.rest)continue;const d=Math.hypot(st.x-focus.x,st.y-focus.y);if(d<vr+40&&d>50)cand.push(st.car);}
  for(let i=0;i<8&&cand.length;i++){const c=cand.splice(Math.floor(R()*cand.length),1)[0];if(w4StartLeave(c))return true;}return false;}
function w4PedToCar(p,dt){const g2=p.goCar,c=g2.c;g2.t+=dt;
  const ok=cars.includes(c)&&c.rest&&!c.towed&&c.leaving===p&&!(W4.scene&&W4.scene.car===c)&&p.state!=='flee'&&g2.t<30;
  if(!ok){p.goCar=null;if(c.leaving===p)c.leaving=null;if(g2.et<0)W4.stats.leaveAbort++;return false;}
  if(g2.et<0){let dr=w4Door(c,g2.side,4.5),fin=true;const S=c.curb&&c.curb.strip;
    if(S){const v=S.ax==='v',pa=v?p.y:p.x,pl2=((v?p.x:p.y)-S.curb)*S.s,da=(v?dr[1]:dr[0])-pa,wp=S.curb+S.s*26;if(Math.abs(da)>4){fin=false;if(pl2<23)dr=v?[wp,p.y]:[p.x,wp];else dr=v?[wp,dr[1]]:[dr[0],wp];}}
    const dx=dr[0]-p.x,dy=dr[1]-p.y,d=Math.hypot(dx,dy);
    if(!fin&&d<=2.5){p.x=dr[0];p.y=dr[1];return true;}
    if(d>2.5){const sp=Math.min(d,40*dt);p.x+=dx/d*sp;p.y+=dy/d*sp;p.a=Math.atan2(dy,dx);p.walk+=dt*9;return true;}
    g2.et=0;c.doorT=1.1;c.doorSide=g2.side;}
  g2.et+=dt;p.a=Math.atan2(c.y-p.y,c.x-p.x);if(g2.et>.6){p._rm=true;p.goCar=null;c.leaving=null;W4.stats.leaveIn++;w4PullOut(c,1.5);}return true;}
// ---- a traffic car pulls into a free stall, parks, and the driver walks off ----
function w4TryPark(){const vr=Math.hypot(LW,LH)/2/S,cs=cars.filter(c=>c.driver==='ai'&&c.ai&&c.ai.mode==='traffic'&&!c.ai.pull&&!c.ai.park&&!c.ai.job&&!c.ai.scene&&!(c.ai.panic>0)&&!c.tow&&c.type!=='tow'&&c.type!=='ambulance'&&c.type!=='police'&&!c.everPlayer&&Math.hypot(c.x-focus.x,c.y-focus.y)<vr+120);
  while(cs.length){const c=cs.splice(Math.floor(R()*cs.length),1)[0],ai=c.ai,d=ai.dir,L=ai.L;if(!L||L.offs.length!==2||!ai.init||ai.ov||ai.lo!==ai.home||ai.revT>0||ai.pushT>0)continue;const fx=DX[d],fy=DY[d];
    if(Math.abs(angDiff(c.a,d*PI/2))>.2)continue;const nx=nextNode(c);
    for(const S of W4.strips){if(S.L!==L||S.dir!==d)continue;for(const st of S.stalls){if(st.car||st.res)continue;const dx=st.x-c.x,dy=st.y-c.y,al=dx*fx+dy*fy,lt=-dx*fy+dy*fx;
      if(al<70||al>240||lt<15||lt>40)continue;if(nx&&nx.dE<al+20)continue;if(!w4Free(st.x,st.y,st.a,c.L+16,c.W+2,c))continue;
      ai.park={st,ph:'app',t:0};st.res=c;W4.stats.park++;return true;}}}return false;}
function w4ParkDrive(c,dt,o){const ai=c.ai,P=ai.park,st=P.st,d=ai.dir,fx=DX[d],fy=DY[d];P.t+=dt;
  const al=(st.x-c.x)*fx+(st.y-c.y)*fy;
  if(st.car||st.res!==c||P.t>16){if(st.res===c)st.res=null;ai.park=null;ai.init=false;W4.stats.parkAbort++;return o(c,dt);}
  if(P.ph==='app'){if(ai.ov){if(st.res===c)st.res=null;ai.park=null;W4.stats.parkAbort++;return o(c,dt);}const ld0=laneAhead(c,al+24,0);if(ld0&&ld0.gap<al-8&&ld0.sp<20){if(st.res===c)st.res=null;ai.park=null;W4.stats.parkAbort++;return o(c,dt);}o(c,dt);const tgt=clamp(al*1.1,32,ai.cruise);if(c.vf>tgt+4)c.th=-1;else if(c.vf>tgt&&c.th>0)c.th=0;if(al<=50)P.ph='in';return;}
  if(P.ph==='in'){const tx=st.x+Math.cos(st.a)*16,ty=st.y+Math.sin(st.a)*16,diff=angDiff(Math.atan2(ty-c.y,tx-c.x),c.a),tgt=clamp(al*1.1+8,10,30);
    c.st=clamp(diff*3,-1,1);c.th=c.vf<tgt?1:(c.vf>tgt+6?-1:0);c.hb=false;if(al<4)P.ph='set';return;}
  c.st=clamp(angDiff(st.a,c.a)*3,-1,1);c.th=c.vf>2?-1:(c.vf<-2?1:0);c.hb=false;const k=Math.min(1,dt*4);c.x+=(st.x-c.x)*k;c.y+=(st.y-c.y)*k;c.a+=angDiff(st.a,c.a)*k;
  if(Math.hypot(st.x-c.x,st.y-c.y)<1.5&&Math.abs(c.vf)<4)w4ParkDone(c,st);}
function w4ParkDone(c,st){c.x=st.x;c.y=st.y;c.a=st.a;c.vx=c.vy=c.av=c.vf=0;c.th=c.st=0;c.braking=false;c.driver=null;c.ai=null;st.res=null;st.car=c;st.occ=true;c.curb=st;c.rest=c.hp>=c.maxHp;
  const side=w4SideOf(c),dr=w4Door(c,side,5);c.doorT=1.1;c.doorSide=side;const p=makePed(dr[0],dr[1],false);p.exitT=.75;p.a=st.a+(R()<.5?0:PI);peds.push(p);W4.stats.parkDone++;}
hookWrap('aiTraffic','v4w.aiTraffic',(o=>function(c,dt){const ai=c.ai;if(ai&&ai.pull){w4Pull(c,dt);return;}if(ai&&ai.park){w4ParkDrive(c,dt,o);return;}o(c,dt);}));
// ---------------- player towing ----------------
function w4HookTarget(t){const h=w4Hitch(t);let best=null,bd=22;
  for(const c of cars){if(c===t||c.towed||c.tow||c.boat||(c.lvl|0)!==(t.lvl|0))continue;if(Math.abs(c.x-h[0])>50||Math.abs(c.y-h[1])>50||hasPlayerDriver(c))continue;const fx=Math.cos(c.a),fy=Math.sin(c.a);
    for(const e of[1,-1]){const d=Math.hypot(c.x+fx*e*c.L/2-h[0],c.y+fy*e*c.L/2-h[1]);if(d<bd){bd=d;best={c,end:e,d};}}}return best;}
function w4Drop(t){const c=t.tow;if(!c)return;
  // A player may have taken the driver's seat after the hook was attached.
  if(c.towed!==t||hasPlayerDriver(c)||!cars.includes(c)){
    // Do not impart the truck's velocity to someone else's vehicle.
    if(c.towed===t)c.towed=null;
    t.tow=null;
    w4Release(t);
    return;
  }
  w4Release(t,c);W4.stats.playerDrop++;sfx('door');
  const ch=nearestPOI('chop',c.x,c.y);if(ch&&!c.wreck&&!c._gone&&!c.lvl&&Math.hypot(ch.spot.x-c.x,ch.spot.y-c.y)<80){const v=Math.round((CAR_VALUE[c.type]||400)*.4);addMoney(v);W4.stats.chop++;
    const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);notify('CHOP SHOP PAID $'+v+' FOR THE TOWED '+CAR_TYPES[c.type].name,'money');sfx('pick');}
  else msg(CAR_TYPES[c.type].name+' DROPPED','#fc6',1.4);}
function w4TowAction(){const t=player.inCar;if(!t||t.type!=='tow'||interior||state!=='play')return false;
  if(t.tow){w4Drop(t);return true;}
  const hc=w4HookTarget(t);if(!hc){msg('BACK UP TO A CAR TO HOOK IT','#fc6',1.6);return false;}
  if(Math.hypot(t.vx,t.vy)>45){msg('SLOW DOWN TO HOOK UP','#fc6',1.4);return false;}const c=hc.c;
  if(c.driver==='ai'||c.driver==='cop'){if(Math.hypot(c.vx,c.vy)>20){msg("CAN'T HOOK A MOVING CAR",'#fc6',1.4);return false;}const cop=c.driver==='cop';ejectDriver(c);addHeat(cop?60:12);}
  w4Attach(t,c,hc.end);W4.stats.playerHook++;sfx('door');msg(CAR_TYPES[c.type].name+' HOOKED UP','#fc6',1.4);return true;}
hookWrap('onPress','v4w.onPress',(o=>function(code){if(code==='TowHook'){if(!menu&&!phone.open&&!fade)w4TowAction();return;}return o(code);}));
tryEnter=hookify('tryEnter',tryEnter);
hookWrap('tryEnter','v4w.tryEnter',(o=>function(){o();const c=player.inCar;if(c&&c.towed){const t=c.towed;const mine=W4.scene&&W4.scene.car===c;w4Release(t,c);if(c.everPlayer&&!mine)msg('GOT YOUR CAR BACK','#8f8',1.6);}
  if(c&&W4.scene&&(W4.scene.truck===c||W4.scene.car===c))w4EndScene(W4.scene,false);}));
layoutTouch=hookify('layoutTouch',layoutTouch);
hookWrap('layoutTouch','v4w.layoutTouch',(o=>function(){const out=o();const c=player.inCar;
  if(state==='play'&&!menu&&!phone.open&&!interior&&c&&c.type==='tow'&&(c.tow||W4.hookCand)){const D=DPRS,m=12*D,B=TS.B||60*D,BA=B*1.18,ax=W-m-BA/2,ay=H-m-BA/2;
    const slots=[[ax,ay-BA*1.1],[ax-BA*1.0,ay-BA*.9],[ax-BA*2.2,ay+BA*.06],[ax-BA*2.0,ay-BA*1.0]];const pos=pickTouchSlot(out,B/2,slots);
    out.push(tbtn('tow',pos[0],pos[1],B/2,c.tow?'DROP':'HOOK',{key:'TowHook',col:'#ffb020',sub:KL('tow')}));TS.btns=out;}
  return out;}));
