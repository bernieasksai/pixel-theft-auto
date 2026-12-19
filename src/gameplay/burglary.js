// ---------------- stolen goods ----------------
const LOOT={tv:{name:'Flatscreen TV',val:320,w:6,noise:22},laptop:{name:'Laptop',val:420,w:2,noise:5},jewelry:{name:'Jewelry Box',val:650,w:1,noise:4},
  console:{name:'Game Console',val:240,w:2,noise:6},stereo:{name:'Stereo',val:180,w:4,noise:12},watch:{name:'Gold Watch',val:380,w:1,noise:2},
  painting:{name:'Painting',val:520,w:4,noise:10},camera:{name:'DSLR Camera',val:300,w:1,noise:3},guitar:{name:'Electric Guitar',val:280,w:3,noise:14}};
const HOT_TIME=480;
const carryCap=()=>8+(tools.bag?6:0)+stats.stam;
const carryW=()=>Math.round(player.inv.reduce((s,i)=>s+(+i.w||0),0)*10)/10;
function addLoot(k){const L=LOOT[k];if(carryW()+L.w>carryCap()){msg('TOO HEAVY! ('+carryW()+'/'+carryCap()+' kg) SELL OR STASH FIRST','#f88',1.8);sfx('hurt');return false;}
  player.inv.push({k,name:L.name,val:Math.round(L.val*rr(.8,1.25)),w:L.w,hotT:HOT_TIME});msg('+ '+L.name.toUpperCase()+'  ('+carryW()+'/'+carryCap()+' kg)','#ffd080',1.6);sfx('pick');gainXP(4);return true;}
function pawnOffer(o,it){return Math.round(it.val*(.5+.2*hash2(o.id*7+it.val,it.w))*(it.hotT>0?.6:1));}

