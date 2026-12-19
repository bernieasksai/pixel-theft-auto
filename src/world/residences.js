// ======================= V3: wardrobe, burglary, pawn, safehouse =======================
Object.assign(POI_DEF,{pawn:{label:'Pawn Shop',col:'#e0b040',glyph:'P',names:['LUCKY PAWN','CASH 4 GOLD','SECOND CHANCE PAWN']},
  apt:{label:'Apartment',col:'#ffe080',glyph:'H',names:['YOUR PLACE','SKYLINE PENTHOUSE']},
  house:{label:'House',col:'#c09060',glyph:'h',names:['HOUSE']}});
GPS_DEST.push(['home','Your Apartment'],['pawn','Pawn Shop'],['house','House (to rob)']);
const STREETS=['ELM ST','OAK AVE','MAPLE DR','BIRCH LN','CEDAR CT','PINE ST','WILLOW WAY','ASH BLVD','LINDEN RD','POPLAR ST'];
const APT_PRICE=6000;
let stash={cash:0,items:[],ammo:[0,0,0,0,0,0,0]},garages={},tools={lockpick:false,bag:false},wardrobe=new Set();
function genPOIs3(){const rnd=mulberry32(777),start={x:(5*P-1+.5)*T,y:(4*P+6+.5)*T},cands=[];
  for(const bd of buildings){if(bd.poi)continue;const opts=[],mxT=Math.floor((bd.x0+bd.x1)/2/T),myT=Math.floor((bd.y0+bd.y1)/2/T),tx0=bd.x0/T,tx1=bd.x1/T-1,ty0=bd.y0/T,ty1=bd.y1/T-1;
    if(tileAt(mxT,ty0-1)===SIDE&&tileAt(mxT,ty0-2)===ROAD)opts.push({side:0,door:{x:(mxT+.5)*T,y:bd.y0},spot:{x:(mxT+.5)*T,y:bd.y0-16},n:[0,-1]});
    if(tileAt(mxT,ty1+1)===SIDE&&tileAt(mxT,ty1+2)===ROAD)opts.push({side:1,door:{x:(mxT+.5)*T,y:bd.y1},spot:{x:(mxT+.5)*T,y:bd.y1+16},n:[0,1]});
    if(tileAt(tx0-1,myT)===SIDE&&tileAt(tx0-2,myT)===ROAD)opts.push({side:2,door:{x:bd.x0,y:(myT+.5)*T},spot:{x:bd.x0-16,y:(myT+.5)*T},n:[-1,0]});
    if(tileAt(tx1+1,myT)===SIDE&&tileAt(tx1+2,myT)===ROAD)opts.push({side:3,door:{x:bd.x1,y:(myT+.5)*T},spot:{x:bd.x1+16,y:(myT+.5)*T},n:[1,0]});
    const cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2;if(opts.length)cands.push({bd,opts,d:Math.hypot(cx-start.x,cy-start.y),dist:districtAt(cx,cy),area:(bd.x1-bd.x0)*(bd.y1-bd.y0)/(T*T)});}
  cands.sort((a,b)=>a.d-b.d);const used=new Set();
  const farFrom=(c,type,min)=>pois.every(p=>(type&&p.type!==type)||Math.hypot(p.door.x-c.bd.x0,p.door.y-c.bd.y0)>min);
  const place=(type,pool,name,min)=>{pool=pool.filter(c=>!used.has(c.bd));let ch=null;for(let k=0;k<80&&!ch;k++){const c=pool[Math.floor(rnd()*pool.length)];if(c&&farFrom(c,type,min))ch=c;}
    if(!ch)return null;used.add(ch.bd);const o=ch.opts[Math.floor(rnd()*ch.opts.length)];
    const poi={type,name,bd:ch.bd,side:o.side,door:o.door,spot:o.spot,n:o.n,empty:0,id:pois.length};ch.bd.poi=poi;ch.bd.heli=false;if(type!=='house')ch.bd.det=[];pois.push(poi);return poi;};
  const home=place('apt',cands.slice(0,10),'YOUR PLACE',0);if(home){home.starter=true;home.owned=true;}
  const pent=place('apt',cands.filter(c=>c.dist===0&&c.bd.h>.5),'SKYLINE PENTHOUSE',0);if(pent){pent.price=APT_PRICE;pent.big=true;}
  for(let i=0;i<3;i++)place('pawn',cands.slice(i?0:0,i?cands.length:14),POI_DEF.pawn.names[i],900);
  const res=cands.filter(c=>(c.dist===1||c.dist===3)&&c.area<=24);const res2=cands.filter(c=>c.area<=20);
  for(let i=0;i<30;i++){const o=place('house',i<22?res:res2,(ri(1,99)*10+i%10)+' '+STREETS[i%STREETS.length],170);
    if(o){o.locked=rnd()<.6;o.alarm=rnd()<.25;o.seed=(rnd()*1e6)|0;o.unlockT=0;o.visits=0;}}}
genPOIs3();
