// v9p (Phase 0 cleanup): indoor v9 weapons, all weapon slots reachable, and no game-state changes / gameplay RNG inside drawing.
// ---- sim-side bits that used to live in render/draw (look unchanged) ----
hookWrap('update','v9p.invHop',(o=>function(dt){
  if(phone.open&&phone.app==='inv8'){phone.open=false;openInv8();}          // was in render (v8i)
  if(state==='play'&&!interior)try{for(const c of cams){if(c.flash>0)c.flash-=dt;   // was decremented per drawn frame (v2g)
      if(c.dead>0&&fxR()<.3*dt*60&&inView(c.x,c.y,30))addP(c.x,c.y,-20+fxR()*40,-40+fxR()*30,.3,1.5,'#ff0',true);}  // sparks: cosmetic RNG
    tickLimbs9();}catch(e){if(!V9.err)V9.err='p0:'+e;}
  return o.apply(this,arguments);}));
// ---- indoor combat with the v9 weapons ----
const IA9=interiorAttack;   // original indoor attack (damage, deaths, heat, clerk/guard reactions)
const isV9W=wi=>wi===WI_KATANA||wi===WI_MACHETE||wi===WI_SAW||wi===WI_HAM;
interiorAttack=hookify('interiorAttack',interiorAttack);
hookWrap('interiorAttack','v9p.interiorAttack',(o=>function(){if(isV9W(player.wp))return;return o.apply(this,arguments);}));
const RM9_SKIP={dancer:1,patron:1,hostess:1,escort:1};
function rmHit9(r,n,dmg,rng,quiet){const p=player,w=WEAPONS[p.wp],k={melee:w.melee,dmg:w.dmg,range:w.range,rate:w.rate},a0=p.a,st=p.shootT,npcs=r.npcs,s0=sfx;
  w.melee=true;w.dmg=dmg;w.range=rng;p.a=Math.atan2(n.y-p.y,n.x-p.x);r.npcs=[n];if(quiet)sfx=()=>{};
  try{IA9();}finally{sfx=s0;Object.assign(w,k);p.a=a0;p.shootT=st;const add=r.npcs;r.npcs=npcs;for(const x of add)if(x!==n&&!npcs.includes(x))npcs.push(x);}}
function rmTargets9(r,rng,arc,max){const p=player;return r.npcs.filter(n=>!n.dead&&!RM9_SKIP[n.role]&&Math.hypot(n.x-p.x,n.y-p.y)<rng&&Math.abs(angDiff(Math.atan2(n.y-p.y,n.x-p.x),p.a))<arc)
  .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,max);}
function rmSwing9(r,heavy){const p=player,w=WEAPONS[p.wp],rng=w.range+(heavy?7:0),arc=heavy?1.6:1.05,mul=heavy?1.8:1;
  const tg=rmTargets9(r,rng+8,arc,heavy?2:1);for(const n of tg){rmHit9(r,n,w.dmg*mul,rng+12,false);V9.stats.hits++;}if(!tg.length)sfx('swing');p.swingT=.18;
  V9.sw.trail={t:0,T:heavy?.26:.16,a:p.a,arc,r:rng,heavy,x:p.x,y:p.y,room:true};p.shootT=heavy?w.rate*1.6:w.rate;V9.stats[heavy?'heavy':'quick']++;V9.stats.room=(V9.stats.room||0)+1;}
function rmAlarm9(r){r.noise=100;if(!r.alarmed){r.alarmed=true;addHeat(30);for(const n of r.npcs)if(n.role==='guard'||n.role==='bouncer')n.hostile=true;}}
function rmSaw9(r,dt,held){const p=player,S_=V9.saw;S_.rev=held&&p.ammo[WI_SAW]>0;if(!S_.rev)return false;
  S_.fa=(S_.fa||0)+dt*6;while(S_.fa>=1&&p.ammo[WI_SAW]>0){S_.fa-=1;p.ammo[WI_SAW]=Math.floor(p.ammo[WI_SAW])-1;}p.ammo[WI_SAW]=Math.max(0,Math.floor(p.ammo[WI_SAW]));
  if(p.ammo[WI_SAW]<=0){msg('CHAINSAW OUT OF FUEL','#fa0',1.4);S_.rev=false;}
  S_.hum-=dt;if(S_.hum<=0){S_.hum=.1;try{sawSnd9();}catch(e){}}rmAlarm9(r);V9.stats.sawT+=dt;
  S_.tick=(S_.tick||0)-dt;if(S_.tick<=0){S_.tick=.1;const hx=p.x+Math.cos(p.a)*12,hy=p.y+Math.sin(p.a)*12;
    for(const n of r.npcs){if(n.dead||RM9_SKIP[n.role])continue;if(Math.hypot(n.x-hx,n.y-hy)<13){const was=n.dead;rmHit9(r,n,11,40,true);V9.stats.sawDmg+=11;V9.stats.room=(V9.stats.room||0)+1;
      for(let i=0;i<3;i++)r.fx.push({x:n.x,y:n.y,vx:rr(-60,60),vy:rr(-60,60),t:.4,c:'#b01010'});if(!was&&n.dead)V9.stats.sawKills++;}}}
  return true;}
