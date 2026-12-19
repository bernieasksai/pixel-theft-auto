// ---------------------------------------------------------------- shops
const POI5={video:{label:'Video Store',col:'#40a8ff',glyph:'V',names:['BLOCKBUSTED VIDEO','REWIND VIDEO','VHS PALACE']},
  pharm:{label:'Pharmacy',col:'#40e0a0',glyph:'+',names:['CVZ PHARMACY','WALGRINS','FARMACIA LUZ']},
  burger:{label:'Burger Joint',col:'#ffb020',glyph:'B',names:['BURGER QUEEN','PIXEL BURGER','CRUNCHY BURGER']},
  pizza:{label:'Pizza',col:'#ff6040',glyph:'Z',names:['NEON PIZZA','PIZZA PALACE','SLICE OF MIAMI']},
  taco:{label:'Taco Stand',col:'#ffe040',glyph:'T',names:['TACO LOCO','EL TACO FELIZ']},
  diner:{label:'Diner',col:'#ff8a8a',glyph:'D',names:['STARLITE DINER','24-HOUR DINER','DOCKSIDE DINER']},
  cuban:{label:'Cuban Cafe',col:'#ffa060',glyph:'C',names:['CAFE HAVANA','LA VENTANITA','CAFECITO 305']},
  seafood:{label:'Seafood',col:'#60d0ff',glyph:'F',names:["JOE'S STONE CRAB",'THE SALTY PELICAN']},
  court:{label:'Courthouse',col:'#f0e6c0',glyph:'J',names:['MIAMI-DADE COURTHOUSE']},
  hosp:{label:'Hospital',col:'#ff5050',glyph:'H',names:['MERCY HOSPITAL','JACKSON MEMORIAL']},
  pstation:{label:'Police Station',col:'#5a80ff',glyph:'P',names:['POLICE PRECINCT 1','POLICE PRECINCT 2']},
  laundry:{label:'Laundromat',col:'#a0c8ff',glyph:'L',names:['SUDS LAUNDROMAT','WASH-N-GO']},
  bodega:{label:'Bodega',col:'#80e040',glyph:'b',names:['BODEGA LA ESQUINA','MINI MARKET 305','BODEGA DEL SOL']},
  hotel:{label:'Hotel',col:'#ff80d0',glyph:'h',names:['THE PARK CENTRAL','THE CARLYLE','THE BRETON','THE TIDES']},
  club:{label:'Nightclub',col:'#d050ff',glyph:'N',names:['CLUB MANGO','NEON NIGHTS','CLUB VICE']},
  marina:{label:'Marina',col:'#40d8ff',glyph:'M',names:['BAYSIDE MARINA']}};
Object.assign(POI_DEF,POI5);
GPS_DEST.push(['hosp','Hospital'],['pharm','Pharmacy'],['burger','Burger Joint'],['pizza','Pizza'],['taco','Taco Stand'],['diner','Diner'],['cuban','Cuban Cafe'],['seafood','Seafood Restaurant'],
  ['video','Video Store'],['bodega','Bodega'],['laundry','Laundromat'],['hotel','Hotel'],['club','Nightclub'],['court','Courthouse (pay fines)'],['pstation','Police Station'],['marina','Marina (boats)']);
