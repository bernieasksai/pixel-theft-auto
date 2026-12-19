// ---------- interiors ----------
function npc(x,y,role,o){const n=makePed(x,y,false);return Object.assign(n,{role,a:PI/2,hp:40,gun:false,handsUp:false,hostile:false,shootT:1},o||{});}
const holdingFirearm=()=>!!WEAPONS[player.wp]?.firearm;
function buildRoom(o){if(o.type==='house'||o.type==='apt')return buildRoom3(o);const t=o.type;let r={poi:o,type:t,w:340,h:220,props:[],npcs:[],spots:[],deco:[],fx:[],tracers:[],floor:['#e6e4da','#dcd9cc'],wall:'#5a7a5a',rob:null,alarmed:false,clerkDead:false};
  const P_=(x,y,w,h,kind,c,solid)=>r.props.push({x,y,w,h,kind,c,solid:solid!==false});
  const store=()=>{P_(110,38,130,16,'counter','#7a5a3a');P_(200,40,14,9,'register','#888',false);r.clerk=npc(175,26,'clerk',{shirt:t==='gun'?'#4a5a2a':t==='gas'?'#d04020':'#2a7a3a'});r.npcs.push(r.clerk);
    r.spots.push({x:175,y:72,r:26,key:'E',label:'Shop at the counter',act:()=>openShop(o),cond:()=>!r.rob&&!r.clerkDead&&!r.clerk.hostile});
    r.spots.push({x:175,y:72,r:26,key:'R',label:()=>r.clerkDead?'Loot the register':'Rob the store'+(player.wp===0?' (need a weapon)':''),act:()=>startRobbery(r),cond:()=>!r.rob&&o.empty<gtime});};
  if(t==='grocery'){store();r.wall='#4a7a5a';for(const y of[100,150])for(const x of[30,190])P_(x,y,120,14,'shelf','#8a8a90');P_(318,70,14,120,'fridge','#9ad');P_(8,70,14,120,'fridge','#9ad');
    r.deco.push({kind:'poster',x:40,c:'#e33',text:'SALE'},{kind:'poster',x:270,c:'#3a3',text:'FRESH'});}
  else if(t==='gas'){r.w=300;r.h=200;store();r.floor=['#cfc6b4','#c4bba8'];r.wall='#a04a2a';for(const y of[100,145])P_(40,y,100,14,'shelf','#8a8a90');P_(275,60,14,110,'fridge','#9ad');P_(180,100,60,40,'shelf','#7a7a80');P_(122,40,16,10,'coffee','#333',false);
    r.deco.push({kind:'poster',x:30,c:'#fb0',text:'LOTTO'});}
  else if(t==='clothing'){store();r.floor=['#8a5a3a','#7e5234'];r.wall='#6a4a8a';for(const y of[100,150])for(const x of[40,200])P_(x,y,100,8,'rack','#ccc');P_(318,60,10,60,'mirror','#bde',true);
    r.deco.push({kind:'poster',x:40,c:'#c8f',text:'NEW'},{kind:'poster',x:270,c:'#f8c',text:'DRIP'});}
  else if(t==='pawn'){store();r.floor=['#5a4a3a','#54442f'];r.wall='#5a4a2a';r.props[0].kind='glass';r.props[0].c='#8ab';r.spots[0].label='Talk to the pawnbroker (buy / sell)';
    for(const y of[110,155])P_(40,y,90,12,'shelf','#6a5a40');P_(200,120,90,40,'glass','#8ab');P_(300,50,14,60,'guitar','#a01818',true);r.deco.push({kind:'poster',x:40,c:'#c90',text:'WE BUY'},{kind:'poster',x:260,c:'#c90',text:'GOLD $'});}
  else if(t==='gun'){r.w=320;r.h=210;store();r.floor=['#4a4a4e','#444448'];r.wall='#3a3a30';r.props[0].kind='glass';r.props[0].c='#8ab';r.deco.push({kind:'guns',x:30,w:260},{kind:'target',x:290});
    for(const y of[110,155])P_(40,y,90,12,'ammo','#5a4a2a');P_(200,120,90,40,'glass','#8ab');}
  else if(t==='bank'){r.w=380;r.h=240;r.floor=['#d8d4c8','#cdc8b8'];r.wall='#6a6a7a';P_(40,48,300,16,'counter','#8a7050');
    for(const x of[110,190,270]){const n=npc(x,32,'teller',{shirt:'#304060'});r.npcs.push(n);}r.clerk=r.npcs[1];
    r.guard=npc(40,190,'guard',{shirt:'#202838',gun:true,hp:70,a:-PI/4});r.npcs.push(r.guard);P_(300,12,40,30,'vault','#999',false);
    P_(20,90,16,16,'plant','#3a7',true);P_(344,90,16,16,'plant','#3a7',true);P_(120,120,140,4,'rope','#a22',false);
    r.spots.push({x:190,y:84,r:28,key:'E',label:'Banking (deposit / withdraw)',act:()=>openBank(o.name),cond:()=>!r.rob&&!r.alarmed});
    r.spots.push({x:190,y:84,r:28,key:'R',label:()=>'ROB THE BANK'+(!holdingFirearm()?' (need a gun)':''),act:()=>startRobbery(r),cond:()=>!r.rob&&o.empty<gtime});
    r.deco.push({kind:'poster',x:60,c:'#2a6',text:'SAVE $'},{kind:'clock',x:190});}
  else if(t==='strip'){r.w=400;r.h=260;r.floor=['#2a1030','#341440'];r.wall='#401040';
    P_(160,40,80,76,'stage','#c03080');P_(40,56,20,150,'bar','#5a3020');P_(340,40,52,110,'curtain','#a01030');
    for(const [x,y] of[[110,190],[280,190],[300,170]])P_(x-9,y-9,18,18,'table','#3a2030');P_(100,22,60,14,'sofa','#802040');
    r.npcs.push(npc(24,130,'bartender',{shirt:'#111',a:0}));r.bouncer=npc(232,226,'bouncer',{shirt:'#111',hp:90,a:-PI/2});r.npcs.push(r.bouncer);
    clubShow.cast(r);
    for(const [x,y] of[[96,190],[124,190],[266,190],[294,190],[300,186]])r.npcs.push(npc(x,y-14,'patron',{a:-PI/2}));
    r.hostess=Object.assign(makeHooker(326,95),{role:'hostess',a:PI});r.npcs.push(r.hostess);r.escort=Object.assign(makeHooker(130,44),{role:'escort',a:PI/2});r.npcs.push(r.escort);
    r.spots.push({x:76,y:130,r:22,key:'E',label:'Buy a drink ($15)',act:buy(15,()=>{heal(15);buffs.dmg=Math.max(buffs.dmg,20);msg('LIQUID COURAGE  +DMG 20s','#fc8');})});
    r.spots.push({x:200,y:132,r:24,key:'E',label:'Tip the dancers ($20)',act:buy(20,()=>{gainXP(2);for(let i=0;i<10;i++)r.fx.push({x:200+rr(-20,20),y:80+rr(-15,15),vx:rr(-20,20),vy:rr(-40,-10),t:1,c:'#ff60c0'});msg('THE DANCERS LOVE YOU','#f8c',1.2);})});
    r.spots.push({x:314,y:95,r:22,key:'E',label:'VIP private dance ($250)',act:buy(250,()=>startFade('IN THE VIP ROOM...',()=>{buffs.dmg=Math.max(buffs.dmg,90);buffs.regen=Math.max(buffs.regen,30);gainXP(5);msg('PUMPED!  +50% DAMAGE 90s','#ffa040',2.5);},1.3))});
    r.spots.push({x:130,y:62,r:20,key:'E',label:'Hire an escort ($150)',act:buy(150,()=>startFade('A LITTLE LATER...',()=>{buffs.regen=Math.max(buffs.regen,60);buffs.stam=Math.max(buffs.stam,60);player.hp=Math.min(hpCap(),player.hp+40);gainXP(4);msg('FEELING GOOD!  REGEN + ENERGY 60s','#ff9ad8',2.5);},1.3))});
    r.deco.push({kind:'neon',x:100,c:'#ff40d0',text:o.name},{kind:'neon',x:290,c:'#40e0ff',text:'GIRLS'});}
  r.door={x:r.w/2,y:r.h-4};r.spots.push({x:r.w/2,y:r.h-12,r:18,key:'E',label:'Exit to the street',act:exitInterior});return r;}
