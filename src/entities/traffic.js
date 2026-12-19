// ---------------- v4t traffic AI: lanes, lights, stop signs, one-ways, passing ----------------
const RIGHT=d=>(d+1)%4,LEFT=d=>(d+3)%4;
const isV=d=>d===1||d===3,sgn=d=>(d===0||d===1)?1:-1;
function laneXY(L,o){return(L.i*P+o+.5)*T;}
function outerLane(L,d){const a=L.lanes[d];return(d===1||d===2)?a[0]:a[a.length-1];}
function innerLane(L,d){const a=L.lanes[d];return(d===1||d===2)?a[a.length-1]:a[0];}
// put a traffic car on the network: works out line / lane / direction from where it is and where it points
function trafficInit(c){const ai=c.ai,tx=Math.floor(c.x/T),ty=Math.floor(c.y/T),k=ty*N+tx;let best=null;
  const fx=Math.cos(c.a),fy=Math.sin(c.a);
  const tryL=(L,ax)=>{if(!L)return;const pos=ax==='v'?c.x:c.y,o=Math.floor(pos/T)-L.i*P;
    const dirs=Object.keys(L.lanes).map(Number);for(const d of dirs){const al=(isV(d)?fy:fx)*sgn(d);const lanes=L.lanes[d];let lo=lanes.reduce((b,v)=>Math.abs(v-o)<Math.abs(b-o)?v:b,lanes[0]);
      const dist=Math.abs(laneXY(L,lo)-pos);const sc=-al*2+dist/T;if(!best||sc<best.sc)best={sc,L,d,lo};}};
  if(vAt[k]>=0)tryL(VL[vAt[k]],'v');if(hAt[k]>=0)tryL(HL[hAt[k]],'h');
  if(!best){// off the network: nearest line either way
    let bv=null,bh=null;for(const L of VL)if(L&&(!bv||Math.abs(laneXY(L,(L.mn+L.mx)/2)-c.x)<Math.abs(laneXY(bv,(bv.mn+bv.mx)/2)-c.x)))bv=L;
    for(const L of HL)if(L&&(!bh||Math.abs(laneXY(L,(L.mn+L.mx)/2)-c.y)<Math.abs(laneXY(bh,(bh.mn+bh.mx)/2)-c.y)))bh=L;
    if(Math.abs(laneXY(bv,0)-c.x)<Math.abs(laneXY(bh,0)-c.y))tryL(bv,'v');else tryL(bh,'h');}
  ai.L=best.L;ai.dir=best.d;ai.lo=best.lo;ai.home=best.lo;ai.last=-1;ai.plan=null;ai.ov=null;ai.lcT=0;ai.still=0;ai.waitT=0;ai.pushT=0;ai.init=true;}
function nextNode(c){const ai=c.ai,d=ai.dir,s=isV(d)?c.y:c.x,sg=sgn(d),list=isV(d)?vN[ai.L.i]:hN[ai.L.i];if(!list)return null;
  if(sg>0){for(const nd of list){if(nd.id===ai.last)continue;const a=isV(d)?nd.y0:nd.x0,b=isV(d)?nd.y1:nd.x1;if(b>s)return{nd,entry:a,exit:b,dE:a-s};}}
  else{for(let i=list.length-1;i>=0;i--){const nd=list[i];if(nd.id===ai.last)continue;const a=isV(d)?nd.y0:nd.x0,b=isV(d)?nd.y1:nd.x1;if(a<s)return{nd,entry:b,exit:a,dE:s-b};}}
  return null;}
function canGo(nd,d){// is there road leaving node nd in direction d (and legal)?
  if(isV(d)){const L=nd.V,list=vN[nd.ix],i=list.indexOf(nd);if(!L.lanes[d])return false;return d===1?i<list.length-1:i>0;}
  const L=nd.H,list=hN[nd.iy],i=list.indexOf(nd);if(!L.lanes[d])return false;return d===0?i<list.length-1:i>0;}
