// v8i: inventory revamp.  Big category inventory screen (weapons / attachments / tools / clothing / fishing / loot),
// spare guns (picking up a gun you own = ammo + a sellable spare), weapon attachments (suppressor, chokes, scope, laser),
// fishing gear (rods, reels, line, tackle box, coolers) sold at the new coastal Bait & Tackle shops (v8t).
// State lives in career.inv8 (saved with career); spares are bag items (player.inv, k:'gun') so pawn shops / stash / save already handle them.
v8tLate();
const V8={stats:{spares:0,spareCap:0,sold:0,attBuy:0,gearBuy:0,supShots:0,shots:0,laserFrames:0,opens:0},log:[],err:null};
function I8(){let s=career.inv8;if(!s||typeof s!=='object')s=career.inv8={};if(!s.att||typeof s.att!=='object')s.att={};if(!s.own||typeof s.own!=='object')s.own={};
  if(!s.gear||typeof s.gear!=='object')s.gear={};if(!s.eq||typeof s.eq!=='object')s.eq={};for(const k of['rod','reel','line','cooler'])if(!s.eq[k]||!FG8_BY[s.eq[k]])s.eq[k]=k+'0';return s;}
const own8=i=>i===0||player.ammo[i]>0||!!(player.owned&&player.owned[i]&&!WEAPONS[i].melee);
// ---------------------------------------------------------------- attachments
const ATT8=[
  {id:'sup',slot:'muzzle',name:'Suppressor',short:'SUPP',price:450,req:2,fits:[3,4,6],fx:{dmg:.85,life:.8,quiet:1},desc:'Quiet shots: few witnesses, cops only hear you up close. -15% damage, -20% range'},
  {id:'cfull',slot:'muzzle',name:'Full choke',short:'FULL',price:250,req:1,fits:[5],fx:{spread:.5,life:1.15},desc:'Tight shotgun pattern: hits further out'},
  {id:'cwide',slot:'muzzle',name:'Spreader choke',short:'WIDE',price:200,req:1,fits:[5],fx:{spread:1.5,pel:2,dmg:.85},desc:'Wide shotgun pattern: +2 pellets, hard to miss up close'},
  {id:'scope',slot:'optic',name:'Scope',short:'SCOPE',price:600,req:3,fits:[3,6],fx:{spread:.45,life:1.45,spd:1.15},desc:'Long range + pinpoint accuracy (range +45%)'},
  {id:'laser',slot:'rail',name:'Laser sight',short:'LASER',price:350,req:1,fits:[3,4,5,6],fx:{spread:.7},desc:'Red laser shows exactly where you aim. Accuracy +30%'}];
const ATT8_BY={};ATT8.forEach(a=>ATT8_BY[a.id]=a);const SLOTS8=['muzzle','optic','rail'],ATT8_CAP=4;
function attOn8(wi){const a=I8().att[wi];return a&&typeof a==='object'?a:(I8().att[wi]={});}
function attList8(wi){const a=attOn8(wi),r=[];for(const s of SLOTS8)if(a[s]&&ATT8_BY[a[s]])r.push(ATT8_BY[a[s]]);return r;}
function attMounted8(id){let n=0;const A=I8().att;for(const k in A)for(const s of SLOTS8)if(A[k]&&A[k][s]===id)n++;return n;}
function attFree8(id){return Math.max(0,(I8().own[id]|0)-attMounted8(id));}
function attHas8(wi,id){const d=ATT8_BY[id];return !!d&&attOn8(wi)[d.slot]===id;}
function attach8(wi,id,quiet){const d=ATT8_BY[id];if(!d||!d.fits.includes(wi))return false;if(attHas8(wi,id))return true;if(attFree8(id)<=0){if(!quiet)msg('NO FREE '+d.name.toUpperCase(),'#f88',1.4);return false;}
  attOn8(wi)[d.slot]=id;if(!quiet){msg(d.name.toUpperCase()+' ON THE '+WEAPONS[wi].name,'#8cf',1.4);sfx('pick');}saveT=Math.min(saveT,2);return true;}
