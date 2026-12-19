// ======================================================================
//  v5f: FISHING - spots on docks / piers / marina / port / beach, or from a
//  stopped boat. Cast (power meter) -> wait for a bite ('!', reaction window)
//  -> reel (keep the marker in the moving zone, line snaps at max tension).
//  Catch goes to the bag (cooler), sell at seafood restaurants / the bait shop,
//  or cook + eat it. Fishing log in the phone, persisted in career.fish.
// ======================================================================
const FISH6=[
  {id:'snapper',name:'Red Snapper',col:'#e8504a',b:'#ffb8a8',lb:[1,9],pp:9,d:.22,wt:[20,25,25,25,25,14],tier:0},
  {id:'snook',name:'Snook',col:'#c8c4a0',b:'#f2f0e2',lb:[2,24],pp:8,d:.42,wt:[18,15,20,20,12,2],tier:0,stripe:1},
  {id:'barracuda',name:'Barracuda',col:'#8aa0b0',b:'#e4ecf2',lb:[3,32],pp:5,d:.52,wt:[8,10,8,10,14,14],tier:0,slim:1},
  {id:'bonefish',name:'Bonefish',col:'#b8c8d8',b:'#f6faff',lb:[2,12],pp:14,d:.56,wt:[22,4,6,12,8,1],tier:1},
  {id:'grouper',name:'Grouper',col:'#8a6a40',b:'#caa878',lb:[5,60],pp:6,d:.5,wt:[2,14,6,6,14,18],tier:1,spots:1},
  {id:'mahi',name:'Mahi-Mahi',col:'#28b868',b:'#f4e040',lb:[6,45],pp:9,d:.6,wt:[1,3,1,2,10,22],tier:1,pel:1},
  {id:'tarpon',name:'Tarpon',col:'#b0c4d8',b:'#ffffff',lb:[30,160],pp:3.2,d:.74,wt:[3,6,8,8,7,5],tier:2},
  {id:'sailfish',name:'Sailfish',col:'#2050a0',b:'#a8c8f0',lb:[40,120],pp:10,d:.84,wt:[0,0,0,0,1,4],tier:3,pel:1},
  {id:'shark',name:'Bull Shark',col:'#6a7a88',b:'#d8dce0',lb:[60,420],pp:2.4,d:.88,wt:[1.5,.6,.2,.4,1.5,3.5],tier:3},
  {id:'boot',name:'Old Boot',col:'#5a4030',lb:[1,2.5],flat:1,d:.08,wt:[6,8,10,8,4,1],junk:1,tier:0},
  {id:'tire',name:'Soggy Tire',col:'#242424',lb:[12,18],flat:3,d:.15,wt:[3,7,8,6,3,1],junk:1,tier:0},
  {id:'package',name:'Mystery Package',col:'#d8c090',lb:[8,22],flat:0,d:.4,wt:[.7,1.6,.9,1,1.3,2.2],pkg:1,tier:3},
  // offshore (Deep-Sea License, deep ocean from a boat only) - fought as big-fish fights
  {id:'wahoo',name:'Wahoo',col:'#2a5a9a',b:'#d8e4f0',lb:[20,110],pp:7,d:.64,wt:[0,0,0,0,0,6],tier:2,off:1,slim:1,bars:1,pel:1},
  {id:'tuna',name:'Yellowfin Tuna',col:'#1a3a70',b:'#e8ecf4',lb:[30,250],pp:6,d:.72,wt:[0,0,0,0,0,6],tier:2,off:1,fins:'#f4d020',pel:1},
  {id:'swordfish',name:'Swordfish',col:'#4a4060',b:'#c8c0d8',lb:[80,500],pp:4,d:.82,wt:[0,0,0,0,0,2.5],tier:3,off:1,bill:.5},
  {id:'marlin',name:'Blue Marlin',col:'#1c3c90',b:'#c8d8f0',lb:[150,900],pp:3,d:.88,wt:[0,0,0,0,0,3],tier:3,off:1,bill:.3,sail:1,pel:1},
  {id:'goliath',name:"Ol' Biscayne",col:'#6a5030',b:'#b89868',lb:[520,820],pp:4,bonus:5000,d:.93,wt:[0,0,0,0,0,.35],tier:4,off:1,legend:1,spots:1,fat:1}];
const FISH6_BY={};FISH6.forEach(f=>FISH6_BY[f.id]=f);
const ZI6={shore:0,pier:1,marina:2,bay:3,boat:4,deep:5},ZN6={shore:'beach surf',pier:'port piers',marina:'marina',bay:'bayside',boat:'from a boat',deep:'deep water (boat)'};
const COOL0=12,COOLER6=COOL0,V6={stats:{casts:0,bites:0,caught:0,snap:0,lost:0,miss:0,cancel:0,sold:0,ate:0,lastCancel:'',runs:0,fights:0,trolls:0},hour:null,force:null,lvlUp:null};
let F6=null;const F6K={prev:false,tap:false};
// The player object changes identity while another actor is being stepped.
function ownsCast6(){return F6&&F6.casterEid===player.eid;}
function FL(){let L=career.fish;if(!L||typeof L!=='object'){L=career.fish={n:{},best:{},tot:0,cash:0,ate:0,big:null,bait:{shrimp:0,lure:0},tut:0};}
  L.n=L.n||{};L.best=L.best||{};L.bait=L.bait||{shrimp:0,lure:0};if(!(L.lvl>=1))L.lvl=1;if(!(L.axp>=0))L.axp=0;if(!(L.pp>=0))L.pp=0;if(!L.perks||typeof L.perks!=='object')L.perks={};return L;}
