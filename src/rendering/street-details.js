// ---------- world dressing ----------
function poiCol(o){return POI_DEF[o.type].col;}
function drawPOIGround(){drawCamCones();for(const o of pois){const s=o.spot;if(!inView(s.x,s.y,60))continue;const nx=o.n[0],ny=o.n[1],px=-ny,py=nx;
    if(o.type==='garage'||o.type==='chop'||(o.type==='apt'&&o.owned)){const cx=s.x+nx*8,cy=s.y+ny*8;g.save();g.translate(cx,cy);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-20,-20,40,40);
      video.parking(o.type==='chop'?'#e04040':'#f0c020');g.restore();}
    else if(o.corner8){g.save();g.translate(s.x-nx*12,s.y-ny*12);g.rotate(Math.atan2(ny,nx));g.fillStyle=shade(poiCol(o),.55);g.fillRect(-4,-9,8,18);g.restore();}
    else{g.fillStyle=shade(poiCol(o),.55);g.fillRect(s.x-nx*12-Math.abs(px)*8-Math.abs(nx)*4,s.y-ny*12-Math.abs(py)*8-Math.abs(ny)*4,Math.abs(px)*16+Math.abs(nx)*8,Math.abs(py)*16+Math.abs(ny)*8);}
    if(o.type==='gas'&&!o.fc)for(const k of[-1,1]){const x=s.x+px*k*26+nx*2,y=s.y+py*k*26+ny*2;g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-4,y-4,10,10);g.fillStyle='#d02020';g.fillRect(x-5,y-5,9,9);g.fillStyle='#fff';g.fillRect(x-3,y-3,5,3);g.fillStyle='#222';g.fillRect(x-1,y+1,2,3);}}
  for(const a of atms){if(!inView(a.wx,a.wy,20))continue;g.fillStyle='rgba(0,0,0,.35)';g.fillRect(a.wx-4,a.wy-4,10,10);g.fillStyle='#2a6a3a';g.fillRect(a.wx-5,a.wy-5,10,10);g.fillStyle='#8f8';g.fillRect(a.wx-3,a.wy-3,6,3);g.fillStyle='#ddd';g.fillRect(a.wx-3,a.wy+1,6,2);}}