function detach8(wi,id,quiet){const d=ATT8_BY[id];if(!d)return false;const a=attOn8(wi);if(a[d.slot]!==id)return false;a[d.slot]=null;if(!quiet){msg(d.name.toUpperCase()+' REMOVED','#ccc',1.2);sfx('door');}saveT=Math.min(saveT,2);return true;}
function attTidy8(){const A=I8().att;for(const k in A){const wi=+k;if(!A[k])continue;for(const s of SLOTS8){const id=A[k][s];if(id&&(!ATT8_BY[id]||!ATT8_BY[id].fits.includes(wi)||!own8(wi)))A[k][s]=null;}}
  for(const d of ATT8){const s=I8();while(attMounted8(d.id)>(s.own[d.id]|0)){for(const k in s.att)if(s.att[k]&&s.att[k][d.slot]===d.id){s.att[k][d.slot]=null;break;}}}}
function attBuy8(id){const d=ATT8_BY[id],s=I8();if((s.own[id]|0)>=ATT8_CAP){msg('YOU HAVE ENOUGH OF THOSE','#f88',1.4);return false;}
  s.own[id]=(s.own[id]|0)+1;V8.stats.attBuy++;const p=player;const tryW=[p.wp,...d.fits].filter(w=>d.fits.includes(w)&&own8(w));
  let on=null;for(const w of tryW)if(!attOn8(w)[d.slot]){attach8(w,id,true);on=w;break;}
  msg(d.name.toUpperCase()+' BOUGHT'+(on!=null?' - FITTED TO THE '+WEAPONS[on].name:' - IN YOUR INVENTORY ('+KL('bag')+')'),'#8cf',2.2);}
function attFx8(wi){const fx={dmg:1,spread:1,life:1,spd:1,pel:0,quiet:0,laser:0};for(const d of attList8(wi)){const f=d.fx;if(f.dmg)fx.dmg*=f.dmg;if(f.spread)fx.spread*=f.spread;if(f.life)fx.life*=f.life;if(f.spd)fx.spd*=f.spd;if(f.pel)fx.pel+=f.pel;if(f.quiet)fx.quiet=1;if(d.id==='laser')fx.laser=1;}return fx;}
// ---------------------------------------------------------------- spare guns
const SPARE8={10:{w:2,val:70,shop:45},7:{w:1.5,val:330,shop:240},8:{w:1,val:150,shop:110},9:{w:5,val:900,shop:650},3:{w:1.2,val:120,shop:90},4:{w:2.5,val:360,shop:270},5:{w:3.5,val:510,shop:380},6:{w:4.5,val:960,shop:720}},SPARE8_CAP=3,SPARE8_TOT=6;
const PICK8={pistol:3,smg:4,shotgun:5,rifle:6};
const spares8=wi=>player.inv.filter(x=>x.k==='gun'&&(wi==null||x.wi===wi));
function addSpare8(wi,src){const S=SPARE8[wi];if(!S)return false;const nm=WEAPONS[wi].name;
  let reason='';
  if(spares8(wi).length>=SPARE8_CAP)reason='SPARE '+nm+' LIMIT ('+SPARE8_CAP+')';
  else if(spares8().length>=SPARE8_TOT)reason='SPARE WEAPON LIMIT ('+SPARE8_TOT+')';
  else if(carryW()+S.w>carryCap())reason='BAG FULL';
  if(reason){
    V8.stats.spareCap++;
    const result=src==='shop'?' - NO CHARGE':PICK8[src]!=null?' - TOOK THE AMMO':'';
    msg(reason+result,'#fc8',1.8);
    return false;
  }
  player.inv.push({name:'SPARE '+nm,k:'gun',wi,w:S.w,val:S.val,hotT:0});V8.stats.spares++;msg('SPARE '+nm+' IN YOUR BAG - SELL IT AT A GUN OR PAWN SHOP','#ffd23a',2.2);saveT=Math.min(saveT,2);return true;}
function sellSpare8(wi){const it=spares8(wi)[0];if(!it)return;player.inv.splice(player.inv.indexOf(it),1);const v=SPARE8[wi].shop;addMoney(v);V8.stats.sold++;msg('SOLD SPARE '+WEAPONS[wi].name+' +$'+v,'#8f8',1.5);sfx('cash');saveT=Math.min(saveT,2);}
hookWrap('updatePlayer','v8i.updatePlayer',(o=>function(dt){const p=player;let snap=null;
  if(pickups.length&&p.active){for(const k of pickups){const wi=PICK8[k.type];if(wi!=null&&Math.hypot(k.x-p.x,k.y-p.y)<30)(snap=snap||[]).push([k,wi,own8(wi)]);}}
  const r=o.apply(this,arguments);
  if(snap)for(const [k,wi,had] of snap)if(had&&!pickups.includes(k))addSpare8(wi,k.type);return r;}));
