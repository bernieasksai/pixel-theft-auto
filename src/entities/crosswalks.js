// ---------------- v6p: pedestrians cross the street (zebra crossings + some jaywalking); drivers stop for them (most of the time) ----------------
const PX_CFG={every:[1.4,3.2],near:130,tryXw:.3,jay:.05,jayNight:.35,jayBeach:2.2,waitMax:9,jayWait:4,loose:.12,
  rude:.06,rudeNight:.06,rudeGang:.5,hornCd:2.2};
const PX={xw:[],stats:{starts:0,xw:0,jay:0,done:0,abort:0,unstick:0,dodge:0,lightWait:0,goLight:0,goAgainst:0,enc:0,yields:0,rudePass:0,honks:0,swerves:0}};
// crossings: the tile row/column just outside each city intersection, sidewalk to sidewalk (exactly where the zebra paint is)
(function pxBuild(){if(typeof NODES==='undefined')return;const tW=(tx,ty)=>tileAt(tx,ty);
  const road=(tx,ty)=>tW(tx,ty)===ROAD&&NODEAT[ty*N+tx]<0;
  for(const nd of NODES){if(!nd.city)continue;const X0=nd.x0/T,X1=nd.x1/T,Y0=nd.y0/T,Y1=nd.y1/T;
    // across the north-south road (walk along x), rows just above / below the box
    for(const ty of [Y0-1,Y1]){let ok=true;for(let tx=X0;tx<X1;tx++)if(!road(tx,ty)){ok=false;break;}
      if(ok&&walkable(tW(X0-1,ty))&&walkable(tW(X1,ty)))PX.xw.push({nd,ax:'v',vert:true,a:{x:(X0-1+.5)*T,y:(ty+.5)*T},b:{x:(X1+.5)*T,y:(ty+.5)*T}});}
    // across the east-west road (walk along y), columns just left / right of the box
    for(const tx of [X0-1,X1]){let ok=true;for(let ty=Y0;ty<Y1;ty++)if(!road(tx,ty)){ok=false;break;}
      if(ok&&walkable(tW(tx,Y0-1))&&walkable(tW(tx,Y1)))PX.xw.push({nd,ax:'h',vert:false,a:{x:(tx+.5)*T,y:(Y0-1+.5)*T},b:{x:(tx+.5)*T,y:(Y1+.5)*T}});}}
  for(const w of PX.xw){w.mx=(w.a.x+w.b.x)/2;w.my=(w.a.y+w.b.y)/2;w.len=Math.hypot(w.b.x-w.a.x,w.b.y-w.a.y);}})();
const pxBeach=(x,y)=>{try{const d=DISTRICTS[districtAt(x,y)];return !!(d&&DN_NIGHTLIFE.has(d.name));}catch(e){return false;}};
const pxDark=()=>typeof DN!=='undefined'&&DN.dark>.5;
// a car moving toward point (x,y), within r: returns the soonest-arriving one's time to reach it (s) or 99
function pxCarEta(x,y,r,me){let best=99;for(const c of cars){if(c.wreck)continue;if(me&&c.ai&&c.ai.pxP===me&&!c.ai.rude)continue;// that driver is already stopping for me
    const v=Math.hypot(c.vx,c.vy);if(v<22)continue;const dx=x-c.x,dy=y-c.y;if(Math.abs(dx)>r||Math.abs(dy)>r)continue;
    const d=Math.hypot(dx,dy)||1;if((dx*c.vx+dy*c.vy)/(v*d)<.75)continue;const lat=Math.abs(-dx*c.vy+dy*c.vx)/v;if(lat>30)continue;best=Math.min(best,d/v);}return best;}
