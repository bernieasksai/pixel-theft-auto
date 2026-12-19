// ---- debug second local player ----
function mpAddP2(){if(!MP.on||!localPlayer||players.length>=MP.max)return null;const q={};
  for(const k in player){const v=player[k];if(k==='inCar'||k==='pick'||k==='eid'||k==='local'||k==='mpUid')continue;
    try{q[k]=(v&&typeof v==='object')?structuredClone(v):v;}catch(e){q[k]=v;}}
  Object.assign(q,{inCar:null,pick:null,money:0,inv:[],active:true,hp:hpMax(),shirt:'#2a8cff',pants:'#203050',mpName:'P2',mpCol:'#4fb4ff'});
  const s=ringTile(30,90,t=>t===SIDE)||{x:player.x+24,y:player.y};q.x=s.x;q.y=s.y;
  q.mpG=mpFreshG();
  player.mpName='P1';player.mpCol='#ffe040';eidAlloc(q);players.push(q);
  try{if(typeof PTA!=='undefined'&&PTA.pause)PTA.pause.freezeSim=false;}catch(e){}
  return q;}
addEventListener('keydown',e=>{if(!MP.on||players.length<2||state!=='play')return;const K=MP.keys;if(e.code===K.enter||e.code===K.weap||e.code===K.fire||e.code===K.rob||e.code===K.view)e.preventDefault();if(e.code===K.view&&!e.repeat)MP.view=MP.view?0:1;},true);
// local co-op: P2 owns the arrow keys. They must never drive P1's phone / menus / overlays (kbDown sends raw arrows to the UI), so swallow them here:
// they only mark the key as held (KB.phys) for P2's movement. (Networked remotes have no local keys; the host's own arrows stay P1's there.)
addEventListener('keydown',e=>{if(!MP.on||players.length<2||state==='title'||state==='over'||KB.cap||!/^Arrow/.test(e.code||''))return;
  if(players.some(o=>o&&o.mpPeer))return;e.preventDefault();e.stopImmediatePropagation();KB.phys[e.code]=true;},true);
// one driver per car: a second player can't take the seat of a car another player is in (no passengers yet)
function mpSeatTaken(c){for(const o of players)if(o&&o!==player&&o.inCar===c)return true;return false;}
hookWrap('tryEnter','v9mp.tryEnter',(o=>function(){if(!MP.on||players.length<2||player.inCar||interior)return o.apply(this,arguments);
  let best=null,bd=14;for(const c of cars){if(c.wreck)continue;const d=carDist(c,player.x,player.y);if(d<bd){bd=d;best=c;}}
  if(best&&mpSeatTaken(best)){msg('CAR IS TAKEN','#f88',1.2);return;}return o.apply(this,arguments);}));
hookWrap('startGame','v9mp.startGame',(o=>function(){const r=o.apply(this,arguments);if(MP.on&&!(typeof NET!=='undefined'&&NET.role))try{mpAddP2();}catch(e){MP.err=String(e);}return r;}));
// tag peds a player provoked (shot at / punched near) so their hostile/flee AI runs against that player
function mpTagNear(x,y,eid,fn){const near=[];for(const p of peds)if(!p.dead&&!p.cop&&Math.abs(p.x-x)<60&&Math.abs(p.y-y)<60)near.push([p,!!p.hostile,p.state]);
  const r=fn();for(const [p,h,st] of near)if((p.hostile&&!h)||(p.state==='flee'&&st!=='flee')||p.dead)p.mpTgt=eid;return r;}
// one tick for a non-local player: input, interior, death timer, wanted, stealth calls, dispatcher, 911 queue.
// drive=true: nobody local is outdoors, so this player's window also steps the outdoor world.
// button presses for the current actor: remote players send press counters (loss-proof), the debug P2 uses KB.phys edges
function mpEdges(){const m=player.mpIn;if(m){const L=player.mpInL||(player.mpInL={ec:m.ec,rc:m.rc,wc:m.wc});const r={ed:m.ec!==L.ec,rb:m.rc!==L.rc,wp:m.wc!==L.wc};L.ec=m.ec;L.rc=m.rc;L.wc=m.wc;return mpInStale(m)?{}:r;}
  const P=KB.phys,K=MP.keys;const r={ed:!!P[K.enter]&&!MP.prev.enter,wp:!!P[K.weap]&&!MP.prev.weap,rb:!!P[K.rob]&&!MP.prev.rob};MP.prev.enter=!!P[K.enter];MP.prev.weap=!!P[K.weap];MP.prev.rob=!!P[K.rob];return r;}