// ---------------------------------------------------------------- angler level + perks
const PERKS6=[
  {id:'steady',name:'Steady Hands',max:3,req:[1,3,6],fx:t=>'Catch zone +'+(t*15)+'%'},
  {id:'braid',name:'Braided Line',max:3,req:[1,3,6],fx:t=>'Line strain -'+(t*20)+'%, harder to snap'},
  {id:'reflex',name:'Quick Reflex',max:3,req:[1,2,5],fx:t=>'Bite window +'+(t*.3).toFixed(1)+' s'},
  {id:'cast',name:'Long Cast',max:3,req:[2,4,7],fx:t=>'Cast range +'+(t*25)+', bigger fish'},
  {id:'luck',name:'Lucky Lure',max:3,req:[2,5,8],fx:t=>'Junk -'+(t*25)+'%, rare fish +'+(t*25)+'%'},
  {id:'monger',name:'Fishmonger',max:3,req:[2,4,7],fx:t=>'Sell prices +'+(t*10)+'%'},
  {id:'cooler',name:'Cooler Upgrade',max:3,req:[1,3,5],fx:t=>(COOL0+4*t)+' cooler slots'},
  {id:'troll',name:'Trolling',max:1,req:[2],gear:[800],gname:'Rod holders',boat:1,fx:()=>'Fish while the boat moves slowly'},
  {id:'finder',name:'Fish Finder',max:1,req:[3],gear:[1500],gname:'Sonar fish finder',boat:1,fx:()=>'Schools on the minimap + in the water'},
  {id:'license',name:'Deep-Sea License',max:1,req:[4],gear:[2500],gname:'Deep-sea license',cost:2,boat:1,fx:()=>'Offshore: marlin, tuna, swordfish, wahoo...'},
  {id:'chair',name:'Fighting Chair',max:1,req:[5],gear:[3000],gname:'Fighting chair',cost:2,boat:1,need:'license',fx:()=>'Big fights: half arm drain, less strain'}];
const PERK6_BY={};PERKS6.forEach(p=>PERK6_BY[p.id]=p);
function PK(id){return FL().perks[id]|0;}
function cool6(){return COOL0+4*PK('cooler');}
function axpNeed(L){return 50+40*(L-1);}
const ROM6=['','I','II','III'];
function perkWhy6(p,via){const L=FL(),t=PK(p.id);if(t>=p.max)return'ALREADY MAXED';if(p.need&&!PK(p.need))return'NEEDS '+PERK6_BY[p.need].name.toUpperCase()+' FIRST';
  if(via==='cash'){if(!p.gear)return'SKILL ONLY - EARN IT WITH PERK POINTS';const lv=Math.max(1,p.req[t]-1);if(L.lvl<lv)return'NEEDS ANGLER LEVEL '+lv;if(player.money<p.gear[t])return'NOT ENOUGH CASH ($'+p.gear[t]+')';return'';}
  if(L.lvl<p.req[t])return'NEEDS ANGLER LEVEL '+p.req[t];const c=p.cost||1;if(L.pp<c)return'NEEDS '+c+' PERK POINT'+(c>1?'S':'');return'';}
function perkBuy6(id,via){const p=PERK6_BY[id];if(!p)return false;const why=perkWhy6(p,via);if(why){msg(why,'#f88',1.6);sfx('hurt');return false;}const L=FL(),t=PK(id);
  if(via==='cash')player.money-=p.gear[t];else L.pp-=(p.cost||1);L.perks[id]=t+1;sfx('level');msg((p.max>1?p.name.toUpperCase()+' '+ROM6[t+1]:p.name.toUpperCase())+' UNLOCKED: '+p.fx(t+1).toUpperCase(),'#7df',2.4);saveT=Math.min(saveT,2);return true;}
function addAXP6(v){const L=FL();v=Math.max(0,Math.round(v));L.axp+=v;let up=false;while(L.lvl<20&&L.axp>=axpNeed(L.lvl)){L.axp-=axpNeed(L.lvl);L.lvl++;L.pp++;up=true;}
  if(up){V6.lvlUp={L:L.lvl,t:0};msg('ANGLER LEVEL '+L.lvl+'!  +1 PERK POINT (PHONE > FISHING > PERKS)','#7df',3.2);sfx('level');buzz(80);}if(L.lvl>=20)L.axp=Math.min(L.axp,axpNeed(20));return v;}
function axpFor6(f,lb,isNew){return f.junk?2:f.pkg?15:Math.round(8+f.tier*12+Math.min(80,lb*.25))+(isNew?20:0)+(f.legend?250:0);}
// ---------------------------------------------------------------- spots + bait shop
const FSPOT6=[];
(function v6Spots(){const add=(tx,ty,a,zone)=>{const x=tx*T,y=ty*T,t=tileW(x,y);if(t!==SIDE&&t!==SAND&&t!==DOCK)return;let ok=false;
    for(let d=14;d<=40;d+=6)if(seaAt5(x+Math.cos(a)*d,y+Math.sin(a)*d))ok=true;if(!ok)return;FSPOT6.push({x,y,a,zone,ph:(tx*7.31+ty*3.17)%TAU});};
  for(const fy of[80,85,90])add(168.7,fy+.5,0,'marina');
  for(const y of[32,40,58,64,104,110,130,138])add(159.6,y+.5,0,'bay');
  add(173.3,60.5,PI,'bay');for(const y of[36,84,112])add(176.4,y+.5,PI,'bay');
  for(const y of[30,44,74,92,118])add(203.6,y+.5,0,'shore');
  for(const px of[30,70,136])add(px+1,178.7,PI/2,'pier');
  for(const x of[12,50,88,150])add(x+.5,170.6,PI/2,'pier');})();
