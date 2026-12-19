// ======================================================================
//  v4w: parallel parking on 2-lane streets, drive-in gas forecourts,
//       tow trucks (ambient, hauling, hook-up scenes) and player towing
// ======================================================================
CAR_TYPES.tow={L:40,W:17,max:280,acc:210,hp:180,m:1.8,name:'TOW TRUCK'};CAR_VALUE.tow=800;
const TOW_COLS=['#e8b020','#d03a20','#f0f0f0','#2a5ab0','#2a8a4a','#e8b020'];
const W4={stalls:[],strips:[],stripT:null,hyd:[],gas:[],ready:false,first:true,streamT:0,towT:28,pullT:14,parkT:20,scene:null,hookCand:null,prevCar:null,lastPlayerCar:null,leftT:0,
  FILL:.5,TOWP:.1,HAULP:.35,CH:.062,off:false,
  stats:{curb:0,towSpawn:0,haulSpawn:0,scenes:0,hooked:0,aborted:0,snatch:0,pull:0,pullDone:0,pullTO:0,leave:0,leaveIn:0,leaveAbort:0,park:0,parkDone:0,parkAbort:0,pullBack:0,playerHook:0,playerDrop:0,chop:0,impound:0,hydrant:0}};
const W4GAS_COL=['#d02828','#2860c8'];
// ---------------- geometry helpers ----------------
function w4World(gs,a,b){return[gs.F[0]+gs.n[0]*a+gs.p[0]*b,gs.F[1]+gs.n[1]*a+gs.p[1]*b];}
function w4Box(gs,a,b,ha,hb){const c=w4World(gs,a,b),hx=Math.abs(gs.n[0])*ha+Math.abs(gs.p[0])*hb,hy=Math.abs(gs.n[1])*ha+Math.abs(gs.p[1])*hb;return{x0:c[0]-hx,y0:c[1]-hy,x1:c[0]+hx,y1:c[1]+hy,cx:c[0],cy:c[1]};}
const w4In=(r,x,y,m)=>x>r.x0-(m||0)&&x<r.x1+(m||0)&&y>r.y0-(m||0)&&y<r.y1+(m||0);
// ---------------- 1) gas stations: kiosk at the back, open forecourt in front ----------------
function w4Gas(){const mm=mini.getContext('2d');let gi=-1;
  pois.forEach(o=>{if(o.type!=='gas')return;gi++;const bd=o.bd,n=o.n,tx0=bd.x0/T,ty0=bd.y0/T,tx1=bd.x1/T,ty1=bd.y1/T,vert=n[0]!==0;
    const depth=vert?tx1-tx0:ty1-ty0,wid=vert?ty1-ty0:tx1-tx0;if(depth<4||wid<3)return;
    const par={x0:bd.x0,y0:bd.y0,x1:bd.x1,y1:bd.y1},kd=depth>=7?3:2,kw=Math.min(wid,4),w0=vert?ty0:tx0;
    const dAx=Math.floor((vert?o.door.y:o.door.x)/T),ks=clamp(dAx-Math.floor((kw-1)/2),w0,w0+wid-kw);
    let kx0,ky0,kx1,ky1;
    if(vert){if(n[0]>0){kx0=tx0;kx1=tx0+kd;}else{kx0=tx1-kd;kx1=tx1;}ky0=ks;ky1=ks+kw;}
    else{if(n[1]>0){ky0=ty0;ky1=ty0+kd;}else{ky0=ty1-kd;ky1=ty1;}kx0=ks;kx1=ks+kw;}
    for(let ty=ty0;ty<ty1;ty++)for(let tx=tx0;tx<tx1;tx++){const kio=tx>=kx0&&tx<kx1&&ty>=ky0&&ty<ky1;map[ty*N+tx]=kio?BLD:LOT;mm.fillStyle=kio?'rgb(44,48,58)':'rgb(80,80,84)';mm.fillRect(tx,ty,1,1);}
    bd.x0=kx0*T;bd.x1=kx1*T;bd.y0=ky0*T;bd.y1=ky1*T;bd.floors=1;bd.h=Math.min(bd.h,.12);bd.heli=false;
    bd.det=(bd.det||[]).filter(q=>q.x>=bd.x0+2&&q.y>=bd.y0+2&&q.x+q.w<=bd.x1-2&&q.y+q.h<=bd.y1-2);
    if(vert)o.door={x:n[0]>0?bd.x1:bd.x0,y:clamp(o.door.y,bd.y0+12,bd.y1-12)};else o.door={x:clamp(o.door.x,bd.x0+12,bd.x1-12),y:n[1]>0?bd.y1:bd.y0};
    o.spot={x:o.door.x+n[0]*16,y:o.door.y+n[1]*16};o.fc=true;
    const F=n[0]>0?[par.x1,(par.y0+par.y1)/2]:n[0]<0?[par.x0,(par.y0+par.y1)/2]:n[1]>0?[(par.x0+par.x1)/2,par.y1]:[(par.x0+par.x1)/2,par.y0];
    const gs={o,F,n,p:[-n[1],n[0]],par,Df:(depth-kd)*T,Wf:wid*T,col:W4GAS_COL[gi%2]||'#d02828',isl:[],pumps:[],pil:[],slots:[],drv:[]};
    const Df=gs.Df,Wf=gs.Wf,rows=Df>=150?[-Df*.28,-Df*.62]:[-Df*.5],nc=Wf>=190?2:1,cols=nc===2?[-Wf/4,Wf/4]:[0],Li=Math.min(44,Wf/nc-52);
    for(const a of rows)for(const b of cols){gs.isl.push(Object.assign(w4Box(gs,a,b,4,Li/2),{a,b}));
      for(const k of[-1,1]){gs.pumps.push(w4Box(gs,a,b+k*Li/4,2.6,2.6));gs.pil.push(w4Box(gs,a,b+k*(Li/2-2.5),1.3,1.3));}
      for(const k of[-1,1]){const c=w4World(gs,a+k*15,b),ang=Math.atan2(gs.p[1],gs.p[0])+(hash2(c[0]|0,c[1]|0)<.5?PI:0);gs.slots.push({x:c[0],y:c[1],a:ang,kind:'pump',occ:false,car:null,near:false,gs});}}
    const aMin=Math.max(-Df+4,Math.min(...rows)-24),aMax=Math.min(-4,Math.max(...rows)+24),bMin=Math.max(-Wf/2+3,Math.min(...cols)-Li/2-12),bMax=Math.min(Wf/2-3,Math.max(...cols)+Li/2+12);
    gs.can=w4Box(gs,(aMin+aMax)/2,(bMin+bMax)/2,(aMax-aMin)/2,(bMax-bMin)/2);
    for(const k of[-1,1])gs.drv.push(w4Box(gs,16,k*(Wf/2-18),16,14));
    gs.front=w4Box(gs,20,0,22,Wf/2+16);gs.bb={x0:par.x0-30,y0:par.y0-30,x1:par.x1+30,y1:par.y1+30};
    W4.gas.push(gs);});}
