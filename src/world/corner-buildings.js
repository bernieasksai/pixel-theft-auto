// v6c: 45-degree cut corners.  Some corner buildings lose their outer corner tile diagonally; shops on a corner get their door
// on the diagonal (corner entrance).  The cut tile becomes sidewalk on the tile grid and keeps a triangle of building that is
// handled by a tiny extra collision test (only for the few cut tiles, via a lookup array), drawn as a 5-sided extruded box.
const CUT8={list:[],at:new Int16Array(N*N),stats:{shop:0,plain:0,doors:0,pushes:0},pPlain:.2};
CUT8.at.fill(-1);
function cutCorners(bd){const X0=bd.x0/T,Y0=bd.y0/T,X1=bd.x1/T-1,Y1=bd.y1/T-1;const out=[];
  const S=(x,y)=>tileAt(x,y)===SIDE;
  if(S(X0-1,Y0)&&S(X0,Y0-1)&&S(X0-1,Y0-1))out.push({c:'nw',tx:X0,ty:Y0});
  if(S(X1+1,Y0)&&S(X1,Y0-1)&&S(X1+1,Y0-1))out.push({c:'ne',tx:X1,ty:Y0});
  if(S(X1+1,Y1)&&S(X1,Y1+1)&&S(X1+1,Y1+1))out.push({c:'se',tx:X1,ty:Y1});
  if(S(X0-1,Y1)&&S(X0,Y1+1)&&S(X0-1,Y1+1))out.push({c:'sw',tx:X0,ty:Y1});return out;}
function cutApply(bd,k){const x=k.tx*T,y=k.ty*T,r2=Math.SQRT1_2;let A,B,n;
  if(k.c==='nw'){A=[x+T,y];B=[x,y+T];n=[-r2,-r2];}else if(k.c==='ne'){A=[x,y];B=[x+T,y+T];n=[r2,-r2];}
  else if(k.c==='se'){A=[x+T,y];B=[x,y+T];n=[r2,r2];}else{A=[x,y];B=[x+T,y+T];n=[-r2,r2];}
  const e={bd,c:k.c,tx:k.tx,ty:k.ty,A,B,n,mid:[(A[0]+B[0])/2,(A[1]+B[1])/2]};CUT8.at[k.ty*N+k.tx]=CUT8.list.length;CUT8.list.push(e);
  blSetTile(k.tx,k.ty,SIDE);bd.cut=e;bd.heli=false;
  bd.det=bd.det.filter(q=>!(q.x<x+T+4&&q.x+q.w>x-4&&q.y<y+T+4&&q.y+q.h>y-4));return e;}
// inside the building part of a cut tile?
function cutInside(px,py){const tx=Math.floor(px/T),ty=Math.floor(py/T);if(tx<0||ty<0||tx>=N||ty>=N)return false;const i=CUT8.at[ty*N+tx];if(i<0)return false;
  const e=CUT8.list[i];return (px-e.A[0])*e.n[0]+(py-e.A[1])*e.n[1]<0;}
(function cutRun(){try{const rnd=mulberry32(4545);
  // shops first: a storefront on a block corner gets a corner entrance on the diagonal
  for(const o of pois){const bd=o.bd;if(!bd||bd.bl8!=='shop'||bd.cut||bd.nk||bd.garage)continue;if((bd.x1-bd.x0)<2*T||(bd.y1-bd.y0)<2*T)continue;
    const cs=cutCorners(bd);if(!cs.length||rnd()<.25)continue;
    // prefer the corner on the door side
    const dsd=o.side,onSide=k=>(dsd===0&&k.c[0]==='n')||(dsd===1&&k.c[0]==='s')||(dsd===2&&k.c[1]==='w')||(dsd===3&&k.c[1]==='e');
    const k=cs.find(onSide)||cs[0];const e=cutApply(bd,k);CUT8.stats.shop++;
    o.door={x:e.mid[0],y:e.mid[1]};o.spot={x:e.mid[0]+e.n[0]*18,y:e.mid[1]+e.n[1]*18};o.n=[e.n[0],e.n[1]];o.side=4;o.corner8=true;CUT8.stats.doors++;}
  // a few ordinary corner buildings too
  for(const bd of buildings){if(bd.cut||bd.poi||bd.nk||bd.garage||bd.rural||bd.ship5||bd.heli||bd.h<.09)continue;const X0=bd.x0/T,Y0=bd.y0/T,X1=bd.x1/T,Y1=bd.y1/T;
    if(![X0,Y0,X1,Y1].every(Number.isInteger)||X1-X0<3||Y1-Y0<3)continue;const cs=cutCorners(bd);if(!cs.length||rnd()>CUT8.pPlain)continue;
    cutApply(bd,cs[Math.floor(rnd()*cs.length)]);CUT8.stats.plain++;}
  if(typeof chunkCache!=='undefined')chunkCache.clear();}catch(e){console.error('v6c cut',e);}})();
