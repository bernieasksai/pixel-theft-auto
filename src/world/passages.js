// ======================================================================
//  v6n: BUILDING NOOKS + HIDDEN PASSAGES + FAKE-WALL COURTYARDS
//  Carves small recesses into building sides (1x1 / 1x2, some roofed
//  over), a few covered arcades straight through deep buildings, and a
//  few secret courtyards reached through a fake wall you can walk through.
//  Carved buildings are drawn as grouped pieces; when you are tucked under
//  a roof (or a token is), that roof is cut away locally, GTA2-style.
//  Tokens + home stash are now drawn BEFORE buildings so roofs cover them.
// ======================================================================
const NK8={ready:false,groups:[],nooks:[],arcades:[],courts:[],spots:[],cellSet:new Set(),stats:{nooks:0,arcades:0,courts:0,pieces:0,cells:0},cutR:40,fadeA:.78,cutOn:true,dbg:{holes:0}};
function nkBuild(){if(NK8.ready)return;NK8.ready=true;try{
  const rnd=mulberry32(8181),BR=i=>!!(typeof BRIDGE5!=='undefined'&&BRIDGE5&&BRIDGE5[i]);
  const at=(x,y)=>(x<0||y<0||x>=N||y>=N)?BLD:map[y*N+x];
  const OUT=new Set([SIDE,ALLEY,GRASS,LOT,SAND,DOCK]),WALK=new Set([ROAD,SIDE,ALLEY,GRASS,LOT,SAND,DOCK,FIELD,DIRT]);
  const bad=[];for(const o of pois){if(o.spot)bad.push(o.spot);if(o.door)bad.push(o.door);}if(typeof atms!=='undefined')for(const a of atms)bad.push(a);for(const c of cams)bad.push(c);
  const sx=5*P-1,sy=4*P+6;
  const clear=(tx,ty)=>{const x=tx*T+T/2,y=ty*T+T/2;for(const b of bad)if(Math.abs(b.x-x)<60&&Math.abs(b.y-y)<60)return false;for(const tr of trees)if(Math.abs(tr.x-x)<tr.r+12&&Math.abs(tr.y-y)<tr.r+12)return false;return (tx-sx)**2+(ty-sy)**2>=64;};
  // outside tile next to the opening: walkable, not road / bridge, and one more walkable tile beyond it
  const outOK=(x,y,dx,dy)=>{const i=y*N+x;if(x<1||y<1||x>=N-1||y>=N-1||BR(i))return false;return OUT.has(at(x,y))&&WALK.has(at(x+dx,y+dy))&&clear(x,y);};
  const CITY=new Set(['DOWNTOWN','OLD TOWN','INDUSTRIAL','RIVERSIDE','BAYSIDE','MARINA','SOUTH BEACH','OCEAN DRIVE','PORT OF MIAMI']),names=DISTRICTS.map(d=>d.name);
  const CAPN={'DOWNTOWN':5,'OLD TOWN':5,'INDUSTRIAL':4,'RIVERSIDE':5,'BAYSIDE':3,'MARINA':2,'SOUTH BEACH':3,'OCEAN DRIVE':2,'PORT OF MIAMI':4};
  const CAPA={'OLD TOWN':1,'RIVERSIDE':1,'SOUTH BEACH':1,'DOWNTOWN':1,'BAYSIDE':1},CAPC={'DOWNTOWN':1,'INDUSTRIAL':1,'PORT OF MIAMI':1,'RIVERSIDE':1};
  const cnt={n:{},a:{},c:{}};const SIDES=[[0,-1],[0,1],[-1,0],[1,0]];// N S W E (matches wall side ids)
  const cand=buildings.filter(bd=>!bd.heli&&!bd.rural&&!bd.ship5&&!bd.garage&&bd.h>=.07);
  for(let i=cand.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[cand[i],cand[j]]=[cand[j],cand[i]];}
  for(const bd of cand){const tx0=Math.round(bd.x0/T),ty0=Math.round(bd.y0/T),w=Math.round((bd.x1-bd.x0)/T),h=Math.round((bd.y1-bd.y0)/T);
    if(w<3||h<3||tx0*T!==bd.x0||ty0*T!==bd.y0)continue;const dn=names[distAt5((bd.x0+bd.x1)/2,(bd.y0+bd.y1)/2)];if(!CITY.has(dn))continue;
    let allB=true;for(let y=0;y<h&&allB;y++)for(let x=0;x<w;x++)if(at(tx0+x,ty0+y)!==BLD){allB=false;break;}if(!allB)continue;
    const C=new Uint8Array(w*h).fill(1),feats=[];const cell=(x,y)=>C[y*w+x];
    // outside tile + step for local cell (x,y) on side s
    const outside=(s,x,y)=>s===0?[tx0+x,ty0-1]:s===1?[tx0+x,ty0+h]:s===2?[tx0-1,ty0+y]:[tx0+w,ty0+y];
    const doorSide=bd.poi?bd.poi.side:-1;
    // -- courtyard behind a fake wall (big plain buildings only)
    if(!bd.poi&&!bd.neon5&&w>=5&&h>=5&&(cnt.c[dn]||0)<(CAPC[dn]||0)&&rnd()<.8){
      const cw=w>=7?3:2,ch=h>=7?3:2,cx=1+Math.floor(rnd()*(w-1-cw)),cy=1+Math.floor(rnd()*(h-1-ch));
      const opts=[];for(let s=0;s<4;s++){const [dx,dy]=SIDES[s];// corridor along middle of court span
        if(s<2){const x=cx+Math.floor(cw/2),[ox,oy]=outside(s,x,0);if(outOK(ox,oy,dx,dy))opts.push({s,x,y0:s===0?0:cy+ch,y1:s===0?cy-1:h-1});}
        else{const y=cy+Math.floor(ch/2),[ox,oy]=outside(s,0,y);if(outOK(ox,oy,dx,dy))opts.push({s,y,x0:s===2?0:cx+cw,x1:s===2?cx-1:w-1});}}
      if(opts.length){const o=opts[Math.floor(rnd()*opts.length)];for(let y=cy;y<cy+ch;y++)for(let x=cx;x<cx+cw;x++)C[y*w+x]=0;
        if(o.s<2)for(let y=o.y0;y<=o.y1;y++)C[y*w+o.x]=3;else for(let x=o.x0;x<=o.x1;x++)C[o.y*w+x]=3;
        const sp={x:bd.x0+(cx+(cw>2?1:0))*T+T/2,y:bd.y0+(cy+ch-1)*T+T/2};feats.push({k:'court',dn,spot:sp,side:o.s,bd});cnt.c[dn]=(cnt.c[dn]||0)+1;}}
    // -- covered arcade straight through (non-POI, plain)
    if(!feats.length&&!bd.poi&&!bd.neon5&&(cnt.a[dn]||0)<(CAPA[dn]||0)&&rnd()<.5){const vert=rnd()<.5,L=vert?w:h;
      if(L>=3){const o=1+Math.floor(rnd()*(L-2));let ok;
        if(vert){const [ax,ay]=outside(0,o,0),[bx,by]=outside(1,o,0);ok=outOK(ax,ay,0,-1)&&outOK(bx,by,0,1);if(ok)for(let y=0;y<h;y++)C[y*w+o]=2;}
        else{const [ax,ay]=outside(2,0,o),[bx,by]=outside(3,0,o);ok=outOK(ax,ay,-1,0)&&outOK(bx,by,1,0);if(ok)for(let x=0;x<w;x++)C[o*w+x]=2;}
        if(ok){const m=Math.floor((vert?h:w)/2),sp=vert?{x:bd.x0+o*T+T/2,y:bd.y0+m*T+T/2}:{x:bd.x0+m*T+T/2,y:bd.y0+o*T+T/2};feats.push({k:'arcade',dn,spot:sp,vert,bd});cnt.a[dn]=(cnt.a[dn]||0)+1;}}}
    // -- recessed nooks (1x1 / 1x2, some roofed over)
    const nTry=bd.poi?1:(w*h>=20?2:1);
    for(let t=0;t<nTry&&(cnt.n[dn]||0)<(CAPN[dn]||0);t++){if(rnd()<.25)continue;const s=Math.floor(rnd()*4);if(s===doorSide)continue;const [dx,dy]=SIDES[s],len=s<2?w:h,dep=s<2?h:w;
      const wn=len>=5&&rnd()<.45?2:1,o=1+Math.floor(rnd()*(len-1-wn));if(o<1||o+wn>len-1)continue;
      const dp=dep>=5&&rnd()<.4?2:1;if(dep-dp<2)continue;const roofed=dp===2||rnd()<.6;
      if(bd.poi&&bd.poi.door){const dx2=Math.floor(bd.poi.door.x/T)-tx0,dy2=Math.floor(bd.poi.door.y/T)-ty0;if(s<2?Math.abs(o-dx2)<=wn+1:Math.abs(o-dy2)<=wn+1)continue;}
      const cells=[];let ok=true;
      for(let a=0;a<wn&&ok;a++){const [ox,oy]=s<2?outside(s,o+a,0):outside(s,0,o+a);if(!outOK(ox,oy,dx,dy))ok=false;
        for(let d=0;d<dp&&ok;d++){const x=s<2?o+a:(s===2?d:w-1-d),y=s<2?(s===0?d:h-1-d):o+a;if(cell(x,y)!==1)ok=false;
          // keep one solid cell between features
          for(const [ex,ey] of SIDES){const xx=x+ex,yy=y+ey;if(xx>=0&&yy>=0&&xx<w&&yy<h&&cell(xx,yy)!==1&&!cells.some(c=>c[0]===xx&&c[1]===yy))ok=false;}
          cells.push([x,y,d]);}}
      if(!ok)continue;for(const [x,y,d] of cells)C[y*w+x]=(dp===2?(d===1?2:0):(roofed?2:0));
      const inner=cells.filter(c=>c[2]===dp-1),pc=inner[Math.floor(rnd()*inner.length)];
      feats.push({k:'nook',dn,spot:{x:bd.x0+pc[0]*T+T/2,y:bd.y0+pc[1]*T+T/2},side:s,wn,dp,roofed,bd});cnt.n[dn]=(cnt.n[dn]||0)+1;}
    if(!feats.length)continue;
    // carve the map + split into rectangular pieces
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(C[y*w+x]!==1){map[(ty0+y)*N+tx0+x]=ALLEY;NK8.cellSet.add((ty0+y)*N+tx0+x);NK8.stats.cells++;}
    const used=new Uint8Array(w*h),pcs=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=C[y*w+x];if(!v||used[y*w+x])continue;let x2=x;while(x2+1<w&&C[y*w+x2+1]===v&&!used[y*w+x2+1])x2++;
      let y2=y;for(;;){if(y2+1>=h)break;let full=true;for(let xx=x;xx<=x2;xx++)if(C[(y2+1)*w+xx]!==v||used[(y2+1)*w+xx]){full=false;break;}if(!full)break;y2++;}
      for(let yy=y;yy<=y2;yy++)for(let xx=x;xx<=x2;xx++)used[yy*w+xx]=1;pcs.push({cx0:x,cy0:y,cx1:x2,cy1:y2,t:v,x0:bd.x0+x*T,y0:bd.y0+y*T,x1:bd.x0+(x2+1)*T,y1:bd.y0+(y2+1)*T});}
    bd.nk={w,h,C,pcs,feats,tx0,ty0,ca:0,holeT:0};NK8.groups.push(bd);NK8.stats.pieces+=pcs.length;
    // roof boxes that would float over an open cell get dropped
    if(bd.det)bd.nkDet=bd.det.filter(q=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!C[y*w+x]){const X=bd.x0+x*T,Y=bd.y0+y*T;if(q.x<X+T&&q.x+q.w>X&&q.y<Y+T&&q.y+q.h>Y)return false;}return true;});
    for(const f of feats){NK8[f.k==='nook'?'nooks':f.k==='arcade'?'arcades':'courts'].push(f);NK8.spots.push({x:f.spot.x,y:f.spot.y,tx:Math.floor(f.spot.x/T),ty:Math.floor(f.spot.y/T),k:f.k,dn:f.dn,roofed:f.k==='nook'?f.roofed||f.dp===2:true,bd});}}
  NK8.stats.nooks=NK8.nooks.length;NK8.stats.arcades=NK8.arcades.length;NK8.stats.courts=NK8.courts.length;
  if(typeof chunkCache!=='undefined')chunkCache.clear();}catch(e){console.error('v6n build',e);}}