function v5PlacePOIs(){const rnd=mulberry32(305),cands=[];
  for(const bd of buildings){if(bd.poi||bd.ship5||bd.h<.09)continue;const opts=[],mxT=Math.floor((bd.x0+bd.x1)/2/T),myT=Math.floor((bd.y0+bd.y1)/2/T),tx0=bd.x0/T,tx1=bd.x1/T-1,ty0=bd.y0/T,ty1=bd.y1/T-1;
    if(!Number.isInteger(tx0)||!Number.isInteger(ty0)||!Number.isInteger(tx1)||!Number.isInteger(ty1))continue;
    if(tileAt(mxT,ty0-1)===SIDE&&tileAt(mxT,ty0-2)===ROAD)opts.push({side:0,door:{x:(mxT+.5)*T,y:bd.y0},spot:{x:(mxT+.5)*T,y:bd.y0-16},n:[0,-1]});
    if(tileAt(mxT,ty1+1)===SIDE&&tileAt(mxT,ty1+2)===ROAD)opts.push({side:1,door:{x:(mxT+.5)*T,y:bd.y1},spot:{x:(mxT+.5)*T,y:bd.y1+16},n:[0,1]});
    if(tileAt(tx0-1,myT)===SIDE&&tileAt(tx0-2,myT)===ROAD)opts.push({side:2,door:{x:bd.x0,y:(myT+.5)*T},spot:{x:bd.x0-16,y:(myT+.5)*T},n:[-1,0]});
    if(tileAt(tx1+1,myT)===SIDE&&tileAt(tx1+2,myT)===ROAD)opts.push({side:3,door:{x:bd.x1,y:(myT+.5)*T},spot:{x:bd.x1+16,y:(myT+.5)*T},n:[1,0]});
    const cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2;if(opts.length)cands.push({bd,opts,dist:districtAt(cx,cy),big:(bd.x1-bd.x0)*(bd.y1-bd.y0)>=40*T*T,cx,cy,od:opts.some(o=>o.n[0]===1&&o.spot.x>=190*T&&o.spot.x<194*T)});}
  const okSpot=s=>atms.every(a=>Math.hypot(a.x-s.x,a.y-s.y)>40)&&pois.every(p=>Math.hypot(p.spot.x-s.x,p.spot.y-s.y)>60);
  const place=(type,f,of)=>{const def=POI_DEF[type],same=pois.filter(p=>p.type===type);const pool=cands.filter(c=>!c.bd.poi&&f(c));if(!pool.length){V5.log.push('noplace:'+type);return null;}
    let ch=null,op=null;for(let k=0;k<80&&!ch;k++){const c=pool[Math.floor(rnd()*pool.length)];if(!same.every(p=>Math.hypot(p.door.x-c.cx,p.door.y-c.cy)>700))continue;const oo=c.opts.filter(o=>okSpot(o.spot)&&(!of||of(o)));if(!oo.length)continue;ch=c;op=oo[Math.floor(rnd()*oo.length)];}
    if(!ch){ch=pool[0];op=ch.opts.find(o=>!of||of(o))||ch.opts[0];}const o={type,name:def.names[same.length%def.names.length],bd:ch.bd,side:op.side,door:op.door,spot:op.spot,n:op.n,empty:0,id:pois.length,v5:true};
    ch.bd.poi=o;ch.bd.heli=false;ch.bd.det=[];pois.push(o);return o;};
  const D=d=>d===8?OD:c=>c.dist===d,DS=(...a)=>c=>a.includes(c.dist),OD=c=>c.od;
  const PL=[['court',c=>c.dist===0&&c.big&&c.cx>24*T&&c.cy>20*T],['hosp',c=>c.dist===3&&c.big],['pstation',D(0)],['video',D(1)],['video',DS(2,3)],['pharm',D(0)],['pharm',D(3)],['burger',D(0)],['burger',D(2)],
    ['pizza',D(1)],['pizza',D(3)],['taco',D(2)],['diner',D(1)],['cuban',D(3)],['laundry',D(1)],['bodega',D(2)],['bodega',D(1)],['hotel',D(0)],['club',D(0)],['bank',D(2)],
    ['marina',c=>c.dist===6],['seafood',DS(6,5)],['hosp',D(5)],['bank',D(5)],['pstation',D(5)],['pizza',D(5)],['diner',D(9)],['laundry',D(9)],['taco',D(9)],
    ['hotel',D(8)],['hotel',D(8)],['hotel',D(7)],['hotel',D(8)],['club',D(8)],['club',D(7)],['cuban',D(8)],['cuban',D(7)],['seafood',D(8)],['video',D(7)],['pharm',D(7)],['burger',D(8)],['taco',D(8)],['bodega',D(7)],['diner',D(7)]];
  for(const [t,f] of PL){if(f===OD)place(t,f,o=>o.n[0]===1);else place(t,f);}
  const court=pois.find(p=>p.type==='court');if(court){const b=court.bd;b.wN='#e8e2cc';b.wS='#a8a290';b.wE='#c0baa6';b.wW='#d4cebA';b.roof='#efe8d0';b.rim='#bdb6a0';}
  for(const p of pois)if(p.v5&&p.type==='hotel'&&!p.bd.neon5)p.bd.neon5=pick(['#ff40c0','#40f0ff']);}