const BAIT6={x0:161*T+1,y0:77*T+1,x1:162*T+8,y1:78*T+12,spot:{x:160.45*T,y:77.95*T},name:'BAIT & TACKLE'};
GPS_DEST.push(['fishspot','Fishing Spot (nearest)'],['bait','Bait & Tackle (marina)']);
nearestPOI=hookify('nearestPOI',nearestPOI);
hookWrap('nearestPOI','v5f.nearestPOI',(o=>function(type,x,y){if(type==='bait')return{type:'bait',name:BAIT6.name,spot:BAIT6.spot};
  if(type==='fishspot'){let b=null,bd=1e18;for(const s of FSPOT6){const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;b=s;}}return b&&{type:'fishspot',spot:{x:b.x,y:b.y}};}
  return o(type,x,y);}));
// ---------------------------------------------------------------- fish schools (Fish Finder shows them; fishing on one bites faster + better)
const SCH6=[],RS6=mulberry32(606);
function v6SchoolSpawn(s){for(let k=0;k<60;k++){const r=RS6();let x,y;if(r<.3){x=(161+RS6()*14)*T;y=(10+RS6()*130)*T;}else if(r<.7){x=(205+RS6()*11)*T;y=(8+RS6()*165)*T;}else{x=(10+RS6()*200)*T;y=(182+RS6()*32)*T;}
    if(openWater5(x,y,1.5*T)){Object.assign(s,{x,y,a:RS6()*TAU,n:3+Math.floor(RS6()*3),ph:RS6()*TAU});return s;}}return s;}
for(let i=0;i<24;i++)SCH6.push(v6SchoolSpawn({}));
function v6Schools(dt){for(const s of SCH6){const nx=s.x+Math.cos(s.a)*14*dt,ny=s.y+Math.sin(s.a)*14*dt;if(openWater5(nx,ny,T)){s.x=nx;s.y=ny;}else s.a+=PI*(.5+RS6());if(RS6()<dt*.1)s.a+=(RS6()-.5)*2;}}
function v6SchoolNear(x,y,r){let b=null,bd=r||110;for(const s of SCH6){const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;b=s;}}return b;}
function v6FinderOn(){const c=player.inCar;return!!(c&&c.boat&&PK('finder')&&!interior);}
// ---------------------------------------------------------------- availability
function v6Hour(){return V6.hour!=null?V6.hour:Math.floor(DN.min/60)%24;}
function v6Tod(){const h=v6Hour();return(h>=5&&h<8)||(h>=17&&h<20)?'dd':(h>=21||h<5)?'night':'day';}
function v6Offshore(x,y){return(x/T>=206||y/T>=181)&&openWater5(x,y,3*T);}
function v6BoatZone(c){return v6Offshore(c.x,c.y)||(c.type==='fishing'&&openWater5(c.x,c.y,4.5*T))?'deep':'boat';}
function v6Avail(){const p=player;if(state!=='play'||interior||!p.active||menu||phone.open||fade)return null;
  if(p.inCar){const c=p.inCar;if(!c.boat||c.wreck||c.sinkT)return null;const sp=Math.hypot(c.vx,c.vy);if(sp<=(c.type==='fishing'?34:22))return{mode:'boat',zone:v6BoatZone(c)};
    if(PK('troll')&&c.type!=='jetski'&&sp<=170)return{mode:'boat',troll:true,zone:v6BoatZone(c)};return null;}
  if(p.swim)return null;let best=null,bd=24;for(const s of FSPOT6){const d=Math.hypot(s.x-p.x,s.y-p.y);if(d<bd){bd=d;best=s;}}
  return best?{mode:'foot',spot:best,zone:best.zone}:null;}
function v6Origin(){const F=F6,p=player;if(F.mode==='boat'&&F.car){const c=F.car;return{x:c.x,y:c.y};}return{x:p.x,y:p.y};}
function v6UseBait(F){const L=FL();F.bait={shrimp:L.bait.shrimp>0,lure:L.bait.lure>0};if(F.bait.shrimp)L.bait.shrimp--;if(F.bait.lure)L.bait.lure--;}
function v6TrollPos(F){const c=F.car,u=F.st==='reel'?clamp(F.prog,0,1)*.6:0,d=(78+F.pow*30)*(1-u),b=c.a+PI;F.bx=c.x+Math.cos(b)*d+Math.cos(c.a+PI/2)*Math.sin(gtime*.7)*10;F.by=c.y+Math.sin(b)*d+Math.sin(c.a+PI/2)*Math.sin(gtime*.7)*10;}
function v6Start(av){const p=player,L=FL();let a;
  if(av.mode==='boat'){const c=p.inCar,s=[c.a+PI/2,c.a-PI/2];let bs=s[0],bw=-1;for(const aa of s){let w=0;for(let d=40;d<=150;d+=22)if(seaAt5(c.x+Math.cos(aa)*d,c.y+Math.sin(aa)*d))w++;if(w>bw){bw=w;bs=aa;}}a=bs;}
  else{a=av.spot.a;p.a=a;}
  F6={casterEid:p.eid,st:'charge',mode:av.mode,spot:av.spot||null,zone:av.zone,car:p.inCar||null,a,pow:0,pdir:1,t:0,jig:0,miss:0,px:p.x,py:p.y,bait:{}};
  if(av.troll){const F=F6;F.troll=true;F.pow=.5;F.st='wait';v6UseBait(F);v6TrollPos(F);F.cd=80;F.wait=v6Wait(F)*1.15;V6.stats.casts++;V6.stats.trolls++;sfx('swing');
    if(!L.tutT){L.tutT=1;msg('LINES OUT - TROLLING. KEEP IT SLOW, THE ROD HOLDER ALARM TELLS YOU WHEN A FISH BITES','#7cf',3.2);}return;}
  if(!L.tut){L.tut=1;msg(TOUCHUI?'HOLD CAST, RELEASE TO THROW':'HOLD '+KL('fish')+' TO CHARGE, RELEASE TO CAST','#7cf',2.6);}}
