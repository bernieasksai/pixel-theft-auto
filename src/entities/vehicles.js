// ---------- car physics & AI ----------
function roadNav(c,ux,uy){const tx=Math.floor(c.x/T),ty=Math.floor(c.y/T),fx=Math.cos(c.a),fy=Math.sin(c.a);let best=-1,bs=-1e9;
  for(let d=0;d<4;d++){if(solid(tileAt(tx+DX[d],ty+DY[d]))||solid(tileAt(tx+DX[d]*2,ty+DY[d]*2))||solid(tileAt(tx+DX[d]*3,ty+DY[d]*3)))continue;
    const s=DX[d]*ux+DY[d]*uy+(DX[d]*fx+DY[d]*fy)*.6;if(s>bs){bs=s;best=d;}}
  if(best<0)return null;let x=c.x+DX[best]*90,y=c.y+DY[best]*90;
  if(DX[best]!==0&&ty%P<2)y=(Math.floor(ty/P)*P+1)*T;if(DY[best]!==0&&tx%P<2)x=(Math.floor(tx/P)*P+1)*T;return{x,y};}
function deployCops(c){c.deployed=true;c.driver=null;c.ai.mode='none';const f=Math.cos(c.a),s=Math.sin(c.a);
  for(const sd of[1,-1]){const x=c.x+s*(c.W/2+7)*sd,y=c.y-f*(c.W/2+7)*sd;if(!solid(tileW(x,y)))peds.push(makePed(x,y,true));}sfx('door',c.x,c.y);}
function carTiles(c){const fx=Math.cos(c.a),fy=Math.sin(c.a),o=c.L/2-c.W/2,r=c.W/2;
  for(const s of[o,-o,0]){const p={x:c.x+fx*s,y:c.y+fy*s};const n=resolveCircleTiles(p,r);if(!n)continue;
    c.x=p.x-fx*s;c.y=p.y-fy*s;const l=Math.hypot(n.x,n.y)||1,nx=n.x/l,ny=n.y/l,vn=c.vx*nx+c.vy*ny;
    if(vn<0){const e=.35,jx=-(1+e)*vn*nx,jy=-(1+e)*vn*ny;c.vx+=jx;c.vy+=jy;c.vx*=.92;c.vy*=.92;
      const rx=fx*s,ry=fy*s;c.av+=(rx*jy-ry*jx)/420;const imp=-vn;
      if(imp>70){damageCar(c,(imp-70)*.12,c.driver==='player');sfx('crash',c.x,c.y);for(let i=0;i<5;i++)addP(c.x+fx*s-nx*r,c.y+fy*s-ny*r,rr(-80,80),rr(-80,80),.25,2,'#ffe080');
        if(c===player.inCar)shakeA=Math.max(shakeA,Math.min(8,imp/40));}}}}
function carCar(a,c){const dx=c.x-a.x,dy=c.y-a.y,lim=(a.L+c.L)/2;if(dx*dx+dy*dy>lim*lim)return;
  const fa=[Math.cos(a.a),Math.sin(a.a)],fc=[Math.cos(c.a),Math.sin(c.a)],oa=a.L/2-a.W/2,oc=c.L/2-c.W/2,ra=a.W/2,rc=c.W/2;
  let best=0,nx=0,ny=0,px=0,py=0;
  for(const sa of[oa,0,-oa])for(const sc of[oc,0,-oc]){const ax=a.x+fa[0]*sa,ay=a.y+fa[1]*sa,cx=c.x+fc[0]*sc,cy=c.y+fc[1]*sc;const ddx=cx-ax,ddy=cy-ay,d=Math.hypot(ddx,ddy),pen=ra+rc-d;
    if(pen>best&&d>1e-3){best=pen;nx=ddx/d;ny=ddy/d;px=ax+nx*ra;py=ay+ny*ra;}}
  if(best<=0)return;const ma=a.m*(a.wreck?1.5:1),mc=c.m*(c.wreck?1.5:1),tm=ma+mc;
  a.x-=nx*best*mc/tm;a.y-=ny*best*mc/tm;c.x+=nx*best*ma/tm;c.y+=ny*best*ma/tm;
  const rv=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;if(rv>=0)return;
  const j=-(1.3*rv)/(1/ma+1/mc);a.vx-=j/ma*nx;a.vy-=j/ma*ny;c.vx+=j/mc*nx;c.vy+=j/mc*ny;
  const Ia=ma*600,Ic=mc*600,rax=px-a.x,ray=py-a.y,rcx=px-c.x,rcy=py-c.y;a.av+=(rax*(-j*ny)-ray*(-j*nx))/Ia;c.av+=(rcx*(j*ny)-rcy*(j*nx))/Ic;
  const imp=-rv,bp=a.driver==='player'||c.driver==='player';
  if(imp>55){damageCar(a,(imp-55)*.1*ramMul(a,c),bp);damageCar(c,(imp-55)*.1*ramMul(c,a),bp);sfx('crash',px,py);for(let i=0;i<6;i++)addP(px,py,rr(-90,90),rr(-90,90),.25,2,'#ffe080');
    if(bp){shakeA=Math.max(shakeA,Math.min(9,imp/35));const o=a.driver==='player'?c:a;if(o.type==='police'&&o.driver==='cop')addHeat(12);if(o.ai&&o.driver==='ai')o.ai.panic=4;}}}
