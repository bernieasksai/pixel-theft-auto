// ---------- combat ----------
function damageCar(c,amt,byPlayer){if(c.wreck)return;c.hp-=amt;if(byPlayer)c.byPlayer=true;
  if(c.hp<=0&&c.fire<=0){c.hp=0;c.fire=2.8;if(c.driver==='ai'||c.driver==='cop')ejectDriver(c);if(c===player.inCar)msg('GET OUT!!','#ff4040',2.5);}}
function ejectDriver(c){pk9ReleaseActor(c);const f=Math.cos(c.a),s=Math.sin(c.a),cop=c.driver==='cop';let x=c.x+s*(c.W/2+7),y=c.y-f*(c.W/2+7);
  if(solid(tileW(x,y))){x=c.x-s*(c.W/2+7);y=c.y+f*(c.W/2+7);}const p=makePed(x,y,cop);
  if(!cop){p.state='flee';p.fx=player.x;p.fy=player.y;p.t=rr(4,7);}peds.push(p);c.driver=null;if(c.ai)c.ai.mode='none';return p;}
function explode(c){pk9ReleaseActor(c);c.wreck=true;c.fire=0;c.hp=0;c.vx*=.3;c.vy*=.3;c.av+=rr(-4,4);
  sfx('boom',c.x,c.y);const dd=Math.hypot(c.x-focus.x,c.y-focus.y);shakeA=Math.max(shakeA,clamp(14-dd/40,0,14));if(dd<300)flashT=.15;
  explosions.push({x:c.x,y:c.y,t:0});scorches.push({x:c.x,y:c.y,r:rr(18,24)});if(scorches.length>25)scorches.shift();
  for(let i=0;i<30;i++){const a=R()*TAU,s=rr(20,160);addP(c.x,c.y,Math.cos(a)*s,Math.sin(a)*s,rr(.4,1),rr(4,9),pick(['#ffd040','#ff8020','#ff4010','#fff0a0']),true,10);}
  for(let i=0;i<14;i++){const a=R()*TAU,s=rr(10,50);addP(c.x,c.y,Math.cos(a)*s,Math.sin(a)*s,rr(1.2,2.4),rr(6,10),'#333',true,14);}
  for(let i=0;i<10;i++){const a=R()*TAU,s=rr(80,220);addP(c.x,c.y,Math.cos(a)*s,Math.sin(a)*s,rr(.3,.7),2,'#222');}
  if(c.byPlayer){addHeat(c.type==='police'?120:40);addMoney(c.type==='police'?250:100);msg(c.type==='police'?'COP CAR TOASTED! +$250':'+$100','#7f7');}
  if(player.inCar===c){player.inCar=null;c.driver=null;player.hp=0;wasted();}
  if(c.driver!=='player')c.driver=null;
  for(const o of cars){if(o===c||o.wreck)continue;const d=Math.hypot(o.x-c.x,o.y-c.y);if(d<95){const k=1-d/95;damageCar(o,k*120,c.byPlayer);o.vx+=(o.x-c.x)/(d||1)*220*k;o.vy+=(o.y-c.y)/(d||1)*220*k;o.av+=rr(-3,3)*k;}}
  for(const p of peds){if(p.dead)continue;const d=Math.hypot(p.x-c.x,p.y-c.y);if(d<70)killPed(p,c.byPlayer);else if(d<220&&!p.cop){p.state='flee';p.fx=c.x;p.fy=c.y;p.t=5;}}
  if(player.active&&!player.inCar){const d=Math.hypot(player.x-c.x,player.y-c.y);if(d<85){hurtPlayer((1-d/85)*95);player.hurtT=.4;}}}
