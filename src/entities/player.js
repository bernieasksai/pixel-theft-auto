// ---------- player ----------
function inputDir(){const L=phone.open||menu;return{up:!L&&(keys.KeyW||keys.ArrowUp),dn:!L&&(keys.KeyS||keys.ArrowDown),lf:!L&&(keys.KeyA||keys.ArrowLeft),rt:!L&&(keys.KeyD||keys.ArrowRight),L};}
function moveOnFoot(dt,collide){const p=player,k=inputDir();let mx=(k.rt?1:0)-(k.lf?1:0),my=(k.dn?1:0)-(k.up?1:0);const l=Math.hypot(mx,my);if(l>0){mx/=l;my/=l;}
  const sprint=(keys.ShiftLeft||keys.ShiftRight)&&l>0&&(p.stam>2||buffs.stam>0);const spd=sprint?150+8*stats.stam:100;
  if(sprint&&buffs.stam<=0)p.stam=Math.max(0,p.stam-28*dt);else if(!sprint)p.stam=Math.min(stamMax(),p.stam+(16+3*stats.stam)*dt);
  p.x+=mx*spd*dt;p.y+=my*spd*dt;p.vx=mx*spd;p.vy=my*spd;collide();if(l>0)p.walk+=dt*(sprint?28:20);
  return{l,mx,my,k};}
// Both keyboard buttons and network bits can be truthy without being 1.
function setDriveControls(c,up,down,left,right,brake){
  c.th=(up?1:0)-(down?1:0);
  c.st=(right?1:0)-(left?1:0);
  c.hb=!!brake;
}
function updatePlayer(dt){const p=player;p.shootT-=dt;p.hurtT=Math.max(0,p.hurtT-dt);p.swingT=Math.max(0,p.swingT-dt);updateBuffs(dt);
  const mw=mouseWorld(),useM=gtime-mouse.last<3,L=phone.open||menu;
  if(p.inCar){const c=p.inCar,k=inputDir();setDriveControls(c,k.up,k.dn,k.lf,k.rt,!L&&keys.Space);p.x=c.x;p.y=c.y;p.vx=c.vx;p.vy=c.vy;
    if(!L&&mouse.down&&p.shootT<=0&&!WEAPONS[p.wp].melee){const a=mouse.remoteAim??(MP.act?c.a:Math.atan2(mw.y-c.y,mw.x-c.x));shootPlayer(c.x+Math.cos(a)*(c.W/2+4),c.y+Math.sin(a)*(c.W/2+4),a,c);}}
  else{const m=moveOnFoot(dt,()=>{resolveCircleTiles(p,4.5);pushOutOfCars(p,4.5);resolveCircleTiles(p,4.5);p.x=clamp(p.x,8,WORLD-8);p.y=clamp(p.y,8,WORLD-8);});
    if(mouse.remoteAim!=null)p.a=mouse.remoteAim;else if(useM)p.a=Math.atan2(mw.y-p.y,mw.x-p.x);else if(m.l>0)p.a=Math.atan2(m.my,m.mx);
    if(!L&&(mouse.down||keys.Space)&&p.shootT<=0)shootPlayer(p.x+Math.cos(p.a)*9,p.y+Math.sin(p.a)*9,p.a,null);
    for(const o of peds){if(o.dead)continue;const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy);if(d<9&&d>0){o.x=p.x+dx/d*9;o.y=p.y+dy/d*9;}}}
  for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];if(Math.hypot(k.x-p.x,k.y-p.y)>(p.inCar?22:15))continue;let took=true;
    if(k.type==='cash'){addMoney(k.val);}
    else if(k.type==='health'){if(p.hp>=hpMax())took=false;else{heal(40);msg('HEALTH','#f77',1.2);}}
    else if(k.type==='smg'){p.ammo[4]+=90;p.owned=p.owned||[];p.owned[4]=true;msg('S-UZI +90','#ff8',1.4);}
    else if(k.type==='shotgun'){p.ammo[5]+=16;p.owned=p.owned||[];p.owned[5]=true;msg('SHOTGUN +16','#ff8',1.4);}
    else if(k.type==='pistol'){giveAmmo(3,24);msg('PISTOL AMMO +24','#ff8',1.4);}
    if(took){pickups.splice(i,1);sfx('pick');}}
  computePrompts();if(p.hp<=0)wasted();}