function v6Cancel(why){if(!F6)return;F6=null;V6.stats.cancel++;V6.stats.lastCancel=why||'';if(why)msg(why,'#fc8',1.6);}
function v6Cast(){const F=F6,o=v6Origin(),dist=30+F.pow*(130+25*PK('cast')),ca=Math.cos(F.a),sa=Math.sin(F.a);let ok=false,tx=0,ty=0;
  for(let d=dist;d>=16;d-=5){tx=o.x+ca*d;ty=o.y+sa*d;if(seaAt5(tx,ty)){ok=true;break;}}
  if(!ok){v6Cancel('NO WATER THERE');return;}
  v6UseBait(F);F.bx=tx;F.by=ty;F.cd=Math.hypot(tx-o.x,ty-o.y);F.st='cast';F.t=0;V6.stats.casts++;sfx('swing');}
function v6Wait(F){const tod=v6Tod(),sc=F.bx!=null&&v6SchoolNear(F.bx,F.by);F.school=sc||null;return rr(2.4,7)*(F.bait.shrimp?.6:1)*(tod==='dd'?.8:1)*(1-F.pow*.12)*(sc?.45:1);}
function v6Pick(F){if(V6.force&&FISH6_BY[V6.force])return FISH6_BY[V6.force];const zi=ZI6[F.zone]||0,tod=v6Tod(),lk=PK('luck'),cs=PK('cast'),lic=PK('license')&&F.offshore;
  const ws=FISH6.map(f=>{let w=f.wt[zi];if(f.off&&!lic)return 0;if(tod==='dd'&&(f.id==='tarpon'||f.id==='snook'))w*=1.6;if(tod==='night'&&(f.id==='shark'||f.pkg||f.legend))w*=1.8;
    if(F.bait.lure&&f.junk)w*=.35;if(F.bait.lure&&f.tier>=2)w*=1.3;if(F.pow>.8&&f.tier>=1)w*=1.15;
    if(f.junk)w*=Math.max(.2,1-.25*lk);if(f.tier>=2)w*=1+.25*lk;if(f.tier>=1)w*=1+.08*cs;
    if(F.troll&&f.pel)w*=1.8;if(F.troll&&f.junk)w*=.4;if(F.school){if(f.tier>=1)w*=1.4;if(f.junk)w*=.5;}return w;});
  let s=ws.reduce((a,b)=>a+b,0)*R();for(let i=0;i<FISH6.length;i++){s-=ws[i];if(s<=0&&ws[i]>0)return FISH6[i];}return FISH6[0];}
function v6Roll(F,f){const sk=Math.max(.6,2.2-F.pow*.4-(F.zone==='deep'?.5:0)-(F.bait.lure?.4:0)-.15*PK('cast'));const lb=Math.round((f.lb[0]+(f.lb[1]-f.lb[0])*Math.pow(R(),sk))*10)/10;
  const val=f.pkg?ri(1200,2600):f.junk?f.flat:Math.round(5+lb*f.pp+(f.bonus||0));return{f,lb,val,frac:(lb-f.lb[0])/(f.lb[1]-f.lb[0])};}
// ---------------------------------------------------------------- tick
function v6Interrupt(){const p=player,F=F6;if(state!=='play'||interior||!p.active)return'';
  if(F.mode==='foot'){if(p.inCar||p.swim||Math.hypot(p.x-F.px,p.y-F.py)>8)return'';}
  else{if(p.inCar!==F.car||!F.car||F.car.wreck)return'';const sp=Math.hypot(F.car.vx,F.car.vy),fight=F.big&&F.st==='reel';
    if(!fight&&F.st!=='card'){
      if(F.troll){if(sp>200)return'TOO FAST - LINES IN';}
      else{
        if(sp>48)return'BOAT MOVING - LINE IN';
        // Preserve the base rod's 40px allowance beyond a full cast. Use the
        // actual line length, including longer rods and perk bonuses.
        const limit=Math.max(200,F.cd+40);
        if(F.bx!=null&&Math.hypot(F.car.x-F.bx,F.car.y-F.by)>limit)return'DRIFTED TOO FAR - LINE IN';
      }
    }
  }
  if(stars>=2&&F.st!=='card'){const tg=p.inCar||p;if(peds.some(q=>q.cop&&!q.dead&&Math.hypot(q.x-tg.x,q.y-tg.y)<320)||cars.some(c=>(c.driver==='cop'||c.driver==='copboat')&&!c.wreck&&Math.hypot(c.x-tg.x,c.y-tg.y)<420))return'COPS NEARBY - FISHING INTERRUPTED';}
  return null;}
