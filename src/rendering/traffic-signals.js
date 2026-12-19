// ---------------- traffic lights + stop signs (dynamic, drawn above the cars) ----------------
function approaches(nd){const a=[];// [dir of travel INTO node, corner x, corner y]
  const vi=vN[nd.ix].indexOf(nd),hi=hN[nd.iy].indexOf(nd);
  if(vi>0&&nd.V.lanes[1])a.push([1,nd.x0-7,nd.y0-7]);              // from north, heading south: light on its right (west) corner
  if(vi<vN[nd.ix].length-1&&nd.V.lanes[3])a.push([3,nd.x1+7,nd.y1+7]);
  if(hi>0&&nd.H.lanes[0])a.push([0,nd.x0-7,nd.y1+7]);              // from west, heading east: south-west corner
  if(hi<hN[nd.iy].length-1&&nd.H.lanes[2])a.push([2,nd.x1+7,nd.y0-7]);
  return a;}
// ---- street furniture (v43d): GTA2 pseudo-3D like the buildings. Each pole is a tiny extruded square column projected
// with the same Pj()/setWorld(h) parallax as building walls (leans away from screen centre), lit N/W faces, shaded S/E.
// Lights: mast arm level at the pole-top height out over the approach lanes, head = small 3D box with r/y/g lenses on top
// and a glow toward oncoming cars. Stop signs: shorter post with the octagon on top. Footing + shadow in the ground pass.
const HEAD_ZH=.024,SGN_C=.042,SGN_RV=.02,SGN_R=6,SGN_T=.45,POLE_H=.065,SIGN_H=.062,PR=1.5,SR=1.1,ARM_L=14,SH_K=110;// heights ~0.4x a low building (h .1-.14)
function propVisible(nd){return nd.ctrl!=='none'&&!(nd.x1<vx0-60||nd.x0>vx1+60||nd.y1<vy0-60||nd.y0>vy1+60);}
function lightGeom(d,x,y){const ax=d===1?1:d===3?-1:0,ay=d===0?-1:d===2?1:0;
  const fx=d===0?-1:d===2?1:0,fy=d===1?-1:d===3?1:0;return{hx:x+ax*ARM_L,hy:y+ay*ARM_L,ax,ay,fx,fy};}
function quad(p1,p2,p3,p4,c){g.fillStyle=c;g.beginPath();g.moveTo(p1[0],p1[1]);g.lineTo(p2[0],p2[1]);g.lineTo(p4[0],p4[1]);g.lineTo(p3[0],p3[1]);g.fill();}
// extruded box x0..x1,y0..y1 from height h0 to h1, walls facing the camera only (same rule as drawBuildings); screen space
function box3(x0,y0,x1,y1,h0,h1,cN,cS,cW,cE,top){g.setTransform(1,0,0,1,0,0);
  const a=Pj(x0,y0,h0),b=Pj(x1,y0,h0),c=Pj(x1,y1,h0),d=Pj(x0,y1,h0),A=Pj(x0,y0,h1),B=Pj(x1,y0,h1),C=Pj(x1,y1,h1),D=Pj(x0,y1,h1);
  if(camY<y0)quad(a,b,A,B,cN);if(camY>y1)quad(d,c,D,C,cS);if(camX<x0)quad(a,d,A,D,cW);if(camX>x1)quad(b,c,B,C,cE);
  if(top){g.fillStyle=top;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.lineTo(C[0],C[1]);g.lineTo(D[0],D[1]);g.fill();}}
function drawRoadPropsGround(){if(!V4READY)return;g.lineCap='round';
  for(const nd of NODES){if(!propVisible(nd))continue;if(!nd.ap)nd.ap=approaches(nd);
    for(const [d,x,y] of nd.ap){const isL=nd.ctrl==='light',o=(isL?POLE_H:SIGN_H)*SH_K;g.fillStyle=g.strokeStyle='rgba(0,0,0,.28)';
      g.lineWidth=isL?PR*2:SR*2;g.beginPath();g.moveTo(x,y);g.lineTo(x+o,y+o);g.stroke();
      if(isL){const G=lightGeom(d,x,y);g.lineWidth=1.8;g.beginPath();g.moveTo(x+o,y+o);g.lineTo(G.hx+o,G.hy+o);g.stroke();
        g.save();g.transform(G.fy,-G.fx,G.fx,G.fy,G.hx+o,G.hy+o);g.fillRect(-5,-2,10,4);g.restore();}
      else{const fx=d===0?-1:d===2?1:0,fy=d===1?-1:d===3?1:0,ux=fy,uy=-fx;g.beginPath();for(let k=0;k<8;k++){const a=k*PI/4+PI/8,u=Math.cos(a)*SGN_R,hh=SGN_C-Math.sin(a)*SGN_RV,sh=hh*SH_K;g.lineTo(x+ux*u+sh,y+uy*u+sh);}g.fill();}
      g.fillStyle='#55555a';g.beginPath();g.arc(x,y,isL?3.4:2.4,0,TAU);g.fill();g.fillStyle='#7c7c82';g.beginPath();g.arc(x-.4,y-.4,isL?2.2:1.5,0,TAU);g.fill();}}
  g.lineCap='butt';}