// ---------------- room building (house / apartment) ----------------
function buildRoom3(o){const t=o.type;const r={poi:o,type:t,w:340,h:230,props:[],npcs:[],spots:[],deco:[],fx:[],tracers:[],floor:['#9a7448','#916c42'],wall:'#7a6a5a',rob:null,alarmed:false,clerkDead:false,noise:0,took:0,task:null};
  const P_=(x,y,w,h,kind,c,solid,extra)=>{const q=Object.assign({x,y,w,h,kind,c,solid:solid!==false},extra||{});r.props.push(q);return q;};
  const spot=(x,y,label,act,cond,key)=>{r.spots.push({x,y,r:20,key:key||'E',label,act,cond});};
  if(t==='house'){const rnd=mulberry32(o.seed+o.visits*31);o.visits++;const rp=a=>a[Math.floor(rnd()*a.length)];
    r.wall=rp(['#7a6a5a','#5a6a7a','#7a5a6a','#6a7a5a']);r.floor=rp([['#9a7448','#916c42'],['#8a8a9a','#82828f'],['#a88a6a','#9e8262']]);
    P_(28,128,104,72,'rug',rp(['#7a2a2a','#2a4a7a','#5a3a6a']),false);
    P_(150,0,6,80,'wallseg',r.wall);P_(0,96,100,6,'wallseg',r.wall);P_(156,96,40,6,'wallseg',r.wall);
    P_(18,14,44,58,'bed',rp(['#c04040','#4060c0','#40a060','#c0a040']));P_(212,14,110,16,'kitchen','#b8b0a0');P_(300,40,22,34,'fridge3','#e8e8e8');
    P_(232,118,54,32,'dtable','#6a4a2a');P_(40,206,72,16,'sofa','#5a4a6a');
    const cleaned=o.empty>gtime;const items=[];
    const loot=(k,x,y,px,py,pw,ph,kind)=>{const q=P_(px,py,pw,ph,kind||k,'#222',true);if(cleaned){q.gone=true;return;}const it={k,taken:false,q};items.push(it);
      spot(x,y,()=>'Steal the '+LOOT[k].name+' ('+LOOT[k].w+' kg)',()=>{if(!it.taken&&addLoot(k)){it.taken=true;q.gone=true;r.noise+=LOOT[k].noise;r.took++;}},()=>!it.taken);};
    if(rnd()<.8)loot('tv',72,116,52,104,40,8);else P_(52,104,40,8,'stand','#4a3a2a');
    if(rnd()<.5)loot('console',112,124,98,110,14,8);
    if(rnd()<.4)loot('stereo',30,158,8,140,14,26);
    if(rnd()<.85)loot('jewelry',84,30,70,14,30,14,'dresser');else P_(70,14,30,14,'dresser','#6a4a2a');
    if(rnd()<.3)loot('watch',122,30,104,14,16,12,'nightstand');
    if(rnd()<.7)loot('laptop',258,170,236,182,48,14,'desk');else P_(236,182,48,14,'desk','#6a4a2a');
    if(rnd()<.35)loot('painting',130,212,118,226,26,4,'painting');
    if(rnd()<.3)loot('camera',258,108,248,92,14,10,'shelfbox');
    if(rnd()<.2)loot('guitar',320,140,328,120,10,36,'guitar');
    if(!cleaned&&rnd()<.6){let done=false;spot(250,44,'Search the kitchen drawers',()=>{if(done)return;done=true;r.noise+=6;const v=ri(20,180);addMoney(v);msg('FOUND $'+v+' IN A DRAWER','#7f7');},()=>!done);}
    if(!cleaned&&rnd()<.22){const q=P_(112,60,18,18,'safe','#555');let done=false;spot(122,90,'Crack the safe (5s)',()=>{r.task={t:0,dur:tools.lockpick?3.5:5,x:122,y:90,label:'CRACKING SAFE...',fn:()=>{done=true;q.open=true;r.noise+=10;
      if(R()<.3){const sg=R()<.5;player.ammo[sg?5:3]+=sg?10:24;msg(sg?'SHOTGUN IN THE SAFE!':'PISTOL IN THE SAFE!','#ff8');player.owned=player.owned||[];player.owned[sg?5:3]=true;}const v=ri(250,900);addMoney(v);msg('SAFE CRACKED  +$'+v,'#7f7',2);gainXP(15);}};},()=>!done&&!r.task);}
    r.items=items;
    // residents
    if(!cleaned&&rnd()<.42){const n1=npc(40,43,'resident',{a:0,hp:45,hp0:45,sleep:rnd()<.6,brave:rnd()<.4,hostile:false,calling:0,state:'idle'});
      if(n1.sleep){n1.x=40;n1.y=40;}else{n1.x=76;n1.y=196;n1.a=-PI/2;n1.state='tv';}
      if(n1.brave){if(rnd()<.35)n1.gunR=true;else n1.bat=true;}r.npcs.push(n1);
      if(rnd()<.35){const n2=npc(60,40,'resident',{a:0,hp:40,hp0:40,sleep:n1.sleep,brave:false,hostile:false,calling:0,state:n1.sleep?'idle':'tv'});if(!n2.sleep){n2.x=100;n2.y=196;n2.a=-PI/2;}else{n2.x=52;n2.y=56;}r.npcs.push(n2);}}
    if(o.alarm&&!cleaned){r.alarmT=9;const pan=P_(200,212,10,8,'panel','#333',false);spot(205,200,'Smash the alarm panel',()=>{r.alarmT=-1;pan.gone=true;r.noise+=30;sfx('crash');msg('ALARM DISABLED','#9cf');},()=>r.alarmT>0);
      msg('ALARM ARMED! SMASH THE PANEL BY THE DOOR','#f66',2.5);}
    r.deco.push({kind:'window',x:40},{kind:'window',x:250},{kind:'frame',x:190});}
  else if(t==='apt'){const big=o.big;r.w=big?400:320;r.h=big?250:210;r.floor=big?['#3a3a44','#34343e']:['#a88a6a','#9e8262'];r.wall=big?'#2a2a3a':'#6a5a7a';
    P_(30,120,110,70,'rug',big?'#6a2a8a':'#2a4a6a',false);P_(18,14,50,62,'bed',big?'#8a40c0':'#4060c0');P_(80,14,26,12,'nightstand','#5a3a2a');
    P_(r.w-40,30,26,64,'wardrobe','#5a3a1a');P_(r.w-110,14,50,22,'stash','#6a5a3a');P_(150,14,20,30,'fridge3','#e8e8e8');
    P_(40,r.h-32,80,16,'sofa',big?'#202020':'#7a5a3a');P_(56,108,48,8,'stand','#3a3a3a');P_(60,104,40,6,'tvon','#111',false);
    if(big){P_(200,140,70,34,'dtable','#222');P_(r.w-30,r.h-40,16,16,'plant','#3a7');P_(170,r.h-40,16,16,'plant','#3a7');r.deco.push({kind:'skyline',x:200,w:180});}
    spot(44,90,'Sleep (save, heal, lie low)',()=>startFade('ZZZ...',()=>{player.hp=hpCap();heat=0;stars=0;lastSeen=99;const ok=saveGame();msg((ok?'GAME SAVED':'SAVE FAILED')+'. WANTED LEVEL CLEARED',ok?'#8f8':'#f88',2.5);},1.2));
    spot(r.w-50,62,'Change outfit (wardrobe)',()=>openClothing(o,true));
    spot(r.w-85,48,'Open your stash',()=>openStash(o));
    let fT=0;spot(160,56,'Eat from the fridge (+30 HP)',()=>{if(gtime<fT){msg('NOTHING LEFT. TRY LATER','#aaa',1.2);return;}fT=gtime+60;heal(30);msg('+30 HEALTH','#8f8',1.2);});
    spot(80,124,'Watch TV',()=>msg(pick(['"...POLICE ARE BAFFLED..."','"...LOCAL MAN STEALS 40TH CAR..."','"...AND NOW, THE WEATHER..."']),'#ccc',2.2));
    saveT=1;}
  r.door={x:r.w/2,y:r.h-4};r.spots.push({x:r.w/2,y:r.h-12,r:18,key:'E',label:'Exit to the street',act:exitInterior});return r;}