function enterInterior(o){startFade('',()=>{interior=buildRoom(o);interior.ret={x:o.spot.x,y:o.spot.y};player.x=interior.door.x;player.y=interior.door.y-22;player.a=-PI/2;if(players.length<2)bullets.length=0;
  msg(o.name,POI_DEF[o.type].col,1.6);},.15);}
function exitInterior(){const r=interior;if(!r)return;startFade('',()=>{if(r.rob)finishRobbery(r,true);if(r.type==='house')leaveHouse(r);player.x=r.ret.x;player.y=r.ret.y;cam.x=player.x;cam.y=player.y;interior=null;},.15);}
function startRobbery(r){const o=r.poi,big=o.type==='bank';
  if(r.clerkDead&&!big){const v=ri(150,450);addMoney(v);o.empty=gtime+300;career.robs++;gainXP(20);msg('LOOTED $'+v,'#7f7');return;}
  if(player.wp===0||(big&&!holdingFirearm())){msg(big?'YOU NEED A GUN TO ROB A BANK':'BRANDISH A WEAPON FIRST (Q / 1-7)','#f88');return;}
  const tot={grocery:[150,400],gas:[200,500],clothing:[300,650],gun:[500,1000],pawn:[400,900],bank:[2500,6000]}[o.type]||[100,300];
  r.rob={t:0,dur:big?9:5,total:ri(tot[0],tot[1]),got:0};msg(big?'"EVERYBODY ON THE FLOOR!"':'"EMPTY THE REGISTER!"','#ff8',2);sfx('alarm');
  for(const n of r.npcs)if(n.role==='clerk'||n.role==='teller')n.handsUp=true;
  if(big){r.alarmed=true;addHeat(200);if(r.guard&&!r.guard.dead){r.guard.hostile=true;}msg('THE ALARM IS RINGING!','#f44',2.5);}
  else{if(o.type==='gun'||(r.clerk.brave&&R()<.6)){r.resistT=.9;}if(R()<.4){r.alarmed=true;addHeat(60);msg('SILENT ALARM TRIGGERED!','#f66',2);}}}