nkBuild();
// world-point -> carved group building (if inside its footprint)
function nkGroupAt(x,y){for(const bd of NK8.groups)if(x>=bd.x0&&x<bd.x1&&y>=bd.y0&&y<bd.y1)return bd;return null;}
function nkCovered(x,y){const bd=nkGroupAt(x,y);if(!bd)return false;const n=bd.nk,cx=Math.floor((x-bd.x0)/T),cy=Math.floor((y-bd.y0)/T);return n.C[cy*n.w+cx]>=2;}
// ---------------------------------------------------------------- drawing
function nkOpening(p0,p1,q0,q1,col){g.fillStyle='rgba(6,6,10,.72)';g.beginPath();g.moveTo(p0[0],p0[1]);g.lineTo(p1[0],p1[1]);g.lineTo(q1[0],q1[1]);g.lineTo(q0[0],q0[1]);g.closePath();g.fill();
  const l=.72,a0=[p0[0]+(q0[0]-p0[0])*l,p0[1]+(q0[1]-p0[1])*l],a1=[p1[0]+(q1[0]-p1[0])*l,p1[1]+(q1[1]-p1[1])*l];g.fillStyle=col;g.beginPath();g.moveTo(a0[0],a0[1]);g.lineTo(a1[0],a1[1]);g.lineTo(q1[0],q1[1]);g.lineTo(q0[0],q0[1]);g.closePath();g.fill();
  g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;g.beginPath();g.moveTo(a0[0],a0[1]);g.lineTo(a1[0],a1[1]);g.stroke();}