v5PlacePOIs();
poiPrompt3=hookify('poiPrompt3',poiPrompt3);
hookWrap('poiPrompt3','v5m.poiPrompt3',(o=>function(q,d,cand){
  if(q.type==='court'){const cost=finePrice5();cand('E',d,stars<=0?'Courthouse (your record is clean)':stars>=4?'Courthouse - too hot to pay fines (lose some stars first)':'Pay your fines ($'+cost+') - clears your wanted level',payFines5);return true;}
  if(q.type==='pstation'){cand('E',d,'Police station (staff only)',()=>msg(stars>0?'BAD IDEA WITH COPS AFTER YOU':'STAFF ONLY','#9cf',1.4));return true;}
  return o(q,d,cand);}));
function finePrice5(){return 250+stars*350;}
function payFines5(){if(stars<=0){msg('YOUR RECORD IS CLEAN','#8f8',1.5);return;}if(stars>=4){msg('TOO HOT - THE JUDGE WON\'T SEE YOU','#f88',2);return;}
  const nearCop=peds.some(p=>p.cop&&!p.dead&&Math.hypot(p.x-player.x,p.y-player.y)<200);if(nearCop){msg('NOT WITH A COP ON YOUR TAIL','#f88',1.6);return;}
  const cost=finePrice5();if(player.money<cost){msg('NOT ENOUGH CASH ($'+cost+')','#f88',1.6);sfx('hurt');return;}
  addMoney(-cost);heat=0;stars=0;lastSeen=99;V5.stats.fines++;msg('FINES PAID  -$'+cost+'  WANTED LEVEL CLEARED','#8f8',2.4);sfx('cash');}
const SHOP5={video:'store',pharm:'store',burger:'food',pizza:'food',taco:'food',diner:'rest',cuban:'rest',seafood:'rest',bodega:'store',laundry:'laundry',hotel:'hotel',club:'club',hosp:'hosp',marina:'marina'};
const ROB5={video:[150,420],pharm:[250,600],burger:[120,320],pizza:[120,320],taco:[90,260],diner:[150,380],cuban:[150,380],seafood:[250,550],bodega:[120,350]};
shopItems=hookify('shopItems',shopItems);
hookWrap('shopItems','v5m.shopItems',(o=>function(q){const t=q.type;if(!SHOP5[t])return o(q);const it=[],p=player;
  const food=(n,pr,hp,fx,note)=>it.push({label:n,price:pr,note,act:buy(pr,()=>{heal(hp);if(fx)fx();V5.stats.meals++;msg(n.toUpperCase()+(hp?' +'+hp+' HP':''),'#8f8',1.4);})});
  if(t==='burger'){food('Fries',5,10);food('Pixel burger',12,25);food('Double combo',20,45);food('Milkshake',6,8,()=>buffs.stam=Math.max(buffs.stam,30),'Unlimited sprint 30s');}
  else if(t==='pizza'){food('Slice',4,10);food('Calzone',14,30);food('Large pie',24,50);}
  else if(t==='taco'){food('Taco',3,8);food('Burrito',10,25);food('Nachos grande',16,40);}
  else if(t==='diner'){food('Coffee + pie',8,15,()=>buffs.stam=Math.max(buffs.stam,40),'Unlimited sprint 40s');food('Big breakfast',18,45);food('Steak + eggs',30,65);}
  else if(t==='cuban'){food('Cafecito',3,5,()=>buffs.stam=Math.max(buffs.stam,60),'Unlimited sprint 60s');food('Cuban sandwich',11,30);food('Ropa vieja plate',26,60);}
  else if(t==='seafood'){food('Conch fritters',12,25);food('Fish tacos',18,40);food('Stone crab platter',60,100,()=>{p.hp=Math.max(p.hp,hpMax());},'Full heal');}
  else if(t==='pharm'){food('Painkillers',40,40);food('First-aid kit',110,0,()=>{p.hp=Math.max(p.hp,hpMax());},'Full heal');food('Energy pills',30,5,()=>buffs.stam=Math.max(buffs.stam,90),'Unlimited sprint 90s');
    food('Bandages',15,15);}
  else if(t==='bodega'){food('Snack',4,8);food('Empanada',6,15);food('Energy drink',20,10,()=>buffs.stam=Math.max(buffs.stam,60),'Unlimited sprint 60s');
    it.push({label:'Lotto ticket',price:5,note:'Feeling lucky?',act:buy(5,()=>{const r=R();if(r<.02){addMoney(500);msg('WINNER +$500','#ff0',2.5);}else msg('NO LUCK','#aaa',1);})});}
  else if(t==='video'){for(const [n,pr,x] of[['Rent an action movie',5,3],['Rent a heist movie',5,4],['Buy a video game',40,10]])it.push({label:n,price:pr,note:'+'+x+' XP',act:buy(pr,()=>{gainXP(x);msg(n.toUpperCase(),'#8cf',1.4);})});}
  return it;}));