function planAt(c,nd){const d=c.ai.dir,opts=[];
  if(canGo(nd,d))opts.push([d,.5]);if(canGo(nd,RIGHT(d)))opts.push([RIGHT(d),.27]);if(canGo(nd,LEFT(d)))opts.push([LEFT(d),.23]);
  if(!opts.length&&canGo(nd,(d+2)%4))opts.push([(d+2)%4,1]);if(!opts.length)return null;
  let tot=opts.reduce((a,o)=>a+o[1],0),r=R()*tot,nd2=opts[0][0];for(const [o,w] of opts){if((r-=w)<=0){nd2=o;break;}}
  const L2=isV(nd2)?nd.V:nd.H,lo=nd2===d?(L2.lanes[nd2].includes(c.ai.lo)?c.ai.lo:outerLane(L2,nd2)):nd2===RIGHT(d)?outerLane(L2,nd2):nd2===LEFT(d)?innerLane(L2,nd2):outerLane(L2,nd2);
  return{id:nd.id,dir:nd2,L:L2,lo};}
// obstacle in a lane band ahead of car c (heading a), lateral offset lat from c's centre; returns gap/obj/speed
function laneAhead(c,look,lat,ignorePeds){const fx=Math.cos(c.a),fy=Math.sin(c.a);let best=null,bg=1e9;
  for(const o of cars){if(o===c)continue;const dx=o.x-c.x,dy=o.y-c.y;if(Math.abs(dx)>look+30||Math.abs(dy)>look+30)continue;
    const f=dx*fx+dy*fy,l=-dx*fy+dy*fx-lat,ra=o.a-c.a,cs=Math.abs(Math.cos(ra)),sn=Math.abs(Math.sin(ra)),hl=cs*o.W/2+sn*o.L/2,ha=cs*o.L/2+sn*o.W/2;
    if(Math.abs(l)>c.W/2+hl-3)continue;const gap=f-ha-c.L/2;if(f<=0||gap>look)continue;if(gap<bg){bg=gap;best=o;}}
  if(!ignorePeds){for(const p of peds){if(p.dead)continue;const dx=p.x-c.x,dy=p.y-c.y;if(Math.abs(dx)>look+20||Math.abs(dy)>look+20)continue;const f=dx*fx+dy*fy,l=-dx*fy+dy*fx-lat;
      if(f>0&&Math.abs(l)<11){const gap=f-c.L/2-4;if(gap<bg&&gap<look){bg=gap;best=p;}}}
    for(const q of players)if(onFootAtLevel(q,c.lvl)){const dx=q.x-c.x,dy=q.y-c.y,f=dx*fx+dy*fy,l=-dx*fy+dy*fx-lat;if(f>0&&Math.abs(l)<11){const gap=f-c.L/2-4;if(gap<bg&&gap<look){bg=gap;best=q;}}}}
  if(!best)return null;const sp=best.vx!==undefined?(best.vx*fx+best.vy*fy):0;return{gap:bg,o:best,sp};}
// clear stretch in a neighbouring lane? (lat = lateral offset of that lane, from -back to +fwd along c)
function laneClear(c,lat,back,fwd){const fx=Math.cos(c.a),fy=Math.sin(c.a);
  // Project the full lane rectangle onto both world axes. A pull-out
  // may need substantially more room behind the car than in front of it.
  const length=Math.max(back,fwd),width=Math.abs(lat)+20;
  const maxX=length*Math.abs(fx)+width*Math.abs(fy),maxY=length*Math.abs(fy)+width*Math.abs(fx);
  for(const o of cars){if(o===c||(o.lvl|0)!==(c.lvl|0))continue;const dx=o.x-c.x,dy=o.y-c.y;if(Math.abs(dx)>maxX||Math.abs(dy)>maxY)continue;const f=dx*fx+dy*fy,l=-dx*fy+dy*fx-lat;if(Math.abs(l)<20&&f>-back&&f<fwd)return false;}
  for(const q of players)if(onFootAtLevel(q,c.lvl)){const dx=q.x-c.x,dy=q.y-c.y,f=dx*fx+dy*fy,l=-dx*fy+dy*fx-lat;if(Math.abs(l)<14&&f>-back&&f<fwd)return false;}
  return true;}
