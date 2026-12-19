// point on the quad p0-p1 (bottom edge) / q0-q1 (top edge): u along the edge, t from bottom to top (shared by the wall / roof / building draws)
function bilerp(p0,p1,q0,q1,u,t){const bx=p0[0]+(p1[0]-p0[0])*u,by=p0[1]+(p1[1]-p0[1])*u,tx=q0[0]+(q1[0]-q0[0])*u,ty=q0[1]+(q1[1]-q0[1])*u;return[bx+(tx-bx)*t,by+(ty-by)*t];}
function wall(p0,p1,q0,q1,col,bd,len,side){g.fillStyle=col;g.beginPath();g.moveTo(p0[0],p0[1]);g.lineTo(p1[0],p1[1]);g.lineTo(q1[0],q1[1]);g.lineTo(q0[0],q0[1]);g.closePath();g.fill();
  const dep=Math.abs(q0[0]-p0[0])+Math.abs(q0[1]-p0[1])+Math.abs(q1[0]-p1[0])+Math.abs(q1[1]-p1[1]);if(dep<6)return;
  const F=bd.floors,C=Math.max(1,Math.floor(len/22)),pd=new Path2D(),pl=new Path2D();
  const pt=(u,t)=>bilerp(p0,p1,q0,q1,u,t);
  const pane=(a,b,d,e,color)=>{
    g.fillStyle=color;g.beginPath();for(const p of [pt(a,d),pt(b,d),pt(b,e),pt(a,e)])g.lineTo(p[0],p[1]);g.closePath();g.fill();
  };
  pane(0,1,0,.085,'#0e142b73');pane(0,1,.89,1,'#10192c66');
  for(let f=0;f<F;f++){
    pane(0,1,(f+.16)/F,(f+.24)/F,'#0c1c3542');
    pane(0,1,(f+.24)/F,(f+.29)/F,'#fff9dd69');
  }
  for(let f=0;f<F;f++){const t0=(f+.3)/F,t1=(f+.75)/F;for(let c=0;c<C;c++){const u0=(c+.22)/C,u1=(c+.78)/C,pa=hash2(bd.seed+c*13+side*101,f*7+bd.seed)>.82?pl:pd;
    const a=pt(u0,t0),b2=pt(u1,t0),c2=pt(u1,t1),d=pt(u0,t1);pa.moveTo(a[0],a[1]);pa.lineTo(b2[0],b2[1]);pa.lineTo(c2[0],c2[1]);pa.lineTo(d[0],d[1]);pa.closePath();}}
  g.fillStyle='#1e314a';g.fill(pd);g.fillStyle='#ffe6a2';g.fill(pl);
  if(dep/F>11){
    g.save();g.clip(pd);
    for(let f=0;f<F;f++)pane(0,1,(f+.38)/F,(f+.54)/F,'#6993a566');
    g.restore();g.lineWidth=.8;g.strokeStyle='#0d162bbb';g.stroke(pd);g.stroke(pl);
  }
  if(bd.poi&&bd.poi.side===side){
    const u=side<2?(bd.poi.door.x-bd.x0)/len:(bd.poi.door.y-bd.y0)/len;
    const a=Math.max(0,u-21/len),b=Math.min(1,u+21/len);
    pane(a,b,.79/F,.97/F,poiCol(bd.poi));pane(a,b,.91/F,.97/F,'#fff1c59c');
  }
  if(bd.poi&&bd.poi.side===side)drawDoorOnWall(p0,p1,q0,q1,bd,len,side);
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();g.moveTo(q0[0],q0[1]);g.lineTo(q1[0],q1[1]);g.stroke();}
function drawStarPath(c,x,y,r){c.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,rad=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);}c.closePath();}
