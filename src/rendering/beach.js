hookWrap('drawPed','v5m.drawPed',(o=>function(p,G){
  if(p.swim&&!p.inCar&&!p.dead&&(p===player||p.mpName)){swimArt.draw(p,G||g);return;}
  return o(p,G);
}));
hookWrap('renderChunk','v5m.renderChunk',(o=>function(cx,cy){const c=o(cx,cy);if(!BRIDGE5||!V4READY)return c;const q=c.getContext('2d');
  for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const tx=cx*CH+i,ty=cy*CH+j;if(tx>=N||ty>=N)continue;const k=ty*N+tx;if(!BRIDGE5[k])continue;const ox=i*T,oy=j*T;
    for(const [d,x,y,w,h] of[[-N,0,0,T,3],[N,0,T-3,T,3]]){const nk=k+d;if(nk<0||nk>=N*N||!RAIL5[nk])continue;q.fillStyle='#d0d0c8';q.fillRect(ox+x,oy+y,w,h);q.fillStyle='#6a6a70';q.fillRect(ox+x,oy+(y?y-1:3),w,1);
      q.fillStyle='#9a9a98';for(let z=2;z<T;z+=8)q.fillRect(ox+z,oy+y-(y?1:0),2,4);}}
  return c;}));
hookWrap('drawPOIGround','v5m.drawPOIGround',(o=>function(){o();
  for(const d of M5.deco){if(!inView(d.x,d.y,120))continue;if(d.k==='towel')swimArt.towel(d);
    else if(d.k==='vball'){g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1;g.strokeRect(d.x-26,d.y-50,52,100);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(d.x-27,d.y+3,54,2);}
    else if(d.k==='castle'){v5Castle(d);}
    else if(d.k==='guard'){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(d.x-10,d.y-6,24,18);g.fillStyle='#c8a870';g.fillRect(d.x-14,d.y+2,8,3);}}
  for(const o2 of pois){if(o2.type!=='court')continue;const s=o2.spot;if(!inView(s.x,s.y,80))continue;const nx=o2.n[0],ny=o2.n[1],px=-ny,py=nx;
    for(let i=0;i<3;i++){g.fillStyle=i%2?'#d8d2c0':'#c8c2b0';const cx=s.x-nx*(10-i*5),cy=s.y-ny*(10-i*5),w=46-i*6;g.fillRect(cx-Math.abs(px)*w/2-Math.abs(nx)*2.5,cy-Math.abs(py)*w/2-Math.abs(ny)*2.5,Math.abs(px)*w+Math.abs(nx)*5,Math.abs(py)*w+Math.abs(ny)*5);}}}));
