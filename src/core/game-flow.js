// ---------- death / respawn / flow ----------
function wasted(){if(state!=='play')return;state='dead';deadT=3.5;deadMsg='WASTED';
  if(player.inCar){player.inCar.driver=null;player.inCar=null;}
  if(player.active&&!interior){const c=makePed(player.x,player.y,false);Object.assign(c,{skin:player.skin,shirt:player.shirt,pants:player.pants,hair:player.hair,a:player.a,cash:0,outfit:JSON.parse(JSON.stringify(player.outfit))});peds.push(c);killPed(c,false);}
  const lost=player.money;player.money=0;if(player.inv.length){msg('YOU DROPPED YOUR STOLEN GOODS','#f88',4);player.inv=[];}player.pick=null;if(lost>0)msg('YOU LOST $'+lost+' FROM YOUR WALLET','#f66',4);career.deaths++;
  player.active=false;menu=null;phone.open=false;if(mission)failMission('YOU DIED');sfx('hurt');}
function busted(){if(state!=='play')return;state='dead';deadT=3.5;deadMsg='BUSTED';if(player.inCar){player.inCar.driver=null;player.inCar=null;}
  player.ammo=[Infinity,player.ammo[1],player.ammo[2],0,0,0,0];player.owned=[];player.wp=0;const fine=Math.floor(player.money*.1);player.money-=fine;const inv0=player.inv.length;msg('BUSTED: WEAPONS'+(inv0?' + STOLEN GOODS':'')+' CONFISCATED'+(fine>0?'  FINE -$'+fine:''),'#f88',3.5);
  career.busts++;if(inv0)player.inv=[];player.pick=null;player.active=false;menu=null;phone.open=false;if(mission)failMission('BUSTED');}
// respawn point: outside the door of the hospital nearest to where the player died / was busted (all deaths, drowning included).
// The spot must be dry land you can stand on (not water, sea or a building); otherwise the nearest such tile around the hospital, then the old nearby-sidewalk pick.
function respawnSafeTile(x,y){const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<1||ty<1||tx>=N-1||ty>=N-1)return false;const t=map[ty*N+tx];
  if(t===BLD||t===WATER||(typeof SEA!=='undefined'&&t===SEA))return false;return typeof walkable==='function'?walkable(t):true;}
function respawnLandNear(x,y){const tx0=Math.floor(x/T),ty0=Math.floor(y/T);if(respawnSafeTile(x,y))return{x,y};
  for(let r=1;r<40;r++)for(let k=-r;k<=r;k++)for(const [tx,ty] of [[tx0+k,ty0-r],[tx0+k,ty0+r],[tx0-r,ty0+k],[tx0+r,ty0+k]]){const cx=(tx+.5)*T,cy=(ty+.5)*T;if(respawnSafeTile(cx,cy))return{x:cx,y:cy};}
  return null;}
function hospitalRespawnPoint(x,y){let best=null,bd=Infinity;
  for(const o of (typeof pois!=='undefined'?pois:[])){if(!o||o.type!=='hosp'||!o.spot)continue;const d=Math.hypot(o.spot.x-x,o.spot.y-y);if(d<bd){bd=d;best=o;}}
  if(best){const q=respawnLandNear(best.spot.x,best.spot.y);if(q)return q;}
  const s=ringTile(150,500,t=>t===SIDE);if(s&&respawnSafeTile(s.x,s.y))return s;return respawnLandNear(x,y)||{x,y};}
function resetCombatAfterRespawn(){
  Object.assign(V9,freshWeaponState());
  // A patrol may have no explicit target yet. Keep those units engaged
  // if a different player is still wanted, along with their foot patrol.
  const otherWanted=players.some(q=>q!==player&&plAlive(q)&&plWanted(q));
  for(const c of cars){
    if(c.ai?.mode!=='chase')continue;
    const target=c.ai.tgtEid;
    if(players.length>1&&(target?target!==player.eid:otherWanted))continue;
    c.ai.mode='idle';c.ai.tgtEid=0;
  }
  if(!otherWanted)for(const p of peds)if(p.cop)p.state='wander';
}
function respawn(){interior=null;const s=hospitalRespawnPoint(player.x,player.y);
  Object.assign(player,{x:s.x,y:s.y,hp:hpMax(),inCar:null,active:true,hurtT:0,stam:stamMax()});heat=0;stars=0;lastSeen=99;buffs={regen:0,dmg:0,stam:0};
  resetCombatAfterRespawn();
  state='play';msg(deadMsg==='WASTED'?'BACK FROM THE HOSPITAL':'RELEASED ON BAIL','#fff',3);}