function nkDrawGroup(bd){const n=bd.nk,h=bd.h,C=n.C,w=n.w,hh=n.h;const cellAt=(x,y)=>(x<0||y<0||x>=w||y>=hh)?-1:C[y*w+x];
  g.setTransform(1,0,0,1,0,0);
  // walls: per piece side, per cell segment
  for(const p of n.pcs){const sides=[];if(camY<p.y0)sides.push(0);if(camY>p.y1)sides.push(1);if(camX<p.x0)sides.push(2);if(camX>p.x1)sides.push(3);
    for(const s of sides){const horiz=s<2,a0=horiz?p.cx0:p.cy0,a1=horiz?p.cx1:p.cy1;let segK=null,segA=a0;
      const kindAt=a=>{const nb=s===0?cellAt(a,p.cy0-1):s===1?cellAt(a,p.cy1+1):s===2?cellAt(p.cx0-1,a):cellAt(p.cx1+1,a);if(nb>0)return 0;return p.t===2?2:1;};
      const flush=(A,B,k)=>{if(!k)return;let X0,Y0,X1,Y1;if(horiz){X0=bd.x0+A*T;X1=bd.x0+(B+1)*T;Y0=Y1=s===0?p.y0:p.y1;}else{Y0=bd.y0+A*T;Y1=bd.y0+(B+1)*T;X0=X1=s===2?p.x0:p.x1;}
        const g0=Pj(X0,Y0,0),g1=Pj(X1,Y1,0),r0=Pj(X0,Y0,h),r1=Pj(X1,Y1,h),col=s===0?bd.wN:s===1?bd.wS:s===2?bd.wW:bd.wE;
        if(k===2)nkOpening(g0,g1,r0,r1,col);
        else{const len=horiz?X1-X0:Y1-Y0,dx=bd.poi&&bd.poi.side===s&&bd.poi.door&&(horiz?bd.poi.door.x>=X0&&bd.poi.door.x<=X1&&Math.abs(bd.poi.door.y-Y0)<2:bd.poi.door.y>=Y0&&bd.poi.door.y<=Y1&&Math.abs(bd.poi.door.x-X0)<2);
          wall(g0,g1,r0,r1,col,{floors:bd.floors,seed:bd.seed+A*7,poi:dx?bd.poi:null,x0:X0,y0:Y0},len,s);
          if(p.t===3){g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1;const m=[(g0[0]+g1[0]+r0[0]+r1[0])/4,(g0[1]+g1[1]+r0[1]+r1[1])/4];g.beginPath();g.moveTo(m[0]-2,m[1]-5);g.lineTo(m[0]+1,m[1]);g.lineTo(m[0]-1,m[1]+4);g.stroke();}}};
      for(let a=a0;a<=a1;a++){const k=kindAt(a);if(k!==segK){flush(segA,a-1,segK);segK=k;segA=a;}}flush(segA,a1,segK);}}
  // roofs
  setWorld(h);for(const p of n.pcs){
    const inT=(s)=>{for(let a=(s<2?p.cx0:p.cy0);a<=(s<2?p.cx1:p.cy1);a++){const nb=s===0?cellAt(a,p.cy0-1):s===1?cellAt(a,p.cy1+1):s===2?cellAt(p.cx0-1,a):cellAt(p.cx1+1,a);if(nb<=0)return 4;}return 0;};
    roofPanel(bd,p,(inT(0)?1:0)|(inT(1)?2:0)|(inT(2)?4:0)|(inT(3)?8:0));}
  for(const q of (bd.nkDet||bd.det))roofVent(q);
  if(bd.poi)drawRoofSign(bd);g.setTransform(1,0,0,1,0,0);}