function boxBusy(nd,me){for(const o of cars){if(o===me||o.wreck||(o.ai&&o.ai.waiting))continue;if(o.x>nd.x0&&o.x<nd.x1&&o.y>nd.y0&&o.y<nd.y1)return true;}return false;}
const latOf=(c,L,o)=>{// signed lateral offset (c's left-hand frame) of lane o relative to the car
  const fx=Math.cos(c.a),fy=Math.sin(c.a),p=laneXY(L,o);return L.ax==='v'?-(p-c.x)*fy:(p-c.y)*fx;};
function aiTraffic(c,dt){const ai=c.ai;if(!V4READY){c.th=0;c.st=0;return;}if(!ai.init)trafficInit(c);
  let d=ai.dir,L=ai.L,sg=sgn(d);const sp=c.vf,s=isV(d)?c.y:c.x;
  ai.lcT-=dt;if(ai.panic>0)ai.panic-=dt;
  // ---- what is the next intersection, and what do we do there
  let nx=nextNode(c),nd=nx&&nx.nd;
  if(!nx){// end of the line (should only happen after being shoved): turn around
    const back=(d+2)%4;if(L.lanes[back]){ai.dir=back;ai.lo=outerLane(L,back);ai.home=ai.lo;}ai.last=-1;d=ai.dir;sg=sgn(d);nx=nextNode(c);nd=nx&&nx.nd;}
  if(nd&&(!ai.plan||ai.plan.id!==nd.id)&&nx.dE<170)ai.plan=planAt(c,nd);
  const plan=ai.plan&&nd&&ai.plan.id===nd.id?ai.plan:null;
  // in the box: commit, and turn when we reach the new lane
  const inBox=nx&&nx.dE<0;
  if(inBox&&plan&&plan.dir!==d){const tgt=laneXY(plan.L,plan.lo),along=(tgt-s)*sg;
    if(along<(plan.dir===RIGHT(d)?16:12)){ai.last=nd.id;ai.dir=plan.dir;ai.L=plan.L;ai.lo=plan.lo;ai.home=plan.lo;ai.plan=null;ai.ov=null;ai.waitT=0;d=ai.dir;L=ai.L;sg=sgn(d);}}
  else if(inBox&&(!plan||plan.dir===d)&&nx.exit!==undefined&&(nx.exit-s)*sg<c.L*.5){ai.last=nd.id;ai.plan=null;ai.waitT=0;}
  // ---- steering: follow lane centre (+ lane-change / overtake offset)
  const lane=laneXY(L,ai.lo);let tx,ty;if(isV(d)){tx=lane;ty=c.y+sg*44;}else{tx=c.x+sg*44;ty=lane;}
  const diff=angDiff(Math.atan2(ty-c.y,tx-c.x),c.a);
  // ---- speed: cruise, curves, controls, following
  let target=ai.cruise;const turnSoon=plan&&plan.dir!==d&&nx.dE<70;if(turnSoon)target=Math.min(target,62);if(Math.abs(diff)>.4)target*=.6;if(Math.abs(diff)>1.6)target=Math.min(target,24);
  const ign=ai.panic>0;ai.waiting=false;let hardCap=1e9;
  const stopProf=dist=>dist<=1?0:Math.sqrt(2*300*dist);
  if(nd&&!inBox&&!ign){const sl=nx.dE-(nd.stopBack||T)-c.L/2-1;   // distance from front bumper to stop line
    if(nd.ctrl==='light'){const st=lightState(nd,isV(d));
      let stop=st==='r'||(st==='y'&&sl>sp*sp/(2*420)+4);
      // don't block the box: a car stopped just past it in our lane
      if(!stop&&plan&&plan.dir===d){const ex=laneAhead(c,nx.dE+(nd.x1-nd.x0)+c.L+30,latOf(c,L,ai.lo),true);if(ex&&ex.gap>nx.dE-c.L/2&&ex.sp<25&&ex.gap<nx.dE+Math.abs(isV(d)?nd.y1-nd.y0:nd.x1-nd.x0)+12){const parked=ex.o.ai&&(ex.o.ai.scene||ex.o.ai.mode==='onscene'||ex.o.ai.mode==='crash');ai.boxW=parked?(ai.boxW||0)+dt:0;if(!(parked&&ai.boxW>6))stop=true;}}
      const boxD=nx.dE-c.L/2-3;
      if(stop&&sl>-6){hardCap=stopProf(sl);target=Math.min(target,hardCap);ai.waiting=sl<40;}
      else if(st==='r'&&sp<30&&boxD>Math.max(0,sp)*sp/(2*420)+1){hardCap=stopProf(boxD);target=Math.min(target,hardCap);ai.waiting=true;}
      else if(st==='r'&&sp<15&&nx.dE>-2){target=0;hardCap=0;ai.waiting=true;}}
    else if(nd.ctrl==='stop'){if(ai.stopped!==nd.id){if(ai.waitT<=5)hardCap=stopProf(sl);target=Math.min(target,stopProf(sl));if(sl<10){ai.waiting=true;if(Math.abs(sp)<14){ai.waitT+=dt;if(!nd.q.includes(c))nd.q.push(c);}}
        nd.q=nd.q.filter(o=>cars.includes(o)&&o.ai&&o.ai.plan&&o.ai.plan.id===nd.id&&o.ai.stopped!==nd.id);
        if(ai.waitT>.55&&((nd.q[0]===c&&!boxBusy(nd,c))||ai.waitT>5)){ai.stopped=nd.id;nd.q=nd.q.filter(o=>o!==c);}}}
    else if(sl<30&&(ai.yieldT||0)<4&&boxBusy(nd,c)){target=Math.min(target,stopProf(sl+8));ai.waiting=true;if(Math.abs(sp)<10)ai.yieldT=(ai.yieldT||0)+dt;}
    else if(sl>=30)ai.yieldT=0;}
  if(!(nd&&ai.stopped===nd.id)&&!(nd&&nd.ctrl==='stop'))ai.waitT=0;
  // following
  const myLat=latOf(c,L,ai.lo),look=40+Math.max(0,sp)*.55;let lead=ai.pushT>0?null:laneAhead(c,look+20,0);
  if(lead){const v=lead.gap<9?0:Math.max(0,lead.sp)+ (lead.gap-16)*2.2;target=Math.min(target,Math.max(0,v));if(lead.gap<36&&lead.o.ai&&(lead.o.ai.waiting||lead.o.ai.queued)&&Math.cos(lead.o.a-c.a)>.5)ai.queued=true;else ai.queued=false;}else ai.queued=false;
  // ---- lane changes (same direction) and overtaking (oncoming lane on a two-lane road)
  const lanes=L.lanes[d],slowLead=lead&&lead.gap<70&&lead.sp<ai.cruise*.7&&!(lead.o.ai&&lead.o.ai.waiting&&ai.waiting);
  if(ai.lcT<=0&&!ai.ov&&lanes.length>1&&slowLead&&!(nx&&nx.dE<50)){
    const i=lanes.indexOf(ai.lo);for(const j of[i-1,i+1]){if(j<0||j>=lanes.length)continue;const lt=latOf(c,L,lanes[j]);
      if(laneClear(c,lt,c.L+24,lead.gap+c.L+30)){const a2=laneAhead(c,look+40,lt);if(!a2||a2.gap>lead.gap+18){ai.lo=lanes[j];ai.lcT=2.2;ai.passes=(ai.passes||0)+1;PASSES++;break;}}}}
  else if(ai.lcT<=0&&!ai.ov&&lanes.length>1&&!lead&&ai.lo!==ai.home&&lanes.includes(ai.home)){const lt=latOf(c,L,ai.home);if(laneClear(c,lt,c.L+30,110)){ai.lo=ai.home;ai.lcT=2;}}
  // pre-position for a planned turn on multi-lane roads
  if(plan&&plan.dir!==d&&lanes.length>1&&ai.lcT<=0&&nx.dE<220&&nx.dE>50){const want=plan.dir===RIGHT(d)?outerLane(L,d):innerLane(L,d);if(ai.lo!==want){const i=lanes.indexOf(ai.lo),j=i+(lanes.indexOf(want)>i?1:-1),lt=latOf(c,L,lanes[j]);if(laneClear(c,lt,c.L+20,60)){ai.lo=lanes[j];ai.lcT=1.6;}}}
  // overtake a stopped obstacle on a two-way road with one lane each way
  const opp=L.lanes[(d+2)%4];
  if(!ai.ov&&lanes.length===1&&opp&&lead&&lead.gap<40&&Math.abs(sp)<12&&!ai.waiting){const o=lead.o,stuckO=!o.ai||!o.driver||o.wreck||o===player.inCar||(o.ai&&!o.ai.waiting&&(o.ai.still||0)>2.5)||(o.ai&&o.ai.mode!=='traffic');
    ai.blockT=(ai.blockT||0)+dt;
    if(stuckO&&ai.blockT>1.4&&!(nx&&nx.dE<90)){const oo=innerLane(L,(d+2)%4),lt=latOf(c,L,oo);if(laneClear(c,lt,12,230)){ai.ov={lo:oo,t:5,home:ai.lo};ai.lo=oo;ai.blockT=0;OVERTAKES++;}}}
  else if(!lead||lead.gap>40)ai.blockT=0;
  if(ai.ov){ai.ov.t-=dt;const back=latOf(c,L,ai.ov.home);const oncoming=laneAhead(c,90,latOf(c,L,ai.lo),true);
    if((ai.ov.t<4&&laneClear(c,back,c.L+6,36))||ai.ov.t<=0||(oncoming&&oncoming.sp<0&&oncoming.gap<60&&laneClear(c,back,8,30))){ai.lo=ai.ov.home;ai.ov=null;}
    else if(oncoming&&oncoming.sp<0)target=Math.min(target,40);}
  if(ign&&!ai.dest)target=Math.max(target,Math.min(c.max*.8,ai.cruise*2));
  // anti-gridlock: if nothing has moved for a long time, creep through
  if(Math.abs(sp)<6&&!ai.waiting&&!ai.queued)ai.still+=dt;else if(Math.abs(sp)>20)ai.still=Math.max(0,ai.still-dt*2);
  if(ai.pushT>0){ai.pushT-=dt;target=Math.min(Math.max(target,45),hardCap);}else if(ai.still>7){ai.pushT=1.6;ai.still=3;}
  // nose to nose with another car (after a shove or a botched overtake): back off and re-seat on the network
  const headOn=lead&&lead.gap<30&&Math.cos(lead.o.a-c.a)<-.3;if(headOn&&Math.abs(sp)<8)ai.hoT=(ai.hoT||0)+dt;else ai.hoT=0;
  if(ai.hoT>1.5&&!(ai.revT>0)){ai.revT=.9+(c.id%3)*.3;ai.hoT=0;}
  if(ai.revT>0){ai.revT-=dt;c.th=-1;c.st=-clamp(diff*3,-1,1);c.hb=false;if(ai.revT<=0)ai.init=false;return;}
  c.th=target<2?(sp>4?-1:0):(sp<target-5?1:(sp>target+12?-1:0));c.st=clamp(diff*3,-1,1);c.hb=false;}