// ---------------------------------------------------------------- firing with attachments
let SUP8=0;
sevCopHears=hookify('sevCopHears',sevCopHears);
hookWrap('sevCopHears','v8i.sevCopHears',(o=>function(x,y,r){return o(x,y,SUP8?Math.min(r||420,90):r);}));
copWitness=hookify('copWitness',copWitness);
hookWrap('copWitness','v8i.copWitness',(o=>function(x,y){if(SUP8){for(const q of peds)if(q.cop&&!q.dead&&Math.hypot(q.x-x,q.y-y)<200&&los(q.x,q.y,x,y))return true;return false;}return o(x,y);}));
function supSfx8(x,y){if(!AC)return;const at=clamp(1-Math.hypot(x-focus.x,y-focus.y)/400,0,1);if(at<=0)return;try{sNoise(.05,900,.12*at,'bandpass');sTone(140,70,.04,.06*at);}catch(e){}}
fire=hookify('fire',fire);
hookWrap('fire','v8i.fire',(o=>function(x,y,a,wi,owner,ignore,dm,sm){if(owner!=='player'||interior)return o.apply(this,arguments);const w=WEAPONS[wi];if(!w||w.melee)return o.apply(this,arguments);
  const fx=attFx8(wi);V8.stats.shots++;if(fx.dmg===1&&fx.spread===1&&fx.life===1&&fx.spd===1&&!fx.pel&&!fx.quiet)return o.apply(this,arguments);
  const nb=bullets.length,P0=w.pellets,S0=w.snd;let saved=null;
  if(fx.quiet){SUP8=1;V8.stats.supShots++;saved=[];for(const q of peds){if(q.dead)continue;const d=Math.hypot(q.x-x,q.y-y);if(d<270&&d>=70)saved.push([q,q.state,q.fx,q.fy,q.t]);}}
  try{w.pellets=P0+fx.pel;if(fx.quiet)w.snd='_sup8';o.call(this,x,y,a,wi,owner,ignore,(dm||1)*fx.dmg,(sm===undefined?1:sm)*fx.spread);}
  finally{w.pellets=P0;w.snd=S0;SUP8=0;}
  for(let i=nb;i<bullets.length;i++){const b=bullets[i];if(b.owner!=='player')continue;b.life*=fx.life;b.vx*=fx.spd;b.vy*=fx.spd;if(fx.quiet){b._st=1;b._dn=1;b.sup8=1;}}
  if(fx.quiet){for(const [q,s,fx_,fy,t] of saved){q.state=s;q.fx=fx_;q.fy=fy;q.t=t;}supSfx8(x,y);try{stMakeNoise(.22);}catch(e){}}}));