// Every guest uses the same indoor prompts, even the last guest inside
// a room on a screen-only host. Their action edge is consumed once.
function mpActs(E){
  if(state!=='play'||!player.active)return;
  if(interior){
    if(E.ed||E.rb){
      computePrompts();
      const a=prompts[E.ed?'E':'R'];
      if(a&&a.act)a.act();
    }
  }else if(E.ed){
    if(player.inCar)exitCar();
    else if(prompts.E?.act)prompts.E.act();
    else tryEnter();
  }else if(E.rb&&prompts.R?.act)prompts.R.act();
  if(E.wp)cycleWeapon();
}
function mpTickOther(q,dt,drive){mpRun(q,()=>{const h0=heat,E=mpEdges();
  if(interior){if(state==='play'){mpActs(E);
      if(interior){updateInterior(dt);const ns=calcStars();if(ns>stars)msg('WANTED LEVEL '+ns,'#f66',1.6);stars=Math.max(stars,ns);}}
    else if(state==='dead'){deadT-=dt;if(deadT<=0){const r=interior;interior=null;player.x=r.ret.x;player.y=r.ret.y;mpRespawnActor();}}}
  else if(state==='dead'){deadT-=dt;if(deadT<=0)mpRespawnActor();}
  else if(state==='play'&&player.active){mpActs(E);
    if(!interior)mpTagNear(player.x,player.y,player.eid,()=>updatePlayer(dt));}
  if(drive){
    // As on a screen-only host, car and pedestrian hooks must be able
    // to borrow another guest's controls and assign the correct credit.
    const previous=MP.headWin;
    MP.headWin=q;
    try{updateWorld(dt);updateCams(dt);}
    finally{MP.headWin=previous;}
  }
  updateActorV3(dt);
  if(!interior)updateWanted(dt);
  try{stTick(dt);}catch(e){console.error(e);}try{w9Tick(dt,h0);}catch(e){console.error(e);}
  if(!drive&&typeof V4READY!=='undefined'&&V4READY)try{alTickPlayer(dt);}catch(e){console.error(e);}},true);}
function mpRespawnActor(){const s=typeof hospitalRespawnPoint==='function'?hospitalRespawnPoint(player.x,player.y):(ringTile(60,220,t=>t===SIDE)||{x:player.x,y:player.y});   // nearest hospital, like single player
  Object.assign(player,{x:s.x,y:s.y,hp:hpMax(),inCar:null,active:true,hurtT:0,stam:stamMax()});heat=0;stars=0;lastSeen=99;buffs={regen:0,dmg:0,stam:0};
  interior=null;ST.calls=[];ST.task=null;AL.pq=[];AL.gate=null;W9.st={phase:'none',t:0,unit:null,due:0,ep:0};
  resetCombatAfterRespawn();
  state='play';msg(deadMsg==='WASTED'?'BACK IN THE GAME':'RELEASED ON BAIL','#fff',3);}
// death / busted for a non-local actor: its own state only (no menus, mission, save, or global resets)
hookWrap('wasted','v9mp.wasted',(o=>function(){if(!MP.act)return o.apply(this,arguments);if(state!=='play')return;
  rsClearEffects();
  state='dead';deadT=3.5;deadMsg='WASTED';MP.stats.p2deaths++;if(player.inCar){player.inCar.driver=null;player.inCar=null;}
  if(!interior){const c=makePed(player.x,player.y,false);Object.assign(c,{skin:player.skin,shirt:player.shirt,pants:player.pants,hair:player.hair,a:player.a,cash:0});peds.push(c);killPed(c,false);}
  player.money=0;player.inv=player.inv.filter(x=>!bagStolen9(x));
  player.pick=null;player.active=false;msg('WASTED','#f66',3);sfx('hurt');}));
hookWrap('busted','v9mp.busted',(o=>function(){if(!MP.act)return o.apply(this,arguments);if(state!=='play')return;
  rsClearEffects();
  state='dead';deadT=3.5;deadMsg='BUSTED';MP.stats.p2busts++;if(player.inCar){player.inCar.driver=null;player.inCar=null;}
  // The remote path bypasses the local recovery hooks and must apply
  // the same legal-item and standing rules without writing P1's save.
  const tier=gwTier(),keepGuns=tier>=3;
  if(!keepGuns){
    player.ammo=WEAPONS.map((w,i)=>w.melee?(player.ammo[i]||0):0);
    player.owned=[];player.wp=0;
  }
  player.inv=player.inv.filter(x=>bagLegal9(x)||bagSpare9(x)&&(WEAPONS[x.wi].melee||keepGuns));
  const base=Math.floor(player.money*.1),fine=base-Math.floor(base*GW7.bust[tier]);
  player.money-=fine;
  gwAdd(-GW7.loss.busted,'BUSTED');
  player.pick=null;player.active=false;msg('BUSTED'+(fine>0?'  FINE -$'+fine:''),'#f88',3);}));