let PASSES=0,OVERTAKES=0,REDRUNS=0;
// ---------------- spawning on legal lanes; countryside is quieter ----------------
function spawnTraffic(r0,r1,police){if(!V4READY)return;const s=ringTile(r0,r1,(t,tx,ty)=>{const k=ty*N+tx;return t===ROAD&&NODEAT[k]<0&&(vAt[k]>=0)!==(hAt[k]>=0);});if(!s)return;
  if(isRuralT(s.tx,s.ty)&&R()<.7)return;
  const k=s.ty*N+s.tx,ax=vAt[k]>=0?'v':'h',L=ax==='v'?VL[vAt[k]]:HL[hAt[k]],o=(ax==='v'?s.tx:s.ty)-L.i*P;
  const dirs=Object.keys(L.lanes).map(Number).filter(dd=>L.lanes[dd].includes(o));if(!dirs.length)return;const dir=pick(dirs);
  const x=ax==='v'?laneXY(L,o):s.x,y=ax==='v'?s.y:laneXY(L,o);if(carNear(x,y,48))return;
  {const nx=nextNode({x,y,ai:{dir,L,last:-1}});if(nx&&nx.nd.ctrl!=='none'&&nx.dE<170)return;}
  const rural=isRuralT(s.tx,s.ty),type=police?'police':rural?pick(['van','van','sedan','sedan','sport']):pick(['sedan','sedan','sport','van','taxi','sedan','van']);
  const c=makeCar(type,x,y,dir*PI/2);c.driver=police?'cop':'ai';
  c.ai={mode:'traffic',dir,cruise:rural?rr(150,200):rr(95,145),blockT:0,panic:0,stuck:0,rev:0,navT:0,nav:null};trafficInit(c);c.ai.dir=dir;c.ai.L=L;c.ai.lo=o;c.ai.home=o;
  c.vx=DX[dir]*c.ai.cruise*.8;c.vy=DY[dir]*c.ai.cruise*.8;cars.push(c);}