function nkDrawPlain(bd){const h=bd.h;g.setTransform(1,0,0,1,0,0);
  const a=Pj(bd.x0,bd.y0,0),b2=Pj(bd.x1,bd.y0,0),c=Pj(bd.x1,bd.y1,0),d=Pj(bd.x0,bd.y1,0),a2=Pj(bd.x0,bd.y0,h),bb2=Pj(bd.x1,bd.y0,h),c2=Pj(bd.x1,bd.y1,h),d2=Pj(bd.x0,bd.y1,h);
  if(camY<bd.y0)wall(a,b2,a2,bb2,bd.wN,bd,bd.x1-bd.x0,0);
  if(camY>bd.y1)wall(d,c,d2,c2,bd.wS,bd,bd.x1-bd.x0,1);
  if(camX<bd.x0)wall(a,d,a2,d2,bd.wW,bd,bd.y1-bd.y0,2);
  if(camX>bd.x1)wall(b2,c,bb2,c2,bd.wE,bd,bd.y1-bd.y0,3);
  setWorld(h);roofPanel(bd);
  for(const q of bd.det)roofVent(q);
  if(bd.poi)drawRoofSign(bd);
  if(bd.heli){const cx=(bd.x0+bd.x1)/2+20,cy=(bd.y0+bd.y1)/2+20;g.fillStyle='#3a3a3a';g.beginPath();g.arc(cx,cy,34,0,TAU);g.fill();g.strokeStyle='#e8d040';g.lineWidth=3;g.beginPath();g.arc(cx,cy,28,0,TAU);g.stroke();
    g.fillStyle='#eee';g.fillRect(cx-12,cy-14,5,28);g.fillRect(cx+7,cy-14,5,28);g.fillRect(cx-7,cy-2.5,14,5);}
  g.setTransform(1,0,0,1,0,0);}