// p0k: courthouse roof = a real hip roof on the main hall plus a gable portico over the columns (ridge lines, lit slopes,
// eaves, outlines, pediment face) instead of a flat triangle. Lit from the north-west like the walls; dims at night.
const PORT5={depth:46,over:10,rise:.08,hip:.13,base:'#e4dac0',hipBase:'#b8a98a',lw:[-.6,-.8],contrast:.36,grad:.16};
function courtPortico(b,n,hor,ex,ey){const h=b.h,D=PORT5.depth,F=-PORT5.over,u0=(hor?b.x0:b.y0)+4,u1=(hor?b.x1:b.y1)-4,um=(u0+u1)/2;
  const Dmax=(hor?b.y1-b.y0:b.x1-b.x0)-4;
  const W_=(u,d)=>hor?[u,ey-n[1]*d]:[ex-n[0]*d,u];
  const P=(u,d,z)=>{const w=W_(u,d);return Pj(w[0],w[1],z);};
  const dk=typeof DN!=='undefined'?clamp(DN.dark||0,0,1):0;
  // brightness of a face from its outward world normal (u,d axes -> world)
  const nrm=(du,dd)=>{const a=W_(du,dd),o=W_(0,0);let x=a[0]-o[0],y=a[1]-o[1];const l=Math.hypot(x,y)||1;return [x/l,y/l];};
  const lit=(base,du,dd)=>{const v=nrm(du,dd),k=v[0]*PORT5.lw[0]+v[1]*PORT5.lw[1];return (.86+PORT5.contrast*.5*k)*(1-.12*dk);};
  // a face lit brighter at the ridge and darker toward its eave reads as a slope
  const gfill=(sp,[col,f],ridgeIdx)=>{const rp=ridgeIdx.map(i=>sp[i]),ep=sp.filter((q,i)=>!ridgeIdx.includes(i));const av=a=>[a.reduce((s,q)=>s+q[0],0)/a.length,a.reduce((s,q)=>s+q[1],0)/a.length];const A=av(rp),B=av(ep);
    const gr=g.createLinearGradient(A[0],A[1],B[0],B[1]);gr.addColorStop(0,shade(col,f*(1+PORT5.grad*.6)));gr.addColorStop(1,shade(col,f*(1-PORT5.grad)));return gr;};
  const poly=(pts,fill,stroke,lw)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke();}};
  const line=(a,c,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(c[0],c[1]);g.stroke();};
  g.setTransform(1,0,0,1,0,0);g.lineJoin='round';
  // ---- main hall: hip roof
  {const rH=h+PORT5.hip,d0=D,d1=Dmax,lu=u1-u0,ld=d1-d0,hb=PORT5.hipBase,ol='#5e5442';let R0,R1,faces;
    if(ld>=lu){R0=[um,d0+lu/2];R1=[um,d1-lu/2];
      faces=[[[[u0,d0],[u0,d1],R1,R0],-1,0],[[[u1,d0],[u1,d1],R1,R0],1,0],[[[u0,d0],[u1,d0],R0],0,-1],[[[u0,d1],[u1,d1],R1],0,1]];}
    else{const dm=(d0+d1)/2;R0=[u0+ld/2,dm];R1=[u1-ld/2,dm];
      faces=[[[[u0,d0],[u1,d0],R1,R0],0,-1],[[[u0,d1],[u1,d1],R1,R0],0,1],[[[u0,d0],[u0,d1],R0],-1,0],[[[u1,d0],[u1,d1],R1],1,0]];}
    const Z=q=>(q===R0||q===R1)?rH:h;
    for(const [pts,du,dd] of faces){const sp=pts.map(q=>P(q[0],q[1],Z(q)));const ri=pts.map((q,i)=>(q===R0||q===R1)?i:-1).filter(i=>i>=0);poly(sp,gfill(sp,[hb,lit(hb,du,dd)],ri),null);}
    // tile courses: inset rings
    g.strokeStyle='rgba(0,0,0,.10)';g.lineWidth=1;for(const k of[.3,.6]){const lerp=(q,R)=>[q[0]+(R[0]-q[0])*k,q[1]+(R[1]-q[1])*k];
      const cs=ld>=lu?[[[u0,d0],R0],[[u0,d1],R1],[[u1,d1],R1],[[u1,d0],R0]]:[[[u0,d0],R0],[[u1,d0],R1],[[u1,d1],R1],[[u0,d1],R0]];
      const ring=cs.map(([q,R])=>{const p=lerp(q,R);return P(p[0],p[1],h+(rH-h)*k);});poly(ring,null,'rgba(0,0,0,.10)',1);}
    for(const [pts] of faces)poly(pts.map(q=>P(q[0],q[1],Z(q))),null,ol,Math.max(1.3,1.1*S));
    for(const q of[[u0,d0],[u0,d1],[u1,d0],[u1,d1]])line(P(q[0],q[1],h),P(...(Math.hypot(q[0]-R0[0],q[1]-R0[1])<Math.hypot(q[0]-R1[0],q[1]-R1[1])?R0:R1),rH),'rgba(255,248,225,.7)',Math.max(2,1.6*S));
    line(P(R0[0],R0[1],rH),P(R1[0],R1[1],rH),'#fff6dc',Math.max(3,2.6*S));line(P(R0[0],R0[1],rH),P(R1[0],R1[1],rH),ol,Math.max(1,.8*S));
    // roof sign sits on the ridge so it is never buried by the slopes
    if(b.poi){setWorld(rH);try{drawRoofSign(b);}catch(e){}g.setTransform(1,0,0,1,0,0);}}
  // ---- portico: gable, ridge perpendicular to the facade, meets the hip slope
  {const r=h+PORT5.rise,bs=PORT5.base,ol='#6a6454';
    poly([P(u0+3,D,h),P(u1+3,D,h),P(u1+6,D+8,h),P(u0+6,D+8,h)],'rgba(0,0,0,.22)');
    poly([P(u0,F,h),P(u1,F,h),P(um,F,r)],'#f2ecd8',ol,1.4);
    const sA=[P(u0,F,h),P(u0,D,h),P(um,D,r),P(um,F,r)],sB=[P(u1,F,h),P(u1,D,h),P(um,D,r),P(um,F,r)];
    poly(sA,gfill(sA,[bs,lit(bs,-1,0)],[2,3]),null);poly(sB,gfill(sB,[bs,lit(bs,1,0)],[2,3]),null);
    g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=1;for(const k of[.25,.5,.75])for(const ue of[u0,u1]){const u=ue+(um-ue)*k,z=h+(r-h)*k;line(P(u,F,z),P(u,D,z),'rgba(0,0,0,.12)',1);}
    poly(sA,null,ol,Math.max(1.4,1.2*S));poly(sB,null,ol,Math.max(1.4,1.2*S));
    line(P(um,F,r),P(um,D,r),'#fffbea',Math.max(3,2.6*S));line(P(um,F,r),P(um,D,r),ol,Math.max(1,.8*S));
    const a=P(u0,F,h),c=P(u1,F,h),t=P(um,F,r);line([a[0]+(t[0]-a[0])*.14,a[1]+(t[1]-a[1])*.14],[c[0]+(t[0]-c[0])*.14,c[1]+(t[1]-c[1])*.14],'#a09a88',1.2);
    const w=P(um,F,h+(r-h)*.4);g.fillStyle='#8a8470';g.beginPath();g.arc(w[0],w[1],Math.max(1.5,2.4*S),0,TAU);g.fill();}
  g.setTransform(1,0,0,1,0,0);}