spawnPed=hookify('spawnPed',spawnPed);
hookWrap('spawnPed','v4c.spawnPed',(o=>function(r0,r1){const n=peds.length;o(r0,r1);if(peds.length>n){const p=peds[peds.length-1];if(isRuralT(Math.floor(p.x/T),Math.floor(p.y/T))&&R()<.75)peds.pop();}}));

// ---------------- running a red in front of a cop; GPS over the road graph; safe start position ----------------
let redBox=-1,redCool=0;
function checkRedRun(dt){redCool-=dt;const c=player.inCar;if(!c||state!=='play'||interior){redBox=-1;return;}
  const k=Math.floor(c.y/T)*N+Math.floor(c.x/T),id=k>=0&&k<N*N?NODEAT[k]:-1;
  if(id!==redBox){if(id>=0){const nd=NODES[id],sp=Math.hypot(c.vx,c.vy);
      if(nd.ctrl==='light'&&sp>70){const vert=Math.abs(c.vy)>Math.abs(c.vx),st=lightState(nd,vert);
        if(st==='r'){REDRUNS++;if(redCool<=0&&copWitness(c.x,c.y)){redCool=8;addHeat(32);msg('RAN A RED LIGHT IN FRONT OF A COP!','#f66',2);}}}}
    redBox=id;}}