// ---------------- 2) curbside parking strips on 2-lane streets ----------------
const W4_SW=18,W4_CC=9.5;
function w4Strips(){W4.stripT=new Int16Array(N*N).fill(-1);const runs=[];
  const lines=[...VL.filter(Boolean).map(L=>['v',L]),...HL.filter(Boolean).map(L=>['h',L])];
  for(const [ax,L] of lines){if(L.offs.length!==2||L.offs[0]!==0||L.offs[1]!==1)continue;const base=L.i*P,Ab=ax==='v'?vAt:hAt;
    const tile=(pp,al)=>ax==='v'?tileAt(pp,al):tileAt(al,pp),K=(pp,al)=>ax==='v'?al*N+pp:pp*N+al;
    for(const s of[-1,1]){const st=s<0?base-1:base+2,curb=(s<0?base:base+2)*T,off=s<0?0:1;
      const dirs=Object.keys(L.lanes).map(Number).filter(d=>L.lanes[d].includes(off));if(!dirs.length)continue;const dir=dirs[0];
      let t0=-1;
      const ok=t=>{if(t<2||t>=N-2||st<1||st>=N-1)return false;if(isRuralT(ax==='v'?st:t,ax==='v'?t:st))return false;if(tile(st,t)!==SIDE)return false;
        const bh=tile(st+s,t);if(bh===LOT||bh===ALLEY||bh===ROAD)return false;
        for(const o of[base,base+1]){if(tile(o,t)!==ROAD||Ab[K(o,t)]!==L.i)return false;for(let d=-1;d<=1;d++)if(NODEAT[K(o,t+d)]>=0)return false;}return true;};
      for(let t=1;t<N;t++){const g2=t<N-1&&ok(t);if(g2&&t0<0)t0=t;else if(!g2&&t0>=0){if(t-t0>=2)runs.push({ax,L,s,curb,st,dir,t0,t1:t,K});t0=-1;}}}}
  for(const r of runs){const A0=r.t0*T+18,A1=r.t1*T-18,len=A1-A0,n=Math.floor(len/54);if(n<1)continue;const sp=len/n,ri=W4.strips.length;
    const S={ax:r.ax,s:r.s,curb:r.curb,a0:A0,a1:A1,sp,n,dir:r.dir,L:r.L,stalls:[],marks:[],hyd:null,i:ri};
    const per=r.curb+r.s*W4_CC,ang=r.dir*PI/2;
    const hk=hash2(r.curb|0,A0|0),hydK=n>=3&&hk<.45?1+Math.floor(hash2(A0|0,r.curb|0)*(n-2)):-1;
    for(let k=0;k<n;k++){const A=A0+sp*(k+.5),x=r.ax==='v'?per:A,y=r.ax==='v'?A:per;
      if(k===hydK){const hp=r.curb+r.s*(W4_SW+3.5),h={x:r.ax==='v'?hp:A,y:r.ax==='v'?A:hp,broken:0,strip:S,A};W4.hyd.push(h);S.hyd=h;continue;}
      let bad=false;
      for(const o of pois){const s2=o.spot,rad=(o.type==='garage'||o.type==='chop')?46:32,da=r.ax==='v'?Math.abs(s2.y-y):Math.abs(s2.x-x),dp=r.ax==='v'?Math.abs(s2.x-x):Math.abs(s2.y-y);if(da<rad&&dp<44){bad=true;break;}}
      if(!bad)for(const t of trees)if(Math.abs(t.x-x)<t.r+8&&Math.abs(t.y-y)<t.r+12){bad=true;break;}
      if(!bad)for(const gs of W4.gas)if(w4In(gs.front,x,y,4)){bad=true;break;}
      if(!bad)for(const a of atms)if(Math.hypot(a.x-x,a.y-y)<22){bad=true;break;}
      if(!bad&&Math.hypot(x-(5*P-1+.5)*T,y-(4*P+6+.5)*T)<90)bad=true;// keep the player's start spot clear
      if(bad)continue;
      const st={x,y,a:ang+(0),kind:'curb',occ:false,car:null,near:false,strip:S,k,A};S.stalls.push(st);W4.stalls.push(st);}
    if(!S.stalls.length&&!S.hyd)continue;
    W4.strips.push(S);
    const px0=Math.min(r.curb,r.curb+r.s*W4_SW),px1=Math.max(r.curb,r.curb+r.s*W4_SW);
    if(r.ax==='v'){S.x0=px0;S.x1=px1;S.y0=A0-4;S.y1=A1+4;}else{S.y0=px0;S.y1=px1;S.x0=A0-4;S.x1=A1+4;}
    for(let t=r.t0;t<r.t1;t++)W4.stripT[r.K(r.st,t)]=ri;}
  for(const gs of W4.gas)for(const sl of gs.slots)W4.stalls.push(sl);}