// sevGun's witness flag comes from the 260px flee loop; for suppressed shots only people right next to you count
sevGun=hookify('sevGun',sevGun);
hookWrap('sevGun','v8i.sevGun',(o=>function(witness,x,y){if(SUP8){let w=false;for(const q of peds)if(!q.dead&&!q.cop&&Math.hypot(q.x-x,q.y-y)<70){w=true;break;}return o(w,x,y);}return o(witness,x,y);}));
// ---------------------------------------------------------------- laser sight (world, drawn after lighting so it glows at night)
const LZ8={x:0,y:0,on:false,hit:null};
function laserCalc8(){LZ8.on=false;const p=player;if(state!=='play'||interior||!p.active||p.inCar||p.swim||p.hp<=0||F6)return;const wi=p.wp,w=WEAPONS[wi];if(!w||w.melee||!(p.ammo[wi]>0)||!attHas8(wi,'laser'))return;
  const fx=attFx8(wi),range=Math.min(520,w.spd*.7*fx.life*fx.spd);
  const ca=Math.cos(p.a),sa=Math.sin(p.a),x0=p.x+ca*9,y0=p.y+sa*9,level=p.lvl|0;
  // Clip against walls first. The garage tile lookup uses the current
  // simulation level, which must survive drawing a different player's aim.
  const previous=LVC;
  let d=6,hit=null;
  try{
    LVC=level;
    for(;d<range;d+=5)if(tileW(x0+ca*d,y0+sa*d)===BLD)break;
  }finally{LVC=previous;}
  d=Math.min(d,range);
  // Project each candidate onto the beam once, using the bullet radii.
  // Moving the endpoint inward keeps the nearest hit, independent of order.
  for(const q of peds){
    if(q.dead||(q.lvl|0)!==level)continue;
    const dx=q.x-x0,dy=q.y-y0,along=dx*ca+dy*sa,across=dx*sa-dy*ca;
    if(along<.5||along>d+5.5||Math.abs(across)>=5.5)continue;
    const half=Math.sqrt(5.5*5.5-across*across),enter=Math.max(6,along-half);
    if(along+half>=6&&enter<d){hit=q;d=enter;}
  }
  for(const c of cars){
    if(c.wreck||(c.lvl|0)!==level)continue;
    const dx=c.x-x0,dy=c.y-y0,pad=(c.L+c.W)*.5+2;
    if(Math.abs(dx*sa-dy*ca)>pad||dx*ca+dy*sa<6-pad||dx*ca+dy*sa>d+pad)continue;
    // Intersect the ray with both slabs of the car's rotated hit box.
    const [x,y]=carLocal(c,x0,y0),u=Math.cos(p.a-c.a),v=Math.sin(p.a-c.a);
    const hx=c.L/2+1,hy=c.W/2+1;
    let enter=6,exit=d;
    if(Math.abs(u)<1e-9){if(Math.abs(x)>=hx)continue;}
    else{const a=(-hx-x)/u,b=(hx-x)/u;enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));}
    if(Math.abs(v)<1e-9){if(Math.abs(y)>=hy)continue;}
    else{const a=(-hy-y)/v,b=(hy-y)/v;enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));}
    if(enter<exit){hit=c;d=enter;}
  }
  LZ8.on=true;LZ8.x0=x0;LZ8.y0=y0;LZ8.x=x0+ca*d;LZ8.y=y0+sa*d;LZ8.hit=hit;}
function laserDraw8(){laserCalc8();if(!LZ8.on)return;V8.stats.laserFrames++;const a=Pj(LZ8.x0,LZ8.y0,.02),b=Pj(LZ8.x,LZ8.y,.02);g.save();g.globalCompositeOperation='lighter';
  g.strokeStyle='rgba(255,30,30,.22)';g.lineWidth=2.4;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.strokeStyle='rgba(255,60,60,.85)';g.lineWidth=.9;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
  const pul=.7+.3*Math.sin(gtime*18);g.fillStyle='rgba(255,40,40,'+(.35*pul)+')';g.beginPath();g.arc(b[0],b[1],LZ8.hit?3.2:2.4,0,TAU);g.fill();g.fillStyle='#ff6060';g.fillRect(b[0]-1,b[1]-1,2,2);g.restore();}
hookWrap('dnLight','v8i.dnLight',(o=>function(){o.apply(this,arguments);try{laserDraw8();}catch(e){if(!V8.err)V8.err='laser:'+e;}}));
// ---------------------------------------------------------------- fishing gear (adds to the angler perk levels; perks/skill points stay as they were)
const FG8=[
  {id:'rod0',slot:'rod',name:'Starter rod',tier:0,price:0,fx:{},col:'#5a3a1c',desc:'The old rod you started with'},
  {id:'rod1',slot:'rod',name:'Fiberglass rod',tier:1,price:350,lv:1,fx:{cast:1,bite:.08},col:'#e0c040',desc:'Longer casts, bites 8% faster'},
  {id:'rod2',slot:'rod',name:'Graphite rod',tier:2,price:1000,lv:3,fx:{cast:1,steady:1,bite:.12},col:'#3090e0',desc:'Long cast + steadier fights, bites 12% faster'},
  {id:'rod3',slot:'rod',name:'Carbon pro rod',tier:3,price:2600,lv:5,fx:{cast:2,steady:1,luck:1,bite:.16},col:'#e03050',desc:'Pro rod: much longer casts, bigger + rarer fish, bites 16% faster'},
  {id:'reel0',slot:'reel',name:'Spinning reel',tier:0,price:0,fx:{},desc:'Basic reel'},
  {id:'reel1',slot:'reel',name:'Smooth-drag reel',tier:1,price:450,lv:2,fx:{braid:1},desc:'Less line strain: fewer snapped lines'},
  {id:'reel2',slot:'reel',name:'Big-game reel',tier:2,price:1400,lv:4,fx:{braid:1,steady:1,reflex:1},desc:'Less strain, bigger catch zone, longer bite window'},
  {id:'line0',slot:'line',name:'Mono line',tier:0,price:0,fx:{},desc:'Basic line'},
  {id:'line1',slot:'line',name:'Fluorocarbon line',tier:1,price:200,lv:1,fx:{bite:.1},desc:'Fish can\'t see it: bites 10% faster'},
  {id:'line2',slot:'line',name:'Braided PE line',tier:2,price:650,lv:3,fx:{braid:2},desc:'Very strong: line strain -40%, rarely snaps'},
  {id:'cooler0',slot:'cooler',name:'Small cooler',tier:0,price:0,fx:{},desc:'Holds your catch'},
  {id:'cooler1',slot:'cooler',name:'Big cooler',tier:1,price:350,lv:1,fx:{cooler:1},desc:'+4 cooler slots'},
  {id:'cooler2',slot:'cooler',name:'Marine cooler',tier:2,price:1000,lv:3,fx:{cooler:2},desc:'+8 cooler slots'},
  {id:'box',slot:'box',name:'Tackle box',tier:1,price:450,lv:2,fx:{luck:1},desc:'Organized lures: less junk, rarer fish'}];