function startGame(fresh){titleScreen.clear();initAudio();cars=[];peds=[];bullets=[];parts=[];pickups=[];explosions=[];skids=[];bloods=[];scorches=[];msgs=[];
  heat=0;stars=0;lastSeen=99;policeT=0;district=-1;interior=null;menu=null;fade=null;mission=null;gps=null;phone={open:false,app:'home',sel:0};buffs={regen:0,dmg:0,stam:0};
  bank=0;xp=0;skillPts=0;banklog=[];for(const k in stats)stats[k]=0;for(const k in career)career[k]=0;for(const s of hookSpots){s.ped=null;s.cool=0;s.first=true;}for(const o of pois)o.empty=0;
  const tx=5*P-1,ty=4*P+6;Object.assign(player,{x:(tx+.5)*T,y:(ty+.5)*T,a:-PI/2,inCar:null,wp:3,ammo:[Infinity,0,0,48,0,0,0],owned:[false,false,false,true],money:150,armor:0,active:true,shootT:0,hurtT:0,swingT:0,
    shirt:'#e2c22a',pants:'#3a2a1a',hat:null});
  initV3();const loaded=!fresh&&loadGame(SV.text);
  player.hp=hpMax();player.stam=stamMax();
  focus.x=player.x;focus.y=player.y;cam.x=player.x;cam.y=player.y;S=baseS();state='play';saveT=30;
  const c=makeCar('sport',(5*P+1.5)*T,(ty+.5)*T,-PI/2);c.color='#d02020';c.roof=shade('#d02020',1.15);c.dark=shade('#d02020',.7);cars.push(c);
  pickups.push({type:'smg',x:player.x,y:player.y+64,t:0,life:1e9,val:0});
  for(let i=0;i<PEDS;i++)spawnPed(60,700);for(let i=0;i<TRAFFIC;i++)spawnTraffic(120,900,R()<.12);for(let i=0;i<PARKED;i++)spawnParked(100,1000);for(let i=0;i<6;i++)spawnPickup(150,900);
  refreshOffers();msg(loaded?'WELCOME BACK. '+(TOUCHUI?'TAP \u260e FOR YOUR PHONE':'PRESS '+KL('phone')+' FOR YOUR PHONE'):'WELCOME TO THE CITY. '+(TOUCHUI?'TAP \u260e FOR YOUR PHONE':'PRESS '+KL('phone')+' FOR YOUR PHONE'),'#ffd23a',4);}
startGame=hookify('startGame',startGame);
// isSimPaused is defined once in v9ps (SP freezes the sim; MP can set freezeSim=false).
function onPress(code){initAudio();if(AC&&AC.state==='suspended')AC.resume();
  if(state==='title'){if(code==='Enter'||code==='Space')startGame(false);else if(code==='KeyN')startGame(true);return;}
  if(fade)return;
  if(code==='KeyP'||(code==='Escape'&&!menu&&!phone.open)){if(state==='play')state='pause';else if(state==='pause')state='play';return;}
  if(state==='pause')return;
  if(code==='KeyM'){muted=!muted;msg(muted?'SOUND OFF':'SOUND ON','#fff',1);return;}
  if(menu){menuKey(code);return;}
  if(phone.open){phoneKey(code);return;}
  if(state!=='play')return;
  if(code==='KeyC'){openPhone('home');return;}
  if(code==='KeyI'){if(typeof openInv8==='function')openInv8();return;}
  if(code==='KeyE'||code==='Enter'||code==='KeyF'||code==='KeyR'){
    // Multiple bindings can arrive between ticks. Consume this prompt before
    // dispatch, including the fallback exit action after entering a vehicle.
    const k=code==='KeyR'?'R':'E',pr=prompts[k];
    if(prompts.used)return;
    if(pr&&pr.act){
      prompts.used=true;
      prompts.E=prompts.R=null;
      pr.act();
    }else if(k==='E'&&player.inCar&&!interior)exitCar();
    return;
  }
  if(code==='KeyQ'||code==='Tab')cycleWeapon();
  {const i=WKEY_IDX[code];if(i!=null&&i<WEAPONS.length&&own8(i))player.wp=i;}}
onPress=hookify('onPress',onPress);
function update(dt){if(phone.open&&state==='play'&&!fade){phone.pausedT=(phone.pausedT||0)+dt;return;}gtime+=dt;
  if(fade){fade.t+=dt;if(!fade.done&&fade.t>=.35){fade.done=true;const f=fade.mid;if(f)f();}if(fade&&fade.t>=.7+fade.hold)fade=null;return;}
  if(isSimPaused())return;
  if(menu)return;
  if(interior){
    if(state==='play'){
      updateInterior(dt);
      updateV3(dt);
      const ns=calcStars();
      if(ns>stars)msg('WANTED LEVEL '+ns,'#f66',1.6);
      stars=Math.max(stars,ns);
    }else if(state==='dead'){
      deadT-=dt;
      if(deadT<=0){
        const r=interior;
        interior=null;
        player.x=r.ret.x;
        player.y=r.ret.y;
        respawn();
      }
    }
  }else{
    if(state==='play')updatePlayer(dt);
    if(state==='dead'){deadT-=dt;if(deadT<=0)respawn();}
    const tg=player.inCar||player;focus.x=tg.x;focus.y=tg.y;
    updateWorld(dt);updateCams(dt);updateV3(dt);updateWanted(dt);updateMission(dt);updateCamera(dt);
  }
  // Indoor purchases and bank deposits use the same timer as street actions.
  svTick(dt);
}
update=hookify('update',update);