// lateral distance (px) into the sidewalk from the curb, or null if (x,y) is not on a strip tile
function w4StripAt(x,y){if(!W4.stripT)return null;const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<0||ty<0||tx>=N||ty>=N)return null;const i=W4.stripT[ty*N+tx];if(i<0)return null;
  const S=W4.strips[i],along=S.ax==='v'?y:x;if(along<S.a0-6||along>S.a1+6)return null;return{S,lat:((S.ax==='v'?x:y)-S.curb)*S.s};}
function w4Init(){if(W4.ready)return;try{w4Gas();w4Strips();W4.ready=true;chunkCache.clear();}catch(e){console.error('v4w init',e);}}
w4Init();
// ---------------- ground paint (baked into the cached chunks) ----------------
function w4PaintStrip(q,S){const v=S.ax==='v',R=(a0,a1,l0,l1,c)=>{q.fillStyle=c;const p0=S.curb+S.s*l0,p1=S.curb+S.s*l1,lo=Math.min(p0,p1),hi=Math.max(p0,p1);if(v)q.fillRect(lo,a0,hi-lo,a1-a0);else q.fillRect(a0,lo,a1-a0,hi-lo);};
  R(S.a0-4,S.a1+4,0,W4_SW,'#364153');
  for(let a=S.a0;a<S.a1;a+=4){const h=hash2(a|0,S.curb|0);if(h>.5)R(a,a+3,2+h*10,4+h*10,'#2e394b');}
  R(S.a0-4,S.a1+4,W4_SW-2,W4_SW,'#232c3f');
  R(S.a0-4,S.a1+4,W4_SW,W4_SW+2.5,'#dad0bf');R(S.a0-6,S.a0-3,0,W4_SW+2.5,'#dad0bf');R(S.a1+3,S.a1+6,0,W4_SW+2.5,'#dad0bf');
  R(S.a0-4,S.a1+4,W4_SW,W4_SW+1,'#fff0d5');
  for(let a=S.a0;a<S.a1;a+=16)R(a,a+1,W4_SW,W4_SW+2.5,'#928786');
  if(S.hyd){const A=S.hyd.A;R(A-S.sp/2,A+S.sp/2,W4_SW,W4_SW+2.5,'#e35149');R(A-S.sp/2,A+S.sp/2,W4_SW,W4_SW+1,'#ff8461');}
  for(let k=0;k<=S.n;k++){const a=S.a0+S.sp*k;R(a-.75,a+.75,2,W4_SW-1,'#dddacd');}
  R(S.a0,S.a1,1,2,'rgba(216,216,208,.55)');}
