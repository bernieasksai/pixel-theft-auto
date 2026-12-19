// ======================================================================
//  V2 SYSTEMS: POIs, interiors, shops, garages, phone, missions, rep
// ======================================================================
// An optional art tour starts a fresh solo sandbox. Never overwrite a normal game's save.
const artTour=(()=>{
  const u=new URLSearchParams(location.search);
  if(['host','join','p2','mp2host','mp2client','bot'].some(k=>u.has(k)))return '';
  const t=u.get('showcase');
  return t==='headlights'||t==='swim'||t==='beach'||t==='wardrobe'||t==='penthouse'||(t!=='pent'&&Object.hasOwn(cityArt.places,t))?t:'';
})();
const SAVE_KEY=video.testing?'pta_drive_trial':artTour?'pixeltheftauto_art_tour':'pixeltheftauto_v2';
Object.assign(player,{armor:0,maxHp:100,stam:100,swingT:0,hat:null,ammo:[Infinity,0,0,48,0,0,0],wp:3});
let bank=0,xp=0,skillPts=0,banklog=[],saveT=30,floaters=[];
const stats={hp:0,stam:0,melee:0,drive:0,aim:0};
const career={kills:0,cops:0,cars:0,robs:0,mugs:0,missions:0,deaths:0,busts:0};
let buffs={regen:0,dmg:0,stam:0},interior=null,menu=null,fade=null,gps=null,mission=null,offers=[];
let phone={open:false,app:'home',sel:0};
const prompts={E:null,R:null};
const STAT_DEF=[{k:'hp',name:'MAX HEALTH',desc:'+15 max HP per level'},{k:'stam',name:'STAMINA',desc:'Longer, faster sprinting'},{k:'melee',name:'MELEE',desc:'+20% melee damage'},
  {k:'drive',name:'DRIVING',desc:'Better grip and steering'},{k:'aim',name:'ACCURACY',desc:'Tighter bullet spread'}];
const HOOKER_FEE=50;
const POI_DEF={grocery:{label:'Grocery',col:'#30d060',glyph:'M',names:['24/7 MART','QUIK-E MART','CORNER MART']},
  gas:{label:'Gas Station',col:'#ffb020',glyph:'F',names:['GAS-N-GO','FUEL STOP']},
  clothing:{label:'Clothing',col:'#c080ff',glyph:'C',names:['THREADS','DRIP CITY']},
  gun:{label:'Gun Shop',col:'#ff3030',glyph:'G',names:['BANG BANG GUNS','LOCK & LOAD','IRON SIGHTS']},
  strip:{label:'Strip Club',col:'#ff40d0',glyph:'\u2665',names:['VELVET LOUNGE','NEON NIGHTS']},
  bank:{label:'Bank',col:'#40ff90',glyph:'$',names:['FIRST CITY BANK','GOLDVAULT BANK']},
  garage:{label:'Garage',col:'#40a8ff',glyph:'R',names:["JOE'S AUTO REPAIR","PRO TUNE GARAGE"]},
  chop:{label:'Chop Shop',col:'#ff6a10',glyph:'X',names:["VINNIE'S CHOP SHOP","RUSTY SALVAGE"]}};
const CONTACTS=[{name:'MAMA ROSA',role:'Runs deliveries',type:'delivery',col:'#ff9ac0',bio:'Owns half the bakeries in town. Her "bread" pays well. Do not ask what is inside.'},
  {name:'VINNIE',role:'Chop shop boss',type:'steal',col:'#ffa040',bio:'Needs specific rides for his clients. Bring them in clean.'},
  {name:'BIG LOU',role:'Mob enforcer',type:'hit',col:'#ff5050',bio:'Has a list of names. Your job is to make the list shorter.'},
  {name:'GHOST',role:'Getaway artist',type:'escape',col:'#90e8ff',bio:'Pays you to prove you can shake a police tail. Thinks it is a sport.'}];
const pois=[],atms=[],hookSpots=[];let redZone={cx:0,cy:0,r:1};