function v6Tick(dt){
  if(F6&&!ownsCast6()){
    if(mpByEid(F6.casterEid))return;
    F6=null; // Owner left the session.
  }
  const k=!!keys.FishKey;
  if(state!=='play'||menu||phone.open||fade){F6K.prev=k;F6K.tap=false;if(F6&&state!=='play')F6=null;return;}
  if(V6.lvlUp){V6.lvlUp.t+=dt;if(V6.lvlUp.t>4.5)V6.lvlUp=null;}
  v6Schools(dt);
  const edge=(k&&!F6K.prev)||F6K.tap;F6K.prev=k;F6K.tap=false;
  if(!F6){V6.avail=v6Avail();if(edge&&V6.avail)v6Start(V6.avail);return;}
  V6.avail=null;const F=F6,why=v6Interrupt();if(why!==null){v6Cancel(why);return;}
  if(F.mode==='foot')player.a=F.a;F.t+=dt;
  if(F.troll&&F.st!=='card'&&!(F.big&&F.st==='reel'))v6TrollPos(F);
  if(F.st==='charge'){if(k||F.t<.05){F.pow+=F.pdir*dt*1.1;if(F.pow>=1){F.pow=1;F.pdir=-1;}if(F.pow<=0){F.pow=0;F.pdir=1;}}else v6Cast();return;}
  if(F.st==='cast'){if(F.t>=.55){F.st='wait';F.t=0;F.wait=v6Wait(F);for(let i=0;i<6;i++)addP(F.bx,F.by,rr(-30,30),rr(-30,30),rr(.2,.4),2,'#e8f8ff',false);}return;}
  if(F.st==='wait'){if(!F.troll&&edge&&F.jig<3){F.jig++;F.wait-=.6;F.jigT=.25;}if(F.jigT>0)F.jigT-=dt;
    if(F.troll&&!F.school){const sc=v6SchoolNear(F.bx,F.by,90);if(sc){F.school=sc;F.wait=Math.min(F.wait,F.t+rr(.6,1.6));}}
    if(F.t>=F.wait){F.st='bite';F.t=0;F.offshore=F.mode==='boat'&&F.car&&v6Offshore(F.car.x,F.car.y);
      F.win=1.05+(TOUCHUI?.3:0)+(Math.max(DISP.hud,DISP.text)>1.2?.15:0)+.3*PK('reflex')+(F.troll?.7:0);F.catch=v6Roll(F,v6Pick(F));V6.stats.bites++;sfx('pick');buzz(F.troll?160:60);
      if(F.troll)sfx('phone');for(let i=0;i<10;i++)addP(F.bx,F.by,rr(-50,50),rr(-50,50),rr(.2,.5),2,'#fff',false);}return;}
  if(F.st==='bite'){if(edge){v6ReelInit(F);return;}if(F.t>F.win){F.miss++;V6.stats.miss++;if(F.miss>=2){v6Cancel('MISSED IT - IT GOT AWAY');return;}msg('TOO SLOW! WAIT FOR ANOTHER BITE','#fc8',1.6);F.st='wait';F.t=0;F.wait=v6Wait(F);}return;}
  if(F.st==='reel'){v6Reel(F,dt,k);return;}
  if(F.st==='card'){if((edge&&F.t>.6)||F.t>5){F6=null;}return;}}
function v6ReelInit(F){const c=F.catch,f=c.f;F.st='reel';F.t=0;F.d=clamp(f.d+c.frac*.12,.05,.97);F.zc=.5;F.zt=.5;F.zT=0;F.m=.3;F.mv=0;F.prog=.3;F.ten=0;
  F.zh=clamp((.2-F.d*.06+(TOUCHUI?.02:0))*(1+.15*PK('steady')),.12,.3);
  F.big=!!(f.off&&F.mode==='boat'&&F.car);
  if(F.big){const c2=F.car;F.prog=.3;F.astam=1;F.run=0;F.runT=rr(2.2,3.5);F.runs=0;F.fa=Math.atan2(F.by-c2.y,F.bx-c2.x);F.drag0={x:c2.x,y:c2.y};F.dragD=0;V6.stats.fights++;
    msg(f.legend?'SOMETHING HUGE IS ON THE LINE...':'BIG FISH ON! WATCH FOR ITS RUNS','#ffd23a',2.4);}
  sfx('door');}
function v6Reel(F,dt,k){const d=F.d,br=1-.2*PK('braid'),ch=F.big&&PK('chair');
  if(F.big){if(F.run>0){F.run-=dt;if(F.run<=0){F.run=0;F.runT=rr(4,6.5)*(ch?1.15:1);}}
    else{F.runT-=dt;const minR=F.catch.f.tier>=3?2:1;if(F.runs<minR&&F.prog>.85){F.prog=Math.min(F.prog,.9);F.runT=Math.min(F.runT,.4);}
    if(F.runT<=0&&(F.prog<.85||F.runs<minR)&&F.runs<(F.catch.f.tier>=3?6:4)){F.run=rr(1.6,2.4)*(1+F.d*.3);F.runs++;V6.stats.runs++;F.fa+=rr(-1.1,1.1);F.zT=0;sfx('swing');buzz(90);}}
    if(k)F.astam=Math.max(0,F.astam-(ch?.035:.07)*dt);else F.astam=Math.min(1,F.astam+.2*dt);
    const c=F.car;if(c){const pull=(F.run>0?95:22)*(ch?.6:1)*(openWater5(c.x+Math.cos(F.fa)*2*T,c.y+Math.sin(F.fa)*2*T,T)?1:0);c.vx+=Math.cos(F.fa)*pull*dt;c.vy+=Math.sin(F.fa)*pull*dt;F.dragD=Math.hypot(c.x-F.drag0.x,c.y-F.drag0.y);
      const dd=70+(1-clamp(F.prog,0,1))*120;F.bx=c.x+Math.cos(F.fa)*dd;F.by=c.y+Math.sin(F.fa)*dd;if(F.run>0&&R()<dt*10)addP(F.bx+rr(-8,8),F.by+rr(-8,8),rr(-60,60),rr(-60,60),rr(.2,.5),3,'#fff',false);}}
  const run=F.big&&F.run>0;F.zT-=dt;if(F.zT<=0){F.zT=run?rr(.3,.6):rr(.5,Math.max(.8,1.7-d*.7));F.zt=run?(F.zc>.5?F.zh+rr(0,.15):1-F.zh-rr(0,.15)):clamp(F.zc+rr(-.45,.45)*(.5+d),F.zh,1-F.zh);}
  const zs=(.18+d*.62)*(run?1.9:1);F.zc=clamp(F.zc+clamp(F.zt-F.zc,-zs*dt,zs*dt),F.zh,1-F.zh);
  const up=F.big&&F.astam<=0?.75:1.7;F.mv=clamp(F.mv+(k?up:-1.5)*dt,-.8,.8);F.m+=F.mv*dt;if(F.m<0){F.m=0;F.mv=0;}if(F.m>1){F.m=1;F.mv=0;}
  F.inz=Math.abs(F.m-F.zc)<=F.zh;
  if(run){F.prog-=.025*dt;if(k)F.ten+=.5*br*(ch?.6:1)*dt;else F.ten=Math.max(0,F.ten-.15*dt);}
  else if(F.inz){F.prog+=(.24-.08*d)*dt*(F.big?.62:1);F.ten=Math.max(0,F.ten-.5*dt);}
  else{F.prog-=(.06+.04*d)*dt*(F.big?.5:1);F.ten+=(k?.3:.15)*(.6+d)*br*(ch?.7:1)*dt;}
  if(R()<dt*4)addP(F.bx+rr(-6,6),F.by+rr(-6,6),rr(-40,40),rr(-40,40),rr(.15,.35),2,'#fff',false);
  if(F.ten>=1){V6.stats.snap++;sfx('hurt');buzz(120);v6Cancel('SNAP! THE LINE BROKE');return;}
  if(F.prog<=0){V6.stats.lost++;v6Cancel('IT GOT AWAY...');return;}
  if(F.prog>=1)v6Land(F);}