function finishRobbery(r,aborted){const o=r.poi,big=o.type==='bank',v=Math.floor(r.rob.got);r.rob=null;for(const n of r.npcs)n.handsUp=false;
  if(v<=0)return;addMoney(v);o.empty=gtime+300;career.robs++;gainXP((big?150:35)*(aborted?.5:1));addHeat(big?450:90);msg((aborted?'GOT AWAY WITH $':'ROBBERY COMPLETE  +$')+v,'#7f7',2.5);saveT=1;}
function roomCollide(r){const p=player;p.x=clamp(p.x,6,r.w-6);p.y=clamp(p.y,6,r.h-6);
  for(const q of r.props){if(!q.solid)continue;const cx=clamp(p.x,q.x,q.x+q.w),cy=clamp(p.y,q.y,q.y+q.h),dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy);
    if(d<5){if(d>0.01){p.x=cx+dx/d*5;p.y=cy+dy/d*5;}else p.y=q.y+q.h+5;}}}
function interiorMouse(){const r=interior;if(!r||!r._sc)return{x:player.x,y:player.y-10};return{x:(mouse.x/PIX-r._ox)/r._sc,y:(mouse.y/PIX-r._oy)/r._sc};}
// Ranged and melee attacks share the same consequences once a target is
// confirmed. A projectile impact is independent of the thrower's location.
function damageRoomNpc(r,n,damage){
  n.hp-=damage;
  for(let i=0;i<5;i++)r.fx.push({x:n.x,y:n.y,vx:rr(-40,40),vy:rr(-40,40),t:.35,c:'#b01010'});
  if(n.hp<=0){
    n.dead=true;
    n.hostile=false;
    sfx('splat');
    addHeat(n.role==='guard'?70:45);
    career.kills++;
    if(n===r.clerk||n.role==='teller')r.clerkDead=n===r.clerk;
  }else if(n.role==='guard'||n.role==='bouncer'||(n===r.clerk&&n.brave)){
    n.hostile=true;
  }
}
function interiorAttack(){const r=interior,p=player,w=WEAPONS[p.wp];p.shootT=w.rate;
  if(!w.melee){if(p.ammo[p.wp]<=0){msg('OUT OF AMMO','#fa0');p.shootT=Math.max(p.shootT,.28);return;}p.ammo[p.wp]--;sfx(w.snd);}else{p.swingT=.18;sfx('swing');}
  let best=null,bd=1e9;for(const n of r.npcs){if(n.dead||n.role==='dancer'||n.role==='patron'||n.role==='hostess'||n.role==='escort')continue;
    const dx=n.x-p.x,dy=n.y-p.y,d=Math.hypot(dx,dy),ad=Math.abs(angDiff(Math.atan2(dy,dx),p.a));if(w.melee?(d<w.range+8&&ad<1.1):(ad<.3&&d<420))if(d<bd){bd=d;best=n;}}
  if(!w.melee)r.tracers.push({x1:p.x+Math.cos(p.a)*8,y1:p.y+Math.sin(p.a)*8,x2:best?best.x:p.x+Math.cos(p.a)*420,y2:best?best.y:p.y+Math.sin(p.a)*420,t:.06});
  if(best)damageRoomNpc(r,best,(w.melee?w.dmg*(1+.2*stats.melee):w.dmg*(w.pellets>1?3:1))*dmgMul());
  if(!w.melee)r.noise=100;
  if(!w.melee&&!r.alarmed){r.alarmed=true;addHeat(30);for(const n of r.npcs)if(n.role==='guard'||n.role==='bouncer')n.hostile=true;}}