hookWrap('update','v4d.checkRedRun',(o=>function(dt){o(dt);if(state==='play')checkRedRun(dt);}));
// Walking and boating keep the original undirected map hints. Driving uses
// the same legal turns and reverse distances as responding police cars.
const NADJ=NODES.map(()=>[]);for(const k in vN){const l=vN[k];for(let i=0;i+1<l.length;i++){NADJ[l[i].id].push(l[i+1].id);NADJ[l[i+1].id].push(l[i].id);}}
for(const k in hN){const l=hN[k];for(let i=0;i+1<l.length;i++){NADJ[l[i].id].push(l[i+1].id);NADJ[l[i+1].id].push(l[i].id);}}
function nearestNode(x,y){let b=null,bd=1e18;for(const nd of NODES){const d=(nd.cx-x)**2+(nd.cy-y)**2;if(d<bd){bd=d;b=nd;}}return b;}
const _rc={k:'',p:null};
function routePts(t){
  const s={x:focus.x,y:focus.y};
  if(player.inCar&&!player.inCar.boat)return drivingRoute(s,t);
  const a=nearestNode(s.x,s.y),b=nearestNode(t.x,t.y);
  if(!a||!b)return[s,t];
  const key='walk:'+a.id+'>'+b.id;
  if(_rc.k!==key){const prev=new Int16Array(NODES.length).fill(-1),q=[a.id];prev[a.id]=a.id;
    for(let i=0;i<q.length;i++){const u=q[i];if(u===b.id)break;for(const v of NADJ[u])if(prev[v]<0){prev[v]=u;q.push(v);}}
    const path=[];if(prev[b.id]>=0){let u=b.id;while(u!==a.id){path.push(NODES[u]);u=prev[u];}path.push(a);path.reverse();}
    _rc.k=key;_rc.p=path.map(n=>({x:n.cx,y:n.cy}));}
  return[s,..._rc.p,t];}

