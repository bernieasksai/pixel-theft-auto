// v9m: swords (katana, machete) + chainsaw + light cartoon gore setting.
// Swords: tap = quick cut (1 target), hold >.35s then release = heavy slash (wider arc, x1.8 dmg, up to 2 targets). Quiet (melee).
// Chainsaw: hold to rev, continuous contact damage, slow walk, VERY loud (gunfire-level heat + full stealth noise), fuel = ammo.
WEAPONS.push({name:'KATANA',melee:true,rate:.38,dmg:52,range:20,kd:.4,spread:0,pellets:1,spd:0,snd:'swing',sword:1},
  {name:'MACHETE',melee:true,rate:.32,dmg:40,range:17,kd:.3,spread:0,pellets:1,spd:0,snd:'swing',sword:1},
  {name:'CHAINSAW',melee:false,rate:.1,dmg:0,range:18,spread:0,pellets:1,spd:0,snd:'swing',saw:1});
const WI_KATANA=7,WI_MACHETE=8,WI_SAW=9;
const V9={sw:{hold:0,was:false,trail:null},saw:{rev:false,t:0,hum:0,heatT:0},gore:1,stats:{quick:0,heavy:0,hits:0,sawKills:0,sawDmg:0,sawT:0}};
try{const g=+localStorage.getItem('pta_gore');if(g>=0&&g<=2&&localStorage.getItem('pta_gore')!==null)V9.gore=g;}catch(e){}
const GORE_NAMES=['Off','Light','Full'];
function goreSet(v){V9.gore=(v+3)%3;try{localStorage.setItem('pta_gore',V9.gore);}catch(e){}msg('GORE: '+GORE_NAMES[V9.gore].toUpperCase(),'#f88',1.2);}
function goreSplat(x,y,k){if(!V9.gore)return;const n=V9.gore===2?2:1;for(let i=0;i<n;i++){bloods.push({x:x+rr(-5,5)*k,y:y+rr(-5,5)*k,r:rr(5,9)*k*(V9.gore===2?1.4:1),a:R()*PI});}while(bloods.length>90)bloods.shift();
  for(let i=0;i<(V9.gore===2?10:5);i++)addP(x,y,rr(-80,80),rr(-80,80),rr(.2,.45),V9.gore===2?3:2,'#b01010');}
hookWrap('killPed','v9m.killPed',(o=>function(p,by){const was=p&&p.dead;const r=o.apply(this,arguments);if(!was&&p&&p.dead){if(V9.gore===2){goreSplat(p.x,p.y,1.3);const w=WEAPONS[player.wp];if(by&&w&&(w.sword||player.wp===WI_SAW&&V9.saw.rev)&&!player.inCar&&R()<.4)limb9(p);}}return r;}));
// one melee hit on a chosen ped through the stock meleeAttack (keeps its knockback, KO, aggro, kill + rep logic)
function swHit9(q,mul,rng){const w=WEAPONS[player.wp],d0=w.dmg,r0=w.range,all=peds;w.dmg=d0*mul;w.range=rng;peds=[q];const a0=player.a;player.a=Math.atan2(q.y-player.y,q.x-player.x);
  try{meleeAttack();}finally{player.a=a0;w.dmg=d0;w.range=r0;const tmp=peds;peds=all;for(const x of tmp)if(x!==q&&!all.includes(x))all.push(x);}V9.stats.hits++;goreSplat(q.x,q.y,mul>1?1.2:.9);}
function swSwing9(heavy){const p=player,w=WEAPONS[p.wp],rng=w.range+(heavy?7:0),arc=heavy?1.6:1.05,mul=heavy?1.8:1;
  const tg=peds.filter(q=>!q.dead&&(q.lvl|0)===(p.lvl|0)&&Math.hypot(q.x-p.x,q.y-p.y)<rng+5&&Math.abs(angDiff(Math.atan2(q.y-p.y,q.x-p.x),p.a))<arc).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,heavy?2:1);
  for(const q of tg)swHit9(q,mul,rng+5);if(!tg.length){p.swingT=.18;sfx('swing',p.x,p.y);}
  V9.sw.trail={t:0,T:heavy?.26:.16,a:p.a,arc,r:rng,heavy,x:p.x,y:p.y};p.shootT=heavy?w.rate*1.6:w.rate;V9.stats[heavy?'heavy':'quick']++;try{stMakeNoise(heavy?.25:.15);}catch(e){}}