function pxCarWaiting(x,y,r){for(const c of cars){const ai=c.ai;if(!ai||!(ai.pxWT>2.2))continue;if(Math.abs(c.x-x)<r&&Math.abs(c.y-y)<r)return true;}return false;}
const pxOkPed=p=>!p.dead&&!p.cop&&p.state==='wander'&&!(p.down>0)&&!p.ko&&!p.__t&&!(p.lvl|0)&&!p.goCar&&!p.thief&&!(p.calling>0)&&!p.hostile&&!p.job&&!p.inCar&&!p.ride;
function pxLineWalk(x0,y0,x1,y1){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/8);for(let i=1;i<=n;i++){const t=tileW(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n);if(!walkable(t))return false;}return true;}
function pxStart(p,o){p.xing=Object.assign({ph:'app',t:0,wt:0,back:false},o);PX.stats.starts++;if(o.kind==='xw')PX.stats.xw++;else if(o.kind==='jay')PX.stats.jay++;}
function pxDecide(p){const tx=Math.floor(p.x/T),ty=Math.floor(p.y/T);if(tileAt(tx,ty)===ROAD)return;if(isRuralT(tx,ty))return;
  // zebra crossing nearby along the same sidewalk strip
  if(R()<PX_CFG.tryXw){let best=null,bd=PX_CFG.near;
    for(const w of PX.xw){if(Math.abs(w.mx-p.x)>PX_CFG.near+80||Math.abs(w.my-p.y)>PX_CFG.near+80)continue;
      for(const [s,e] of [[w.a,w.b],[w.b,w.a]]){const dx=s.x-p.x,dy=s.y-p.y;if(Math.abs(dx)>14&&Math.abs(dy)>14)continue;const d=Math.hypot(dx,dy);if(d<bd&&pxLineWalk(p.x,p.y,s.x,s.y)){bd=d;best={w,s,e};}}}
    if(best){pxStart(p,{kind:'xw',w:best.w,sx:best.s.x,sy:best.s.y,ex:best.e.x,ey:best.e.y,loose:R()<PX_CFG.loose});return;}}
  // jaywalk straight across mid-block
  let jay=PX_CFG.jay;if(pxDark())jay*=PX_CFG.jayNight;if(pxBeach(p.x,p.y))jay*=PX_CFG.jayBeach;
  if(R()<jay){const d0=ri(0,3);for(let k=0;k<4;k++){const d=(d0+k)%4,nx=tx+DX[d],ny=ty+DY[d];if(tileAt(nx,ny)!==ROAD||NODEAT[ny*N+nx]>=0)continue;
      let j=1;while(j<12&&tileAt(tx+DX[d]*j,ty+DY[d]*j)===ROAD&&NODEAT[(ty+DY[d]*j)*N+tx+DX[d]*j]<0)j++;
      const fx=tx+DX[d]*j,fy=ty+DY[d]*j;if(j<2||j>=12||!walkable(tileAt(fx,fy)))continue;
      const sx=DX[d]?(tx+.5)*T:p.x,sy=DY[d]?(ty+.5)*T:p.y;pxStart(p,{kind:'jay',sx,sy,ex:DX[d]?(fx+.5)*T:sx,ey:DY[d]?(fy+.5)*T:sy,d});return;}}}
function pxEnd(p,ok){p.xing=null;if(ok)PX.stats.done++;else PX.stats.abort++;
  // carry on along the far sidewalk
  const tx=Math.floor(p.x/T),ty=Math.floor(p.y/T),opts=[];for(let d=0;d<4;d++)if(walkable(tileAt(tx+DX[d],ty+DY[d])))opts.push(d);
  if(opts.length)p.dir=pick(opts);p.t=rr(2,5);p.idle=false;p.pxT=rr(4,9);}
