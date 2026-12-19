// Remove credit for the life that just ended. A burning car or an alarm
// belonging to a different actor must survive another player's respawn.
const RS8={life:1,stats:{clears:0,cars:0,calls:0,pq:0,alarms:0,bullets:0,despawn:0,peds:0},log:[]};
function rsOwns(effect){
  if(effect.byUid)return effect.byUid===player.mpUid;
  const eid=effect.byEid||effect.oe;
  // A round or car from solo play may predate opening the room.
  return eid?eid===player.eid:!!player.local;
}
function rsClearEffects(){
  CR9post.length=0;CR9pend=null;
  const S=RS8.stats;
  for(const c of cars){
    if(c.byPlayer&&rsOwns(c)){
      c.byPlayer=false;
      c.byUid=c.byEid=0;
      S.cars++;
    }
    if(c.alarmOn&&c.alarmOn.cause==='player'&&rsOwns(c.alarmOn)){
      c.alarmOn.cause='npc';
      S.alarms++;
    }
  }
  const n=bullets.length;
  bullets=bullets.filter(b=>b.owner!=='player'||!rsOwns(b));
  S.bullets+=n-bullets.length;
  for(let i=V9C.ham.length-1;i>=0;i--){
    if(rsOwns(V9C.ham[i]))landHam9(V9C.ham.splice(i,1)[0]);
  }
  for(const job of EV.jobs)if(job.playerHeat&&rsOwns(job)){
    job.playerHeat=0;
    S.jobs=(S.jobs|0)+1;
  }
}
function rsClear(why){RS8.stats.clears++;const S=RS8.stats;
  rsClearEffects();
  // witnesses on the phone, deferred 911 calls, the dispatcher, the last-crime marker
  try{if(typeof ST!=='undefined'){S.calls+=ST.calls.length;ST.calls=[];ST.task=null;ST.noise=0;ST.pop=null;}}catch(e){}
  try{if(typeof AL!=='undefined'){S.pq+=AL.pq.length;AL.pq=[];AL.gate=null;AL.defer=false;}}catch(e){}
  try{if(typeof W9!=='undefined'){W9.st.phase='none';W9.st.unit=null;W9.st.t=0;}}catch(e){}
  if(players.length<=1){
    EV.lastCrime=null;
    EV.supHeat=0;
    for(const p of peds){
      if(p.calling>0&&!p.dead){p.calling=0;if(p.state==='call')p.state='flee';S.peds++;}
      if(p.hostile&&p.cop)p.hostile=false;
    }
  }
  RS8.log.push([why,gtime]);if(RS8.log.length>20)RS8.log.shift();}
hookWrap('wasted','v6y.wasted',(o=>function(){const was=state;const r=o.apply(this,arguments);if(was==='play'&&state!=='play'){RS8.life++;rsClear('wasted');}return r;}));
hookWrap('busted','v6y.busted',(o=>function(){const was=state;const r=o.apply(this,arguments);if(was==='play'&&state!=='play'){RS8.life++;rsClear('busted');}return r;}));
hookWrap('respawn','v6y.respawn',(o=>function(){const r=o.apply(this,arguments);if(state!=='play')return r;rsClear('respawn');heat=0;stars=0;
  // In co-op a unit off P1's screen can still be in P2's chase.
  if(players.length>1)return r;
  // burning or wrecked police units left over from the chase: clear the ones the player can't see; the rest just can't credit anyone
  const tg=player,hw=(LW/2)/S+120,hh=(LH/2)/S+120;
  cars=cars.filter(c=>{if(c===player.inCar)return true;const cop=c.type==='police'||c.deployed;const hurt=c.fire>0||c.wreck||(c.hp!=null&&c.hp<20);
    if(!cop||!hurt)return true;if(Math.abs(c.x-tg.x)<hw&&Math.abs(c.y-tg.y)<hh)return true;RS8.stats.despawn++;return false;});
  return r;}));
__game.rs=RS8;
