// ======================================================================
//  v9hv (p0k): rooftop HVAC units on BUSINESS roofs only (shops, gas,
//  bank, clubs, hotels, police, hospital ...; never apartments / houses /
//  the courthouse). 1-3 small boxes per roof with a fan or a vent grille and
//  a drop shadow. Placement comes from the building's own seed through a
//  local hash RNG (no Math.random / R()), so it is identical for every
//  player and every run, and it never consumes the seeded game RNG.
//  Drawn inside the roof pass (nkDrawPlain / nkDrawGroup hooks), so a taller
//  neighbour still covers it and the night light map / rain apply as usual.
// ======================================================================
const HV9={skip:new Set(['apt','house','court','marina']),max:3,minRoof:56,size:[16,28],pad:8,signPad:8,riseH:.014,fanSpin:2.2,
  cols:['#a3a8ad','#b4b8bb','#8f969c','#c1bdb3'],stats:{bld:0,units:0}};
function hv9Rng(seed){let a=(seed|0)^0x9e3779b9;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296;};}
function hv9Wants(bd){return !!(bd&&bd.poi&&!HV9.skip.has(bd.poi.type)&&!bd.garage&&!bd.ship5&&!bd.rural&&(bd.x1-bd.x0)>=HV9.minRoof&&(bd.y1-bd.y0)>=HV9.minRoof);}
function hv9Blocks(bd){const out=[],cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2,P=HV9.signPad;
  // roof sign (same width rule as drawRoofSign, a little generous)
  const sw=Math.min(Math.max(bd.x1-bd.x0-14,110),(bd.x1-bd.x0)+40,150);out.push([cx-sw/2-P,cy-12-P,sw+2*P,24+2*P]);
  for(const q of bd.det||[])out.push([q.x-4,q.y-4,q.w+8,q.h+8]);
  if(bd.heli){const hx=cx+20,hy=cy+20;out.push([hx-40,hy-40,80,80]);}
  if(bd.cut){const e=bd.cut;out.push([e.tx*T-6,e.ty*T-6,T+12,T+12]);}
  return out;}
function hv9OnRoof(bd,x,y,w,h){const m=HV9.pad;if(x<bd.x0+m||y<bd.y0+m||x+w>bd.x1-m||y+h>bd.y1-m)return false;
  if(bd.nk&&bd.nk.pcs){const inP=(px,py)=>bd.nk.pcs.some(p=>px>=p.x0+6&&px<=p.x1-6&&py>=p.y0+6&&py<=p.y1-6);if(!(inP(x,y)&&inP(x+w,y)&&inP(x,y+h)&&inP(x+w,y+h)))return false;}
  return true;}
function hv9Build(bd){if(bd.hv9)return bd.hv9;const L=[];bd.hv9=L;if(!hv9Wants(bd))return L;
  const r=hv9Rng((bd.seed|0)*7919+Math.floor(bd.x0)*31+Math.floor(bd.y0)),area=(bd.x1-bd.x0)*(bd.y1-bd.y0);
  const want=Math.min(HV9.max,1+(area>26000?1:0)+(area>52000?1:0)+(r()<.35?1:0)-(r()<.2?1:0));
  const B=hv9Blocks(bd),hit=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
  for(let tries=0;tries<40&&L.length<want;tries++){const sc=tries<24?1:.62,w=(HV9.size[0]+r()*(HV9.size[1]-HV9.size[0]))*sc,h=w*(.6+r()*.35),rot=r()<.5;
    const W_=rot?h:w,H_=rot?w:h,x=bd.x0+HV9.pad+r()*Math.max(1,bd.x1-bd.x0-2*HV9.pad-W_),y=bd.y0+HV9.pad+r()*Math.max(1,bd.y1-bd.y0-2*HV9.pad-H_);
    const box=[x-5,y-5,W_+10,H_+10];if(!hv9OnRoof(bd,x,y,W_,H_)||B.some(b=>hit(box,b)))continue;
    L.push({x,y,w:W_,h:H_,fan:r()<.6,c:HV9.cols[Math.floor(r()*HV9.cols.length)],ph:r()*6.28});B.push(box);}
  if(L.length){HV9.stats.bld++;HV9.stats.units+=L.length;}return L;}
function hv9Draw(bd){if(interior||!hv9Wants(bd))return;const L=hv9Build(bd);if(!L.length)return;const h=bd.h,hu=h+HV9.riseH;
  for(const u of L){
    setWorld(h);g.fillStyle='rgba(0,0,0,.30)';g.fillRect(u.x+3,u.y+3,u.w+1,u.h+1);g.fillStyle=shade(u.c,.62);g.fillRect(u.x,u.y,u.w,u.h);
    setWorld(hu);g.fillStyle=u.c;g.fillRect(u.x,u.y,u.w,u.h);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(u.x,u.y,u.w,1.5);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.strokeRect(u.x+.5,u.y+.5,u.w-1,u.h-1);
    if(u.fan){const r=Math.min(u.w,u.h)*.36,cx=u.x+u.w*(u.w>u.h?.36:.5),cy=u.y+u.h*(u.w>u.h?.5:.36);g.fillStyle='#2a2e32';g.beginPath();g.arc(cx,cy,r,0,6.2832);g.fill();
      g.strokeStyle='#8a9096';g.lineWidth=1.2;const a=u.ph+gtime*HV9.fanSpin;g.beginPath();for(let k=0;k<3;k++){const q=a+k*6.2832/3;g.moveTo(cx,cy);g.lineTo(cx+Math.cos(q)*r*.9,cy+Math.sin(q)*r*.9);}g.stroke();
      g.strokeStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(cx,cy,r,0,6.2832);g.stroke();
      const vx=u.w>u.h?u.x+u.w*.72:u.x+3,vy=u.w>u.h?u.y+3:u.y+u.h*.72,vw=u.w>u.h?u.w*.22:u.w-6,vh=u.w>u.h?u.h-6:u.h*.22;g.fillStyle='rgba(0,0,0,.25)';
      if(u.w>u.h)for(let yy=vy;yy<vy+vh;yy+=2.5)g.fillRect(vx,yy,vw,1);else for(let xx=vx;xx<vx+vw;xx+=2.5)g.fillRect(xx,vy,1,vh);}
    else{g.fillStyle='rgba(0,0,0,.32)';if(u.w>=u.h)for(let xx=u.x+3;xx<u.x+u.w-3;xx+=3)g.fillRect(xx,u.y+3,1.2,u.h-6);else for(let yy=u.y+3;yy<u.y+u.h-3;yy+=3)g.fillRect(u.x+3,yy,u.w-6,1.2);}}
  g.setTransform(1,0,0,1,0,0);}
if(typeof nkDrawPlain==='function'){if(!nkDrawPlain._hook)nkDrawPlain=hookify('nkDrawPlain',nkDrawPlain);
  hookWrap('nkDrawPlain','v9hv.hvac',(o=>function(bd){const r=o.apply(this,arguments);try{hv9Draw(bd);}catch(e){}return r;}));}
if(typeof nkDrawGroup==='function'){if(!nkDrawGroup._hook)nkDrawGroup=hookify('nkDrawGroup',nkDrawGroup);
  hookWrap('nkDrawGroup','v9hv.hvac',(o=>function(bd){const r=o.apply(this,arguments);try{hv9Draw(bd);}catch(e){}return r;}));}