function pxMove(p,dt){const x=p.xing;x.t+=dt;let tx,ty,spd=p.spd||32;
  if(x.ph==='app'){tx=x.sx;ty=x.sy;if(Math.hypot(tx-p.x,ty-p.y)<4){x.ph='wait';x.wt=0;}if(x.t>10)return pxEnd(p,false);}
  if(x.ph==='wait'){x.wt+=dt;const eta=pxCarEta((x.sx+x.ex)/2,(x.sy+x.ey)/2,190);let go;
    if(x.kind==='xw'&&x.w.nd.ctrl==='light'){const st=lightState(x.w.nd,x.w.vert);go=st==='r'||(x.loose&&eta>4);if(!go&&x.wt<dt*1.5)PX.stats.lightWait++;}
    else go=eta>3.2;
    if(go&&pxCarWaiting((x.sx+x.ex)/2,(x.sy+x.ey)/2,x.kind==='xw'?x.w.len/2+60:90))go=false;
    if(x.kind==='jay'&&!go&&x.wt>PX_CFG.jayWait)return pxEnd(p,false);
    if(!go&&x.wt>PX_CFG.waitMax&&eta>1.6)go=true;
    p.a=Math.atan2(x.ey-x.sy,x.ex-x.sx);if(!go)return;x.ph='go';x.t=0;if(x.kind==='xw'&&x.w.nd.ctrl==='light'){PX.stats.goLight++;if(lightState(x.w.nd,x.w.vert)!=='r')PX.stats.goAgainst++;}}
  if(x.ph==='go'){tx=x.back?x.sx:x.ex;ty=x.back?x.sy:x.ey;spd*=1.25;
    const tot=Math.hypot(x.ex-x.sx,x.ey-x.sy)||1,prog=Math.hypot(p.x-x.sx,p.y-x.sy)/tot,eta=pxCarEta(p.x,p.y,130,p);
    if(eta<2.2){spd=Math.max(spd,(p.spd||32)*1.8,62);x.hurry=true;}
    if(eta<.7&&!x.back&&prog<.3&&x.kind!=='esc'){x.back=true;PX.stats.dodge++;}
    if(Math.hypot(tx-p.x,ty-p.y)<3.5||x.t>20){if(x.t>20){p.x=tx;p.y=ty;}return pxEnd(p,!x.back);}}
  let dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy)||1;
  // a car standing on the crossing (queued, crash scene): step around its nearer end instead of walking into it
  if(x.ph==='go'){const ux=dx/d,uy=dy/d,ax=p.x+ux*7,ay=p.y+uy*7;let blk=null;for(const c of cars){if(Math.abs(c.x-ax)>40||Math.abs(c.y-ay)>40)continue;if(carDist(c,ax,ay)<4){blk=c;break;}}
    if(blk){const px=-uy,py=ux;let sd=x.side;if(!sd){sd=((p.x-blk.x)*px+(p.y-blk.y)*py)>=0?1:-1;x.side=sd;}dx=px*sd*d;dy=py*sd*d;x.blk=(x.blk||0)+dt;
      if(x.blk>6&&!x.back){x.back=true;x.blk=0;x.side=0;}}else if(x.blk>0){x.blk=Math.max(0,x.blk-dt);}}
  d=Math.hypot(dx,dy)||1;const st=Math.min(d,spd*dt);
  // squeezed between cars: try the other way round, then go back, and as a last resort just get to the kerb
  if(x.ph==='go'){x.goT=(x.goT||0)+dt;const L0=Math.hypot(x.ex-x.sx,x.ey-x.sy);if(x.goT>4+L0/22){const dS=Math.hypot(p.x-x.sx,p.y-x.sy),dE=Math.hypot(p.x-x.ex,p.y-x.ey),bk=dS<dE;p.x=bk?x.sx:x.ex;p.y=bk?x.sy:x.ey;PX.stats.warp=(PX.stats.warp||0)+1;PX.stats.slow=(PX.stats.slow||0)+1;return pxEnd(p,false);}}// a crossing never takes forever (dancing with a stopped car)
  if(x.ph==='go'&&x.lp){const mv=Math.hypot(p.x-x.lp[0],p.y-x.lp[1]);if(mv<st*.3+.05){x.stk=(x.stk||0)+dt;if(x.stk>1.4&&!x.fl){x.fl=1;x.side=-(x.side||1);}if(x.stk>3&&!x.back){x.back=true;x.side=0;}if(x.stk>6.5){p.x=x.back?x.sx:x.ex;p.y=x.back?x.sy:x.ey;PX.stats.warp=(PX.stats.warp||0)+1;return pxEnd(p,false);}}else x.stk=Math.max(0,(x.stk||0)-dt*.5);}
  x.lp=[p.x,p.y];p.x+=dx/d*st;p.y+=dy/d*st;p.walk+=dt*spd*.2;
  p.a+=angDiff(Math.atan2(dy,dx),p.a)*Math.min(1,dt*12);}
// never stand frozen in the road: anyone wandering on a road tile without a plan walks to the nearest kerb
function pxUnstick(p,dt){const tx=Math.floor(p.x/T),ty=Math.floor(p.y/T);if(tileAt(tx,ty)!==ROAD){p.pxRd=0;return;}p.pxRd=(p.pxRd||0)+dt;if(p.pxRd<.8)return;
  let best=null;for(let j=1;j<10&&!best;j++)for(let d=0;d<4;d++){if(walkable(tileAt(tx+DX[d]*j,ty+DY[d]*j))){best={x:DX[d]?(tx+DX[d]*j+.5)*T:p.x,y:DY[d]?(ty+DY[d]*j+.5)*T:p.y};break;}}
  if(best){p.pxRd=0;PX.stats.unstick++;p.xing={kind:'esc',ph:'go',t:0,wt:0,back:false,sx:p.x,sy:p.y,ex:best.x,ey:best.y};}}
hookWrap('updatePed','v6p.updatePed.1',(o=>function(p,dt){const x=p.xing;
  if(!x){o(p,dt);if(p.dead||p.cop||p.state!=='wander'||p.__t||(p.lvl|0))return;pxUnstick(p,dt);if(p.xing)return;
    p.pxT=(p.pxT===undefined?rr(0,PX_CFG.every[1]):p.pxT)-dt;if(p.pxT<=0){p.pxT=rr(PX_CFG.every[0],PX_CFG.every[1]);if(pxOkPed(p)&&!interior)pxDecide(p);}return;}
  if(!pxOkPed(p)&&!(x.kind==='esc'&&!p.dead&&p.state==='wander')){p.xing=null;return o(p,dt);}
  const idle=p.idle,t=p.t;p.idle=true;p.t=9;o(p,dt);p.idle=idle;p.t=t;
  if(p.dead||p.state!=='wander'){p.xing=null;return;}pxMove(p,dt);}));