// p0l (CN-26): courthouse columns as solid pillars. They used to be 7 discs stacked at heights 0..h; with the camera's
// perspective those discs fan apart off-centre (strongly on narrow portrait phones) and read as rows of loose balls.
// Now each column is one shaded shaft (base disc -> top disc hull, cylinder shading across it) with a square plinth and
// capital, drawn in screen space from Pj() so it leans with the building like the walls do.
const COL5={r:3.4,plinth:5,cap:5.2,inset:-5,lit:'#fbf6e4',mid:'#e6dfc6',dark:'#b9b29a',ol:'rgba(70,64,50,.55)'};
function courtColumns(b,n,hor,ex,ey,len,cnt){const h=b.h,dk=typeof DN!=='undefined'?clamp(DN.dark||0,0,1):0,f=1-.12*dk;
  const pts=[];for(let i=0;i<cnt;i++){const u=(i+.5)/cnt;pts.push(hor?[b.x0+len*u,ey-n[1]*COL5.inset]:[ex-n[0]*COL5.inset,b.y0+len*u]);}
  const sq=(x,y,z,r,col)=>{const a=Pj(x-r,y-r,z),c=Pj(x+r,y+r,z);g.fillStyle=col;g.fillRect(a[0],a[1],c[0]-a[0],c[1]-a[1]);g.strokeStyle=COL5.ol;g.lineWidth=1;g.strokeRect(a[0],a[1],c[0]-a[0],c[1]-a[1]);};
  g.setTransform(1,0,0,1,0,0);
  for(const [x,y] of pts)sq(x,y,0,COL5.plinth,shade(COL5.mid,.92*f));
  for(const [x,y] of pts){const B=Pj(x,y,0),Tp=Pj(x,y,h),rb=Math.abs(Pj(x+COL5.r,y,0)[0]-B[0]),rt=Math.abs(Pj(x+COL5.r,y,h)[0]-Tp[0]);
    let dx=Tp[0]-B[0],dy=Tp[1]-B[1];const L=Math.hypot(dx,dy);let px=1,py=0;if(L>.01){px=-dy/L;py=dx/L;}if(px<0){px=-px;py=-py;}
    const gr=g.createLinearGradient(B[0]-px*rb,B[1]-py*rb,B[0]+px*rb,B[1]+py*rb);gr.addColorStop(0,shade(COL5.lit,f));gr.addColorStop(.45,shade(COL5.mid,f));gr.addColorStop(1,shade(COL5.dark,f));
    g.fillStyle=gr;g.beginPath();g.moveTo(B[0]-px*rb,B[1]-py*rb);g.lineTo(Tp[0]-px*rt,Tp[1]-py*rt);g.lineTo(Tp[0]+px*rt,Tp[1]+py*rt);g.lineTo(B[0]+px*rb,B[1]+py*rb);g.closePath();g.fill();
    g.beginPath();g.arc(B[0],B[1],rb,0,TAU);g.fill();
    g.strokeStyle=COL5.ol;g.lineWidth=1;g.beginPath();g.moveTo(B[0]-px*rb,B[1]-py*rb);g.lineTo(Tp[0]-px*rt,Tp[1]-py*rt);g.moveTo(B[0]+px*rb,B[1]+py*rb);g.lineTo(Tp[0]+px*rt,Tp[1]+py*rt);g.stroke();}
  for(const [x,y] of pts)sq(x,y,h,COL5.cap,shade(COL5.lit,f));
  g.setTransform(1,0,0,1,0,0);}
