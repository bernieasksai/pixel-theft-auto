// ---------------------------------------------------------------- test bot (&bot=1): the local player drives itself
const BOT={on:false,t:0,dir:0,lx:0,ly:0,stuck:0,fireT:3,fireH:0,eT:6,steer:0,steerT:0,rev:0};
function botStep(dt){const p=player;if(state!=='play'||!p||(!localPlayer&&NET.role!=='client')||NET.uiOpen||phone.open||menu)return;
  const b=p.inCar||p,mv=Math.hypot(b.x-BOT.lx,b.y-BOT.ly);BOT.lx=b.x;BOT.ly=b.y;BOT.stuck=mv<.15?BOT.stuck+dt:0;BOT.t-=dt;BOT.fireT-=dt;BOT.eT-=dt;BOT.steerT-=dt;
  for(const k of['KeyW','KeyA','KeyS','KeyD','Space'])keys[k]=false;
  if(p.inCar){if(BOT.rev>0){BOT.rev-=dt;keys.KeyS=true;keys[BOT.steer>0?'KeyA':'KeyD']=true;}else{keys.KeyW=true;if(BOT.steerT<0){BOT.steer=Math.floor(Math.random()*3)-1;BOT.steerT=.6+Math.random()*1.6;}if(BOT.steer<0)keys.KeyA=true;if(BOT.steer>0)keys.KeyD=true;if(BOT.stuck>.8){BOT.rev=1.1;BOT.stuck=0;}}
    if(BOT.eT<0){BOT.eT=6+Math.random()*8;onPress('KeyE');}return;}
  if(BOT.t<0||BOT.stuck>.6){BOT.dir=Math.floor(Math.random()*8);BOT.t=1.2+Math.random()*2.8;BOT.stuck=0;}
  const dx=Math.round(Math.cos(BOT.dir*Math.PI/4)),dy=Math.round(Math.sin(BOT.dir*Math.PI/4));if(dx>0)keys.KeyD=true;if(dx<0)keys.KeyA=true;if(dy>0)keys.KeyS=true;if(dy<0)keys.KeyW=true;
  if(BOT.fireT<0){BOT.fireH=.25;BOT.fireT=4+Math.random()*6;}if(BOT.fireH>0){BOT.fireH-=dt;keys.Space=true;}
  if(BOT.eT<0){BOT.eT=5+Math.random()*7;let near=false;for(const c of cars)if(!c.wreck&&Math.hypot(c.x-p.x,c.y-p.y)<45){near=true;break;}if(near)onPress('KeyE');}}
// joiner: the touch GUN button and the hold-to-pick weapon wheel become weapon-cycle inputs for the host (the host owns the weapon state)
if(!cycleWeapon._hook)cycleWeapon=hookify('cycleWeapon',cycleWeapon);
// The host accepts forward presses. Convert a target slot to that same
// sequence, taking already queued presses into account.
function queueWeaponSlot(slot){
  let w=player.wp;
  for(let i=0;i<(MPS.wq||0);i++)w=nextWeaponSlot(w);
  for(let i=0;i<WEAPONS.length;i++){
    if(w===slot){MPS.wq=(MPS.wq||0)+i;return;}
    w=nextWeaponSlot(w);
  }
}
hookWrap('cycleWeapon','v9rtc.cycleWeapon',(o=>function(dir){
  if(NET.role!=='client'||!NETC.on)return o.apply(this,arguments);
  if(dir===-1)queueWeaponSlot(nextWeaponSlot(player.wp,-1));
  else MPS.wq=(MPS.wq||0)+1;
}));
if(!selectWeapPick._hook)selectWeapPick=hookify('selectWeapPick',selectWeapPick);
hookWrap('selectWeapPick','v9rtc.selectWeapPick',(o=>function(it){
  if(NET.role!=='client'||!NETC.on||!it)return o.apply(this,arguments);
  queueWeaponSlot(it.i);sfx('phone');closeWeapPick();
}));
hookWrap('update','v9rtc.update',(o=>function(dt){if(NET.role==='host'&&!((MPS.pruneT=(MPS.pruneT|0)+1)%60))try{netLeftPrune();}catch(e){}if(BOT.on)try{botStep(dt);}catch(e){}if(MPS.wq>0&&NET.role==='client'&&NETC.on&&!((MPS.wqT=(MPS.wqT|0)+1)%5)){MPS.wq--;NETC.wc=(NETC.wc+1)&255;}return o.apply(this,arguments);}));
// ---------------------------------------------------------------- URL hooks: straight into a session
(function(){if(!RTCQ||NET.shell)return;const h=RTCQ.get('host')==='1',j=RTCQ.get('join');if(RTCQ.get('bot')==='1')BOT.on=true;if(!h&&!j)return;
  const go=()=>{if(typeof state==='undefined'){setTimeout(go,100);return;}const tr=RTCQ.get('transport')||'peerjs';
    if(h)mpsHost({room:RTCQ.get('room')||'',mode:RTCQ.get('mode')==='pvp'?'pvp':'coop',ff:RTCQ.has('ff')?RTCQ.get('ff')==='1':undefined,nohost:RTCQ.get('nohost')==='1',transport:tr});
    if(h&&RTCQ.get('seed')&&/^\d+$/.test(RTCQ.get('seed')))try{PTA.rng.seed(+RTCQ.get('seed'));mpsLog('sim seed '+RTCQ.get('seed'));}catch(e){}
    else if(tr==='manual'){MPS.typed='';mpsShow('manual-join',{});}else mpsJoin(j,{transport:tr});};setTimeout(go,300);})();

// host: Delete save + new game (or any fresh start) while guests are in the room. Their actors cannot survive the reset, so the room
// is ended cleanly: every guest gets reject 5 (THE HOST STARTED A NEW GAME + TRY AGAIN) and its seat is freed at once; the host's
// room code stays open, so they can rejoin the new game straight away with fresh actors.
hookWrap('startGame','v9rtc.newGame',(o=>function(){if(NET.role==='host'&&state!=='title'){   // only a restart of a running game (the debug shell starts from the title with guests already linked)
  let n=0;for(const P of [...NETH.peers.values()]){if(!P.rej){netHostReject(P,5);n++;}}NETH.left.clear();for(let i=players.length-1;i>=0;i--){const q=players[i];if(q&&q.mpPeer){players.splice(i,1);try{eidDrop(q);}catch(e){}}}if(n)MPS.newGameKicks=(MPS.newGameKicks|0)+n;}return o.apply(this,arguments);}));