function drawDoorOnWall(p0,p1,q0,q1,bd,len,side){const o=bd.poi;const u=side<2?(o.door.x-bd.x0)/len:(o.door.y-bd.y0)/len,du=8/len,th=Math.min(.7,.73/bd.floors);
  const pt=(u,t)=>bilerp(p0,p1,q0,q1,u,t);
  const quad=(u0,u1,t0,t1,c)=>{const a=pt(u0,t0),b=pt(u1,t0),cc=pt(u1,t1),d=pt(u0,t1);g.fillStyle=c;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(cc[0],cc[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();};
  const big=o.type==='garage'||o.type==='chop',w=big?2.2:1;quad(u-du*w-.01,u+du*w+.01,0,th*1.25,shade(poiCol(o),.7));quad(u-du*w,u+du*w,0,th,big?'#4a4a4a':'#141414');
  if(big){g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;for(let i=1;i<5;i++){const a=pt(u-du*w,th*i/5),b=pt(u+du*w,th*i/5);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}}
  else{quad(u-du*.8,u+du*.8,th*.12,th*.9,o.type==='strip'?'#ff77b7':'#ffd897');
    quad(u-du*.08,u+du*.08,0,th,'#253248');quad(u-du*.8,u+du*.8,th*.5,th*.54,'#253248');}}
// Bounded cache of material, trim, skylights and ductwork in world pixels.
// Roof polygons and nook cutaways retain their original projection and occlusion.
const roofTiles=new Map();
function roofPanel(b,p=b,edges=15){
  const {x0,y0,x1,y1}=p,w=x1-x0,h=y1-y0;
  let tile=roofTiles.get(p);
  if(tile){roofTiles.delete(p);roofTiles.set(p,tile);g.drawImage(tile,x0,y0,w,h);return;}
  tile=document.createElement('canvas');tile.width=Math.ceil(w);tile.height=Math.ceil(h);
  const q=tile.getContext('2d'),seed=b.seed|0,rnd=mulberry32(seed^x0^y0);
  const F=(s,x,y,u,v=1)=>{q.fillStyle=s;q.fillRect(x,y,u,v);};
  const ink='#132035',shadow='#12153350',light='#fff6d943';
  const home=b.rural||b.poi?.type==='house',metal=!home&&(seed%4===0||b.ship5),pitch=home&&(seed%3!==0||b.rural);
  F(b.roof,0,0,w,h);F(b.ship5?'#17222c11':'#14263d42',0,0,w,h);
  // Low-contrast tar patches, folded metal and slate, all aligned to the block.
  const space=pitch?6:metal?9:22;
  for(let i=0;i<h;i+=space){
    F(pitch?'#0d192342':'#0e17251a',0,i,w,1);F(metal?light:'#ffffff19',0,i+1,w,1);
    if(metal)F('#14233224',0,i+2,w,1);
    for(let j=-(i%2?8:0);j<w;j+=pitch?12:metal?72:44){
      F('#15273614',j,i,1,space);F(rnd()>.5?'#ffffed09':'#080f220c',j,i,pitch?12:metal?72:44,space);
      if(!metal&&rnd()<.25)F('#fffbe514',j+3,i+3,5+Math.floor(rnd()*7),1);
    }
  }
  for(let i=0;i<w*h/115;i++){
    const x=(rnd()*w)|0,y=(rnd()*h)|0;
    F(rnd()>.5?'#ffffff22':'#08112226',x,y,(rnd()*3|0)+1);if(i%8===0)F('#212b391d',x-1,y+1,2);
  }
  if(pitch){
    const y=h/2|0;F('#16233727',0,y,w,h-y);F('#0d152856',0,y-2,w,6);F(b.rim,0,y-2,w,4);F(light,0,y-2,w);
  }else if(!b.ship5){
    // Service conduit makes a turn at the ventilation plant.
    const vert=seed%2===1,span=vert?h:w;
    if(span>88&&Math.min(w,h)>56){
      q.save();if(vert)q.transform(0,1,1,0,0,0);
      const row=12+seed%10;
      F(shadow,6,row+2,span-16,3);F('#363d50',5,row,span-16,3);F('#96a3af',5,row+1,span-16);
      for(let j=13;j<span-12;j+=24){F('#373d4c',j,row-1,2,5);F('#bac3c1',j,row,1,3);}
      F('#394658',span-16,row-3,8,8);F('#7f8b94',span-15,row-2,6,6);F(light,span-15,row-2,6);
      q.restore();
    }
    if(!b.poi&&!b.heli&&w>=91&&h>=90){
      // Glazed light wells with a raised curb, flashing and mullions.
      const x=seed%3?22:w-60,y=Math.round(h*.3),n=Math.min(3,Math.floor((h-y-10)/22));
      for(let i=0;i<n;i++){
        const yy=y+i*22;
        F(shadow,x+4,yy+5,37,16);F('#28354a',x,yy,37,16);F('#738492',x+1,yy+1,35,13);
        F('#c5c8ba',x,yy,37);F('#a7b1b6',x,yy,1,14);
        for(let j=0;j<4;j++){
          const xx=x+j*8+3;F('#233956',xx,yy+2,7,11);F('#43708a',xx+1,yy+3,6,9);
          for(let k=0;k<6;k++)F('#abebf47a',xx+k+1,yy+8-k,1,2);
          F('#9fbac8',xx,yy+12,7);
        }
      }
    }
  }
  // Slab joints, lit coping and a sharp interior shadow on the sunward edge.
  for(let i=0;i<4;i++)if(edges&(1<<i)){
    const len=i<2?w:h,deep=i<2?h:w;
    q.save();if(i>=2)q.transform(0,1,1,0,0,0);if(i%2)q.transform(1,0,0,-1,0,deep);
    F(ink,0,0,len,5);F(b.rim,1,1,len-2,3);F('#fff9df8a',1,1,len-2);
    F('#1116283c',4,5,len-8,i%2?1:5);F('#1116281c',4,5,len-8,i%2?2:8);
    for(let j=12;j<len-4;j+=17)F('#0e162b66',j,1,1,3);
    q.restore();
  }
  roofTiles.set(p,tile);if(roofTiles.size>96)roofTiles.delete(roofTiles.keys().next().value);
  g.drawImage(tile,x0,y0,w,h);
}
function roofVent(q){
  const x=Math.round(q.x),y=Math.round(q.y),w=Math.round(q.w),h=Math.round(q.h);
  const f=(c,x,y,u,v=1)=>{g.fillStyle=c;g.fillRect(x,y,u,v);};
  f('#10132755',x+4,y+5,w,h);f('#162231',x,y,w,h);f(q.c,x+1,y+1,w-2,h-3);
  f('#f0edd9aa',x+1,y+1,w-2);f('#0e1b3666',x+1,y+h-4,w-2,2);
  if(h>15&&w>16){
    const m=Math.min(w-7,h-7),x0=x+3,y0=y+3;
    f('#364355',x0,y0,m,m);f('#1c2a3e',x0+1,y0+1,m-2,m-2);
    for(let i=1;i<m;i+=3)f('#707f87',x0+i,y0+1,1,m-2);
    if(w-m>10)for(let i=3;i<h-4;i+=3)f('#30405799',x0+m+2,y+i,w-m-8);
  }else for(let i=3;i<h-4;i+=3)f('#1b293877',x+3,y+i,w-6);
}
const roofSigns=new Map();
function drawRoofSign(bd){
  const o=bd.poi;if(o.type==='house')return;
  const width=bd.x1-bd.x0,cx=bd.x0+width/2,cy=(bd.y0+bd.y1)/2;
  const w=Math.min(Math.max(66,width-4),132,Math.max(76,26+o.name.length*6)),h=24;
  let s=roofSigns.get(o);
  if(!s){
    s=document.createElement('canvas');s.width=w*2;s.height=h*2;
    const q=s.getContext('2d');q.scale(2,2);q.imageSmoothingEnabled=false;
    const color=cityArt.places[o.type]?.[4]||poiCol(o);
    const f=(c,x,y,u,v=1)=>{q.fillStyle=c;q.fillRect(x,y,u,v);};
    f('#0a1321',0,2,w,h-4);f('#0a1321',2,0,w-4,h);f('#192839',2,2,w-4,h-5);
    f(color,2,1,w-4,1);f(color,2,h-4,w-4,1);f('#ffffff3a',2,2,w-4);
    f('#0e1b2c',2,3,18,17);f('#ffffff4a',20,5,.5,13);cityArt.mark(q,o.type,11,11,16);
    const txt=o.name.length*4.15>w-26?(POI_DEF[o.type].label||o.name):o.name;
    const hi=Math.min(8.5,(w-25)/Math.max(1,txt.length)*1.34);
    cityArt.letters(q,txt,(w+17)/2,11.5,w-26,hi,'#fff5db',.2);
    roofSigns.set(o,s);
  }
  g.fillStyle='#070d2455';g.fillRect(cx-w/2+3,cy-h/2+4,w,h);g.drawImage(s,cx-w/2,cy-h/2,w,h);
}
function doorBadge(x,y,t,col){
  g.save();g.translate(x,y);
  g.fillStyle='#080e21db';g.fillRect(-9,-9,18,18);
  g.fillStyle=col;g.fillRect(-9,-9,18,1);g.fillRect(-9,8,18,1);
  g.fillRect(-3,9,6,1);g.fillRect(-2,10,4,1);g.fillRect(-1,11,2,1);
  cityArt.mark(g,t,0,0,14);g.restore();
}

function drawWorldOverlays(){
  // red-light district tint + glows
  const dz=Math.hypot(camX-redZone.cx,camY-redZone.cy),f=clamp(1-(dz-redZone.r*.55)/(redZone.r*.45),0,1);
  if(f>0){g.setTransform(1,0,0,1,0,0);g.fillStyle='rgba(30,0,40,'+(.5*f)+')';g.fillRect(0,0,LW,LH);setWorld(0);g.globalCompositeOperation='lighter';
    for(const s of hookSpots){if(!inView(s.x,s.y,80))continue;const gx=s.lx!=null?s.lx:s.x,gy=s.ly!=null?s.ly:s.y,gr=g.createRadialGradient(gx,gy,0,gx,gy,60);gr.addColorStop(0,'rgba(255,40,120,'+(.55*f)+')');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(gx-60,gy-60,120,120);}
    g.globalCompositeOperation='source-over';}
  for(const o of pois){if(o.type!=='strip')continue;const bd=o.bd;if(bd.x1<vx0-80||bd.x0>vx1+80||bd.y1<vy0-80||bd.y0>vy1+80)continue;setWorld(bd.h);g.globalCompositeOperation='lighter';
    const cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2,pul=.6+.4*Math.sin(gtime*5),gr=g.createRadialGradient(cx,cy,10,cx,cy,110);gr.addColorStop(0,'rgba(255,60,190,'+(.32*pul)+')');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(cx-110,cy-110,220,220);
    g.globalCompositeOperation='source-over';}
  drawCamHeads();
  // Keep the pointer on the sidewalk. Clear the local player when a prompt is active.
  setWorld(0);
  const target=player.inCar||player;
  for(const o of pois){
    const s=o.spot;if(!inView(s.x,s.y,40))continue;
    const d=Math.hypot(s.x-target.x,s.y-target.y);
    if(d<20||(o.type==='house'&&d>180))continue;
    doorBadge(s.x,s.y-7+Math.sin(gtime*3+o.id)*1.5,o.type,poiCol(o));
  }
  for(const a of atms){
    if(!inView(a.wx,a.wy,30)||Math.hypot(a.wx-target.x,a.wy-target.y)<21)continue;
    doorBadge(a.wx,a.wy-12+Math.sin(gtime*3+a.wx),'atm','#59e291');
  }
  // mission / gps marker
  const t=gpsTarget();if(t&&inView(t.x,t.y,60)){setWorld(0);const r=14+Math.sin(gtime*5)*3;g.strokeStyle=t.mission?'rgba(255,220,40,.9)':'rgba(80,180,255,.9)';g.lineWidth=2.5;g.beginPath();g.arc(t.x,t.y,r,0,TAU);g.stroke();
    setWorld(.35);const by=t.y-18-Math.abs(Math.sin(gtime*4))*8;g.fillStyle=t.mission?'#ffd23a':'#4af';g.strokeStyle='#000';g.lineWidth=1.5;g.beginPath();g.moveTo(t.x,by+10);g.lineTo(t.x-7,by);g.lineTo(t.x+7,by);g.closePath();g.fill();g.stroke();}
  if(mission&&mission.car&&!player.inCar&&inView(mission.car.x,mission.car.y,40)){setWorld(0);g.strokeStyle='rgba(255,220,40,'+(.5+.4*Math.sin(gtime*8))+')';g.lineWidth=2;g.beginPath();g.arc(mission.car.x,mission.car.y,24,0,TAU);g.stroke();}
  setWorld(0);}

// ---------- peds ----------
// (drawPed lives in a later module; the old copy here was never used)