// ---- collision: circles (player, peds, car hull circles) slide along the diagonal
resolveCircleTiles=hookify('resolveCircleTiles',resolveCircleTiles);
hookWrap('resolveCircleTiles','v6c.resolveCircleTiles',(o=>function(p,r){const res=o(p,r);if(!CUT8.list.length)return res;
  const tx0=Math.floor((p.x-r)/T),tx1=Math.floor((p.x+r)/T),ty0=Math.floor((p.y-r)/T),ty1=Math.floor((p.y+r)/T);let nx=res?res.x:0,ny=res?res.y:0,hit=!!res;
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(tx<0||ty<0||tx>=N||ty>=N)continue;const i=CUT8.at[ty*N+tx];if(i<0)continue;const e=CUT8.list[i];
    if((p.lvl|0)!==0)continue;
    const dx=p.x-e.A[0],dy=p.y-e.A[1],sd=dx*e.n[0]+dy*e.n[1];if(sd>=r||sd<-T)continue;
    const ex=e.B[0]-e.A[0],ey=e.B[1]-e.A[1],t=(dx*ex+dy*ey)/(ex*ex+ey*ey);if(t<-.02||t>1.02)continue;
    const pen=r-sd;p.x+=e.n[0]*pen;p.y+=e.n[1]*pen;nx+=e.n[0];ny+=e.n[1];hit=true;CUT8.stats.pushes++;}
  return hit?{x:nx,y:ny}:null;}));
// line of sight is blocked by the building half of a cut tile
los=hookify('los',los);
hookWrap('los','v6c.los',(o=>function(x0,y0,x1,y1){if(!o(x0,y0,x1,y1))return false;if(!CUT8.list.length)return true;const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/12);
  for(let i=1;i<n;i++){const t=i/n;if(cutInside(x0+(x1-x0)*t,y0+(y1-y0)*t))return false;}return true;}));
// ---- drawing: 5-sided footprint, walls that face the camera, roof polygon with rim, corner door on the diagonal
function cutPoly(bd){const e=bd.cut,{x0,y0,x1,y1}=bd,s=T;
  if(e.c==='nw')return[[x0+s,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0+s]];if(e.c==='ne')return[[x0,y0],[x1-s,y0],[x1,y0+s],[x1,y1],[x0,y1]];
  if(e.c==='se')return[[x0,y0],[x1,y0],[x1,y1-s],[x1-s,y1],[x0,y1]];return[[x0,y0],[x1,y0],[x1,y1],[x0+s,y1],[x0,y1-s]];}