startRobbery=hookify('startRobbery',startRobbery);
hookWrap('startRobbery','v5m.startRobbery',(o=>function(r){o(r);const t=r.poi&&r.poi.type;if(r.rob&&ROB5[t]&&!r.rob._v5){r.rob._v5=1;r.rob.total=ri(ROB5[t][0],ROB5[t][1]);V5.stats.robs=(V5.stats.robs||0)+1;}}));
function rentBoat5(kind,price){return buy(price,()=>{const ms=M5.moor.filter(m=>m.zone==='marina'&&m.kind!=='police');let m=ms.find(m=>!m.c||!cars.includes(m.c))||ms[0];
  if(m.c&&cars.includes(m.c))m.c._gone=true;cars=cars.filter(c=>!c._gone);const c=makeBoat(kind,m.x,m.y,m.a);c.everPlayer=true;c.rented=true;cars.push(c);m.c=null;
  msg('YOUR '+CAR_TYPES[kind].name+' IS AT THE DOCK','#8cf',2.2);});}
function v5Room(o){const t=o.type,k=SHOP5[t],col=POI_DEF[t].col;const r={poi:o,type:t,w:340,h:220,props:[],npcs:[],spots:[],deco:[],fx:[],tracers:[],floor:['#e6e4da','#dcd9cc'],wall:'#5a6a7a',rob:null,alarmed:false,clerkDead:false};
  const P_=(x,y,w,h,kind,c,solid)=>r.props.push({x,y,w,h,kind,c,solid:solid!==false});
  const store=(lbl,shirt,robbable)=>{P_(110,38,130,16,'counter','#7a5a3a');P_(200,40,14,9,'register','#888',false);r.clerk=npc(175,26,'clerk',{shirt:shirt||'#2a7a3a'});r.npcs.push(r.clerk);
    r.spots.push({x:175,y:72,r:26,key:'E',label:lbl||'Order at the counter',act:()=>openShop(o),cond:()=>!r.rob&&!r.clerkDead&&!r.clerk.hostile});
    if(robbable!==false)r.spots.push({x:175,y:72,r:26,key:'R',label:()=>r.clerkDead?'Loot the register':'Rob the place'+(player.wp===0?' (need a weapon)':''),act:()=>startRobbery(r),cond:()=>!r.rob&&o.empty<gtime});};
  const tables=(c)=>{for(const [x,y] of[[60,120],[60,175],[280,120],[280,175],[170,165]])P_(x-10,y-10,20,20,'table',c||'#7a5030');};
  if(k==='store'||k==='food'||k==='rest'){
    if(t==='video'){store('Rent / buy at the counter','#2040a0');r.floor=['#1a1a3a','#20204a'];r.wall='#2a2a6a';for(const y of[100,145,185])for(const x of[30,200])P_(x,y,110,12,'shelf','#3050a0');P_(300,60,30,20,'tvon','#222');
      r.deco.push({kind:'neon',x:90,c:'#40a8ff',text:'VIDEO'},{kind:'poster',x:250,c:'#f44',text:'NEW!'});}
    else if(t==='pharm'){store('Pharmacy counter','#f0f0f0');r.floor=['#f0f0ec','#e6e6e0'];r.wall='#3a8a7a';r.props[0].kind='glass';r.props[0].c='#9cd';for(const y of[100,150])for(const x of[30,200])P_(x,y,110,12,'shelf','#c8c8d0');P_(318,70,14,120,'fridge','#9ad');
      r.deco.push({kind:'neon',x:80,c:'#40e0a0',text:'+ RX'},{kind:'poster',x:260,c:'#3a6',text:'FLU SHOTS'});}
    else if(t==='bodega'){store('Shop at the counter','#c04020');r.wall='#a05a2a';for(const y of[100,150])for(const x of[30,190])P_(x,y,120,14,'shelf','#8a8a90');P_(318,70,14,120,'fridge','#9ad');r.deco.push({kind:'poster',x:60,c:'#fd0',text:'LOTTO'},{kind:'poster',x:270,c:'#e33',text:'CAFE'});}
    else{store(k==='rest'?'Order a meal':'Order at the counter',t==='burger'?'#d02020':t==='pizza'?'#2a8a2a':t==='taco'?'#e08020':'#303030');tables(k==='rest'?'#6a3a24':'#c03030');
      r.floor=t==='diner'?['#e8e8e8','#202020']:k==='rest'?['#a07850','#946c46']:['#e8d8c0','#d8c8b0'];r.wall=t==='cuban'?'#c06030':t==='seafood'?'#2a6a8a':t==='diner'?'#c02838':'#8a4a2a';
      if(k==='rest')for(const x of[30,300])P_(x,40,20,60,'sofa',t==='diner'?'#c02838':'#5a2a20');
      r.deco.push({kind:'neon',x:90,c:col,text:o.name.slice(0,12)},{kind:'clock',x:260});}}
  else if(k==='laundry'){r.floor=['#dfe6ee','#d2dae4'];r.wall='#4a6a9a';for(let i=0;i<6;i++)P_(30+i*48,30,36,30,'fridge','#e8eef4');for(let i=0;i<4;i++)P_(60+i*60,140,40,14,'shelf','#aab');
    r.spots.push({x:175,y:90,r:30,key:'E',label:'Wash your clothes ($10) - lose a little heat',act:buy(10,()=>startFade('SPIN CYCLE...',()=>{if(stars<=1){heat=Math.max(0,heat-80);}gainXP(1);msg(stars<=1?'FRESH CLOTHES - HARDER TO RECOGNISE':'FRESH CLOTHES','#8cf',2);},1))});
    r.deco.push({kind:'neon',x:120,c:col,text:'SUDS'});}
  else if(k==='hotel'){r.w=360;r.h=230;r.floor=['#e8d8c8','#dccab8'];r.wall='#c86a9a';P_(120,36,120,16,'counter','#e0c080');r.npcs.push(npc(180,24,'clerk',{shirt:'#802050'}));P_(30,120,60,20,'sofa','#40a0a0');P_(270,120,60,20,'sofa','#40a0a0');
    P_(20,60,16,16,'plant','#3a7');P_(324,60,16,16,'plant','#3a7');
    r.spots.push({x:180,y:72,r:28,key:'E',label:'Rent a room ($90): sleep, full health, save',act:buy(90,()=>startFade('ZZZ...',()=>{player.hp=Math.max(player.hp,hpMax());buffs.regen=Math.max(buffs.regen,30);const ok=saveGame();msg(ok?'WELL RESTED  (GAME SAVED)':'WELL RESTED  (SAVE FAILED)',ok?'#8f8':'#f88',2.4);},1.4))});
    r.deco.push({kind:'neon',x:110,c:col,text:o.name.replace('THE ','')},{kind:'clock',x:260});}
  else if(k==='club'){r.w=380;r.h=250;r.floor=['#1a0a2a','#24103a'];r.wall='#300850';P_(150,70,90,70,'stage','#6020a0');P_(30,50,20,150,'bar','#4a2040');r.npcs.push(npc(14,120,'bartender',{shirt:'#111',a:0}));
    r.bouncer=npc(222,236,'bouncer',{shirt:'#111',hp:90,a:-PI/2});r.npcs.push(r.bouncer);
    clubShow.cast(r);
    r.spots.push({x:62,y:120,r:22,key:'E',label:'Buy a mojito ($15)',act:buy(15,()=>{heal(12);buffs.dmg=Math.max(buffs.dmg,20);msg('MOJITO  +DMG 20s','#fc8');})});
    r.spots.push({x:195,y:150,r:26,key:'E',label:'Hit the dance floor',act:()=>startFade('DANCING...',()=>{buffs.stam=Math.max(buffs.stam,60);gainXP(2);msg('YOU OWNED THE DANCE FLOOR','#f8c',2);},1)});
    r.spots.push({x:300,y:60,r:22,key:'E',label:'VIP bottle service ($200)',act:buy(200,()=>{buffs.regen=Math.max(buffs.regen,60);buffs.dmg=Math.max(buffs.dmg,60);gainXP(6);msg('VIP!  REGEN + DMG 60s','#ffa040',2.4);})});
    P_(280,40,60,20,'sofa','#a02060');r.deco.push({kind:'neon',x:110,c:'#ff40d0',text:o.name.replace('CLUB ','')},{kind:'neon',x:290,c:'#40e0ff',text:'DJ'});}
  else if(k==='hosp'){r.w=380;r.h=240;r.floor=['#f2f4f4','#e6eaea'];r.wall='#6a9aa8';P_(130,40,120,16,'counter','#d8d8e0');r.npcs.push(npc(190,26,'clerk',{shirt:'#f0f0f0'}));
    for(let i=0;i<4;i++)P_(30+i*90,150,40,60,'bed','#e8eef4');
    r.spots.push({x:190,y:76,r:28,key:'E',label:'Get treated ($150): full health + armour patch',act:buy(150,()=>startFade('TREATMENT...',()=>{player.hp=Math.max(player.hp,hpMax());player.armor=Math.max(player.armor||0,25);msg('PATCHED UP','#8f8',2);},1.2))});
    r.deco.push({kind:'neon',x:100,c:'#ff4040',text:'+ ER'},{kind:'clock',x:280});}
  else if(k==='marina'){r.floor=['#d8c8a8','#ccbc9c'];r.wall='#2a6a8a';P_(110,38,130,16,'counter','#8a6a44');r.npcs.push(npc(175,26,'clerk',{shirt:'#20a0c0'}));P_(20,80,16,16,'plant','#3a7');
    r.spots.push({x:140,y:76,r:24,key:'E',label:'Rent a jet ski ($60)',act:rentBoat5('jetski',60)});
    r.spots.push({x:210,y:76,r:24,key:'E',label:'Rent a speedboat ($150)',act:rentBoat5('speedboat',150)});
    r.deco.push({kind:'neon',x:90,c:col,text:'MARINA'},{kind:'poster',x:260,c:'#3af',text:'BOATS'});}
  r.door={x:r.w/2,y:r.h-4};r.spots.push({x:r.w/2,y:r.h-12,r:18,key:'E',label:'Exit to the street',act:exitInterior});return r;}
buildRoom=hookify('buildRoom',buildRoom);
hookWrap('buildRoom','v5m.buildRoom',(o=>function(q){if(SHOP5[q.type])return v5Room(q);return o(q);}));
// ---------------------------------------------------------------- beach peds
hookWrap('spawnPed','v5m.spawnPed',(o=>function(r0,r1){o(r0,r1);const d0=distAt5(focus.x,focus.y);if(R()<(d0===12?.6:.35)){const d=d0;if(d===7||d===8||d===12){const s=ringTile(r0,r1,t=>t===SAND);if(s){const p=makePed(s.x+rr(-8,8),s.y+rr(-8,8),false);p.beach=true;peds.push(p);}}}}));
// ---------------------------------------------------------------- debug / tests
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get m5(){return{V5,M5,ROUTES5,makeBoat,spawnCopBoat5,spawnCruiser5,v5Moor,waterAt5,seaAt5,solidAt,
  get WMODE(){return WMODE;},BRIDGE5,RAIL5,FOAM5,wakes5,POI5,SEA,SAND,DOCK,payFines5,finePrice5,v5Room,distAt5};}}));