function v6Land(F){const c=F.catch,f=c.f,L=FL(),p=player,prevN=L.n[f.id]||0,prevB=L.best[f.id]||0;
  L.n[f.id]=prevN+1;L.tot++;const isNew=!prevN,isBest=!f.junk&&!f.pkg&&c.lb>prevB;if(!f.junk&&!f.pkg)L.best[f.id]=Math.max(prevB,c.lb);
  if(!f.junk&&!f.pkg&&(!L.big||c.lb>L.big.lb))L.big={sp:f.id,lb:c.lb};V6.stats.caught++;
  if(F.school){F.school.n--;if(F.school.n<=0)v6SchoolSpawn(F.school);}
  const n=p.inv.filter(x=>x.k==='fish').length,kept=n<cool6();
  if(kept)p.inv.push({k:'fish',sp:f.id,lb:c.lb,name:f.pkg?'Mystery Package':f.name+(f.junk?'':' '+c.lb+' lb'),val:c.val,w:0,hotT:f.pkg?HOT_TIME:0});
  const xpv=f.junk?1:f.pkg?20:4+f.tier*8+(isNew?15:0)+(isBest&&prevN?5:0);gainXP(xpv);const axp=addAXP6(axpFor6(f,c.lb,isNew));
  if(f.pkg){V6.stats.pkg=(V6.stats.pkg||0)+1;heat=Math.max(heat,STAR[Math.min(6,stars+1)]);lastSeen=0;stars=Math.max(stars,calcStars());msg('MYSTERY PACKAGE! SOMEBODY WILL BE LOOKING FOR THIS...  +1 WANTED','#ff6',3.2);}
  else if(f.legend)msg('\u2605\u2605\u2605 LEGENDARY! YOU LANDED OL\' BISCAYNE - '+c.lb+' LB! \u2605\u2605\u2605','#ffd23a',4);
  else if(f.tier>=2||(!f.junk&&c.frac>.85)||(isNew&&f.tier>=1))msg('\u2605 '+f.name.toUpperCase()+' '+c.lb+' LB LANDED!'+(isBest&&prevN?' NEW BEST':''),'#ffd23a',3);
  else if(isNew&&!f.junk)msg('NEW SPECIES: '+f.name.toUpperCase(),'#7df',2);
  if(!kept)msg('COOLER FULL ('+cool6()+') - THREW IT BACK. SELL YOUR CATCH','#fc8',2.4);
  sfx(f.tier>=2?'level':'cash');buzz(40);F.st='card';F.t=0;F.card={f,lb:c.lb,val:c.val,isNew,isBest:isBest&&prevN>0,kept,xp:xpv,axp,big:!!F.big,runs:F.runs||0,drag:Math.round((F.dragD||0)/8)};saveT=Math.min(saveT,3);}
hookWrap('update','v5f.v6Tick',(o=>function(dt){o(dt);try{v6Tick(dt);}catch(e){console.error(e);F6=null;}}));
hookWrap('onPress','v5f.onPress',(o=>function(code){if(code==='FishKey'){if(state==='play'&&!menu&&!phone.open&&!fade)F6K.tap=true;return;}return o(code);}));
hookWrap('hurtPlayer','v5f.hurtPlayer',(o=>function(d){o(d);if(ownsCast6()&&d>.5&&state==='play'&&F6.st!=='card')v6Cancel('OUCH - FISHING INTERRUPTED');}));
hookWrap('moveOnFoot','v5f.moveOnFoot',(o=>function(dt,collide){if(ownsCast6()&&F6.mode==='foot'&&!player.inCar){const k=inputDir(),j=localStick();if(k.up||k.dn||k.lf||k.rt||(TOUCHUI&&j&&j.l>.55)){if(F6.st==='card')F6=null;else v6Cancel('');}else return{l:0,mx:0,my:0,k};}return o(dt,collide);}));
hookWrap('computePrompts','v5f.computePrompts',(o=>function(){o();const p=player;if(!p.active||state!=='play'||fade||interior)return;
  if(ownsCast6()){const cast=F6;prompts.E={d:0,label:F6.st==='card'?'Done':'Stop fishing',act:()=>{if(cast!==F6||!ownsCast6())return;if(F6.st==='card')F6=null;else v6Cancel('REELED IN');}};prompts.R=null;return;}
  if(!p.inCar){const d=Math.hypot(p.x-BAIT6.spot.x,p.y-BAIT6.spot.y);if(d<20&&(!prompts.E||d<prompts.E.d))prompts.E={d,label:'Bait & Tackle - buy bait, sell your catch',act:openBait6};}}));
