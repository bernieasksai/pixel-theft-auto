// ======================================================================
//  v9bu (p0k): cops busting an NPC finish the job.  The existing v4e flow
//  cuffs the mugger and the officer walks him back (escort follows on foot).
//  Now, at the cruiser: rear door opens, the perp goes in the back (ped
//  removed, kept on the car as c.perp), the cruiser drives off with no siren
//  and despawns once no player can see it.
//  Edge cases: officer shot / released before the car -> the perp is uncuffed
//  and runs (v4e) ; player takes the cruiser -> the perp pops out and runs;
//  cruiser wrecked or burning -> the perp gets out (or dies in the blast).
// ======================================================================
const BU9={despawnAfter:2.5,stats:{loaded:0,despawned:0,popped:0}};
crewUpdate=hookify('crewUpdate',crewUpdate);
hookWrap('crewUpdate','v9bu.crewUpdate',(o=>function(p,dt){const esc=p.escort,car=p.unit,had=esc&&peds.includes(esc)&&!esc.dead;const r=o.apply(this,arguments);
  if(had&&!peds.includes(esc)&&!peds.includes(p)&&car&&cars.includes(car)&&!car.wreck&&car.driver==='cop'){
    car.perp={ped:esc,t:gtime};car.bust9={t:0};car.doorT=1.1;car.doorSide=-1;car.siren=false;BU9.stats.loaded++;esc.cuffed=true;
    try{notify('SUSPECT IN CUSTODY','cops',0);}catch(e){}}
  return r;}));
function bu9Pop(c,why){const q=c.perp&&c.perp.ped;c.perp=null;if(!q)return null;const nx=Math.sin(c.a),ny=-Math.cos(c.a),sd=why==='stolen'?-1:1;
  q.x=c.x+nx*sd*(c.W/2+7);q.y=c.y+ny*sd*(c.W/2+7);q.cuffed=false;q.kind='ped';q.mug=null;q.down=0;q.ko=false;q.dead=false;q.hp=Math.max(q.hp||0,20);
  q.state='flee';q.fx=c.x;q.fy=c.y;q.t=6;if(!peds.includes(q))peds.push(q);BU9.stats.popped++;
  if(why==='boom'&&c.wreck)killPed(q,false);return q;}
hookWrap('tryEnter','v9bu.tryEnter',(o=>function(){const r=o.apply(this,arguments);const c=player.inCar;
  if(c&&c.perp){bu9Pop(c,'stolen');c.bust9=null;msg('THE PERP BAILED OUT OF THE BACK!','#ffb060',2.2);}return r;}));
hookWrap('updateWorld','v9bu.updateWorld',(o=>function(dt){o(dt);
  for(let i=cars.length-1;i>=0;i--){const c=cars[i];if(!c.bust9&&!c.perp)continue;
    if(c.perp&&(c.wreck||c.fire>0||c.driver!=='cop')){bu9Pop(c,c.wreck?'boom':'fire');c.bust9=null;continue;}
    if(c.bust9){c.bust9.t+=dt;c.siren=false;if(c.bust9.t>BU9.despawnAfter&&c!==player.inCar&&outOfSightAll(c.x,c.y,70)){cars.splice(i,1);BU9.stats.despawned++;}}}}));
// readable cue over a cuffed perp being walked to the car (and over a downed car victim)
hookWrap('drawPed','v9bu.drawPed',(o=>function(p,G){o(p,G);G=G||g;let t=null,c='#9cf';if(p.cuffed&&!p.dead)t='CUFFED';else if(p.carHit==='ko'&&p.down>0&&!p.dead){t='K.O.';c='#ffd040';}
  if(!t)return;G.save();G.font='bold 9px '+FONT;G.textAlign='center';G.lineWidth=3;G.strokeStyle='rgba(0,0,0,.85)';G.strokeText(t,p.x,p.y-13);G.fillStyle=c;G.fillText(t,p.x,p.y-13);G.restore();}));
