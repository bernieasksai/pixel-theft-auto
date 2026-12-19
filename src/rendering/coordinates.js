// ---------- rendering ----------
function setWorld(h){const k=S*(1+h);g.setTransform(k,0,0,k,LW/2-camX*k,LH/2-camY*k);}
function Pj(x,y,h){const k=S*(1+h);return[LW/2+(x-camX)*k,LH/2+(y-camY)*k];}
const inView=(x,y,m)=>x>vx0-m&&x<vx1+m&&y>vy0-m&&y<vy1+m;
function rrect(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();}