hookWrap('shootPlayer','v9m.shootPlayer',(o=>function(x,y,a,car){const p=player;if(!car&&(p.wp===WI_KATANA||p.wp===WI_MACHETE||p.wp===WI_SAW))return;if(car&&p.wp>=7)return;return o.apply(this,arguments);}));
// p0b: the only cycleWeapon (cycles every weapon slot); the old v2a.js 7-slot copy was removed
function cycleWeapon(){const p=player,N_=WEAPONS.length;for(let i=1;i<=N_;i++){const n=(p.wp+i)%N_;if(p.ammo[n]>0){p.wp=n;return;}}}
function sawSnd9(){if(!AC)return;try{sNoise(.11,180+R()*60,.32,'lowpass');sTone(95,110,.1,.12,'sawtooth');}catch(e){}}
function sawTick9(dt,x0,y0){const p=player,S_=V9.saw,held=!!(mouse.down||keys.Space)&&state==='play'&&!menu&&!phone.open;
  S_.rev=p.wp===WI_SAW&&!p.inCar&&p.active&&held&&p.ammo[WI_SAW]>0&&!interior;if(!S_.rev)return;
  p.x=x0+(p.x-x0)*.5;p.y=y0+(p.y-y0)*.5;S_.fa=(S_.fa||0)+dt*6;while(S_.fa>=1&&p.ammo[WI_SAW]>0){S_.fa-=1;p.ammo[WI_SAW]=Math.floor(p.ammo[WI_SAW])-1;}p.ammo[WI_SAW]=Math.max(0,Math.floor(p.ammo[WI_SAW]));if(p.ammo[WI_SAW]<=0){p.ammo[WI_SAW]=0;msg('CHAINSAW OUT OF FUEL','#fa0',1.4);}
  S_.hum-=dt;if(S_.hum<=0){S_.hum=.1;sawSnd9();}V9.stats.sawT+=dt;
  // very loud: gunfire-level witness/cop hearing every .6s, full stealth noise, everyone near flees
  S_.heatT-=dt;if(S_.heatT<=0){S_.heatT=.6;try{SEVS.gunT=-99;sevGun(true,p.x,p.y);}catch(e){}for(const q of peds)if(!q.dead&&!q.cop&&!q.hostile&&Math.hypot(q.x-p.x,q.y-p.y)<300){q.state='flee';q.fx=p.x;q.fy=p.y;q.t=rr(4,7);}}
  try{stMakeNoise(1);}catch(e){}
  const bx=p.x+Math.cos(p.a)*12,by=p.y+Math.sin(p.a)*12;
  for(const q of peds){if(q.dead||(q.lvl|0)!==(p.lvl|0)||Math.hypot(q.x-bx,q.y-by)>11)continue;const d=110*dt*(1+.2*stats.melee)*dmgMul();q.hp-=d;V9.stats.sawDmg+=d;q.state=q.cop||q.hostile?q.state:'flee';
    if(V9.gore)for(let i=0;i<(V9.gore===2?3:1);i++)addP(q.x,q.y,Math.cos(p.a)*60+rr(-70,70),Math.sin(p.a)*60+rr(-70,70),rr(.2,.4),V9.gore===2?3:2,'#c01010');
    if(V9.gore&&R()<dt*6)goreSplat(q.x,q.y,.8);if(q.hp<=0){killPed(q,true);V9.stats.sawKills++;}}}
hookWrap('updatePlayer','v9m.updatePlayer.1',(o=>function(dt){const p=player,x0=p.x,y0=p.y,S=V9.sw;const r=o.apply(this,arguments);
  try{const held=!!(mouse.down||keys.Space)&&state==='play'&&!menu&&!phone.open&&!p.inCar;
    if(p.wp===WI_KATANA||p.wp===WI_MACHETE){if(held){S.hold+=dt;}else if(S.was){if(p.shootT<=0)swSwing9(S.hold>.35);S.hold=0;}S.was=held;}else{S.hold=0;S.was=false;}
    if(S.trail){S.trail.t+=dt;if(S.trail.t>S.trail.T)S.trail=null;}
    sawTick9(dt,x0,y0);}catch(e){if(!V9.err){V9.err=String(e);console.error(e);}}return r;}));