// resident AI (returns true if handled)
function npc3(n,r,dt){if(n.role!=='resident')return false;const p=player,d=Math.hypot(p.x-n.x,p.y-n.y);
  const wake=()=>{if(n.state!=='idle'&&n.state!=='tv')return;n.sleep=false;n.a=Math.atan2(p.y-n.y,p.x-n.x);
    if(n.brave){n.state='fight';n.hostile=true;msg(n.gunR?'"GET OUT OF MY HOUSE!" (THEY HAVE A GUN)':'"I\'LL KILL YOU!"','#f66',2);if(n.gunR)n.gun=true;}
    else{n.state='call';n.calling=4;msg('THE RESIDENT IS CALLING 911! STOP THEM ('+KL('rob')+')','#f66',2.5);}};
  if((n.state==='idle'||n.state==='tv')&&n.hp<(n.hp0||40)){wake();return true;}
  if(n.state==='idle'||n.state==='tv'){if(n.sleep){if(r.noise>45||(d<26&&R()<dt*.3))wake();}
    else{const ang=Math.abs(angDiff(Math.atan2(p.y-n.y,p.x-n.x),n.a));if(r.noise>25||(d<150&&(ang<1.3||d<40)))wake();}return true;}
  if(n.state==='fight'){n.a=Math.atan2(p.y-n.y,p.x-n.x);n.shootT-=dt;
    if(n.gunR){if(n.shootT<=0){n.shootT=rr(.9,1.4);sfx('shot');r.noise=100;const hit=R()<.55;r.tracers.push({x1:n.x,y1:n.y,x2:p.x+(hit?0:rr(-20,20)),y2:p.y+(hit?0:rr(-20,20)),t:.06});if(hit)hurtPlayer(7);}}
    else{if(d>11){n.x+=Math.cos(n.a)*70*dt;n.y+=Math.sin(n.a)*70*dt;n.walk=(n.walk||0)+dt*10;}else if(n.shootT<=0){n.shootT=.9;n.swingT=.18;sfx('punch');hurtPlayer(n.bat?9:5);}}
    n.swingT=Math.max(0,(n.swingT||0)-dt);return true;}
  if(n.state==='call'){const tx=282,ty=58;const dd=Math.hypot(tx-n.x,ty-n.y);if(dd>6){n.a=Math.atan2(ty-n.y,tx-n.x);n.x+=Math.cos(n.a)*55*dt;n.y+=Math.sin(n.a)*55*dt;n.walk=(n.walk||0)+dt*9;}
    n.calling-=dt;if(n.calling<=0){n.state='cower';n.calling=0;n.handsUp=true;const want=Math.max(2,stars);heat=Math.max(heat,STAR[want]+20);lastSeen=0;msg('THE COPS ARE ON THEIR WAY!','#f44',2.5);sfx('alarm');}
    return true;}
  if(n.state==='cower'){n.handsUp=true;n.a=Math.atan2(p.y-n.y,p.x-n.x);return true;}
  return true;}