// ---- drivers: stop for people on or stepping into the road ahead; a few (more at night, gang cars) don't
function pxRudeRate(c){let r=PX_CFG.rude;if(pxDark())r+=PX_CFG.rudeNight;if(c.gang||(c.ai&&c.ai.gang))r=Math.max(r,PX_CFG.rudeGang);return r;}
function pxHorn(c){if(typeof AC==='undefined'||!AC)return;const at=clamp(1-Math.hypot(c.x-focus.x,c.y-focus.y)/650,0,1);if(at<=0)return;try{sTone(392,392,.26,.13*at,'square');sTone(311,311,.26,.1*at,'square');}catch(e){}}
// the rude ones also don't brake for people in the base lane-follow check
laneAhead=hookify('laneAhead',laneAhead);
hookWrap('laneAhead','v6p.laneAhead',(o=>function(c,look,lat,ign){return o(c,look,lat,ign||!!(c&&c.ai&&c.ai.rude&&c.ai.mode==='traffic'));}));
function pxYield(c,dt){const ai=c.ai;if(ai.rude===undefined)ai.rude=c.driver==='ai'&&R()<pxRudeRate(c);
  const sp=c.vf,fx=Math.cos(c.a),fy=Math.sin(c.a),look=Math.min(190,46+Math.max(0,sp)*.95);let best=null,bf=1e9;
  for(const p of peds){if(p.dead||(p.lvl|0))continue;const dx=p.x-c.x,dy=p.y-c.y;if(Math.abs(dx)>look+20||Math.abs(dy)>look+20)continue;
    const f=dx*fx+dy*fy;if(f<c.L/2-4||f>look)continue;const inRoad=tileW(p.x,p.y)===ROAD,x=p.xing;if(!inRoad&&!(x&&x.ph==='go'))continue;
    const l=-dx*fy+dy*fx,band=c.W/2+(ai.pxWT>5?5:(x&&x.ph==='go'?24:9));if(Math.abs(l)>band)continue;if(f<bf){bf=f;best=p;}}
  if(ai.pxP&&ai.pxP!==best){// encounter over: did we stop, or roll through?
    if(!ai.pxStop&&ai.pxNeed&&ai.rude&&!(ai.pxCnt>gtime)){PX.stats.rudePass++;ai.pxCnt=gtime+3;}ai.pxP=null;ai.pxStop=false;ai.pxNeed=false;}
  if(!best){ai.pxWT=Math.max(0,(ai.pxWT||0)-dt*2);return;}
  if(ai.pxP!==best){ai.pxP=best;ai.pxStop=false;ai.pxNeed=false;PX.stats.enc++;}
  const gap=bf-c.L/2-14;if(gap<46&&sp>14)ai.pxNeed=true;
  if(ai.rude){if(bf<130&&(ai.hornT||0)<=0){ai.hornT=PX_CFG.hornCd;PX.stats.honks++;pxHorn(c);}if(bf<70){const l=-(best.x-c.x)*fy+(best.y-c.y)*fx;c.st=clamp(c.st-(l>0?1:-1)*.55,-1,1);if(!ai.swv){ai.swv=1;PX.stats.swerves++;}}else ai.swv=0;return;}
  const v=gap<8?0:Math.max(0,(gap-6)*2.3);
  if(v<3){c.th=sp>2?-1:0;c.hb=false;}else if(sp>v+4)c.th=-1;else if(c.th>0&&sp>v-2)c.th=0;
  c.braking=c.th<0;ai.waiting=true;ai.still=0;if(Math.abs(sp)<8)ai.pxWT=(ai.pxWT||0)+dt;
  if(Math.abs(sp)<6&&!ai.pxStop){ai.pxStop=true;if(ai.pxNeed&&!(ai.pxCnt>gtime)){PX.stats.yields++;ai.pxCnt=gtime+3;}}}
hookWrap('aiTraffic','v6p.aiTraffic',(o=>function(c,dt){o(c,dt);const ai=c.ai;if(!ai||!ai.init||ai.mode!=='traffic'||ai.pull||ai.park||ai.revT>0||(ai.panic>0)||ai.distr>0)return;if(c.driver!=='ai'&&c.driver!=='cop')return;
  if(ai.hornT>0)ai.hornT-=dt;pxYield(c,dt);}));
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get peds2(){return{PX,PX_CFG,pxDecide,pxStart,pxYield,pxCarEta};}}));
