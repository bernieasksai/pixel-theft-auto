// ---------- car physics (upgrades, skill, nitro, flats) ----------
function carPhysics(c,dt){const th=c.th,hb=c.hb,u=c.up||{},isP=c===player.inCar;let st=c.st;
  const skill=isP?1+.06*stats.drive:1,tg=(1+.15*(u.tire||0))*skill*(c.flat?.6:1)*(typeof wxGripMul==='function'?wxGripMul(c):1);
  if(c.flat&&c.driver)st+=.12*Math.sin(gtime*7)*.5+.08;
  let boost=false;if(isP&&u.nitro&&c.nos>0&&(keys.ShiftLeft||keys.ShiftRight)&&th>0&&!c.wreck){boost=true;c.nos=Math.max(0,c.nos-dt*.33);if(R()<ch60(.7,dt))addP(c.x-Math.cos(c.a)*c.L/2,c.y-Math.sin(c.a)*c.L/2,-c.vx*.2+rr(-20,20),-c.vy*.2+rr(-20,20),.25,3,pick(['#6cf','#fff','#39f']),false);}
  else if(c.nos<1)c.nos=Math.min(1,c.nos+dt*.05);c.boost=boost;
  const mx=c.max*(boost?1.35:1)*(c.flat?.8:1),acc=c.acc*(boost?2.1:1);
  const wxBk=typeof wxBrakeMul==='function'?wxBrakeMul(c):1;let fx=Math.cos(c.a),fy=Math.sin(c.a);let vf=c.vx*fx+c.vy*fy;
  const sf=Math.min(1,Math.abs(vf)/50),tr=(2.9-1.1*Math.min(1,Math.abs(vf)/mx))*(hb?1.45:1)*(isP?1+.04*stats.drive:1);
  c.a+=st*tr*sf*(vf>=0?1:-1)*dt+c.av*dt;c.av*=Math.exp(-4*dt);
  fx=Math.cos(c.a);fy=Math.sin(c.a);vf=c.vx*fx+c.vy*fy;let vr=-c.vx*fy+c.vy*fx;
  if(th>0){if(vf<-5)vf+=c.brake*wxBk*dt;else vf+=acc*th*dt*(1-Math.max(0,vf)/mx*.5);}
  else if(th<0){if(vf>5)vf-=c.brake*wxBk*dt*-th;else vf-=c.acc*.6*dt;}
  else{vf-=vf*1.1*dt;if(Math.abs(vf)<10)vf*=Math.exp(-6*dt);}
  if(!c.driver||c.wreck){vf*=Math.exp(-(c.wreck?3:1.4)*dt);}
  vf-=vf*.22*dt;vf=clamp(vf,-mx*.45,mx);
  const grip=hb?1.1*tg:(8.5-3.5*Math.min(1,Math.abs(vf)/mx))*tg;vr*=Math.exp(-grip*dt);if(hb)vf*=Math.exp(-.8*dt);
  c.vx=fx*vf-fy*vr;c.vy=fy*vf+fx*vr;c.vf=vf;c.vr=vr;c.x+=c.vx*dt;c.y+=c.vy*dt;
  c.braking=th<0&&vf>5;c.skid=!c.wreck&&(Math.abs(vr)>55||(hb&&Math.abs(vf)>70));}