function drawRoadProps(){if(!V4READY)return;
  // far props first so nearer ones overlap correctly (painter's order by distance, like buildings)
  const L=[];for(const nd of NODES){if(!propVisible(nd))continue;if(!nd.ap)nd.ap=approaches(nd);for(const a of nd.ap){const dx=a[1]-camX,dy=a[2]-camY;L.push([dx*dx+dy*dy,nd,a]);}}
  L.sort((p,q)=>q[0]-p[0]);
  for(const [,nd,[d,x,y]] of L){
    const fx=d===0?-1:d===2?1:0,fy=d===1?-1:d===3?1:0;// face direction: toward the traffic this prop controls
    if(nd.ctrl==='stop'){// ---- v4h3d: true 3D stop sign. Post box 0..SGN_C, then a thin upright octagon prism (thickness 2*SGN_T)
      // standing across the lane, facing its approach. Every vertex goes through Pj() like the buildings.
      box3(x-SR,y-SR,x+SR,y+SR,0,SGN_C,'#8a8a90','#4a4a50','#7a7a80','#55555a','#9a9aa0');
      const ux=fy,uy=-fx;// u: across the lane (+u = driver's right), plane normal f points at the traffic
      const W=(u,v,o)=>Pj(x+ux*u+fx*o,y+uy*u+fy*o,SGN_C-v*SGN_RV/SGN_R);// v in px-like units, down
      const OCT=[];for(let k=0;k<8;k++){const a=k*PI/4+PI/8;OCT.push([Math.cos(a)*SGN_R,Math.sin(a)*SGN_R]);}
      const front=(fy<0?camY<y-SGN_T:fy>0?camY>y+SGN_T:fx<0?camX<x-SGN_T:camX>x+SGN_T);
      g.setTransform(1,0,0,1,0,0);
      const face=(o,c)=>{g.fillStyle=c;g.beginPath();for(const [u,v] of OCT){const q=W(u,v,o);g.lineTo(q[0],q[1]);}g.fill();};
      face(front?-SGN_T:SGN_T,'#7c7c82');// hidden face first
      g.fillStyle='#a4a4aa';for(let k=0;k<8;k++){const [u0,v0]=OCT[k],[u1,v1]=OCT[(k+1)%8],a0=W(u0,v0,-SGN_T),b0=W(u1,v1,-SGN_T),a1=W(u0,v0,SGN_T),b1=W(u1,v1,SGN_T);
        g.beginPath();g.moveTo(a0[0],a0[1]);g.lineTo(b0[0],b0[1]);g.lineTo(b1[0],b1[1]);g.lineTo(a1[0],a1[1]);g.fill();}// thin edge
      if(front){// red face with white rim and STOP mapped on with the local affine of the projected plane
        const o=SGN_T,c=W(0,0,o),du=W(1,0,o),dv=W(0,1,o);g.setTransform(du[0]-c[0],du[1]-c[1],dv[0]-c[0],dv[1]-c[1],c[0],c[1]);
        const oct=r=>{g.beginPath();for(let k=0;k<8;k++){const a=k*PI/4+PI/8;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.fill();};
        g.fillStyle='#fff';oct(SGN_R);g.fillStyle='#d01818';oct(SGN_R-.9);
        g.fillStyle='#fff';g.font='bold 4.3px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',0,.35);}
      else{const o=-SGN_T;g.fillStyle='#8e8e94';g.beginPath();for(const [u,v] of OCT){const q=W(u,v,o);g.lineTo(q[0],q[1]);}g.fill();// grey back
        g.strokeStyle='#5c5c62';g.lineWidth=Math.max(1,S*.5);const q0=W(0,-2.5,o),q1=W(0,2.5,o);g.beginPath();g.moveTo(q0[0],q0[1]);g.lineTo(q1[0],q1[1]);g.stroke();}// mounting strap
      setWorld(0);continue;}
    // ---- v4p3d: the whole light is a true 3D model projected with Pj() (the building projection): pole box z 0..POLE_H,
    // arm box at the top, head box hanging under the arm end. Only camera-facing walls are drawn (building rule), so the
    // look changes with screen position: near the centre you see mostly the lid; off to the traffic side you see the
    // lens face; from behind you see the back of the housing. Lenses are mapped onto the projected face as ellipses.
    const G=lightGeom(d,x,y),st=lightState(nd,d===1||d===3);
    box3(x-PR,y-PR,x+PR,y+PR,0,POLE_H,'#62748a','#192436','#485770','#24314a','#92a3ae');// pole column + cap
    const hT=POLE_H-.004,hB=hT-HEAD_ZH,hw=5,hd=2;// v4h3d horizontal head: 10 along the arm x 4 deep, z span HEAD_ZH
    const hx0=G.hx-(G.fx?hd:hw),hx1=G.hx+(G.fx?hd:hw),hy0=G.hy-(G.fy?hd:hw),hy1=G.hy+(G.fy?hd:hw);
    // wall colours: the lens face is dark with a gold rim; other walls are the housing (lit N/W, shaded S/E like buildings)
    const FC='#101726',cN=fy<0?FC:'#da8a22',cS=fy>0?FC:'#83451c',cW=fx<0?FC:'#dd8c25',cE=fx>0?FC:'#964a18';// yellow housing
    box3(hx0,hy0,hx1,hy1,hB,hT,cN,cS,cW,cE,'#ffd15c');
    const faceVis=fy<0?camY<hy0:fy>0?camY>hy1:fx<0?camX<hx0:camX>hx1;
    const k=st==='r'?0:st==='y'?1:2,LC=[['255,52,50','#411b29',1.25],['255,200,32','#422e18',1.25],['54,255,171','#09392d',1.25]];
    if(faceVis){const ux=fy,uy=-fx,px=G.hx+fx*hd,py=G.hy+fy*hd;// face plane; u across, v 0 (top) .. 1 (bottom)
      const F=(u,v)=>Pj(px+ux*u,py+uy*u,hT-(hT-hB)*v);g.setTransform(1,0,0,1,0,0);
      const poly=(pts,c)=>{g.fillStyle=c;g.beginPath();for(const [u,v] of pts){const q=F(u,v);g.lineTo(q[0],q[1]);}g.fill();};
      poly([[-hw,0],[hw,0],[hw,1],[-hw,1]],'#d8b818');poly([[-hw+.6,.07],[hw-.6,.07],[hw-.6,.93],[-hw+.6,.93]],FC);// gold rim + face
      const VR=1/3.8,LU=[-3.25,0,3.25];// lenses in a row: red on the driver's left (-u), yellow, green on the right
      LC.forEach(([on,off,r],i)=>{const uc=LU[i],vc=.5,lit=i===k,rr=1.25;
        g.fillStyle='#050505';g.beginPath();for(let a=PI;a<=TAU+.01;a+=PI/6){const q=F(uc+Math.cos(a)*(rr+.4),vc+Math.sin(a)*(rr+.4)*VR);g.lineTo(q[0],q[1]);}g.fill();// hood
        g.fillStyle=lit?'rgb('+on+')':off;g.beginPath();for(let a=0;a<TAU;a+=PI/6){const q=F(uc+Math.cos(a)*rr,vc+Math.sin(a)*rr*VR);g.lineTo(q[0],q[1]);}g.fill();
        if(lit){g.fillStyle='rgba(255,255,255,.55)';g.beginPath();for(let a=0;a<TAU;a+=PI/4){const q=F(uc-.4+Math.cos(a)*.4,vc-.3*rr*VR+Math.sin(a)*.4*VR);g.lineTo(q[0],q[1]);}g.fill();}});}
    const ex=G.hx,ey=G.hy;// arm runs onto the middle of the head's top (top-mounted)
    const aw=.9,ax0=Math.min(x,ex)-(G.ax?0:aw),ax1=Math.max(x,ex)+(G.ax?0:aw),ay0=Math.min(y,ey)-(G.ay?0:aw),ay1=Math.max(y,ey)+(G.ay?0:aw);
    box3(ax0,ay0,ax1,ay1,POLE_H-.005,POLE_H,'#526680','#162133','#43526b','#24314a','#8494a6');// level mast arm (on top of the head)
    // glow: spill from the lit lens toward oncoming cars, at lens height (always shown so the signal state stays readable)
    const gh=hT-(hT-hB)*.5,lu=[-3.25,0,3.25][k];setWorld(gh);const gx=G.hx+fy*lu+fx*(hd+3.5),gy=G.hy-fx*lu+fy*(hd+3.5),on=LC[k][0];
    g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(gx,gy,0,gx,gy,6.5);gr.addColorStop(0,'rgba('+on+','+(faceVis?.42:.3)+')');gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr;g.fillRect(gx-6.5,gy-6.5,13,13);g.globalCompositeOperation='source-over';}
  setWorld(0);}
drawPOIGround=hookify('drawPOIGround',drawPOIGround);
hookWrap('drawPOIGround','v4b.drawPOIGround',(o=>function(){o();drawRoadPropsGround();}));
