// ---------- combat ----------
function fire(x,y,a,wi,owner,ignore,dm,sm){const w=WEAPONS[wi];dm=dm||1;if(sm===undefined)sm=1;
  for(let k=0;k<w.pellets;k++){const aa=a+(R()-.5)*w.spread*2*sm,sp=w.spd*rr(.9,1.05);bullets.push({x,y,vx:Math.cos(aa)*sp,vy:Math.sin(aa)*sp,life:.7,dmg:w.dmg*dm,owner,ignore,lvl:(player.inCar||player).lvl|0});}
  addP(x+Math.cos(a)*3,y+Math.sin(a)*3,0,0,.05,5,'#fff6a0',true);sfx(w.snd,x,y);
  let witness=false;for(const p of peds){if(p.dead)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<260){witness=true;if(!p.cop&&!p.hostile&&p.kind!=='thug'&&p.kind!=='target'){p.state='flee';p.fx=x;p.fy=y;p.t=rr(3,6);}}}
  if(owner==='player')sevGun(witness,x,y);}
function autoWeapon(){const p=player;for(const i of[6,4,5,3,11,9,7,8,10,2,1,0])if(i<p.ammo.length&&i<WEAPONS.length&&p.ammo[i]>0){p.wp=i;return;}p.wp=0;}
function shootPlayer(x,y,a,car){const p=player,w=WEAPONS[p.wp];
  if(w.melee){if(!car)meleeAttack();p.shootT=w.rate;return;}
  if(p.ammo[p.wp]<=0){msg('OUT OF AMMO','#fa0');p.shootT=Math.max(p.shootT,.28);return;}
  fire(x,y,a,p.wp,'player',car,dmgMul(),1-.13*stats.aim);p.shootT=w.rate;p.ammo[p.wp]--;if(p.ammo[p.wp]<=0)msg('OUT OF AMMO','#fa0');}
// (cycleWeapon lives in a later module; the old copy here was never used)
function copWitness(x,y){for(const q of peds)if(q.cop&&!q.dead&&Math.hypot(q.x-x,q.y-y)<320&&los(q.x,q.y,x,y))return true;
  for(const c of cars)if(c.type==='police'&&c.driver==='cop'&&Math.hypot(c.x-x,c.y-y)<320)return true;return false;}
function meleeAttack(){const p=player,w=WEAPONS[p.wp];p.swingT=.18;sfx('swing',p.x,p.y);
  const dm=w.dmg*(1+.2*stats.melee)*dmgMul();let best=null,bd=1e9;
  for(const q of peds){if(q.dead)continue;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>w.range+5)continue;if(Math.abs(angDiff(Math.atan2(dy,dx),p.a))>1.1)continue;if(d<bd){bd=d;best=q;}}
  if(!best)return;const q=best,d=bd||1;q.x+=(q.x-p.x)/d*6;q.y+=(q.y-p.y)/d*6;resolveCircleTiles(q,4);q.hp-=dm;sfx('punch',q.x,q.y);
  for(let i=0;i<(w.name==='FISTS'?2:5);i++)addP(q.x,q.y,rr(-40,40),rr(-40,40),.25,2,w.name==='FISTS'?'#ffe0a0':'#a01010');
  if(q.hp<=0){if(w.ko&&!q.cop){q.hp=1;q.down=9;q.ko=true;msg('K.O.!','#ffd040',1);gainXP(2);}else killPed(q,true);}
  else if(R()<w.kd){q.down=1.4;}
  r7PlayerHit(q,dm);
  sevMelee(q);if(!q.cop){
    if(!q.dead&&q.down<=0&&!q.hostile){if(q.brave||q.kind==='thug'||q.kind==='target'){q.hostile=true;q.hostT=10;}else{q.state='flee';q.fx=p.x;q.fy=p.y;q.t=5;}}}
  shakeA=Math.max(shakeA,1.5);}