function updateInterior(dt){const r=interior,p=player;p.shootT-=dt;p.hurtT=Math.max(0,p.hurtT-dt);p.swingT=Math.max(0,p.swingT-dt);updateBuffs(dt);
  const m=moveOnFoot(dt,()=>roomCollide(r));const L=phone.open||menu;
  if(mouse.remoteAim!=null)p.a=mouse.remoteAim;else if(gtime-mouse.last<3){const mw=interiorMouse();p.a=Math.atan2(mw.y-p.y,mw.x-p.x);}else if(m.l>0)p.a=Math.atan2(m.my,m.mx);
  if(!L&&(mouse.down||keys.Space)&&p.shootT<=0)interiorAttack();
  for(const n of r.npcs){if(n.dead)continue;if(npc3(n,r,dt))continue;
    if(n.role==='dancer'){n.walk+=dt;continue;}
    if(n.role==='patron'){n.walk+=dt*.5;continue;}
    if(n.hostile){n.a=Math.atan2(p.y-n.y,p.x-n.x);n.gun=true;n.handsUp=false;n.shootT-=dt;if(n.shootT<=0){n.shootT=rr(.8,1.3);sfx('shot');
      const hit=R()<.65;r.tracers.push({x1:n.x,y1:n.y,x2:p.x+(hit?0:rr(-20,20)),y2:p.y+(hit?0:rr(-20,20)),t:.06});if(hit)hurtPlayer(n.role==='guard'?9:7);}}}
  if(r.resistT>0){r.resistT-=dt;if(r.resistT<=0&&!r.clerk.dead){r.clerk.hostile=true;msg('THE CLERK PULLED A SHOTGUN!','#f66',2);}}
  if(r.rob){const d=Math.hypot(p.x-r.clerk.x,p.y-(r.clerk.y+40));if(d>90){msg('ROBBERY ABORTED','#fa0');finishRobbery(r,true);}
    else{r.rob.t+=dt;r.rob.got=Math.min(r.rob.total,r.rob.got+r.rob.total*dt/r.rob.dur);if(r.rob.t>=r.rob.dur)finishRobbery(r,false);}}
  for(let i=r.fx.length-1;i>=0;i--){const f=r.fx[i];f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.t<=0)r.fx.splice(i,1);}
  for(let i=r.tracers.length-1;i>=0;i--){r.tracers[i].t-=dt;if(r.tracers[i].t<=0)r.tracers.splice(i,1);}
  for(let i=msgs.length-1;i>=0;i--){msgs[i].t-=dt;if(msgs[i].t<=0)msgs.splice(i,1);}
  computePrompts();if(p.hp<=0)wasted();}