// slash trail / heavy charge glow / chainsaw blade, in world after lighting
function drawV9(){const p=player;if(state==='title'||interior)return;if(V9.limbs&&V9.limbs.length)drawLimbs9();const t=V9.sw.trail;g.save();g.globalCompositeOperation='lighter';
  if(t){const k=t.t/t.T,a0=t.a-t.arc,a1=t.a+t.arc,sw=a0+(a1-a0)*Math.min(1,k*1.6),c=Pj(p.x,p.y,.02),r=t.r*S*(t.heavy?1.05:1);g.strokeStyle='rgba(230,240,255,'+(.75*(1-k))+')';g.lineWidth=t.heavy?3:2;
    g.beginPath();g.arc(c[0],c[1],r,a0,sw);g.stroke();g.strokeStyle='rgba(255,255,255,'+(.9*(1-k))+')';g.lineWidth=1;g.beginPath();g.arc(c[0],c[1],r*.8,Math.max(a0,sw-.7),sw);g.stroke();}
  if((p.wp===WI_KATANA||p.wp===WI_MACHETE)&&V9.sw.hold>.35&&!p.inCar){const c=Pj(p.x+Math.cos(p.a)*10,p.y+Math.sin(p.a)*10,.02);g.fillStyle='rgba(180,220,255,'+(.3+.2*Math.sin(gtime*30))+')';g.beginPath();g.arc(c[0],c[1],4,0,TAU);g.fill();}
  if(p.wp===WI_SAW&&!p.inCar&&p.active){const j=V9.saw.rev?(fxR()-.5)*1.2:0,a=Pj(p.x+Math.cos(p.a)*6,p.y+Math.sin(p.a)*6,.02),b=Pj(p.x+Math.cos(p.a)*16+j,p.y+Math.sin(p.a)*16+j,.02);
    g.globalCompositeOperation='source-over';g.strokeStyle='#e0a020';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.strokeStyle=V9.saw.rev?'#fff':'#bbb';g.lineWidth=1;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}
  g.restore();}
hookWrap('dnLight','v9m.dnLight',(o=>function(){o.apply(this,arguments);try{drawV9();}catch(e){if(!V9.err)V9.err='draw:'+e;}}));
// shops: swords at pawn shops (always stocked), chainsaw + fuel at gas stations
function giveMelee9(wi){const p=player;if(p.ammo[wi]>0){if(typeof addSpare8==='function')addSpare8(wi);return;}p.ammo[wi]=Infinity;msg(WEAPONS[wi].name+' ACQUIRED  (TAP = CUT, HOLD = HEAVY SLASH)','#ff8',2.2);}
const SW9_STOCK=[{id:'katana9',name:'Katana',price:450,tier:'SWORD',note:'Quiet. Tap = quick cut, hold + release = heavy slash (2 targets)',fn:()=>giveMelee9(WI_KATANA)},
  {id:'machete9',name:'Machete',price:220,tier:'SWORD',note:'Quiet, fast. Tap = cut, hold = heavy slash',fn:()=>giveMelee9(WI_MACHETE)}];
openPawn=hookify('openPawn',openPawn);
hookWrap('openPawn','v9m.openPawn',(o=>function(){const n=ST_TOOLS.length;ST_TOOLS.push(...SW9_STOCK);try{return o.apply(this,arguments);}finally{ST_TOOLS.length=n;}}));
hookWrap('shopItems','v9m.shopItems',(o=>function(q){const it=o.apply(this,arguments);if(q.type!=='gas')return it;const p=player,own=p.ammo[WI_SAW]>0||(p.owned&&p.owned[WI_SAW]);
  const add=[
    {label:'Chainsaw fuel +100',price:40,dis:!own,why:'NO CHAINSAW - BUY ONE AT A HARDWARE STORE',note:'Chainsaws are sold at hardware stores',act:buy(40,()=>{p.ammo[WI_SAW]=Math.floor(p.ammo[WI_SAW]||0)+100;msg('FUEL +100','#ff8',1.2);})}];
  const li=it.findIndex(x=>x.label==='Leave counter');it.splice(li<0?it.length:li,0,...add);return it;}));