// Snap a mid-block position to a road segment. On a one-way, the first
// intersection must be downstream and the last one upstream of the goal.
const gpsStreets=[];
function gpsAnchor(p,departure){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>=WORLD||p.y>=WORLD)return null;
  const id=NODEAT[Math.floor(p.y/T)*N+Math.floor(p.x/T)];
  // A wide intersection can cover part of a block. Only snap its exact
  // center here, otherwise a short trip could double back past its target.
  if(id>=0&&p.x===NODES[id].cx&&p.y===NODES[id].cy)return {x:p.x,y:p.y,nodes:[NODES[id]]};
  // East and south enumerate every physical street once, including those
  // whose only legal direction is west or north.
  if(!gpsStreets.length)for(const a of NODES)for(let dir=0;dir<2;dir++){
    const b=alNb(a,dir);
    if(!b)continue;
    const forward=canGo(a,dir),reverse=canGo(b,dir+2);
    if(forward||reverse)gpsStreets.push({a,b,forward,reverse});
  }
  let street=null,dist=Infinity,x,y;
  for(const edge of gpsStreets){
    const px=clamp(p.x,edge.a.cx,edge.b.cx),py=clamp(p.y,edge.a.cy,edge.b.cy);
    const d=(px-p.x)**2+(py-p.y)**2;
    if(d<dist){street=edge;dist=d;x=px;y=py;}
  }
  if(!street)return null;
  const {a,b,forward,reverse}=street;
  if(x===a.cx&&y===a.cy)return {x,y,nodes:[a]};
  if(x===b.cx&&y===b.cy)return {x,y,nodes:[b]};
  const nodes=[];
  if(forward)nodes.push(departure?b:a);
  if(reverse)nodes.push(departure?a:b);
  return {x,y,street,nodes};
}
function drivingRoute(s,t){
  const from=gpsAnchor(s,true),to=gpsAnchor(t,false);
  if(!from||!to)return [];
  const path=[s];
  if(from.street)path.push({x:from.x,y:from.y});
  // A destination farther along this very street needs no detour through
  // an intersection. In the opposite direction a one-way still needs a loop.
  const delta=to.x-from.x+to.y-from.y;
  const direct=from.street&&from.street===to.street&&
    ((delta>=0&&from.street.forward)||(delta<=0&&from.street.reverse));
  if(!direct){
    let start,end,dist,cost=Infinity;
    for(const b of to.nodes){
      const D=alDist(b.id);
      for(const a of from.nodes){
        if(D[a.id]>=999)continue;
        // alDist counts blocks. Include both partial blocks when choosing
        // between the two legal approaches on a two-way street.
        const score=D[a.id]*P*T+Math.abs(a.cx-from.x)+Math.abs(a.cy-from.y)+
          Math.abs(b.cx-to.x)+Math.abs(b.cy-to.y);
        if(score<cost){start=a;end=b;dist=D;cost=score;}
      }
    }
    if(!start)return []; // No legal road path. The HUD still shows the destination.
    const key='drive:'+start.id+'>'+end.id;
    if(_rc.k!==key){
      const points=[{x:start.cx,y:start.cy}];
      let node=start;
      while(node!==end){
        let next=null;
        for(let dir=0;dir<4;dir++){
          if(!canGo(node,dir))continue;
          const candidate=alNb(node,dir);
          if(candidate&&dist[candidate.id]===dist[node.id]-1){next=candidate;break;}
        }
        if(!next)return [];
        points.push({x:next.cx,y:next.cy});
        node=next;
      }
      _rc.k=key;_rc.p=points;
    }
    path.push(..._rc.p);
  }
  if(to.street)path.push({x:to.x,y:to.y});
  path.push(t);
  return path;
}
// never start on something solid / off the map
hookWrap('startGame','v4d.startGame',(o=>function(...a){const r=o(...a);const p=player;if(p.x<8||p.y<8||p.x>WORLD-8||p.y>WORLD-8||solid(tileW(p.x,p.y))){const s={x:(5*P-1+.5)*T,y:(4*P+6+.5)*T};p.x=s.x;p.y=s.y;}return r;}));
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get roads(){return{NODES,VL,HL,N,CITYN,PASSES,OVERTAKES,REDRUNS,lightState,isRuralT,districtAt,nodeAt:k=>NODEAT[k]};}}));