function updateCar(c,dt){
  if(c.wreck||!c.driver){c.th=0;c.st=0;c.hb=false;}
  else if(c.driver==='ai'||c.driver==='cop'){const ai=c.ai;
    if(c.driver==='cop'&&ai.mode==='traffic'&&stars>0&&player.active){const tg=player.inCar||player;if(Math.hypot(tg.x-c.x,tg.y-c.y)<380&&los(c.x,c.y,tg.x,tg.y)&&w8CanChase()){ai.mode='chase';ai.stuck=0;ai.rev=0;ai.navT=0;}}
    if(ai.mode==='traffic')aiTraffic(c,dt);else if(ai.mode==='chase')aiChase(c,dt);else{c.th=c.vf>8?-1:0;c.st=0;c.hb=false;}}
  carPhysics(c,dt);carTiles(c);
  c.x=clamp(c.x,16,WORLD-16);c.y=clamp(c.y,16,WORLD-16);
  const fx=Math.cos(c.a),fy=Math.sin(c.a);
  if(c.skid&&Math.hypot(c.vx,c.vy)>40){const bx=c.x-fx*(c.L/2-5),by=c.y-fy*(c.L/2-5),ox=-fy*(c.W/2-3),oy=fx*(c.W/2-3);const cur=[bx+ox,by+oy,bx-ox,by-oy];
    if(c.lastSkid){skids.push([c.lastSkid[0],c.lastSkid[1],cur[0],cur[1]],[c.lastSkid[2],c.lastSkid[3],cur[2],cur[3]]);if(skids.length>900)skids.splice(0,100);}
    c.lastSkid=cur;if(c===player.inCar&&R()<ch60(.25))sfx('skid');}else c.lastSkid=null;
  if(c.fire>0){c.fire-=dt;if(R()<ch60(.7,dt))addP(c.x+rr(-6,6),c.y+rr(-5,5),rr(-10,10),rr(-10,10),rr(.3,.6),rr(3,6),pick(['#ffb030','#ff6010','#ffe060']),true,6);if(c.fire<=0)explode(c);}
  else if(!c.wreck&&c.hp<c.maxHp*.45){c.smokeT-=dt;if(c.smokeT<=0){c.smokeT=c.hp<c.maxHp*.2?.05:.14;addP(c.x+fx*c.L*.35,c.y+fy*c.L*.35,rr(-8,8),rr(-8,8),rr(.6,1.2),rr(3,5),c.hp<c.maxHp*.2?'#333':'#888',true,8);}}
  else if(c.wreck&&R()<ch60(.04,dt))addP(c.x,c.y,rr(-5,5),rr(-5,5),rr(1,2),4,'#444',true,8);
  const sp=Math.hypot(c.vx,c.vy);
  for(const p of peds){if(p.dead)continue;const dx=p.x-c.x,dy=p.y-c.y;if(dx*dx+dy*dy>(c.L/2+8)**2)continue;
    if(pointInCar(c,p.x,p.y,4)){if(sp>55){killPed(p,c.driver==='player');if(c===player.inCar)shakeA=Math.max(shakeA,2);}else{pushOutOfCarsSingle(c,p,4);if(!p.cop&&sp>15){p.state='flee';p.fx=c.x;p.fy=c.y;p.t=3;}}}}
  vehicleContacts(c,sp);}

// Use IDs, since the actor currently occupying the player object can change.
// Suppress repeated damage until the car separates from the person it hit.
const footContacts=new WeakMap();
function vehicleContacts(c,sp){
  const prior=footContacts.get(c);
  let contacts=null;
  for(const q of players){
    if(!onFootAtLevel(q,c.lvl))continue;
    // This conservative bound skips the rotated hitbox for distant traffic.
    const limit=(c.L+c.W)/2+9;
    if(Math.abs(q.x-c.x)>limit||Math.abs(q.y-c.y)>limit||!pointInCar(c,q.x,q.y,4.5))continue;
    const damage=c.boat?(sp-90)*.15:(sp-70)*.25*(c.up&&c.up.ram?.5:1);
    if(damage>0&&c.driver&&(c.driver!=='player'||(!c.boat&&MP.ff))){
      if(!contacts)contacts=new Set();
      contacts.add(q.eid);
      if(!prior||!prior.has(q.eid))mpAsActor(q,()=>{
        hurtPlayer(damage);
        sfx('hurt');
        if(!c.boat){
          player.hurtT=.3;
          const d=Math.hypot(player.x-c.x,player.y-c.y)||1;
          player.x+=(player.x-c.x)/d*8;
          player.y+=(player.y-c.y)/d*8;
        }
      });
    }
    pushOutOfCarsSingle(c,q,4.5);
  }
  if(contacts)footContacts.set(c,contacts);
  else if(prior)footContacts.delete(c);
}

// ---------- peds ----------

// ---------- player ----------
function mouseWorld(){return{x:(mouse.x/PIX-LW/2)/S+camX,y:(mouse.y/PIX-LH/2)/S+camY};}
function exitCar(){const c=player.inCar,f=Math.cos(c.a),s=Math.sin(c.a);
  const opts=[[s*(c.W/2+7),-f*(c.W/2+7)],[-s*(c.W/2+7),f*(c.W/2+7)],[f*(c.L/2+7),s*(c.L/2+7)],[-f*(c.L/2+7),-s*(c.L/2+7)]];
  for(const o of opts){const x=c.x+o[0],y=c.y+o[1];if(!solid(tileW(x,y))){player.x=x;player.y=y;c.driver=null;c.th=c.st=0;c.hb=false;player.inCar=null;sfx('door');return;}}}