// tokens + stash on the ground, under the buildings
// v6u: a token under a roof piece is only drawn while you are inside that block's nook (so nothing peeks out past the roof edge from the street)
function nkTokShown(k){if(!nkCovered(k.x,k.y))return true;const bd=nkGroupAt(k.x,k.y);return !!bd&&NK8.cutOn&&nkHoles(bd).length>0;}
function nkDrawGroundToks(){if(interior||typeof tokBuild!=='function')return;try{setWorld(0);const R=TKR();for(const k of tokBuild())if(!R.got[k.key]&&!k.lvl&&inView(k.x,k.y,30)&&nkTokShown(k))drawTok8(k);
  if(R.ms[10]){const s=tokStashPos();if(s&&inView(s.x,s.y,30))drawStash8(s,R.stashCd<=0);}g.setTransform(1,0,0,1,0,0);}catch(e){}}
// which world points should see through this group's roof right now
function nkHoles(bd){const out=[],me=player.inCar||player;if(state!=='play'&&state!=='dead')return out;
  const inside=me.x>bd.x0&&me.x<bd.x1&&me.y>bd.y0&&me.y<bd.y1;if(!inside)return out;
  // v6u: only when you are actually standing (or parked) in a carved nook / passage / court cell of this block that sits under a roof piece;
  // a tucked token never opens the roof by itself, so from the street the roof keeps it hidden
  const tx=Math.floor(me.x/T),ty=Math.floor(me.y/T);if(!NK8.cellSet.has(ty*N+tx)||nkGroupAt(me.x,me.y)!==bd)return out;
  let cov=false;for(const [ox,oy] of[[0,0],[5,0],[-5,0],[0,5],[0,-5]])if(nkCovered(me.x+ox,me.y+oy)){cov=true;break;}if(!cov)return out;
  out.push({x:me.x,y:me.y,r:1});
  // once you are inside, a token tucked in the same block close by shows through too
  if(typeof TK8!=='undefined'&&TK8.list){const R=TKR();for(const k of TK8.list){if(R.got[k.key]||k.lvl||k.x<bd.x0||k.x>bd.x1||k.y<bd.y0||k.y>bd.y1)continue;if(Math.hypot(k.x-me.x,k.y-me.y)<90&&nkCovered(k.x,k.y))out.push({x:k.x,y:k.y,r:.75});}}
  return out;}
