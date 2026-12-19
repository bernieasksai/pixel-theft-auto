// ---------- missions ----------
function randSidewalk(cx,cy,r0,r1){for(let i=0;i<60;i++){const a=R()*TAU,d=rr(r0,r1),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d,tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<2||ty<2||tx>=N-2||ty>=N-2)continue;if(map[ty*N+tx]!==SIDE)continue;
  const sx=(tx+.5)*T,sy=(ty+.5)*T,distance=Math.hypot(sx-cx,sy-cy);
  if(distance>=r0&&distance<=r1)return{x:sx,y:sy};}
  return findCitySidewalk(cx,cy,r0,r1);}
const HIT_NAMES=['FAT TONY','SLICK RICK','JOHNNY TWO-TIMES','THE ACCOUNTANT','MAD MAXINE','LEFTY LOU'];
function genOffer(type){const C=CONTACTS.find(c=>c.type===type);
  if(type==='delivery')return{type,contact:C.name,title:'Hot Bread',desc:'Pick up a package and get it across town before the timer runs out.',reward:ri(30,60)*10,xp:80};
  if(type==='steal'){const ct=pick(['sport','van','sedan','sport']),col=pick([['RED','#c02020'],['BLUE','#2050c0'],['GREEN','#20a040'],['BLACK','#181818'],['WHITE','#e8e8e8']]);
    return{type,contact:C.name,title:'Boost a '+col[0].toLowerCase()+' '+CAR_TYPES[ct].name.toLowerCase(),desc:'A client wants a '+col[0].toLowerCase()+' '+CAR_TYPES[ct].name.toLowerCase()+'. Steal the marked one and drive it into a chop shop bay. Pay drops if it is damaged.',car:ct,col:col[1],reward:ri(50,90)*10,xp:110};}
  if(type==='hit'){const nm=pick(HIT_NAMES);return{type,contact:C.name,title:'Take out '+nm,desc:nm+' is on the street with two armed bodyguards. Make it permanent.',name:nm,reward:ri(80,130)*10,xp:150};}
  return{type,contact:C.name,title:'Heat Wave',desc:'You start with 3 stars. Shake the cops within 90 seconds.',reward:ri(45,70)*10,xp:120};}
function refreshOffers(){offers=CONTACTS.map(c=>genOffer(c.type));}
function startMission(o){if(mission){msg('FINISH YOUR CURRENT JOB FIRST','#f88');return;}phone.open=false;const m=Object.assign({},o,{stage:0,t:0,timer:0,target:null,obj:''});
  const origin=cityPosition(player);
  if(o.type==='delivery'){m.a=randSidewalk(origin.x,origin.y,350,800);m.target=m.a;m.obj='Pick up the package';}
  else if(o.type==='steal'){let slot=null;const sl=lotSlots.filter(s=>{const d=Math.hypot(s.x-origin.x,s.y-origin.y);return d>500&&d<1500;});
    const spec=CAR_TYPES[o.car],first=Math.floor(R()*sl.length);
    for(let i=0;i<sl.length;i++){
      const s=sl[(first+i)%sl.length];
      if(streetSpawnClear(s.x,s.y,s.a,spec)){slot=s;break;}
    }
    for(let i=0;!slot&&i<10;i++){
      const q=randSidewalk(origin.x,origin.y,600,1200);
      if(streetSpawnClear(q.x,q.y,0,spec))slot={x:q.x,y:q.y,a:0};
    }
    if(!slot){msg('NO FREE PARKING FOR THIS JOB - TRY AGAIN','#fc8');return;}
    const c=makeCar(o.car,slot.x,slot.y,slot.a);c.color=o.col;c.roof=shade(o.col,1.15);c.dark=shade(o.col,.7);c.missionCar=true;cars.push(c);m.car=c;m.obj='Steal the marked car';m.target=c;}
  else if(o.type==='hit'){const q=randSidewalk(origin.x,origin.y,700,1300);const t=makePed(q.x,q.y,false);Object.assign(t,{kind:'target',shirt:'#f0f0f0',pants:'#e0e0e0',hair:'#222',gun:true,hp:90,keep:true,cash:400,brave:true});
    peds.push(t);m.ped=t;m.thugs=[];for(let i=0;i<2;i++){const th=makePed(q.x+rr(-18,18),q.y+rr(-18,18),false);Object.assign(th,{kind:'thug',shirt:'#1a1a1a',pants:'#101010',hair:'#000',gun:true,hp:60,keep:true,cash:ri(30,80)});peds.push(th);m.thugs.push(th);}
    m.target=t;m.obj='Kill '+o.name;}
  else{heat=Math.max(heat,STAR[3]+40);lastSeen=0;m.timer=90;m.obj='Lose the cops!';}
  mission=m;msg('JOB: '+o.title.toUpperCase(),'#ffd23a',2.5);sfx('phone');}