const FG8_BY={};FG8.forEach(f=>FG8_BY[f.id]=f);const FG8_SLOTS=['rod','reel','line','cooler'],PK8_CAP={steady:5,braid:4,reflex:5,cast:5,luck:4,cooler:6};
const gearOwn8=id=>{const f=FG8_BY[id];return !!f&&(f.tier===0&&f.slot!=='box'||!!I8().gear[id]);};
function gearOn8(){const s=I8(),r=FG8_SLOTS.map(k=>FG8_BY[s.eq[k]]).filter(Boolean);if(s.gear.box)r.push(FG8_BY.box);return r;}
function gearBonus8(k){let n=0;for(const f of gearOn8())n+=f.fx[k]||0;return n;}
let PKRAW8=0;
PK=hookify('PK',PK);
hookWrap('PK','v8i.PK',(o=>function(id){const r=o(id);if(PKRAW8||!PK8_CAP[id])return r;const b=gearBonus8(id);return b?Math.min(PK8_CAP[id],r+b):r;}));
perkWhy6=hookify('perkWhy6',perkWhy6);
hookWrap('perkWhy6','v8i.perkWhy6',(o=>function(){PKRAW8++;try{return o.apply(this,arguments);}finally{PKRAW8--;}}));
perkBuy6=hookify('perkBuy6',perkBuy6);
hookWrap('perkBuy6','v8i.perkBuy6',(o=>function(){PKRAW8++;try{return o.apply(this,arguments);}finally{PKRAW8--;}}));
v6PerksView=hookify('v6PerksView',v6PerksView);
hookWrap('v6PerksView','v8i.v6PerksView',(o=>function(){PKRAW8++;try{return o.apply(this,arguments);}finally{PKRAW8--;}}));
v6Wait=hookify('v6Wait',v6Wait);
hookWrap('v6Wait','v8i.v6Wait',(o=>function(F){const b=Math.min(.35,gearBonus8('bite'));return o.apply(this,arguments)*(1-b);}));
function gearEquip8(id,quiet){const f=FG8_BY[id];if(!f||!gearOwn8(id)||f.slot==='box')return false;I8().eq[f.slot]=id;if(!quiet){msg(f.name.toUpperCase()+' EQUIPPED','#7df',1.4);sfx('pick');}saveT=Math.min(saveT,2);return true;}
function gearBuy8(id){const f=FG8_BY[id];if(!f)return;const s=I8();s.gear[id]=true;V8.stats.gearBuy++;
  if(f.slot!=='box'){const cur=FG8_BY[s.eq[f.slot]];if(!cur||cur.tier<f.tier)s.eq[f.slot]=id;}msg(f.name.toUpperCase()+(f.slot==='box'?'':' EQUIPPED')+': '+f.desc.toUpperCase(),'#7df',2.4);}
