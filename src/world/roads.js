// ======================================================================
//  v4t: road network - traffic lights, stop signs, one-ways, wide avenues,
//  and the PIXEL COUNTY countryside on the south + east edges.
//  The original 10x10 city keeps the same buildings/POIs; the map grows
//  from 10 to 12 blocks (N=146) and the new strip is rural.
// ======================================================================
var V4READY=false;
DISTRICTS.push({name:'PIXEL COUNTY',park:0,lot:0,water:0,hmin:.1,hmax:.16,big:0,walls:['#e8e0d0','#b03a2a','#d8d0b8','#8a3020']});
// line config: offs = tile offsets from line*P, ow = one-way (+1 = south/east, -1 = north/west), major = gets traffic lights
const LINE_CFG={v:{1:{ow:1},3:{offs:[-1,0,1,2],major:1,name:'3RD AVENUE'},4:{ow:-1},5:{major:1},7:{offs:[0,1,2],ow:1,major:1,name:'7TH STREET (ONE WAY)'},9:{ow:-1}},
                h:{3:{ow:-1},4:{major:1},6:{offs:[-1,0,1,2],major:1,name:'SUNSET BOULEVARD'},8:{ow:1}}};
Object.assign(LINE_CFG.v,{12:{major:1,name:'BISCAYNE BOULEVARD'},13:{name:'BAYSHORE DRIVE'},15:{major:1,name:'COLLINS AVENUE'},16:{name:'OCEAN DRIVE'}});
Object.assign(LINE_CFG.h,{13:{name:'PORT BOULEVARD'},14:{name:'QUAY STREET'}});
const VL=[],HL=[];
(function(){for(const ax of['v','h'])for(let i=0;i<=NB;i++){let span=null;
    span=v5Span(ax,i);if(!span)continue;
    const c=LINE_CFG[ax][i]||{},offs=c.offs||[0,1],ow=c.ow||0,L={i,ax,offs,ow,major:!!c.major,span,mn:Math.min(...offs),mx:Math.max(...offs),name:c.name||''};
    // lanes per travel direction (right-hand traffic)
    L.lanes={};const h=offs.length/2;
    if(ax==='v'){if(ow>0)L.lanes[1]=offs.slice();else if(ow<0)L.lanes[3]=offs.slice();else{L.lanes[1]=offs.slice(0,h);L.lanes[3]=offs.slice(h);}}
    else{if(ow>0)L.lanes[0]=offs.slice();else if(ow<0)L.lanes[2]=offs.slice();else{L.lanes[2]=offs.slice(0,h);L.lanes[0]=offs.slice(h);}}
    (ax==='v'?VL:HL)[i]=L;}})();