function intimidate(n){n.state='cower';n.calling=0;n.handsUp=true;msg('"OKAY OKAY! TAKE WHATEVER YOU WANT!"','#ff8',2);gainXP(3);}
function updateHouse(r,dt){r.noise=Math.max(0,r.noise-dt*7);
  if(r.alarmT>0){r.alarmT-=dt;if(r.alarmT<=0){r.alarmT=-1;r.alarmRing=true;r.noise=100;heat=Math.max(heat,STAR[2]+30);lastSeen=0;msg('BURGLAR ALARM! COPS ARE COMING','#f44',3);sfx('alarm');}}
  if(r.alarmRing&&Math.floor(gtime*2)!==Math.floor((gtime-dt)*2))sfx('alarm');
  if(r.noise>=85&&!r.neighbors&&!r.npcs.some(n=>!n.dead)){r.neighbors=true;heat=Math.max(heat,STAR[1]+30);lastSeen=0;msg('THE NEIGHBORS HEARD YOU AND CALLED THE COPS','#f66',2.5);}
  if(r.task){const k=r.task;if(Math.hypot(player.x-k.x,player.y-k.y)>24){r.task=null;msg('INTERRUPTED','#fa0',1);}else{k.t+=dt;r.noise+=dt*3;if(k.t>=k.dur){r.task=null;k.fn();}}}}
function leaveHouse(r){const o=r.poi;if(r.took>0){o.empty=gtime+480;career.burgs=(career.burgs||0)+1;gainXP(10+r.took*3);msg('BURGLARY: '+r.took+' ITEM'+(r.took>1?'S':'')+' STOLEN','#ffd080',2);}}
// ---------------- lockpicking / door kicking ----------------
function startPick(o){if(player.pick)return;player.pick={o,t:0,dur:tools.lockpick?2.2:4.5,told:false};msg(tools.lockpick?'PICKING THE LOCK (LOCKPICK SET)...':'PICKING THE LOCK... STAY PUT','#ff8',1.5);}
function updatePick(dt){const k=player.pick;if(!k)return;const o=k.o;if(player.inCar||!player.active||Math.hypot(player.x-o.spot.x,player.y-o.spot.y)>24){player.pick=null;msg('LOCKPICKING STOPPED','#fa0',1);return;}
  k.t+=dt;if(Math.floor(k.t*3)!==Math.floor((k.t-dt)*3))sTone(2200,1800,.03,.05,'square');
  if(!k.told){if(copWitness(player.x,player.y)&&R()<dt*1.2){k.told=true;addHeat(70);msg('A COP SAW YOU BREAKING IN!','#f44',2);}
    else for(const q of peds){if(q.dead||q.cop||q.hostile||q.kind!=='ped')continue;const d=Math.hypot(q.x-player.x,q.y-player.y);if(d<130&&R()<dt*(tools.lockpick?.06:.12)&&los(q.x,q.y,player.x,player.y)){k.told=true;addHeat(45);msg('A NEIGHBOR SAW YOU AND CALLED IT IN','#f66',2);break;}}}
  if(k.t>=k.dur){player.pick=null;o.unlockT=gtime+120;sfx('door');msg('CLICK. YOU\'RE IN','#8f8',1);enterInterior(o);}}