const v6Keep=o=>function(){const p=player,keep=p.inv.filter(x=>x.k==='fish'&&x.sp!=='package');p.inv=p.inv.filter(x=>!keep.includes(x));if(ownsCast6())F6=null;const r=o.apply(this,arguments);p.inv.push(...keep);return r;};
wasted=hookify('wasted',wasted);
hookWrap('wasted','v5f.v6Keep',v6Keep);busted=hookify('busted',busted);
hookWrap('busted','v5f.v6Keep',v6Keep);
pawnOffer=hookify('pawnOffer',pawnOffer);
hookWrap('pawnOffer','v5f.pawnOffer',(o=>function(q,it){if(it&&it.k==='fish')return Math.round(it.val*(it.sp==='package'?.55:.3));return o(q,it);}));
// ---------------------------------------------------------------- selling / eating / bait shop
function v6SellItems(mult,junkOk,pkgOk,why){const it=[],p=player;mult*=1+.1*PK('monger');const list=p.inv.map((x,i)=>[x,i]).filter(([x])=>x.k==='fish');
  for(const [x] of list){const f=FISH6_BY[x.sp]||FISH6[0];const ok=(!f.junk||junkOk)&&(!f.pkg||pkgOk);const v=Math.max(1,Math.round(x.val*mult));
    it.push(ok?{label:'Sell '+x.name,right:'+$'+v,note:f.pkg?'No questions asked.':f.junk?'Recycling.':'Fresh catch.',act:()=>{const j=p.inv.indexOf(x);if(j<0)return;p.inv.splice(j,1);addMoney(v);FL().cash+=v;V6.stats.sold++;sfx('cash');gainXP(1);}}
      :{label:x.name,right:'-',dis:true,why:why||'THEY DON\'T BUY THAT HERE'});}
  const okL=list.filter(([x])=>{const f=FISH6_BY[x.sp]||FISH6[0];return(!f.junk||junkOk)&&(!f.pkg||pkgOk);});
  if(okL.length>1){const tot=okL.reduce((s,[x])=>s+Math.max(1,Math.round(x.val*mult)),0);it.push({label:'Sell all ('+okL.length+')',right:'+$'+tot,act:()=>{for(const [x] of okL){const j=p.inv.indexOf(x);if(j>=0)p.inv.splice(j,1);}addMoney(tot);FL().cash+=tot;V6.stats.sold+=okL.length;sfx('cash');gainXP(okL.length);msg('SOLD YOUR CATCH +$'+tot,'#8f8',1.8);}});}
  return it;}
hookWrap('shopItems','v5f.shopItems',(o=>function(q){const it=o(q);if(q.type!=='seafood')return it;const s=v6SellItems(1.15,false,false,'THE CHEF ONLY BUYS FRESH FISH');
  if(s.length)it.push({label:'\u2014 SELL YOUR CATCH (+15%) \u2014',dis:true,why:'PICK A FISH BELOW'},...s);else it.push({label:'(catch fish to sell them here)',dis:true,why:'GO FISHING: '+KL('fish')+' AT A DOCK OR PIER'});return it;}));
function openBait6(){const f=()=>{const L=FL(),it=[];
    it.push({label:'Live shrimp x10',price:25,note:'Bites come ~40% faster. Have '+L.bait.shrimp,act:buy(25,()=>{L.bait.shrimp+=10;msg('LIVE SHRIMP x10','#8cf',1.2);})});
    it.push({label:'Pro lures x10',price:60,note:'Bigger fish, less junk. Have '+L.bait.lure,act:buy(60,()=>{L.bait.lure+=10;msg('PRO LURES x10','#8cf',1.2);})});
    for(const x of it)x.right='$'+x.price;
    const gear=PERKS6.filter(p=>p.gear&&PK(p.id)<p.max);if(gear.length)it.push({label:'\u2014 BOAT GEAR (permanent upgrades) \u2014',dis:true,why:'SAME AS THE BOAT PERKS IN PHONE > FISHING'});
    for(const p of gear){const t=PK(p.id),why=perkWhy6(p,'cash');it.push({label:p.gname+(p.max>1?' '+ROM6[t+1]:''),right:'$'+p.gear[t],note:p.name+': '+p.fx(t+1)+(Math.max(1,p.req[t]-1)>1?'  (angler LV '+Math.max(1,p.req[t]-1)+'+)':''),
      dis:!!why,why,act:()=>perkBuy6(p.id,'cash')});}
    const s=v6SellItems(1,true,true);if(s.length)it.push({label:'\u2014 SELL YOUR CATCH \u2014',dis:true,why:'PICK AN ITEM BELOW'},...s);
    else it.push({label:'(nothing to sell - go catch something)',dis:true,why:'FISH AT DOCKS, PIERS, THE BEACH OR FROM A BOAT'});
    openMenu({title:BAIT6.name,sub:'WALLET $'+player.money+'   COOLER '+player.inv.filter(x=>x.k==='fish').length+'/'+cool6()+'   ANGLER LV '+FL().lvl,items:it,reopen:f});};f();}
function v6Eat(x){const p=player,j=p.inv.indexOf(x);if(j<0)return;const f=FISH6_BY[x.sp]||FISH6[0];
  if(f.junk||f.pkg){p.inv.splice(j,1);msg('DROPPED '+x.name.toUpperCase(),'#aaa',1);return;}
  const hp=clamp(Math.round(8+x.lb*1.6),10,80);p.inv.splice(j,1);heal(hp);FL().ate++;V6.stats.ate++;sfx('pick');msg('GRILLED '+f.name.toUpperCase()+'  +'+hp+' HP','#8f8',1.8);}