function genPOIs(){const rnd=mulberry32(4242),start={x:(5*P-1+.5)*T,y:(4*P+6+.5)*T},cands=[];
  for(const bd of buildings){const opts=[],mxT=Math.floor((bd.x0+bd.x1)/2/T),myT=Math.floor((bd.y0+bd.y1)/2/T),tx0=bd.x0/T,tx1=bd.x1/T-1,ty0=bd.y0/T,ty1=bd.y1/T-1;
    if(tileAt(mxT,ty0-1)===SIDE&&tileAt(mxT,ty0-2)===ROAD)opts.push({side:0,door:{x:(mxT+.5)*T,y:bd.y0},spot:{x:(mxT+.5)*T,y:bd.y0-16},n:[0,-1]});
    if(tileAt(mxT,ty1+1)===SIDE&&tileAt(mxT,ty1+2)===ROAD)opts.push({side:1,door:{x:(mxT+.5)*T,y:bd.y1},spot:{x:(mxT+.5)*T,y:bd.y1+16},n:[0,1]});
    if(tileAt(tx0-1,myT)===SIDE&&tileAt(tx0-2,myT)===ROAD)opts.push({side:2,door:{x:bd.x0,y:(myT+.5)*T},spot:{x:bd.x0-16,y:(myT+.5)*T},n:[-1,0]});
    if(tileAt(tx1+1,myT)===SIDE&&tileAt(tx1+2,myT)===ROAD)opts.push({side:3,door:{x:bd.x1,y:(myT+.5)*T},spot:{x:bd.x1+16,y:(myT+.5)*T},n:[1,0]});
    const cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2;if(opts.length)cands.push({bd,opts,d:Math.hypot(cx-start.x,cy-start.y),dist:districtAt(cx,cy)});}
  cands.sort((a,b)=>a.d-b.d);const used=new Set();
  const place=(type,filter,near)=>{const def=POI_DEF[type],same=pois.filter(p=>p.type===type);let pool=cands.filter(c=>!used.has(c.bd)&&(!filter||filter(c)));if(!pool.length)pool=cands.filter(c=>!used.has(c.bd));if(!pool.length)return;
    const list=near?pool.slice(0,8):pool;let ch=null;
    for(let k=0;k<60&&!ch;k++){const c=list[Math.floor(rnd()*list.length)];if(same.every(p=>Math.hypot(p.door.x-c.bd.x0,p.door.y-c.bd.y0)>1000))ch=c;}
    if(!ch)ch=list[0];used.add(ch.bd);const o=ch.opts[Math.floor(rnd()*ch.opts.length)];
    const poi={type,name:def.names[same.length%def.names.length],bd:ch.bd,side:o.side,door:o.door,spot:o.spot,n:o.n,empty:0,id:pois.length};
    ch.bd.poi=poi;ch.bd.heli=false;ch.bd.det=[];pois.push(poi);};
  place('gun',null,true);place('grocery',null,true);place('garage',null,true);place('chop',null,true);place('clothing',null,true);place('gas',null,true);
  place('bank',c=>c.dist===0,true);place('strip',c=>c.dist===1,false);
  place('gun',null,false);place('gun',null,false);place('grocery',null,false);place('grocery',null,false);place('gas',null,false);place('clothing',null,false);
  place('bank',c=>c.dist===0,false);place('strip',c=>c.dist===1,false);place('garage',null,false);place('chop',c=>c.dist===2,false);
  // red light district around first strip club
  const club=pois.find(p=>p.type==='strip');if(club){redZone={cx:club.door.x,cy:club.door.y,r:620};
    for(let by=0;by<B;by++)for(let bx=0;bx<B;bx++)for(const [mx,my] of [[2,2],[11,2],[2,11],[11,11]]){const tx=bx*P+mx,ty=by*P+my,x=(tx+.5)*T,y=(ty+.5)*T;
      if(tileAt(tx,ty)===SIDE&&Math.hypot(x-redZone.cx,y-redZone.cy)<520&&hookSpots.length<10)hookSpots.push({x,y,ped:null,cool:0,first:true});}}
  // ATMs on sidewalks against buildings
  const ac=[];for(let ty=1;ty<N-1;ty++)for(let tx=1;tx<N-1;tx++){if(tileAt(tx,ty)!==SIDE)continue;for(let d=0;d<4;d++)if(tileAt(tx+DX[d],ty+DY[d])===BLD){ac.push({x:(tx+.5)*T,y:(ty+.5)*T,d});break;}}
  const okA=a=>pois.every(p=>Math.hypot(p.spot.x-a.x,p.spot.y-a.y)>50)&&atms.every(b=>Math.hypot(b.x-a.x,b.y-a.y)>650);
  ac.sort((a,b)=>Math.hypot(a.x-start.x,a.y-start.y)-Math.hypot(b.x-start.x,b.y-start.y));for(const a of ac.slice(0,30))if(okA(a)){atms.push(a);break;}
  for(let k=0;k<400&&atms.length<16;k++){const a=ac[Math.floor(rnd()*ac.length)];if(okA(a))atms.push(a);}
  for(const a of atms){a.wx=a.x+DX[a.d]*11;a.wy=a.y+DY[a.d]*11;}
}
genPOIs();
function nearestPOI(type,x,y){let b=null,bd=1e18;for(const p of pois){if(type==='home'?!(p.type==='apt'&&p.owned):p.type!==type)continue;const d=Math.hypot(p.spot.x-x,p.spot.y-y);if(d<bd){bd=d;b=p;}}return b;}
function nearestATM(x,y){let b=null,bd=1e18;for(const a of atms){const d=Math.hypot(a.x-x,a.y-y);if(d<bd){bd=d;b=a;}}return b;}