hookWrap('killPed','v9mp.killPed',(o=>function(p,by){if(MP.act&&by&&p&&!p.dead)MP.stats.p2kills++;return o.apply(this,arguments);}));
hookWrap('saveGame','v9mp.saveGame',(o=>function(){if(MP.act)return;return o.apply(this,arguments);}));
hookWrap('notify','v9mp.notify',(o=>function(text){if(MP.act&&MP.act.mpG!==undefined){const a=[...arguments];a[0]=(player.mpName||'P2')+': '+text;return o.apply(this,a);}return o.apply(this,arguments);}));
// The host steps the world before secondary actors. Stage continuous controls
// directly on occupied vehicles first, without another actor swap per driver.
// Only an exit needs the actor's own context and consumes its edge here.
function mpStageDrivers(){
  const K=MP.keys,P=KB.phys;
  for(const q of players){
    if(!q||q===player||!q.inCar||!q.mpG)continue;
    const c=q.inCar,m=q.mpIn;
    if(!q.active||q.mpG.interior||q.mpG.state!=='play'||mpInStale(m)){
      setDriveControls(c,false,false,false,false,false);
      continue;
    }
    const exit=m?q.mpInL&&m.ec!==q.mpInL.ec:P[K.enter]&&!MP.prev.enter;
    if(exit){
      mpRun(q,()=>garPlayer(()=>mpActs(mpEdges())),true);
      if(q.inCar!==c)continue;
    }
    if(m)setDriveControls(c,m.up,m.dn,m.lf,m.rt,m.press);
    else setDriveControls(c,P[K.up],P[K.down],P[K.left],P[K.right],P[K.fire]);
  }
}
// main loop: world runs through local overlays in MP; other players tick after the local one
hookWrap('update','v9mp.update',(o=>{const mpUp=function(dt){if(!MP.on||(players.length<2&&localPlayer))return o.apply(this,arguments);
  if(state==='title'||state==='over')return o.apply(this,arguments);
  mpStageDrivers();
  if(!localPlayer){// host with no player of its own: the first outdoor remote's window runs the whole tick; the rest tick in their own windows
    const rs=players.filter(q=>q&&q!==player);if(!rs.length)return o.apply(this,arguments);
    const pr=rs.find(q=>q.active&&q.mpG&&!q.mpG.interior&&q.mpG.state!=='dead')||rs[0],A=arguments;let r;
    MP.headWin=pr;try{mpRun(pr,()=>{mpActs(mpEdges());r=o.apply(this,A);},true);}finally{MP.headWin=null;}for(const q of rs)if(q!==pr)mpTickOther(q,dt,false);
    MP.stats.headless=(MP.stats.headless|0)+1;return r;}
  if(phone.open&&phone.app==='inv8'&&typeof openInv8==='function'){phone.open=false;openInv8();}   // v9p.invHop runs inside, where the phone is already hidden: open INVENTORY here
  // Preserve the UI and suppress only its owner's inputs. Handle touch
  // repeat before hiding the menus, so it cannot trigger world actions.
  if(phone.open||menu||INV8.open||state==='pause')touchPre();
  // The core chooses its branch at the start of a tick. Finishing a fade
  // changes the flags before it returns but never advances the street.
  const needsDriver=!!(interior||fade);
  const ph=phone.open&&!fade,mn=fade?null:menu,ps=state==='pause',bag=INV8.open,mis0=mission;
  let r;
  if(ph||mn||ps||bag){
    const ks=Object.assign({},keys),md=mouse.down,ml=mouse.last;
    for(const k in keys)keys[k]=false;
    MP.blockInput=true;mouse.down=false;mouse.last=-99;
    if(ph)phone.open=false;
    if(mn)menu=null;
    if(bag)INV8.open=false;
    if(ps)state='play';
    try{r=o.apply(this,arguments);}
    finally{
      MP.blockInput=false;Object.assign(keys,ks);mouse.down=md;mouse.last=ml;
      if(ph&&state!=='dead')phone.open=true;
      if(bag&&state!=='dead')INV8.open=true;
      if(mn&&menu===null&&state!=='dead'){
        menu=mn;
        // Another player can finish a job or wreck the car while this menu is parked.
        if(mn.buybackShop&&mn.buybackCount!==(BB9?.items.length||0)){
          refreshMenu(false);
          if(menu)menu.fresh=1;
        }else if(mission!==mis0||!menuCarOk(mn))refreshMenu();
      }
      if(ps&&state==='play')state='pause';
    }
  }else r=o.apply(this,arguments);
  // the local player inside (or fading) doesn't stop the outdoor world: an outdoor player's window steps it
  const others=mpOthers();let drv=null;
  if(needsDriver)drv=others.find(q=>q.active&&q.mpG&&!q.mpG.interior&&q.mpG.state!=='dead')||null;
  for(const q of others)mpTickOther(q,dt,q===drv);
  MP.stats.drv=drv?(MP.stats.drv|0)+1:(MP.stats.drv|0);
  return r;};
  return function(dt){const r=mpUp.apply(this,arguments);try{mpFlushFx();}catch(e){MP.err=String(e&&e.stack||e).slice(0,300);}return r;};}));   // queued explosion effects land in the right actor's window