// (p0b) fish rows with COOK + EAT / DROP moved from the retired BAG app into the INVENTORY fishing tab (v9q.js)
// ---------------------------------------------------------------- phone: fishing log
{const si=APPS.findIndex(a=>a.id==='system');APPS.splice(si<0?APPS.length:si,0,{id:'fish',name:'FISHING',col:'#20b8e8',g:'\u2248'});}
function v6Hint(f){if(f.pkg)return'Rare. Anywhere - more at the port and at night';if(f.legend)return'LEGENDARY. Deep ocean, license needed - more at night';if(f.off)return'Offshore only (deep ocean by boat + Deep-Sea License)';let bi=0;f.wt.forEach((w,i)=>{if(w>f.wt[bi])bi=i;});return'Best: '+ZN6[Object.keys(ZI6)[bi]]+(f.tier>=3?' (rare)':f.tier>=2?' (uncommon)':'');}
function v6PerksView(){const L=FL(),v={title:'ANGLER PERKS',lines:[],items:[],foot:[],cards:true,appId:'fish'};
  v.lines.push('ANGLER LEVEL '+L.lvl+'      PERK POINTS: '+L.pp,L.lvl>=20?'MAX LEVEL':'XP '+L.axp+' / '+axpNeed(L.lvl)+' to level '+(L.lvl+1)+' - catch fish!');v.xpbar=L.lvl>=20?1:L.axp/axpNeed(L.lvl);
  for(const p of PERKS6){const t=PK(p.id),why=perkWhy6(p,'pt'),mx=t>=p.max;
    v.items.push({label:p.name+(p.boat?'  \u2693':''),pips:[t,p.max],right:mx?'MAX':why?(why.indexOf('LEVEL')>=0?'LV '+p.req[t]:(p.cost||1)+' PT'):(p.cost||1)+' PT',rcol:mx?'#ffd23a':why?'#f88':'#8f8',col:mx?'#ffd23a':!why?'#40e070':null,
      sub:t?'NOW: '+p.fx(t):(p.boat?'BOAT: ':'')+p.fx(1),sub2:mx?'Fully upgraded.':(t?'NEXT: '+p.fx(t+1)+'.  ':'')+'Needs angler LV '+p.req[t]+(p.need&&!PK(p.need)?' + '+PERK6_BY[p.need].name:'')+(p.gear?'  or $'+p.gear[t]+' at Bait & Tackle':''),
      act:()=>perkBuy6(p.id,'pt')});}
  v.items.push({label:'\u2039 Back to the fishing log',act:()=>{phone.app='fish';phone.sel=0;}});
  if(!TOUCHUI)v.foot.push('Level up by catching fish (bigger + rarer = more XP).','Gear at Bait & Tackle (marina) unlocks the same perks for cash.');return v;}
hookWrap('phoneKey','v5f.phoneKey',(o=>function(code){if(phone.open&&phone.app==='fishperks'&&code==='Backspace'){phone.app='fish';phone.sel=0;return;}return o(code);}));
hookWrap('phoneView','v5f.phoneView',(o=>function(){if(phone.app==='fishperks')return v6PerksView();if(phone.app!=='fish')return o();const L=FL(),v={title:'FISHING LOG',lines:[],items:[],foot:[]};
  const found=FISH6.filter(f=>L.n[f.id]).length;v.lines.push('ANGLER LV '+L.lvl+'   XP '+L.axp+'/'+axpNeed(L.lvl)+'   PERK POINTS '+L.pp,'CAUGHT '+L.tot+'    SPECIES '+found+'/'+FISH6.length,'BIGGEST: '+(L.big?FISH6_BY[L.big.sp].name+' '+L.big.lb+' lb':'-'),
    'EARNED $'+(L.cash|0)+'   COOLER '+player.inv.filter(x=>x.k==='fish').length+'/'+cool6(),'BAIT: shrimp '+L.bait.shrimp+'  lures '+L.bait.lure);
  v.xpbar=L.lvl>=20?1:L.axp/axpNeed(L.lvl);v.items.push({label:'\u2605 PERKS & UPGRADES  \u203a',right:L.pp?L.pp+' POINT'+(L.pp>1?'S':'')+'!':'',sub:'Spend perk points: better rod, trolling, fish finder, deep-sea license',act:()=>{phone.app='fishperks';phone.sel=0;}});
  for(const f of FISH6){const n=L.n[f.id]||0;v.items.push({label:n?f.name:'???',right:n?'x'+n+(L.best[f.id]?'  '+L.best[f.id]+' lb':''):'',sub:v6Hint(f),act:()=>{}});}
  v.items.push({label:'GPS: nearest fishing spot',act:()=>{gps={type:'fishspot',label:'Fishing Spot'};phone.open=false;msg('GPS: FISHING SPOT','#9cf',1.5);}});
  v.items.push({label:'GPS: Bait & Tackle (marina)',act:()=>{gps={type:'bait',label:'Bait & Tackle'};phone.open=false;msg('GPS: BAIT & TACKLE','#9cf',1.5);}});
  v.foot.push((TOUCHUI?'FISH button':KL('fish'))+': fish at the fish icons on the map,','or from any boat when stopped. Dawn/dusk + night change the bite.');return v;}));
// ---------------------------------------------------------------- touch button
hookWrap('layoutTouch','v5f.layoutTouch',(o=>function(){const out=o();if(state==='play'&&!menu&&!phone.open&&!interior&&(F6||V6.avail)){const D=DPRS,m=12*D,B=TS.B||60*D,BA=B*1.18,ax=W-m-BA/2,ay=H-m-BA/2;
    const r=B*(F6?.62:.5),slots=[[ax-BA*1.05,ay-BA*1.05],[ax,ay-BA*1.2],[ax-BA*2.2,ay+BA*.06],[ax-BA*2.1,ay-BA*1.1],[ax-BA*1.2,ay-BA*2.1]];const pos=pickTouchSlot(out,r,slots);
    const lbl=!F6?(V6.avail&&V6.avail.troll?'TROLL':'FISH'):F6.st==='reel'&&F6.big&&F6.run>0?'EASE':F6.st==='wait'&&F6.troll?'LINES':{charge:'CAST',cast:'...',wait:'JIG',bite:'HOOK!',reel:'REEL',card:'OK'}[F6.st]||'FISH';
    out.push(tbtn('fish',pos[0],pos[1],r,lbl,{key:'FishKey',hold:true,col:F6&&F6.st==='bite'?'#ff4040':'#30d0ff',sub:KL('fish')}));TS.btns=out;}
  return out;}));