const vAt=new Int8Array(N*N).fill(-1),hAt=new Int8Array(N*N).fill(-1);
const NODES=[],NODEAT=new Int16Array(N*N).fill(-1),vN=[],hN=[];
const isRuralT=(tx,ty)=>(tx>=CITYN||ty>=CITYN)&&tx<V5X0-2&&ty<V5Y0;
const AVE_FIX={buildings:0,removed:0,pois:[],atms:0,hooks:0,slots:0,cams:0,trees:0,tiles:0};
function avenueSidewalks(){
  const strips=[];// {ax,c}: column (ax v) or row (ax h) of tiles that must become sidewalk
  for(const L of [...VL,...HL]){if(!L||L.i<1||L.i>=B)continue;if(L.mn>=0&&L.mx<=1)continue;
    for(const c of [L.i*P+L.mn-1,L.i*P+L.mx+1])strips.push({ax:L.ax,c,side:c<L.i*P?-1:1,L});}
  const inStrip=(st,tx,ty)=>(st.ax==='v'?tx:ty)===st.c&&(st.ax==='v'?ty:tx)>=1&&(st.ax==='v'?ty:tx)<CITYN-1;
  // tiles -> sidewalk (crossing roads stay road)
  for(const st of strips)for(let u=1;u<CITYN-1;u++){const tx=st.ax==='v'?st.c:u,ty=st.ax==='v'?u:st.c,k=ty*N+tx;if(map[k]===ROAD||map[k]===SIDE)continue;map[k]=SIDE;AVE_FIX.tiles++;}
  // buildings: trim the face that sat on the strip
  const keep=[];
  for(const b of buildings){if(b.rural){keep.push(b);continue;}let hit=false;
    for(const st of strips){const a0=st.c*T,a1=a0+T;
      if(st.ax==='v'){if(b.x1<=a0||b.x0>=a1||b.y1<=T||b.y0>=(CITYN-1)*T)continue;hit=true;if(st.side<0)b.x1=Math.min(b.x1,a0);else b.x0=Math.max(b.x0,a1);}
      else{if(b.y1<=a0||b.y0>=a1||b.x1<=T||b.x0>=(CITYN-1)*T)continue;hit=true;if(st.side<0)b.y1=Math.min(b.y1,a0);else b.y0=Math.max(b.y0,a1);}}
    if(!hit){keep.push(b);continue;}
    if(b.x1-b.x0<T||b.y1-b.y0<T){if(b.poi)keep.push(b);else{AVE_FIX.removed++;continue;}}// (a building with a shop is never dropped)
    AVE_FIX.buildings++;b.trimmed=true;
    if(b.det)b.det=b.det.filter(d=>d.x>=b.x0+2&&d.y>=b.y0+2&&d.x+d.w<=b.x1-2&&d.y+d.h<=b.y1-2);
    keep.push(b);}
  buildings.length=0;for(const b of keep)buildings.push(b);
  // shop / house / apartment doors on a trimmed building: move them onto the new face, spot stays 16px out on the sidewalk
  for(const o of pois){const b=o.bd;if(!b||!b.trimmed)continue;const d=o.door,sp=o.spot,n=o.n||[0,0],ox=sp.x-d.x,oy=sp.y-d.y,before=[d.x,d.y];
    if(n[0]!==0){d.x=n[0]>0?b.x1:b.x0;d.y=clamp(d.y,b.y0+10,b.y1-10);}else{d.y=n[1]>0?b.y1:b.y0;d.x=clamp(d.x,b.x0+10,b.x1-10);}
    sp.x=d.x+ox;sp.y=d.y+oy;if(before[0]!==d.x||before[1]!==d.y)AVE_FIX.pois.push(o.type+':'+o.name);}
  // ATMs / hook-up spots on the old sidewalk (now a lane): step them onto the new sidewalk
  const shiftOnto=(a,isAtm)=>{const tx=Math.floor(a.x/T),ty=Math.floor(a.y/T);if(map[ty*N+tx]!==ROAD)return false;
    for(const st of strips){const u=st.ax==='v'?tx:ty;if(Math.abs(u-st.c)>2)continue;const L=st.L;const offs=u-L.i*P;if(offs<L.mn||offs>L.mx)continue;
      const nx=st.ax==='v'?(st.c+.5)*T:a.x,ny=st.ax==='v'?a.y:(st.c+.5)*T;if((st.side<0)!==((st.ax==='v'?nx:ny)<(st.ax==='v'?a.x:a.y)))continue;
      if(map[Math.floor(ny/T)*N+Math.floor(nx/T)]!==SIDE)continue;a.x=nx;a.y=ny;
      if(isAtm){for(let dd=0;dd<4;dd++)if(map[(Math.floor(ny/T)+DY[dd])*N+Math.floor(nx/T)+DX[dd]]===BLD){a.d=dd;break;}a.wx=a.x+DX[a.d]*11;a.wy=a.y+DY[a.d]*11;}return true;}return false;};
  for(const a of atms)if(shiftOnto(a,true))AVE_FIX.atms++;
  for(const h of hookSpots)if(shiftOnto(h,false))AVE_FIX.hooks++;
  // parking-lot slots, cameras and trees on the strip
  const onStrip=(x,y)=>strips.some(st=>inStrip(st,Math.floor(x/T),Math.floor(y/T)));
  for(let i=lotSlots.length-1;i>=0;i--)if(onStrip(lotSlots[i].x,lotSlots[i].y)){lotSlots.splice(i,1);AVE_FIX.slots++;}
  for(const c of cams){let moved=false;for(const st of strips){const l=c.lot,a0=st.c*T,a1=a0+T;
      if(st.ax==='v'&&l.x0<a1&&l.x1>a0&&l.y1>T){if(st.side<0){l.x1=a0;}else{l.x0=a1;}moved=true;}
      if(st.ax==='h'&&l.y0<a1&&l.y1>a0&&l.x1>T){if(st.side<0){l.y1=a0;}else{l.y0=a1;}moved=true;}}
    if(moved){c.x=clamp(c.x,c.lot.x0+5,c.lot.x1-5);c.y=clamp(c.y,c.lot.y0+5,c.lot.y1-5);c.base=Math.atan2((c.lot.y0+c.lot.y1)/2-c.y,(c.lot.x0+c.lot.x1)/2-c.x);c.a=c.base;AVE_FIX.cams++;}}
  for(let i=trees.length-1;i>=0;i--)if(onStrip(trees[i].x,trees[i].y)){trees.splice(i,1);AVE_FIX.trees++;}
}
function genRoads4(){const rnd=mulberry32(31337);
  // 1) countryside ground
  for(let ty=0;ty<N;ty++)for(let tx=0;tx<N;tx++)if(tx>=CITYN||ty>=CITYN)map[ty*N+tx]=GRASS;
  v5Ground();
  // 2) carve every road line (city lines are re-carved; wide ones eat their sidewalks)
  const yS=L=>{const a=HL[L.span[0]],b=HL[L.span[1]];return[L.span[0]*P+(a?a.mn:0),L.span[1]*P+(b?b.mx:1)];};
  const xS=L=>{const a=VL[L.span[0]],b=VL[L.span[1]];return[L.span[0]*P+(a?a.mn:0),L.span[1]*P+(b?b.mx:1)];};
  for(const L of VL){if(!L)continue;const [y0,y1]=yS(L);for(let ty=y0;ty<=y1;ty++)for(const o of L.offs){const tx=L.i*P+o,k=ty*N+tx;map[k]=ROAD;vAt[k]=L.i;}}
  for(const L of HL){if(!L)continue;const [x0,x1]=xS(L);for(let tx=x0;tx<=x1;tx++)for(const o of L.offs){const ty=L.i*P+o,k=ty*N+tx;map[k]=ROAD;hAt[k]=L.i;}}
  // leftover city grid road tiles that no line owns (none expected) -> sidewalk
  for(let k=0;k<N*N;k++)if(map[k]===ROAD&&vAt[k]<0&&hAt[k]<0)map[k]=SIDE;
  // 2b) wide streets: give them a proper sidewalk again on both sides by trimming the buildings / lots / parks
  //     that back onto the new sidewalk column (only inside the city; the county has verges, not sidewalks)
  v5AfterCarve();
  avenueSidewalks();
  // 3) nodes
  for(const V of VL){if(!V)continue;vN[V.i]=[];}for(const Hh of HL){if(!Hh)continue;hN[Hh.i]=[];}
  for(const V of VL){if(!V)continue;for(const Hh of HL){if(!Hh)continue;const ix=V.i,iy=Hh.i;if(iy<V.span[0]||iy>V.span[1]||ix<Hh.span[0]||ix>Hh.span[1])continue;
    const nd={id:NODES.length,ix,iy,V,H:Hh,x0:(ix*P+V.mn)*T,x1:(ix*P+V.mx+1)*T,y0:(iy*P+Hh.mn)*T,y1:(iy*P+Hh.mx+1)*T,city:ix<=B&&iy<=B,q:[],off:0,ctrl:'none'};
    nd.cx=(nd.x0+nd.x1)/2;nd.cy=(nd.y0+nd.y1)/2;NODES.push(nd);vN[ix].push(nd);hN[iy].push(nd);
    for(let ty=nd.y0/T;ty<nd.y1/T;ty++)for(let tx=nd.x0/T;tx<nd.x1/T;tx++)NODEAT[ty*N+tx]=nd.id;}}
  for(const k in vN)vN[k].sort((a,b)=>a.iy-b.iy);for(const k in hN)hN[k].sort((a,b)=>a.ix-b.ix);
  // 4) control: lights on major lines in the city, stop signs on residential / minor crossings and in the county
  for(const nd of NODES){const edge=nd.ix===0||nd.iy===0||nd.ix===B||nd.iy===B,dist=districtAt(nd.cx,nd.cy),h=hash2(nd.ix*7+3,nd.iy*13+5);
    if(nd.city&&!edge&&(nd.V.major||nd.H.major))nd.ctrl='light';
    else if(!nd.city)nd.ctrl='stop';
    else if(dist===1||dist===3)nd.ctrl=h<.8?'stop':'none';
    else nd.ctrl=h<.45?'stop':'none';
    nd.off=h*LCYC;nd.stopBack=nd.city?T:5;}
  v5Nodes();
  // 5) countryside dressing: fields, farms, woods, ponds (never on a road tile)
  const free=(x0,y0,w,h,m)=>{for(let y=y0-m;y<y0+h+m;y++)for(let x=x0-m;x<x0+w+m;x++){const t=tileAt(x,y);if(t===ROAD||t===BLD||t===WATER)return false;}return true;};
  const put=(x0,y0,w,h,t)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){if(x<0||y<0||x>=N||y>=N)continue;const k=y*N+x;if(map[k]!==ROAD)map[k]=t;}};
  const tree=(x,y,c)=>{if(tileW(x,y)===ROAD)return;trees.push({x,y,r:8+rnd()*7,c:c||['#2f7a2a','#3a8a30','#28682a','#4a9038','#356f2c'][Math.floor(rnd()*5)]});};
  const farmB=(x,y,w,h,barn)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)map[(y+j)*N+x+i]=BLD;const wall=barn?['#a83224','#8a2a20','#b84a30'][Math.floor(rnd()*3)]:['#e8e0d0','#d8d0b8','#c8c0a8','#e0d4bc'][Math.floor(rnd()*4)];
    const ht=barn?.16+rnd()*.05:.1+rnd()*.04;buildings.push({x0:x*T,y0:y*T,x1:(x+w)*T,y1:(y+h)*T,h:ht,floors:1,seed:(rnd()*1e6)|0,rural:true,
      wN:shade(wall,.95),wS:shade(wall,.6),wE:shade(wall,.72),wW:shade(wall,.84),roof:barn?shade('#7a2a20',1.1):shade(['#6a3a28','#4a4a52','#7a4a2a'][Math.floor(rnd()*3)],1.1),rim:shade(wall,.85),det:[],heli:false});};
  for(let by=0;by<NB;by++)for(let bx=0;bx<NB;bx++){if(bx<B&&by<B)continue;if(bx>=12||by>=12)continue;const ox=bx*P+2,oy=by*P+2,S=P-2,r=rnd();
    if(r<.5){put(ox+1,oy+1,S-2,S-2,FIELD);if(rnd()<.5)for(let i=0;i<3;i++)tree(((rnd()<.5?ox:ox+S)+.2)*T,(oy+rnd()*S)*T);}
    else if(r<.72){// farm: yard, house, barn, driveway to the nearest road
      const yx=ox+1+Math.floor(rnd()*2),yy=oy+1+Math.floor(rnd()*2);put(yx,yy,7,6,DIRT);
      if(free(yx+1,yy+1,3,3,0))farmB(yx+1,yy+1,3,3,false);if(free(yx+4,yy+2,3,3,0))farmB(yx+4,yy+2,3,3,true);
      // driveway: walk toward the closest road tile
      let best=null,bd=1e9;for(const [dx,dy] of[[1,0],[-1,0],[0,1],[0,-1]])for(let k=1;k<14;k++){const x=yx+3+dx*k,y=yy+3+dy*k;if(tileAt(x,y)===ROAD){if(k<bd){bd=k;best=[dx,dy];}break;}}
      if(best)for(let k=1;k<bd;k++){const x=yx+3+best[0]*k,y=yy+3+best[1]*k;if(tileAt(x,y)!==BLD)put(x,y,1,1,DIRT);}
      put(ox+1,oy+S-3,S-2,2,FIELD);for(let i=0;i<4;i++)tree((yx+7.5+rnd()*1.5)*T,(yy+rnd()*6)*T);}
    else if(r<.88){for(let i=0;i<16;i++)tree((ox+.5+rnd()*(S-1))*T,(oy+.5+rnd()*(S-1))*T);}
    else if(r<.95){const px=ox+3,py=oy+3;if(free(px,py,4,3,1))put(px,py,4,3,WATER);for(let i=0;i<5;i++)tree((ox+rnd()*S)*T,(oy+rnd()*S)*T);}
    else{for(let i=0;i<3;i++)tree((ox+rnd()*S)*T,(oy+rnd()*S)*T);}}
  v5Dress();
  // 6) things placed on sidewalks that are now avenue lanes
  for(let i=atms.length-1;i>=0;i--)if(tileW(atms[i].x,atms[i].y)===ROAD)atms.splice(i,1);
  {// replace ATMs lost under widened avenues: nearest legal city sidewalk spot against a building
   const ac=[];for(let ty=1;ty<CITYN-1;ty++)for(let tx=1;tx<CITYN-1;tx++){if(map[ty*N+tx]!==SIDE)continue;for(let d=0;d<4;d++)if(map[(ty+DY[d])*N+tx+DX[d]]===BLD){ac.push({x:(tx+.5)*T,y:(ty+.5)*T,d});break;}}
   const okA=a=>pois.every(p=>Math.hypot(p.spot.x-a.x,p.spot.y-a.y)>50)&&atms.every(b=>Math.hypot(b.x-a.x,b.y-a.y)>650);
   for(let k=0;k<600&&atms.length<16;k++){const a=ac[Math.floor(rnd()*ac.length)];if(okA(a)){a.wx=a.x+DX[a.d]*11;a.wy=a.y+DY[a.d]*11;atms.push(a);}}}
  for(let i=hookSpots.length-1;i>=0;i--)if(tileW(hookSpots[i].x,hookSpots[i].y)===ROAD)hookSpots.splice(i,1);
  for(let i=trees.length-1;i>=0;i--)if(tileW(trees[i].x,trees[i].y)===ROAD)trees.splice(i,1);
  // 7) minimap
  const m=mini.getContext('2d');mini.width=N;mini.height=N;const id=m.createImageData(N,N);const C={0:[150,150,150],1:[95,95,95],2:[44,48,58],3:[45,100,40],4:[40,70,140],5:[80,80,84],6:[70,68,66],7:[112,128,52],8:[128,104,70],9:[36,98,168],10:[218,200,142],11:[136,104,66]};
  for(let i=0;i<N*N;i++){const c=C[map[i]]||[0,0,0];id.data[i*4]=c[0];id.data[i*4+1]=c[1];id.data[i*4+2]=c[2];id.data[i*4+3]=255;}
  for(const L of VL)if(L&&L.ow)for(let ty=0;ty<N;ty++)for(const o of L.offs){const k=ty*N+L.i*P+o;if(vAt[k]===L.i&&NODEAT[k]<0){id.data[k*4]=170;id.data[k*4+1]=170;id.data[k*4+2]=190;}}
  for(const L of HL)if(L&&L.ow)for(let tx=0;tx<N;tx++)for(const o of L.offs){const k=(L.i*P+o)*N+tx;if(hAt[k]===L.i&&NODEAT[k]<0){id.data[k*4]=170;id.data[k*4+1]=170;id.data[k*4+2]=190;}}
  v5Mini(id);m.putImageData(id,0,0);chunkCache.clear();}
const FIELD=7,DIRT=8;
// light cycle: N/S green, yellow, all-red, E/W green, yellow, all-red
const LG=3.9,LY=1.2,LR=.5,LCYC=2*(LG+LY+LR);
function lightState(nd,vert,t){let tt=((t===undefined?gtime:t)+nd.off)%LCYC;if(!vert)tt=(tt+LCYC/2)%LCYC;return tt<LG?'g':tt<LG+LY?'y':'r';}
genRoads4();V4READY=true;