function w4PaintGas(q,gs){const P0=gs.par;q.fillStyle='#8c8c88';q.fillRect(P0.x0,P0.y0,P0.x1-P0.x0,P0.y1-P0.y0);
  q.fillStyle='rgba(0,0,0,.12)';for(let x=P0.x0+32;x<P0.x1;x+=32)q.fillRect(x,P0.y0,1,P0.y1-P0.y0);for(let y=P0.y0+32;y<P0.y1;y+=32)q.fillRect(P0.x0,y,P0.x1-P0.x0,1);
  for(let i=0;i<10;i++){const h1=hash2(i*31+(P0.x0|0),P0.y0|0),h2=hash2(P0.y0|0,i*17+(P0.x0|0));q.fillStyle='rgba(30,25,20,.18)';q.beginPath();q.arc(P0.x0+h1*(P0.x1-P0.x0),P0.y0+h2*(P0.y1-P0.y0),3+h1*5,0,TAU);q.fill();}
  q.strokeStyle='rgba(240,200,40,.6)';q.lineWidth=1.5;q.strokeRect(P0.x0+1.5,P0.y0+1.5,P0.x1-P0.x0-3,P0.y1-P0.y0-3);
  for(const d of gs.drv){q.fillStyle='#a6a6a0';q.fillRect(d.x0,d.y0,d.x1-d.x0,d.y1-d.y0);q.fillStyle='rgba(0,0,0,.22)';
    if(gs.n[0]!==0){q.fillRect(d.x0,d.y0,d.x1-d.x0,1.5);q.fillRect(d.x0,d.y1-1.5,d.x1-d.x0,1.5);}else{q.fillRect(d.x0,d.y0,1.5,d.y1-d.y0);q.fillRect(d.x1-1.5,d.y0,1.5,d.y1-d.y0);}}
  for(const s of gs.isl){q.fillStyle='rgba(0,0,0,.3)';q.fillRect(s.x0+1.5,s.y0+1.5,s.x1-s.x0,s.y1-s.y0);q.fillStyle='#c8c8c0';q.fillRect(s.x0,s.y0,s.x1-s.x0,s.y1-s.y0);
    q.strokeStyle='#5a5a56';q.lineWidth=1;q.strokeRect(s.x0+.5,s.y0+.5,s.x1-s.x0-1,s.y1-s.y0-1);q.fillStyle='#f0c020';
    if(s.x1-s.x0>s.y1-s.y0){q.fillRect(s.x0-1,s.y0+1,2.5,s.y1-s.y0-2);q.fillRect(s.x1-1.5,s.y0+1,2.5,s.y1-s.y0-2);}else{q.fillRect(s.x0+1,s.y0-1,s.x1-s.x0-2,2.5);q.fillRect(s.x0+1,s.y1-1.5,s.x1-s.x0-2,2.5);}}}