let _nkLT=0;
// p0b: the only drawBuildings (buildings, gas canopies, nook cut-aways); replaces the base and v4w versions, which were removed
function drawBuildings(){nkDrawGroundToks();if(typeof W4!=='undefined'&&W4.gas.length)w4DrawCanopies();
  const now=rtNow(),dt=Math.min(.1,Math.max(0,now-_nkLT));_nkLT=now;const vis=[];NK8.dbg.holes=0;
  for(const bd of buildings){if(bd.x1<vx0-4||bd.x0>vx1+4||bd.y1<vy0-4||bd.y0>vy1+4)continue;const cx=(bd.x0+bd.x1)/2-camX,cy=(bd.y0+bd.y1)/2-camY;bd._d=cx*cx+cy*cy;vis.push(bd);}
  vis.sort((a,b)=>b._d-a._d);
  for(const bd of vis){if(bd.garage){garDraw(bd);continue;}if(!bd.nk){nkDrawPlain(bd);continue;}const n=bd.nk,H=NK8.cutOn?nkHoles(bd):[];n.ca+=((H.length?1:0)-n.ca)*Math.min(1,dt*9);if(H.length)n.last=H;
    const HH=H.length?H:(n.ca>.03?n.last||[]:[]);
    if(!HH.length||n.ca<.03){nkDrawGroup(bd);continue;}
    g.save();g.setTransform(1,0,0,1,0,0);const hs=[];
    for(const q of HH){const p0=Pj(q.x,q.y,0),p1=Pj(q.x,q.y,bd.h),f=.35,mx=p0[0]+(p1[0]-p0[0])*f,my=p0[1]+(p1[1]-p0[1])*f,r=(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])*f+NK8.cutR*q.r*S)*(.35+.65*n.ca);hs.push([mx,my,r]);
      const cp=new Path2D();cp.rect(-10,-10,LW+20,LH+20);cp.arc(mx,my,r,0,TAU);g.clip(cp,'evenodd');}
    NK8.dbg.holes+=hs.length;nkDrawGroup(bd);g.restore();
    // ghost of the roof inside the hole, so it reads as see-through rather than a black pit
    g.save();g.setTransform(1,0,0,1,0,0);const up=new Path2D();for(const [mx,my,r] of hs){up.moveTo(mx+r,my);up.arc(mx,my,r,0,TAU);}g.clip(up);g.globalAlpha=1-NK8.fadeA*n.ca;nkDrawGroup(bd);g.restore();g.setTransform(1,0,0,1,0,0);
    g.lineWidth=Math.max(1,1.6*S);for(const [mx,my,r] of hs){g.strokeStyle='rgba(255,255,255,'+(.22*n.ca)+')';g.beginPath();g.arc(mx,my,r,0,TAU);g.stroke();}}
  g.setTransform(1,0,0,1,0,0);}
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get nk(){return{NK8,nkBuild,nkGroupAt,nkCovered,nkHoles};}}));