function rmThrow9(r){const p=player;if(p.shootT>0||!(p.ammo[WI_HAM]>0))return;p.ammo[WI_HAM]--;p.shootT=WEAPONS[WI_HAM].rate;p.swingT=.18;
  (r.ham9=r.ham9||[]).push({x:p.x+Math.cos(p.a)*8,y:p.y+Math.sin(p.a)*8,vx:Math.cos(p.a)*330,vy:Math.sin(p.a)*330,t:0,spin:0});V9C.stats.thrown++;V9C.stats.room=(V9C.stats.room||0)+1;sfx('swing');
  if(p.ammo[WI_HAM]<=0){msg('OUT OF HAMMERS - PICK THEM BACK UP','#fa0',1.4);}}
function rmSolid9(r,x,y){if(x<6||y<6||x>r.w-6||y>r.h-6)return true;for(const q of r.props)if(q.solid&&x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h)return true;return false;}
function rmHamTick9(r,dt){const p=player,H=r.ham9||[],K=(r.hamPk9=r.hamPk9||[]);
  for(let i=H.length-1;i>=0;i--){const h=H[i];h.t+=dt;h.spin+=dt*22;const nx=h.x+h.vx*dt,ny=h.y+h.vy*dt;let done=false;
    if(rmSolid9(r,nx,ny))done=true;else{h.x=nx;h.y=ny;}
    if(!done)for(const n of r.npcs){if(n.dead||RM9_SKIP[n.role])continue;if(Math.hypot(n.x-h.x,n.y-h.y)<9){rmHit9(r,n,WEAPONS[WI_HAM].dmg,40,false);V9C.stats.hits++;if(n.dead)V9C.stats.kills++;
      if(!n.dead&&!n.hostile&&n.role!=='guard'&&n.role!=='bouncer')n.handsUp=true;h.x=n.x+rr(-6,6);h.y=n.y+rr(-6,6);done=true;break;}}
    if(!done&&h.t>.75)done=true;if(done){H.splice(i,1);K.push({x:clamp(h.x,10,r.w-10),y:clamp(h.y,10,r.h-10),a:h.spin,t:0});}}
  for(let i=K.length-1;i>=0;i--){const k=K[i];k.t+=dt;if(k.t>.3&&Math.hypot(p.x-k.x,p.y-k.y)<12){K.splice(i,1);p.ammo[WI_HAM]=(p.ammo[WI_HAM]|0)+1;V9C.stats.grabbed++;msg('HAMMER +1  ('+p.ammo[WI_HAM]+')','#ff8',1);sfx('pickup');}}}
updateInterior=hookify('updateInterior',updateInterior);
hookWrap('updateInterior','v9p.updateInterior',(o=>function(dt){const r=interior,p=player,x0=p.x,y0=p.y,S=V9.sw;const out=o.apply(this,arguments);
  if(interior!==r||!r)return out;
  try{const L=phone.open||menu,held=!L&&!!(mouse.down||keys.Space)&&state==='play';
    if(p.wp===WI_KATANA||p.wp===WI_MACHETE){if(held)S.hold+=dt;else if(S.was){if(p.shootT<=0)rmSwing9(r,S.hold>.35);S.hold=0;}S.was=held;}else{S.hold=0;S.was=false;}
    if(S.trail){S.trail.t+=dt;if(S.trail.t>S.trail.T)S.trail=null;}
    if(p.wp===WI_SAW){if(rmSaw9(r,dt,held)){p.x=x0+(p.x-x0)*.5;p.y=y0+(p.y-y0)*.5;}}else V9.saw.rev=false;
    if(p.wp===WI_HAM&&held)rmThrow9(r);
    rmHamTick9(r,dt);}catch(e){if(!V9.err){V9.err='room:'+e;console.error(e);}}return out;}));
