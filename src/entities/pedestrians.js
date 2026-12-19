// ---------- peds ----------
function updatePed(p,dt){if(p.dead){p.deadT+=dt;return;}
  p.shootT-=dt;p.punchT-=dt;p.swingT=Math.max(0,p.swingT-dt);if(p.cool>0)p.cool-=dt;
  if(p.down>0){p.down-=dt;if(p.down<=0){p.down=0;p.ko=false;if(!p.cop){if(p.brave){p.hostile=true;p.hostT=8;}else{p.state='flee';p.fx=player.x;p.fy=player.y;p.t=5;}}}resolveCircleTiles(p,4);return;}
  let mx=0,my=0,spd=0;
  if(p.cop&&stars>0&&player.active){const P=plChaseTarget(p),tg=plBody(P),dx=tg.x-p.x,dy=tg.y-p.y,d=Math.hypot(dx,dy)||1;
    p.a=Math.atan2(dy,dx);if(d>(player.inCar?tg.L/2+9:11)){mx=dx/d;my=dy/d;spd=stars>=3?100:88;}
    if(stars>=2&&d<240&&p.shootT<=0&&los(p.x,p.y,tg.x,tg.y)){p.shootT=Math.max(.35,rr(.8,1.4)-stars*.1);const a=p.a+(R()-.5)*.16;
      bullets.push({x:p.x+Math.cos(a)*8,y:p.y+Math.sin(a)*8,vx:Math.cos(a)*600,vy:Math.sin(a)*600,life:.6,dmg:7,owner:'cop',ignore:null,lvl:p.lvl|0});
      addP(p.x+Math.cos(a)*9,p.y+Math.sin(a)*9,0,0,.05,4,'#fff6a0',true);sfx('shot',p.x,p.y);}
    if(!player.inCar&&d<13){p.bust+=dt;if(p.bust>1.1)busted();}
    else if(player.inCar&&Math.hypot(tg.vx,tg.vy)<20&&carDist(tg,p.x,p.y)<10){p.bust+=dt;if(p.bust>1.4)busted();}
    else p.bust=Math.max(0,p.bust-dt);}
  else if(p.hostile&&player.active){const P=nearestPlayer(p.x,p.y),tg=plBody(P),dx=tg.x-p.x,dy=tg.y-p.y,d=Math.hypot(dx,dy)||1;p.a=Math.atan2(dy,dx);
    if(p.gun){if(d>110){mx=dx/d;my=dy/d;spd=80;}
      if(d<250&&p.shootT<=0&&los(p.x,p.y,tg.x,tg.y)){p.shootT=rr(.7,1.3);const a=p.a+(R()-.5)*.22;
        bullets.push({x:p.x+Math.cos(a)*8,y:p.y+Math.sin(a)*8,vx:Math.cos(a)*600,vy:Math.sin(a)*600,life:.6,dmg:6,owner:'thug',ignore:null,lvl:p.lvl|0});addP(p.x+Math.cos(a)*9,p.y+Math.sin(a)*9,0,0,.05,4,'#fff6a0',true);sfx('shot',p.x,p.y);}}
    else{if(d>10){mx=dx/d;my=dy/d;spd=88;}if(d<14&&p.punchT<=0&&!player.inCar){p.punchT=.8;p.swingT=.18;hurtPlayer(5);sfx('punch',p.x,p.y);}}
    if(!p.keep){p.hostT-=dt;if(p.hostT<=0||d>500){p.hostile=false;p.state='flee';p.fx=tg.x;p.fy=tg.y;p.t=4;}}}
  else if(p.state==='flee'){p.t-=dt;const dx=p.x-p.fx,dy=p.y-p.fy,d=Math.hypot(dx,dy)||1;mx=dx/d+Math.sin(gtime*3+p.walk)*.3;my=dy/d+Math.cos(gtime*2.6+p.walk)*.3;spd=95;if(p.t<=0)p.state='wander';
    const l=Math.hypot(mx,my)||1;mx/=l;my/=l;p.a=Math.atan2(my,mx);}
  else if(p.kind==='hooker'||p.kind==='thug'||p.kind==='target'){p.sway=(p.sway||0)+dt*2;}
  else{p.t-=dt;if(p.t<=0){p.t=rr(2,6);p.dir=ri(0,3);p.idle=R()<.15;}
    const nt=tileW(p.x+DX[p.dir]*10,p.y+DY[p.dir]*10),cur=tileW(p.x,p.y);
    if(!(walkable(nt)||(cur===ROAD&&!solid(nt))))p.dir=(p.dir+ri(1,3))%4;else if(!p.idle){mx=DX[p.dir];my=DY[p.dir];spd=p.spd;}
    if(spd>0){const ta=Math.atan2(my,mx);p.a+=angDiff(ta,p.a)*Math.min(1,dt*10);}}
  if(spd>0){p.x+=mx*spd*dt;p.y+=my*spd*dt;p.walk+=dt*spd*.2;}
  resolveCircleTiles(p,4);}
function makeHooker(x,y){const h=makePed(x,y,false);Object.assign(h,{kind:'hooker',shirt:pick(['#ff3aa0','#c040ff','#ff5050','#ffd040','#40e0ff']),pants:pick(['#1a1a1a','#e0e0e0','#ff3aa0','#401060']),
  hair:pick(['#f0d060','#1a1208','#c02020','#8a4a20']),skin:pick(SKIN),cash:ri(20,80),brave:R()<.4,a:R()*TAU});return h;}
function manageExtras(){const vr=Math.hypot(LW,LH)/2/S;
  for(const s of hookSpots){if(s.cool>0){s.cool-=.2;continue;}const d=Math.hypot(s.x-focus.x,s.y-focus.y);
    if(s.ped&&(s.ped.dead||s.ped.kind!=='hooker'||!peds.includes(s.ped)||Math.hypot(s.ped.x-s.x,s.ped.y-s.y)>220)){s.ped=null;s.cool=40;continue;}
    if(!s.ped&&d<1100&&(d>vr||s.first)){s.first=false;s.ped=makeHooker(s.x+rr(-5,5),s.y+rr(-5,5));peds.push(s.ped);}}}
function hireHooker(h){if(player.money<HOOKER_FEE){msg('NOT ENOUGH CASH ($'+HOOKER_FEE+')','#f88');return;}
  addMoney(-HOOKER_FEE);startFade('A LITTLE LATER...',()=>{buffs.regen=Math.max(buffs.regen,45);player.hp=Math.min(hpCap(),player.hp+35);h.kind='ped';h.state='wander';h.cool=60;
    if(player.inCar){h.x=player.inCar.x+12;h.y=player.inCar.y;}msg('FEELING GOOD!  HEALTH REGEN + OVERHEAL','#ff9ad8',2.5);gainXP(2);},1.1);}