function cutDraw(bd){const h=bd.h,P5=cutPoly(bd),o=bd.poi;g.setTransform(1,0,0,1,0,0);
  for(let i=0;i<P5.length;i++){const A=P5[i],B=P5[(i+1)%P5.length],ex=B[0]-A[0],ey=B[1]-A[1],len=Math.hypot(ex,ey),nx=ey/len,ny=-ex/len;
    const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;if((camX-mx)*nx+(camY-my)*ny<=0)continue;
    const diag=Math.abs(nx)>.3&&Math.abs(ny)>.3,col=diag?(ny<0?bd.wN:bd.wS):Math.abs(ny)>.5?(ny<0?bd.wN:bd.wS):(nx<0?bd.wW:bd.wE);
    const side=diag?0:Math.abs(ny)>.5?(ny<0?0:1):(nx<0?2:3);
    let fake={floors:bd.floors,seed:bd.seed+i*31,x0:0,y0:0,poi:null};
    if(o&&o.door){const qx=o.door.x-A[0],qy=o.door.y-A[1],t=(qx*ex+qy*ey)/(len*len),off=Math.abs(qx*nx+qy*ny);
      if(t>=0&&t<=1&&off<3)fake.poi=Object.assign({},o,{side:side,door:side<2?{x:t*len,y:0}:{x:0,y:t*len}});}
    if(fake.poi&&fake.poi.side!==side)fake.poi=null;
    wall(Pj(A[0],A[1],0),Pj(B[0],B[1],0),Pj(A[0],A[1],h),Pj(B[0],B[1],h),col,fake,len,side);}
  setWorld(h);const path=new Path2D();path.moveTo(P5[0][0],P5[0][1]);for(let i=1;i<P5.length;i++)path.lineTo(P5[i][0],P5[i][1]);path.closePath();
  g.save();g.clip(path);roofPanel(bd);
  const edge=bd.cut;g.beginPath();g.moveTo(...edge.A);g.lineTo(...edge.B);
  g.strokeStyle='#111e35';g.lineWidth=10;g.stroke();g.strokeStyle=bd.rim;g.lineWidth=8;g.stroke();
  g.strokeStyle='#fff4d68c';g.lineWidth=2;g.stroke();g.restore();
  for(const q of bd.det)roofVent(q);
  if(o)drawRoofSign(bd);g.setTransform(1,0,0,1,0,0);}
nkDrawPlain=hookify('nkDrawPlain',nkDrawPlain);
hookWrap('nkDrawPlain','v6c.nkDrawPlain',(o=>function(bd){if(bd.cut)return cutDraw(bd);return o(bd);}));
// roof masks for the night light map: the cut corner tile is left open so street light reaches the corner sidewalk
function cutRoofRects(bd,roofs){const add=(x0,y0,x1,y1)=>{const a=Pj(x0,y0,bd.h),b=Pj(x1,y1,bd.h);roofs.push([a[0],a[1],b[0]-a[0],b[1]-a[1]]);};
  if(!bd.cut){add(bd.x0,bd.y0,bd.x1,bd.y1);return;}const e=bd.cut,cx=e.tx*T,cy=e.ty*T;
  if(e.c==='nw'){add(bd.x0,cy+T,bd.x1,bd.y1);add(cx+T,bd.y0,bd.x1,cy+T);}else if(e.c==='ne'){add(bd.x0,cy+T,bd.x1,bd.y1);add(bd.x0,bd.y0,cx,cy+T);}
  else if(e.c==='se'){add(bd.x0,bd.y0,bd.x1,cy);add(bd.x0,cy,cx,bd.y1);}else{add(bd.x0,bd.y0,bd.x1,cy);add(cx+T,cy,bd.x1,bd.y1);}}
__game.bl8={BL8,CUT8,cutInside,cutPoly};
// small storefront signs that are wider than their roof are drawn again after all buildings, so a taller neighbour's wall never covers the name
drawBuildings=hookify('drawBuildings',drawBuildings);
hookWrap('drawBuildings','v6c.drawBuildings',(o=>function(){o();if(interior)return;try{g.font='bold 11px '+FONT;
  for(const bd of buildings){if(!bd.bl8||!bd.poi||bd.x1<vx0-60||bd.x0>vx1+60||bd.y1<vy0-40||bd.y0>vy1+40)continue;if(g.measureText(bd.poi.name).width+14<=bd.x1-bd.x0-14)continue;
    setWorld(bd.h);drawRoofSign(bd);}g.setTransform(1,0,0,1,0,0);}catch(e){}}));