function mugPed(q){const p=player;if(q.dead||q.mugged)return;const armed=p.wp>=1;q.mugged=true;
  const ok=q.down>0||R()<(p.wp>=3?.92:armed?.78:.5);
  if(ok){const c=q.cash||ri(5,25);q.cash=0;addMoney(c);msg(q.down>0?'TOOK THE WALLET +$'+c:'"TAKE IT, JUST DON\'T HURT ME!"  +$'+c,'#7f7',1.8);career.mugs++;gainXP(6);sfx('cash');
    if(q.down<=0){q.state='flee';q.fx=p.x;q.fy=p.y;q.t=6;}
    }
  else if(q.brave){q.hostile=true;q.hostT=10;msg('HE FIGHTS BACK!','#fa0',1.5);}
  else{q.state='flee';q.fx=p.x;q.fy=p.y;q.t=6;msg('THEY RAN OFF','#fa0',1.2);}}
// Interior coordinates overlap outdoor streets. Cars, bullets and lane
// checks must all agree about which actors are present on a given deck.
function onFootAtLevel(q,level){
  return !!q&&q.active&&!q.dead&&!q.inCar&&(q.lvl|0)===(level|0)&&
    !plInsideOf(q)&&(q.mpG?q.mpG.state:state)==='play';
}
// The shot has already passed lifetime, wall, vehicle and NPC checks. For
// a player shot the owner is the current actor, regardless of the host.
function bulletHitsPlayer(bl,ox,oy){
  const fromPlayer=bl.owner==='player';
  if(fromPlayer&&(!MP.on||!MP.ff))return false;
  for(const q of players){
    if((fromPlayer&&q===player)||!onFootAtLevel(q,bl.lvl))continue;
    if(!segCircle(ox,oy,bl.x,bl.y,q.x,q.y,5))continue;
    mpAsActor(q,()=>{
      hurtPlayer(bl.dmg);
      sfx('hurt');
      for(let k=0;k<3;k++)addP(player.x,player.y,rr(-30,30),rr(-30,30),.3,2,'#b01010');
    });
    return true;
  }
  return false;
}
function bulletHitCar(c,bl){damageCar(c,bl.dmg*.45*(1-.12*(c.up?c.up.arm:0)),bl.owner==='player');
  if(c.up&&!c.up.bpt&&!c.flat&&!c.wreck&&R()<.06){c.flat=true;if(c===player.inCar)msg('TIRE BLOWN!','#fa0',1.5);}}
const ramMul=(s,o)=>(s.up&&s.up.ram?.3:1)*(o.up&&o.up.ram?2.5:1);
function killPed(p,byPlayer){if(p.dead)return;p.dead=true;p.deadT=0;p.hp=0;p.state='dead';p.down=0;p.ko=false;p.hostile=false;
  {const b={x:p.x+rr(-2,2),y:p.y+rr(-2,2),r:rr(6,10),a:R()*PI};if(typeof V9==='undefined'||V9.gore){bloods.push(b);if(bloods.length>70)bloods.shift();}}
  for(let i=0;i<8;i++)addP(p.x,p.y,rr(-60,60),rr(-60,60),rr(.2,.5),2,'#a01010');sfx('splat',p.x,p.y);
  if(byPlayer){sevKill(p);addMoney(p.cop?50:10);career.kills++;if(p.cop){career.cops++;gainXP(10);}else gainXP(2);}
  const cash=p.cop?50:(p.cash||0);if(cash>0&&R()<(p.cop?1:.8))pickups.push({type:'cash',x:p.x+rr(-6,6),y:p.y+rr(-6,6),t:0,life:25,val:cash});p.cash=0;
  if(p.cop&&R()<.45)pickups.push({type:'pistol',x:p.x+8,y:p.y,t:0,life:25,val:0});
  if(mission&&mission.type==='hit'&&p===mission.ped)mission.killed=true;
  for(const o of peds)if(!o.dead&&!o.cop&&!o.hostile&&Math.hypot(o.x-p.x,o.y-p.y)<180){o.state='flee';o.fx=p.x;o.fy=p.y;o.t=rr(3,6);}}