// leaving a room: you scoop up the hammers you threw in there
hookWrap('exitInterior','v9p.exitInterior',(o=>function(){const r=interior;if(r){const n=(r.ham9||[]).length+(r.hamPk9||[]).length;if(n){player.ammo[WI_HAM]=(player.ammo[WI_HAM]|0)+n;r.ham9=[];r.hamPk9=[];msg('YOU GRAB YOUR '+n+' HAMMER'+(n>1?'S':'')+' ON THE WAY OUT','#ff8',1.6);}}V9.saw.rev=false;return o.apply(this,arguments);}));
function drawHamAt9(x,y,a,al,fly,s){g.save();g.globalAlpha=al;if(fly){g.save();g.globalAlpha=.35;g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.arc(x,y,6*s,a-1.2,a-.2);g.stroke();g.restore();}
  g.translate(x,y);g.rotate(a);g.fillStyle='#8a5a2a';g.fillRect(-1*s,-3.5*s,2*s,7*s);g.fillStyle='#b8bcc4';g.fillRect(-3*s,-4.5*s,6*s,2.4*s);g.fillStyle='#e8ecf0';g.fillRect(-3*s,-4.5*s,6*s,.8*s);g.restore();}
// called by drawInterior (v2c) in room coordinates, before the frame is shown
function drawRoomV9(r){const p=player,t=V9.sw.trail;
  for(const k of r.hamPk9||[])drawHamAt9(k.x,k.y,k.a,1,false,1.3);for(const h of r.ham9||[])drawHamAt9(h.x,h.y,h.spin,1,true,1.3);
  g.save();g.globalCompositeOperation='lighter';
  if(t&&t.room){const k=t.t/t.T,a0=t.a-t.arc,a1=t.a+t.arc,sw=a0+(a1-a0)*Math.min(1,k*1.6),r0=t.r*(t.heavy?1.05:1);g.strokeStyle='rgba(230,240,255,'+(.75*(1-k))+')';g.lineWidth=t.heavy?3:2;
    g.beginPath();g.arc(p.x,p.y,r0,a0,sw);g.stroke();g.strokeStyle='rgba(255,255,255,'+(.9*(1-k))+')';g.lineWidth=1;g.beginPath();g.arc(p.x,p.y,r0*.8,Math.max(a0,sw-.7),sw);g.stroke();}
  if((p.wp===WI_KATANA||p.wp===WI_MACHETE)&&V9.sw.hold>.35){g.fillStyle='rgba(180,220,255,'+(.3+.2*Math.sin(gtime*30))+')';g.beginPath();g.arc(p.x+Math.cos(p.a)*10,p.y+Math.sin(p.a)*10,4,0,TAU);g.fill();}
  g.globalCompositeOperation='source-over';
  if(p.wp===WI_SAW){const j=V9.saw.rev?(fxR()-.5)*1.2:0,ax=p.x+Math.cos(p.a)*6,ay=p.y+Math.sin(p.a)*6,bx=p.x+Math.cos(p.a)*16+j,by=p.y+Math.sin(p.a)*16+j;
    g.strokeStyle='#e0a020';g.lineWidth=3;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();g.strokeStyle=V9.saw.rev?'#fff':'#bbb';g.lineWidth=1;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();}
  g.restore();}
// stash + save: keep one slot per weapon everywhere
function padStash9(){if(!stash.ammo)stash.ammo=[];while(stash.ammo.length<WEAPONS.length)stash.ammo.push(0);}
hookWrap('startGame','v9p.startGame',(o=>function(){const r=o.apply(this,arguments);try{padStash9();pad9();}catch(e){}return r;}));
hookWrap('loadGame','v9p.loadGame',(o=>function(){const r=o.apply(this,arguments);try{padStash9();}catch(e){}return r;}));
window.PTA=window.PTA||{};PTA.p0={rmHit:rmHit9,rmSwing:rmSwing9,rmThrow:rmThrow9,isV9W,WKEY_IDX};