// Gore setting next to Rain effects (phone > CLOCK)
hookWrap('phoneView','v9m.phoneView',(o=>function(){const v=o();if(phone.app==='clock'&&v&&v.items){const i=v.items.findIndex(it=>it.label==='Rain effects');
  v.items.splice(i<0?v.items.length:i+1,0,{label:'Gore',sub:['No blood at all','Cartoon blood (default)','Big splats + spray'][V9.gore],right:GORE_NAMES[V9.gore].toUpperCase(),adj:d=>goreSet(V9.gore+d),act:()=>goreSet(V9.gore+1)});}return v;}));
window.PTA=window.PTA||{};PTA.melee={V9,swing:swSwing9,goreSet,WI:{katana:WI_KATANA,machete:WI_MACHETE,saw:WI_SAW}};
hookWrap('loadGame','v9m.loadGame.1',(o=>function(){const r=o.apply(this,arguments);try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s&&s.ammo&&s.ammo.length>7)player.ammo=s.ammo.map(a=>a<0?Infinity:a);}catch(e){}while(player.ammo.length<WEAPONS.length)player.ammo.push(0);return r;}));

// v9 finish: integer fuel, bust/wasted rules, 10-slot ammo always, limb drops (Gore=Full, sword kills)
V9.limbs=[];
function limb9(q){const n=R()<.25?2:1;for(let i=0;i<n;i++){const a=player.a+rr(-.9,.9),d=rr(6,13);V9.limbs.push({q,x:q.x+Math.cos(a)*d,y:q.y+Math.sin(a)*d,a:R()*TAU,c:R()<.5?(q.skin||'#d9a066'):(q.shirt||'#557'),arm:R()<.6});}while(V9.limbs.length>24)V9.limbs.shift();}
function tickLimbs9(){if(!V9.limbs.length)return;V9.limbs=V9.limbs.filter(l=>l.q&&l.q.dead&&peds.includes(l.q)&&(l.q.deadT||0)<40);if(!V9.gore)V9.limbs.length=0;}
function drawLimbs9(){if(!V9.limbs.length||!V9.gore)return;
  g.save();for(const l of V9.limbs){const dT=l.q.deadT||0,al=dT>30?Math.max(0,1-(dT-30)/10):1;const c=Pj(l.x,l.y,.01),L=(l.arm?4:5)*S,w=Math.max(1,1.6*S);g.globalAlpha=al;
    g.save();g.translate(c[0],c[1]);g.rotate(l.a);g.fillStyle=l.c;g.fillRect(-L/2,-w/2,L,w);g.fillStyle='#b01818';g.fillRect(L/2-w*.8,-w/2,w*.9,w);g.fillStyle=l.arm?(l.q.skin||'#d9a066'):'#2a2a2a';g.fillRect(-L/2-w*.4,-w*.6,w*.9,w*1.2);g.restore();}
  g.restore();}
function pad9(){const a=player.ammo;if(!a)return;while(a.length<WEAPONS.length)a.push(0);if(a[WI_SAW]%1)a[WI_SAW]=Math.floor(a[WI_SAW]);}
// Busted: game confiscates ammo weapons (guns) but keeps melee (bat/knife). Swords = melee -> kept. Chainsaw = fuel-fed -> confiscated (fuel too).
hookWrap('busted','v9m.busted',(o=>function(){if(state!=='play')return o.apply(this,arguments);const k=player.ammo.slice();const r=o.apply(this,arguments);
  if(player.ammo.length<WEAPONS.length){for(let i=player.ammo.length;i<WEAPONS.length;i++)player.ammo[i]=WEAPONS[i].melee?k[i]||0:0;}pad9();
  if(player.ammo[WI_SAW]<=0&&player.owned)player.owned[WI_SAW]=false;V9.saw.rev=false;try{saveGame();}catch(e){}return r;}));