function cleanupMission(){const m=mission;if(!m)return;if(m.car){m.car.missionCar=false;}if(m.ped){m.ped.keep=false;}if(m.thugs)for(const t of m.thugs)t.keep=false;
  const i=CONTACTS.findIndex(c=>c.type===m.type);if(i>=0)offers[i]=genOffer(m.type);mission=null;try{refreshMenu();}catch(e){}}   // whatever ended the job: a live hand-in menu is rebuilt without its job row
function completeMission(bonus){const m=mission;const v=Math.round(m.reward*(bonus||1));addMoney(v);gainXP(m.xp);career.missions++;msg('JOB COMPLETE!  +$'+v,'#7f7',3.5);sfx('level');cleanupMission();saveT=1;}
function failMission(why){msg('JOB FAILED: '+why,'#f55',3.5);cleanupMission();}
function deliverOk(m,c){return !!(m&&m===mission&&m.type==='steal'&&c&&m.car===c&&carUsable(c)&&player.inCar===c);}
function deliverMissionCar(o){const c=player.inCar,m=mission;if(!deliverOk(m,c)){msg("VINNIE'S ORDER IS OFF",'#f88',2);return;}const b=.5+.5*c.hp/c.maxHp;
  startFade("VINNIE'S BOYS TAKE THE CAR...",()=>{if(!deliverOk(m,c)){msg("VINNIE'S ORDER IS OFF",'#f88',2);return;}exitCarAt(o);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);completeMission(b);},1);}   // re-checked: the job can fail (car wrecked) between menu and fade
function updateMission(dt){const m=mission;if(!m||state!=='play')return;const p=player,tg=p.inCar||p,dd=q=>Math.hypot(tg.x-q.x,tg.y-q.y);m.t+=dt;
  if(m.type==='delivery'){if(m.stage===0){if(dd(m.a)<30){m.stage=1;m.b=randSidewalk(m.a.x,m.a.y,900,1700);m.timer=Math.round(Math.hypot(m.b.x-m.a.x,m.b.y-m.a.y)/115+25);m.target=m.b;m.obj='Deliver the package!';msg('GOT THE PACKAGE - GO!','#ffd23a');sfx('pick');}}
    else{m.timer-=dt;if(m.timer<=0)return failMission('TOO SLOW');if(dd(m.b)<30)completeMission();}}
  else if(m.type==='steal'){const c=m.car;if(!c||c.wreck||!cars.includes(c))return failMission('THE CAR WAS WRECKED');
    if(p.inCar===c){const o=nearestPOI('chop',c.x,c.y);m.stage=1;m.target=o.spot;m.obj='Drive it into '+o.name+' (E in the bay)';}else{m.stage=0;m.target=c;m.obj='Steal the marked car';}}
  else if(m.type==='hit'){const t=m.ped;if(m.killed||t.dead){addHeat(80);return completeMission();}
    if(dd(t)<230||t.hp<90){for(const q of[t,...m.thugs])if(!q.dead)q.hostile=true;}}
  else if(m.type==='escape'){m.timer-=dt;if(stars===0&&m.t>1)return completeMission();if(m.timer<=0)failMission('THE COPS STILL HAVE YOU');}}
function gpsTarget(){if(mission&&mission.target)return{x:mission.target.x,y:mission.target.y,label:mission.obj,mission:true};
  if(gps){let t=null;if(gps.type==='atm')t=nearestATM(focus.x,focus.y);else if(gps.type==='redlight')t={x:redZone.cx,y:redZone.cy};else{const o=nearestPOI(gps.type,focus.x,focus.y);t=o&&o.spot;}
    if(t)return{x:t.x,y:t.y,label:gps.label};}return null;}