drawWorldOverlays=hookify('drawWorldOverlays',drawWorldOverlays);
hookWrap('drawWorldOverlays','v5m.drawWorldOverlays.1',(o=>function(){o();
  // neon trims on art-deco / shop buildings
  g.globalCompositeOperation='lighter';
  for(const b of buildings){if(!b.neon5&&!(b.poi&&POI5[b.poi.type]))continue;if(b.x1<vx0-40||b.x0>vx1+40||b.y1<vy0-40||b.y0>vy1+40)continue;setWorld(b.h);
    const col=b.neon5||poiCol(b.poi),fl=(hash2(b.seed&255,Math.floor(gtime*2))>.06)?1:.3,pul=.75+.25*Math.sin(gtime*3+b.seed);
    if(b.cut&&typeof cutPoly==='function'){const P=cutPoly(b),cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2,pa=new Path2D();P.forEach((q,i)=>{const x=q[0]+Math.sign(cx-q[0])*4,y=q[1]+Math.sign(cy-q[1])*4;i?pa.lineTo(x,y):pa.moveTo(x,y);});pa.closePath();
      g.globalAlpha=.28*pul*fl;g.strokeStyle=col;g.lineWidth=5;g.stroke(pa);g.globalAlpha=.9*fl;g.lineWidth=1.4;g.stroke(pa);continue;}
    g.globalAlpha=.28*pul*fl;g.strokeStyle=col;g.lineWidth=5;g.strokeRect(b.x0+4,b.y0+4,b.x1-b.x0-8,b.y1-b.y0-8);g.globalAlpha=.9*fl;g.lineWidth=1.4;g.strokeRect(b.x0+4,b.y0+4,b.x1-b.x0-8,b.y1-b.y0-8);}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  // courthouse: columns + pediment on the entrance side
  for(const o2 of pois){if(o2.type!=='court')continue;const b=o2.bd;if(b.x1<vx0-80||b.x0>vx1+80||b.y1<vy0-80||b.y0>vy1+80)continue;const n=o2.n,hor=n[1]!==0;
    const ex=n[0]>0?b.x1:b.x0,ey=n[1]>0?b.y1:b.y0,len=hor?b.x1-b.x0:b.y1-b.y0,cnt=Math.max(4,Math.floor(len/28));
    courtColumns(b,n,hor,ex,ey,len,cnt);
    courtPortico(b,n,hor,ex,ey);}
  // Keep the elevated canopy aligned with its ground shadow.
  setWorld(.012);
  for(const d of M5.deco){
    if(d.k==='umb'&&inView(d.x,d.y,115))swimArt.parasol(d);
    else if(d.k==='guard')swimArt.tower(d);
  }
  // port cranes: legs on the quay, lattice boom reaching out over the ship, trolley sliding along it
  for(const cr of M5.cranes){if(!inView(cr.x,cr.y+140,220))continue;setWorld(.05);g.fillStyle='#3a3a3e';for(const dx of[-16,12])g.fillRect(cr.x+dx,cr.y-34,4,62);
    setWorld(.3);const x0=cr.x-10,x1=cr.x+10,y0=cr.y-46,y1=cr.y+300;g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x0+6,y0+6,20,y1-y0);
    g.strokeStyle='#e8b818';g.lineWidth=2.2;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,y1);g.moveTo(x1,y0);g.lineTo(x1,y1);g.stroke();
    g.lineWidth=1.1;g.beginPath();for(let y=y0,k=0;y<y1;y+=14,k++){g.moveTo(k%2?x0:x1,y);g.lineTo(k%2?x1:x0,y+14);}g.stroke();
    g.fillStyle='#c83018';g.fillRect(cr.x-15,cr.y-30,30,26);g.fillStyle='#f0f0e8';g.fillRect(cr.x-11,cr.y-26,9,6);
    const ty=cr.y+150+Math.sin(gtime*.35+cr.x*.01)*120;g.fillStyle='#2a2a30';g.fillRect(cr.x-12,ty-7,24,14);g.fillStyle='#e8b818';g.fillRect(cr.x-12,ty-7,24,3);}
  setWorld(0);}));