function computePrompts(){prompts.used=false;prompts.E=null;prompts.R=null;const p=player;if(!p.active||state!=='play'||fade)return;
  const cand=(key,d,label,act)=>{if(!prompts[key]||d<prompts[key].d)prompts[key]={d,label,act};};
  if(interior){for(const s of interior.spots){if(s.cond&&!s.cond())continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<s.r)cand(s.key,d,typeof s.label==='function'?s.label():s.label,s.act);}interiorPrompt3(cand);return;}
  if(!p.inCar){let best=null,bd=14;for(const c of cars){if(c.wreck)continue;const d=carDist(c,p.x,p.y);if(d<bd){bd=d;best=c;}}
    if(best)cand('E',bd+3,best.driver==='ai'||best.driver==='cop'?'Jack this '+CAR_TYPES[best.type].name.toLowerCase():'Get in the '+CAR_TYPES[best.type].name.toLowerCase(),tryEnter);
    for(const o of pois){const d=Math.hypot(p.x-o.spot.x,p.y-o.spot.y);if(d>20)continue;
      if(o.type==='garage'||o.type==='chop')cand('E',d,o.name+' - drive a car into the bay',()=>msg('BRING A CAR INTO THE BAY','#fa0'));else if(!poiPrompt3(o,d,cand))cand('E',d,'Enter '+o.name,()=>enterInterior(o));}
    for(const a of atms){const d=Math.hypot(p.x-a.x,p.y-a.y);if(d<18)cand('E',d,'Use ATM',()=>openBank('ATM'));}
    for(const h of peds){if(h.dead)continue;const d=Math.hypot(p.x-h.x,p.y-h.y);if(d>18)continue;
      if(h.kind==='hooker'&&!h.hostile&&h.state!=='flee'&&!(h.cool>0))cand('E',d+1,'Hire her ($'+HOOKER_FEE+')',()=>hireHooker(h));
      if(!h.cop&&!h.mugged&&!h.hostile&&h.kind!=='thug'&&h.kind!=='target')cand('R',d,h.down>0?'Take their wallet':'Mug'+(p.wp>=1?' (armed)':' (unarmed - risky)'),()=>mugPed(h));}}
  else{const c=p.inCar,sp=Math.hypot(c.vx,c.vy);carPrompt3(c,sp,cand);
    for(const o of pois){if(o.type!=='garage'&&o.type!=='chop')continue;const d=Math.hypot(c.x-o.spot.x,c.y-o.spot.y);if(d<38&&sp<80&&carUsable(c,o))cand('E',d,'Drive into '+o.name,()=>openGarage(o));}
    for(const h of peds){if(h.kind!=='hooker'||h.dead||h.state==='flee'||h.cool>0)continue;const d=Math.hypot(c.x-h.x,c.y-h.y);if(d<36&&sp<45)cand('E',d,'Pick her up ($'+HOOKER_FEE+')',()=>hireHooker(h));}}}
function tryEnter(){let best=null,bd=14;for(const c of cars){if(c.wreck)continue;const d=carDist(c,player.x,player.y);if(d<bd){bd=d;best=c;}}if(!best)return;
  const c=best,drv=c.driver;cameraCheck(c);
  if(drv==='ai'||drv==='cop'){ejectDriver(c);addHeat(drv==='cop'?90:22);msg(drv==='cop'?'COP CAR JACKED!':'CAR JACKED!','#ff8');}
  else if(c.type==='police')addHeat(40);
  if(!c.everPlayer){c.everPlayer=true;c.stolen=true;career.cars++;gainXP(3);}
  pk9ReleaseActor(c);c.driver='player';c.ai=null;player.inCar=c;sfx('door');msg(CAR_TYPES[c.type].name,'#9cf',1.5);}