function kickDoor(o){o.unlockT=gtime+120;sfx('crash');shakeA=Math.max(shakeA,4);if(R()<.4){addHeat(45);msg('*CRASH* THE NEIGHBORS HEARD THAT','#f66',2);}else msg('*CRASH*','#ff8',1);o.kicked=true;enterInterior(o);}
// ---------------- apartment garage ----------------
function canStoreCar(o,c){
  if(!mpIsLocal(player)||!o.owned||o.type!=='apt'||!c||player.inCar!==c||mpSeatTaken(c))return false;
  if(!carUsable(c)||c._gone||c.boat||c.tow||c.towed||c.missionCar||c===mission?.car||c.lvl||c._fly)return false;
  return Math.hypot(c.x-o.spot.x,c.y-o.spot.y)<38&&Math.hypot(c.vx,c.vy)<80;
}

// Plan retrieval before touching the saved slot. During a swap only the
// incoming car's footprint can be reused, never another player's vehicle.
function garageVehicle(o,data,incoming){
  const spec=CAR_TYPES[data.type];
  if(!spec)return null;
  const [nx,ny]=o.n,a=Math.atan2(ny,nx)+PI/2;
  for(const offset of [0,48,-48,96,-96]){
    const x=o.spot.x+nx*26-ny*offset,y=o.spot.y+ny*26+nx*offset;
    if(!streetSpawnClear(x,y,a,spec,incoming))continue;
    const c=makeCar(data.type,x,y,a);
    Object.assign(c,{color:data.color,roof:data.roof,dark:data.dark,nos:data.nos??1,
      flat:!!data.flat,everPlayer:true,stolen:false});
    Object.assign(c.up,data.up);
    applyUpgrades(c);
    c.hp=Math.min(c.maxHp,data.hp??c.maxHp);
    if(c.hp<=0)c.wreck=true; // Older builds could store a zero-health vehicle.
    return c;
  }
  msg('GARAGE EXIT BLOCKED - TRY AGAIN','#fc8',2);
  return null;
}
function storeCar(o,c=player.inCar,expected){
  const prev=garages[o.id];
  if(!canStoreCar(o,c)||(arguments.length>=3&&expected!==prev))return;
  const out=prev&&garageVehicle(o,prev,c);
  if(prev&&!out)return;
  exitCarAt(o);
  player.x=o.spot.x+o.n[0]*6;
  player.y=o.spot.y+o.n[1]*6;
  cars.splice(cars.indexOf(c),1);
  garages[o.id]={type:c.type,color:c.color,roof:c.roof,dark:c.dark,up:{...c.up},hp:c.hp,
    maxHp:c.maxHp,nos:c.nos,flat:!!c.flat};
  if(out)cars.push(out);
  msg(CAR_TYPES[c.type].name+' STORED IN YOUR GARAGE','#8cf',2);
  sfx('door');
  saveT=1;
}
function takeCar(o,data=garages[o.id]){
  if(!mpIsLocal(player)||!o.owned||!data||data!==garages[o.id]||player.inCar||player.lvl)return;
  const c=garageVehicle(o,data,null);
  if(!c)return;
  cars.push(c);
  delete garages[o.id];
  msg('YOUR '+CAR_TYPES[c.type].name+' IS OUT FRONT','#8cf',2);
  saveT=1;
}
function buyApt(o){
  // Apartments, garages and the bank belong to the host's saved profile.
  if(!mpIsLocal(player)){msg('ONLY THE HOST CAN BUY PROPERTY','#fc8');return;}
  if(o.type!=='apt'||o.owned||!(o.price>0))return;
  const tot=player.money+bank;if(tot<o.price){msg('YOU NEED $'+o.price+' (WALLET + BANK)','#f88',2);sfx('hurt');return;}
  let need=o.price;const w=Math.min(player.money,need);player.money-=w;need-=w;bank-=need;o.owned=true;sfx('level');msg('YOU BOUGHT '+o.name+'!','#ffe080',3);gainXP(50);saveGame();}