const rodCol8=()=>{const r=FG8_BY[I8().eq.rod];return r?r.col:'#5a3a1c';};
function gearItems8(hdr){const it=[],L=FL();
  for(const sl of['rod','reel','line','cooler','box']){const fs=FG8.filter(f=>f.slot===sl&&(f.tier>0));if(hdr)it.push({label:'\u2014 '+({rod:'RODS',reel:'REELS',line:'FISHING LINE',cooler:'COOLERS',box:'TACKLE'})[sl]+' \u2014',dis:true,why:'BETTER GEAR = FASTER BITES, RARER FISH, FEWER SNAPPED LINES'});
    for(const f of fs){const own=gearOwn8(f.id),eq=I8().eq[f.slot]===f.id||(f.slot==='box'&&own),lvOk=L.lvl>=(f.lv||1);
      if(own)it.push({label:f.name,right:eq?'EQUIPPED':'OWNED',note:f.desc+(eq?'':'  (ENTER: equip)'),dis:eq,why:'ALREADY IN USE',act:()=>gearEquip8(f.id)});
      else it.push({label:f.name,price:f.price,note:f.desc+(f.lv>1?'  (angler LV '+f.lv+'+)':''),dis:!lvOk,why:'NEEDS ANGLER LEVEL '+f.lv+' (CATCH MORE FISH)',act:buy(f.price,()=>gearBuy8(f.id))});}}
  return it;}
function tackleItems8(q){const L=FL(),it=[];
  it.push({label:'Live shrimp x10',price:25,note:'Bites come ~40% faster. Have '+L.bait.shrimp,act:buy(25,()=>{L.bait.shrimp+=10;msg('LIVE SHRIMP x10','#8cf',1.2);})});
  it.push({label:'Pro lures x10',price:60,note:'Bigger fish, less junk. Have '+L.bait.lure,act:buy(60,()=>{L.bait.lure+=10;msg('PRO LURES x10','#8cf',1.2);})});
  it.push(...gearItems8(true));
  const s=v6SellItems(1.05,true,true);if(s.length)it.push({label:'\u2014 SELL YOUR CATCH \u2014',dis:true,why:'PICK AN ITEM BELOW'},...s);
  it.push({label:'Leave counter',act:closeMenu});return it;}
// the old marina kiosk also sells the new gear (inserted after its bait)
openBait6=hookify('openBait6',openBait6);
hookWrap('openBait6','v8i.openBait6',(o=>function(){const om=openMenu;let cfg=null;openMenu=c=>{cfg=c;};try{o.apply(this,arguments);}finally{openMenu=om;}if(!cfg)return;
  const it=cfg.items.slice(),ix=Math.min(2,it.length);it.splice(ix,0,...gearItems8(true));cfg.items=it;cfg.reopen=()=>openBait6();openMenu(cfg);}));
// ---------------------------------------------------------------- shops
hookWrap('shopItems','v8i.shopItems',(o=>function(q){if(q.type==='tackle')return tackleItems8(q);const it=o.apply(this,arguments);if(q.type!=='gun')return it;
  const L=level(),add=[];add.push({label:'\u2014 ATTACHMENTS \u2014',dis:true,why:'FITTED TO YOUR GUN RIGHT AWAY. SWAP THEM IN THE INVENTORY ('+KL('bag')+')'});
  for(const d of ATT8){const n=I8().own[d.id]|0,fits=d.fits.map(i=>WEAPONS[i].name).join(', ');
    add.push({label:d.name+(n?'  (have '+n+')':''),price:d.price,req:d.req,note:d.desc+'.  Fits: '+fits,dis:L<d.req||n>=ATT8_CAP,why:n>=ATT8_CAP?'YOU HAVE ENOUGH OF THOSE':'REQUIRES REP LEVEL '+d.req,act:buy(d.price,()=>attBuy8(d.id),d.req)});}
  const sp=[3,4,5,6,7,8,9,10].filter(wi=>spares8(wi).length);if(sp.length){add.push({label:'\u2014 SELL SPARE GUNS \u2014',dis:true,why:'SPARES COME FROM PICKING UP GUNS YOU ALREADY OWN'});
    for(const wi of sp)add.push({label:'Sell spare '+WEAPONS[wi].name+'  (x'+spares8(wi).length+')',right:'+$'+SPARE8[wi].shop,note:'The counter pays $'+SPARE8[wi].shop+' each, no questions asked',act:()=>sellSpare8(wi)});}
  const li=it.findIndex(x=>x.label==='Leave counter');it.splice(li<0?it.length:li,0,...add);return it;}));