renderChunk=hookify('renderChunk',renderChunk);
hookWrap('renderChunk','v4w.renderChunk',(o=>function(cx,cy){const c=o(cx,cy);if(!W4.ready)return c;const X0=cx*CHP,Y0=cy*CHP,X1=X0+CHP,Y1=Y0+CHP;let q=null;
  for(const S of W4.strips){if(S.x1<X0||S.x0>X1||S.y1<Y0||S.y0>Y1)continue;if(!q){q=c.getContext('2d');q.save();q.translate(-X0,-Y0);}w4PaintStrip(q,S);}
  for(const gs of W4.gas){const b=gs.bb;if(b.x1<X0||b.x0>X1||b.y1<Y0||b.y0>Y1)continue;if(!q){q=c.getContext('2d');q.save();q.translate(-X0,-Y0);}w4PaintGas(q,gs);}
  if(q)q.restore();return c;}));
chunkCache.clear();
// ---------------- streaming the curbside / pump cars ----------------
const W4_TYPES=['sedan','sedan','sport','van','taxi','sedan','van','sedan'];
function w4Park(st){const c=makeCar(pick(W4_TYPES),st.x,st.y,st.a);c.curb=st;c.rest=true;st.car=c;cars.push(c);W4.stats.curb++;return c;}
function w4Unpark(st){const c=st.car;st.car=null;if(!c)return;const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);c.curb=null;}
function w4Detach(c){const st=c.curb;if(st){if(st.car===c)st.car=null;st.occ=false;}c.curb=null;c.rest=false;}
function w4Stream(){if(!W4.ready)return;const vr=Math.hypot(LW,LH)/2/S,R0=vr+70,R1=vr+300,fx=focus.x,fy=focus.y,first=W4.first;W4.first=false;
  for(const st of W4.stalls){const dx=Math.abs(st.x-fx),dy=Math.abs(st.y-fy);
    if(st.car){const c=st.car;if(c.curb!==st||!c.rest||!cars.includes(c)){if(c.curb===st)c.curb=null;st.car=null;st.occ=false;continue;}
      if((dx>R1||dy>R1)&&Math.hypot(dx,dy)>R1&&outOfSightAll(c.x,c.y,40)){w4Unpark(st);st.near=false;st.occ=R()<W4.FILL;}continue;}
    if(dx>R1+40||dy>R1+40){if(st.near){st.near=false;st.occ=R()<W4.FILL;}continue;}
    const d=Math.hypot(dx,dy);
    if(d<R0){if(!st.near){st.near=true;if(st.occ===undefined)st.occ=R()<W4.FILL;}
      if(st.occ&&!st.res&&(first||outOfSightAll(st.x,st.y,40))&&!carNear(st.x,st.y,st.kind==='pump'?16:20))w4Park(st);}
    else if(d>R1&&st.near){st.near=false;st.occ=R()<W4.FILL;}}}
function w4ResetStalls(){for(const st of W4.stalls){st.car=null;st.near=false;st.occ=R()<W4.FILL;}for(const h of W4.hyd)h.broken=0;W4.first=true;W4.scene=null;W4.towT=rr(22,36);W4.pullT=rr(8,16);W4.parkT=rr(10,20);W4.streamT=0;W4.lastPlayerCar=null;W4.prevCar=null;W4.hookCand=null;}
w4ResetStalls();
