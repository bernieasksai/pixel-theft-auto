// ---------- collision ----------
function resolveCircleTiles(p,r){let nx=0,ny=0,hit=false;
  const tx0=Math.floor((p.x-r)/T),tx1=Math.floor((p.x+r)/T),ty0=Math.floor((p.y-r)/T),ty1=Math.floor((p.y+r)/T);
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(!solidAt(tx,ty))continue;
    const qx=clamp(p.x,tx*T,tx*T+T),qy=clamp(p.y,ty*T,ty*T+T);const dx=p.x-qx,dy=p.y-qy,d2=dx*dx+dy*dy;if(d2>=r*r)continue;
    let ux,uy,pen;const d=Math.sqrt(d2);
    if(d<1e-4){const l=p.x-tx*T,rt=tx*T+T-p.x,tp=p.y-ty*T,bt=ty*T+T-p.y,m=Math.min(l,rt,tp,bt);
      if(m===l){ux=-1;uy=0;pen=l+r;}else if(m===rt){ux=1;uy=0;pen=rt+r;}else if(m===tp){ux=0;uy=-1;pen=tp+r;}else{ux=0;uy=1;pen=bt+r;}}
    else{ux=dx/d;uy=dy/d;pen=r-d;}
    p.x+=ux*pen;p.y+=uy*pen;nx+=ux;ny+=uy;hit=true;}
  return hit?{x:nx,y:ny}:null;}
function carLocal(c,x,y){const dx=x-c.x,dy=y-c.y,f=Math.cos(c.a),s=Math.sin(c.a);return[dx*f+dy*s,-dx*s+dy*f];}
function carDist(c,x,y){const l=carLocal(c,x,y);return Math.hypot(Math.max(0,Math.abs(l[0])-c.L/2),Math.max(0,Math.abs(l[1])-c.W/2));}
function pointInCar(c,x,y,m){const l=carLocal(c,x,y);return Math.abs(l[0])<c.L/2+m&&Math.abs(l[1])<c.W/2+m;}
function pushOutOfCarsSingle(c,o,r){const l=carLocal(c,o.x,o.y),hx=c.L/2+r,hy=c.W/2+r;if(Math.abs(l[0])>=hx||Math.abs(l[1])>=hy)return;
  if(hx-Math.abs(l[0])<hy-Math.abs(l[1]))l[0]=Math.sign(l[0]||1)*hx;else l[1]=Math.sign(l[1]||1)*hy;const f=Math.cos(c.a),s=Math.sin(c.a);o.x=c.x+l[0]*f-l[1]*s;o.y=c.y+l[0]*s+l[1]*f;}
function pushOutOfCars(o,r){for(const c of cars){if((c.lvl|0)!==(o.lvl|0)||(c===player.inCar&&o===player))continue;const dx=o.x-c.x,dy=o.y-c.y;if(dx*dx+dy*dy>(c.L/2+r+4)**2)continue;pushOutOfCarsSingle(c,o,r);}}

// Ground-level spawns use the same vehicle broad phase as carCar. A blocked
// spawn must wait or use another spot, never clear the road by deleting cars.
function streetSpawnClear(x,y,a,spec,ignore){
  for(const c of cars){
    if(c===ignore||c.lvl)continue;
    const r=(spec.L+c.L)/2+1;
    if((c.x-x)**2+(c.y-y)**2<r*r)return false;
  }
  const box={x,y,a,L:spec.L,W:spec.W};
  for(const p of players){
    if(!plAlive(p)||p.inCar||p.lvl)continue;
    if(carDist(box,p.x,p.y)<6)return false;
  }
  const f=Math.cos(a),s=Math.sin(a);
  for(const u of [-spec.L/2,0,spec.L/2])for(const v of [-spec.W/2,0,spec.W/2]){
    if(solid(tileW(x+f*u-s*v,y+s*u+f*v)))return false;
  }
  return true;
}