// Wasted: game keeps all weapons; just make sure slots survive.
hookWrap('wasted','v9m.wasted',(o=>function(){const k=player.ammo.slice();const r=o.apply(this,arguments);if(player.ammo.length<WEAPONS.length){for(let i=player.ammo.length;i<WEAPONS.length;i++)player.ammo[i]=k[i]||0;}pad9();V9.saw.rev=false;return r;}));
hookWrap('respawn','v9m.respawn',(o=>function(){const r=o.apply(this,arguments);pad9();return r;}));
hookWrap('updatePlayer','v9m.updatePlayer.2',(o=>function(){if(player.ammo&&player.ammo.length<WEAPONS.length)pad9();return o.apply(this,arguments);}));
hookWrap('loadGame','v9m.loadGame.2',(o=>function(){const r=o.apply(this,arguments);pad9();return r;}));
PTA.melee.limbs=()=>V9.limbs;

// v9hs: hardware store menu (chainsaw, fuel, machete, tools, sell spares). Gas stations keep fuel only (see v9m).
function hwItems9(q){const p=player,it=[],own=p.ammo[WI_SAW]>0||!!(p.owned&&p.owned[WI_SAW]);
  it.push({label:own?'Spare chainsaw':'Chainsaw (+100 fuel)',price:900,note:'Hold fire to rev. Shreds anything it touches. VERY loud - cops come fast',act:buy(900,()=>{if(own){if(typeof addSpare8==='function')addSpare8(WI_SAW);return;}p.ammo[WI_SAW]=100;p.owned=p.owned||[];p.owned[WI_SAW]=true;msg('CHAINSAW ACQUIRED - HOLD FIRE TO REV','#ff8',2);})});
  it.push({label:'Chainsaw fuel +100',price:40,dis:!own,why:'NO CHAINSAW YET',note:'Gas stations sell fuel too',act:buy(40,()=>{p.ammo[WI_SAW]=Math.floor(p.ammo[WI_SAW]||0)+100;msg('FUEL +100','#ff8',1.2);})});
  it.push({label:p.ammo[WI_MACHETE]>0?'Spare machete':'Machete',price:220,note:'Quiet, fast. Tap = cut, hold = heavy slash',act:buy(220,()=>giveMelee9(WI_MACHETE))});
  for(const id of['slimjim','lockpick','cutter']){const t=ST_TOOLS.find(x=>x.id===id);if(!t)continue;const ok=!t.ok||t.ok();it.push({label:t.name,price:t.price,note:t.note,dis:!ok,why:tools[id]?'ALREADY OWNED':'ALREADY HAVE A BETTER ONE',act:buy(t.price,()=>{t.fn();msg(t.name.toUpperCase()+' BOUGHT','#ff8',1.4);})});}
  const bag=PAWN_STOCK.find(x=>/Duffel/.test(x.name));if(bag)it.push({label:bag.name,price:bag.price,note:bag.note,dis:!!tools.bag,why:'ALREADY OWNED',act:buy(bag.price,()=>{bag.fn();msg('DUFFEL BAG BOUGHT','#ff8',1.4);})});
  if(typeof spares8==='function')for(const wi of[WI_SAW,WI_MACHETE]){const n=spares8(wi).length;if(n)it.push({label:'Sell spare '+WEAPONS[wi].name.toLowerCase()+'  x'+n,right:'+$'+SPARE8[wi].shop,note:'Hardware stores buy back their own stock',act:()=>{sellSpare8(wi);openShop(q);}});}
  it.push({label:'Leave counter',act:closeMenu});return it;}
hookWrap('shopItems','v9hs.shopItems',(o=>function(q){if(q&&q.type==='hardware')return hwItems9(q);return o.apply(this,arguments);}));
PTA.hardware={V9H,items:hwItems9,stores:()=>V9H.placed.map(o=>({name:o.name,area:o.area,x:o.door.x,y:o.door.y,spot:o.spot,id:o.id}))};
// fix (pre-existing since v4w): a few curb stalls sit inside a downtown building (tiles 21-23,26-31) -> parked cars spawned inside walls. Never park there.
w4Park=hookify('w4Park',w4Park);
hookWrap('w4Park','v9hs.w4Park',(o=>function(st){const tx=Math.floor(st.x/T),ty=Math.floor(st.y/T);if(map[ty*N+tx]===BLD){st.occ=false;st.bad9=true;return null;}return o.apply(this,arguments);}));
