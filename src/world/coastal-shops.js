// ---------------------------------------------------------------- v5b: the beach (sunbathers, volleyball, sandcastles, sand driving)
function v5Castle(d){const s=d.s;g.save();g.translate(d.x,d.y);g.scale(s,s);g.fillStyle='rgba(120,90,50,.3)';g.fillRect(-7,-5,15,12);g.fillStyle='#c8a468';g.fillRect(-6,-6,12,11);g.fillStyle='#d8b87a';
  for(const [x,y] of[[-6,-6],[3,-6],[-6,2],[3,2]])g.fillRect(x,y,3,3);g.fillStyle='#b08a50';g.fillRect(-2,-2,4,4);g.fillStyle='#ff4060';g.fillRect(-.3,-5,.8,3);g.fillRect(.5,-5,2,1.2);g.restore();}
hookWrap('drawWorldOverlays','v5m.drawWorldOverlays.2',(o=>function(){o();setWorld(.05);g.lineWidth=1;for(const n of M5.beach?M5.beach.nets:[]){if(!inView(n.x,n.y,70))continue;g.fillStyle='#e0e0e0';g.fillRect(n.x-28,n.y-1,56,2);
    g.strokeStyle='rgba(30,30,30,.55)';for(let x=-26;x<=26;x+=4){g.beginPath();g.moveTo(n.x+x,n.y-1.5);g.lineTo(n.x+x,n.y+1.5);g.stroke();}g.fillStyle='#555';g.fillRect(n.x-30,n.y-2,3,4);g.fillRect(n.x+27,n.y-2,3,4);
    const bx=n.x+Math.sin(gtime*1.3)*14,by=n.y+Math.cos(gtime*.7)*30;g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.arc(bx+2,by+2,2.2,0,TAU);g.fill();setWorld(.05+Math.abs(Math.sin(gtime*1.4))*.08);g.fillStyle='#fff';g.beginPath();g.arc(bx,by,2.2,0,TAU);g.fill();g.fillStyle='#ffd040';g.fillRect(bx-2.2,by-.5,4.4,1);setWorld(.05);}
  setWorld(0);}));
const SANDV5={stats:{sandFrames:0}};
carPhysics=hookify('carPhysics',carPhysics);
hookWrap('carPhysics','v5m.carPhysics',(o=>function(c,dt){o(c,dt);if(c.boat||c.sink>0)return;const t=tileW(c.x,c.y);if(t!==SAND)return;SANDV5.stats.sandFrames++;
  const sp=Math.hypot(c.vx,c.vy),cap=c.max*.4;let k=Math.exp(-1.4*dt);if(sp>cap)k*=Math.exp(-2.6*dt*(sp-cap)/Math.max(1,sp));c.vx*=k;c.vy*=k;
  if(sp>40&&R()<dt*30)addP(c.x-Math.cos(c.a)*c.L/2+rr(-4,4),c.y-Math.sin(c.a)*c.L/2+rr(-4,4),-c.vx*.15+rr(-25,25),-c.vy*.15+rr(-25,25),rr(.3,.6),3,pick(['#d8bc84','#e6cc98','#c8a870']),false);}));
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get beach(){return{SANDV5,WET5,M5,distAt5,SAND,SEA};}}));

// v8t: Bait & Tackle shops on the coast (placed before v6b so they get real storefronts + signs like other small shops).
POI_DEF.tackle={label:'Bait & Tackle',col:'#3ad0a0',glyph:'H',names:['REEL DEAL TACKLE','HOOKED BAIT & TACKLE','SALTY DOG TACKLE']};
SHOP5.tackle='store';ROB5.tackle=[150,420];
GPS_DEST.push(['tackle','Bait & Tackle shop']);
const V8T={log:[],placed:[]};
function v8tPlace(targets,relax){const cands=[];
  for(const bd of buildings){if(bd.poi||bd.ship5||bd.garage||bd.rural||bd.h<(relax?.05:.09))continue;const tx0=bd.x0/T,tx1=bd.x1/T-1,ty0=bd.y0/T,ty1=bd.y1/T-1;
    if(![tx0,tx1,ty0,ty1].every(Number.isInteger))continue;const mxT=Math.floor((bd.x0+bd.x1)/2/T),myT=Math.floor((bd.y0+bd.y1)/2/T),opts=[];const S1=t=>t===SIDE||relax&&t!==BLD&&t!==WATER&&t!==SEA,S2=t=>t===ROAD||relax&&(t===SIDE||t===DOCK||t===SAND);
    if(S1(tileAt(mxT,ty0-1))&&S2(tileAt(mxT,ty0-2)))opts.push({side:0,door:{x:(mxT+.5)*T,y:bd.y0},spot:{x:(mxT+.5)*T,y:bd.y0-16},n:[0,-1]});
    if(S1(tileAt(mxT,ty1+1))&&S2(tileAt(mxT,ty1+2)))opts.push({side:1,door:{x:(mxT+.5)*T,y:bd.y1},spot:{x:(mxT+.5)*T,y:bd.y1+16},n:[0,1]});
    if(S1(tileAt(tx0-1,myT))&&S2(tileAt(tx0-2,myT)))opts.push({side:2,door:{x:bd.x0,y:(myT+.5)*T},spot:{x:bd.x0-16,y:(myT+.5)*T},n:[-1,0]});
    if(S1(tileAt(tx1+1,myT))&&S2(tileAt(tx1+2,myT)))opts.push({side:3,door:{x:bd.x1,y:(myT+.5)*T},spot:{x:bd.x1+16,y:(myT+.5)*T},n:[1,0]});
    if(!opts.length)continue;const w=0;const cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2;cands.push({bd,opts,cx,cy,dist:districtAt(cx,cy),wet:w});}
  const okSpot=s=>atms.every(a=>Math.hypot(a.x-s.x,a.y-s.y)>40)&&pois.every(p=>Math.hypot(p.spot.x-s.x,p.spot.y-s.y)>60)&&(!relax||LAMP.list.every(l=>Math.hypot(l.x-s.x,l.y-s.y)>=40));
  // one shop near each fishing area (same tile coords as the v5f fishing spots): marina docks, beach surf, port piers
  const def=POI_DEF.tackle;
  for(const [tn,tx,ty] of targets){const X=tx*T,Y=ty*T;
    let pool=cands.filter(c=>!c.bd.poi&&V8T.placed.every(p=>Math.hypot(p.door.x-c.cx,p.door.y-c.cy)>900)).map(c=>({c,d:Math.hypot(c.cx-X,c.cy-Y)})).sort((a,b)=>a.d-b.d).slice(0,4);
    if(!pool.length){V8T.log.push('noplace:'+tn);continue;}
    let ch=null,op=null;for(const e of pool){const c=e.c;const oo=c.opts.filter(o=>okSpot(o.spot));if(!oo.length)continue;ch=c;oo.sort((a,b)=>Math.hypot(a.spot.x-X,a.spot.y-Y)-Math.hypot(b.spot.x-X,b.spot.y-Y));op=oo[0];break;}
    if(!ch){V8T.log.push('nospot:'+tn);continue;}
    const o={type:'tackle',name:def.names[V8T.placed.length%def.names.length],bd:ch.bd,side:op.side,door:op.door,spot:op.spot,n:op.n,empty:0,id:pois.length,v5:true,v8:true,area:tn};
    ch.bd.poi=o;ch.bd.heli=false;ch.bd.det=[];pois.push(o);V8T.placed.push(o);V8T.log.push(o.name+'@'+tn+'/'+DISTRICTS[ch.dist].name+' '+Math.round(o.door.x/T)+','+Math.round(o.door.y/T));}}
// marina shop now (gets a v6b storefront); beach + pier shops go on v6b's small pieces / pier sheds (v8i calls v8tLate)
try{v8tPlace([['MARINA',165,84]],false);}catch(e){V8T.log.push('err:'+e);console.error(e);}
v5Room=hookify('v5Room',v5Room);
hookWrap('v5Room','v8t.v5Room',(o=>function(q){if(q.type!=='tackle')return o(q);
  const r={poi:q,type:'tackle',w:340,h:220,props:[],npcs:[],spots:[],deco:[],fx:[],tracers:[],floor:['#d6e8e2','#c8ddd6'],wall:'#2a6a7a',rob:null,alarmed:false,clerkDead:false};
  const P_=(x,y,w,h,kind,c,solid)=>r.props.push({x,y,w,h,kind,c,solid:solid!==false});
  P_(110,38,130,16,'counter','#7a5a3a');P_(200,40,14,9,'register','#888',false);r.clerk=npc(175,26,'clerk',{shirt:'#2a8a6a'});r.npcs.push(r.clerk);
  r.spots.push({x:175,y:72,r:26,key:'E',label:'Rods, reels, bait + sell fish',act:()=>openShop(q),cond:()=>!r.rob&&!r.clerkDead&&!r.clerk.hostile});
  r.spots.push({x:175,y:72,r:26,key:'R',label:()=>r.clerkDead?'Loot the register':'Rob the place'+(player.wp===0?' (need a weapon)':''),act:()=>startRobbery(r),cond:()=>!r.rob&&q.empty<gtime});
  for(const y of[100,150])for(const x of[30,190])P_(x,y,120,14,'shelf','#5a7a6a');P_(318,70,14,120,'fridge','#9ad');P_(8,60,12,110,'shelf','#8a5a30');
  r.deco.push({kind:'neon',x:90,c:'#3ad0a0',text:'BAIT & TACKLE'},{kind:'poster',x:270,c:'#3af',text:'LIVE BAIT'});
  r.door={x:r.w/2,y:r.h-4};r.spots.push({x:r.w/2,y:r.h-12,r:18,key:'E',label:'Exit to the street',act:exitInterior});return r;}));
function v8tLate(){try{v8tPlace([['BEACH',202,60],['PIERS',70,174]],true);const rnd=mulberry32(809);
  for(const o of V8T.placed){if(o.area==='MARINA')continue;const bd=o.bd;let split=false;if(!bd.bl8){try{split=blSplit(o,rnd);}catch(e){V8T.log.push('split:'+e);}}
    if(!split){bd.bl8='shop';bd.h=Math.max(bd.h,.1);bd.floors=1;bd.det=[];}
    const wl=o.area==='PIERS'?'#7fb8a8':'#9fd0c0';bd.wN=shade(wl,.95);bd.wS=shade(wl,.6);bd.wE=shade(wl,.72);bd.wW=shade(wl,.84);bd.roof=shade('#c8b890',1);bd.rim=shade('#a89870',1);
    // keep the door clear of streetlights (lamps were placed before this shop existed): slide it along the storefront
    const lampNear=sp=>LAMP.list.some(l=>Math.hypot(l.x-sp.x,l.y-sp.y)<40);if(lampNear(o.spot)){const vert=o.n[0]!==0,lo=vert?bd.y0:bd.x0,hi=vert?bd.y1:bd.x1;
      for(const off of[T,-T,2*T,-2*T,T/2,-T/2]){const d={x:o.door.x+(vert?0:off),y:o.door.y+(vert?off:0)},sp={x:o.spot.x+(vert?0:off),y:o.spot.y+(vert?off:0)},c=vert?d.y:d.x;
        if(c<lo+T*.5||c>hi-T*.5||lampNear(sp))continue;o.door=d;o.spot=sp;V8T.log.push('door-slide:'+o.name+' '+off);break;}}
    V8T.log.push('late:'+o.name+(split?' split':'')+' '+Math.round((bd.x1-bd.x0)/T)+'x'+Math.round((bd.y1-bd.y0)/T)+(lampNear(o.spot)?' LAMP!':''));}}catch(e){V8T.log.push('err2:'+e);console.error(e);}}

// v9h: hardware stores (placed before v6b so they get real storefronts + signs, like the v8t tackle shops).
POI_DEF.hardware={label:'Hardware store',col:'#ff8a20',glyph:'W',names:['SAWGRASS SUPPLY']};
SHOP5.hardware='store';ROB5.hardware=[180,480];
GPS_DEST.push(['hardware','Hardware store']);
const V9H={log:[],placed:[]};
function v9hPlace(targets,relax,avoid){const cands=[];
  for(const bd of buildings){if(bd.poi||bd.ship5||bd.garage||bd.rural||bd.h<(relax?.05:.09))continue;const tx0=bd.x0/T,tx1=bd.x1/T-1,ty0=bd.y0/T,ty1=bd.y1/T-1;
    if(![tx0,tx1,ty0,ty1].every(Number.isInteger))continue;const mxT=Math.floor((bd.x0+bd.x1)/2/T),myT=Math.floor((bd.y0+bd.y1)/2/T),opts=[];const S1=t=>t===SIDE||relax&&t!==BLD&&t!==WATER&&t!==SEA,S2=t=>t===ROAD||relax&&(t===SIDE||t===DOCK||t===SAND);
    if(S1(tileAt(mxT,ty0-1))&&S2(tileAt(mxT,ty0-2)))opts.push({side:0,door:{x:(mxT+.5)*T,y:bd.y0},spot:{x:(mxT+.5)*T,y:bd.y0-16},n:[0,-1]});
    if(S1(tileAt(mxT,ty1+1))&&S2(tileAt(mxT,ty1+2)))opts.push({side:1,door:{x:(mxT+.5)*T,y:bd.y1},spot:{x:(mxT+.5)*T,y:bd.y1+16},n:[0,1]});
    if(S1(tileAt(tx0-1,myT))&&S2(tileAt(tx0-2,myT)))opts.push({side:2,door:{x:bd.x0,y:(myT+.5)*T},spot:{x:bd.x0-16,y:(myT+.5)*T},n:[-1,0]});
    if(S1(tileAt(tx1+1,myT))&&S2(tileAt(tx1+2,myT)))opts.push({side:3,door:{x:bd.x1,y:(myT+.5)*T},spot:{x:bd.x1+16,y:(myT+.5)*T},n:[1,0]});
    if(!opts.length)continue;const cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2;if(avoid&&avoid.some(([ax,ay,r])=>Math.hypot(cx-ax*T,cy-ay*T)<r*T))continue;cands.push({bd,opts,cx,cy,dist:districtAt(cx,cy)});}
  const okSpot=s=>atms.every(a=>Math.hypot(a.x-s.x,a.y-s.y)>40)&&pois.every(p=>Math.hypot(p.spot.x-s.x,p.spot.y-s.y)>60);
  for(const [tn,tx,ty,name] of targets){const X=tx*T,Y=ty*T;
    const pool=cands.filter(c=>!c.bd.poi&&V9H.placed.every(p=>Math.hypot(p.door.x-c.cx,p.door.y-c.cy)>900)).map(c=>({c,d:Math.hypot(c.cx-X,c.cy-Y)})).sort((a,b)=>a.d-b.d).slice(0,6);
    let ch=null,op=null;for(const e of pool){if(e.d>30*T)break;const oo=e.c.opts.filter(o=>okSpot(o.spot));if(!oo.length)continue;ch=e.c;op=oo[0];break;}
    if(!ch){V9H.log.push('nospot:'+tn);continue;}
    const o={type:'hardware',name,bd:ch.bd,side:op.side,door:op.door,spot:op.spot,n:op.n,empty:0,id:pois.length,v5:true,v9h:true,area:tn};
    ch.bd.poi=o;ch.bd.heli=false;ch.bd.det=[];pois.push(o);V9H.placed.push(o);V9H.log.push(name+'@'+tn+'/'+(DISTRICTS[ch.dist]||{}).name+' '+Math.round(o.door.x/T)+','+Math.round(o.door.y/T));}}
try{v9hPlace([['INDUSTRIAL',30,92,'SAWGRASS SUPPLY'],['OLD TOWN',92,30,'HAMMER TIME TOOLS'],['RIVERSIDE',92,92,'NAILED IT!']]);v9hPlace([["DOCKS",105,158,"MIAMI VISE"]],true,[[70,174,22]]);/* keep clear of the pier tackle shop site */}catch(e){V9H.log.push('err:'+e);console.error(e);}
hookWrap('v5Room','v9h.v5Room',(o=>function(q){if(q.type!=='hardware')return o(q);
  const r={poi:q,type:'hardware',w:340,h:220,props:[],npcs:[],spots:[],deco:[],fx:[],tracers:[],floor:['#e2dccf','#d4cdbd'],wall:'#7a4a20',rob:null,alarmed:false,clerkDead:false};
  const P_=(x,y,w,h,kind,c,solid)=>r.props.push({x,y,w,h,kind,c,solid:solid!==false});
  P_(110,38,130,16,'counter','#8a6a40');P_(200,40,14,9,'register','#888',false);r.clerk=npc(175,26,'clerk',{shirt:'#e07a20'});r.npcs.push(r.clerk);
  r.spots.push({x:175,y:72,r:26,key:'E',label:'Tools, chainsaws + fuel',act:()=>openShop(q),cond:()=>!r.rob&&!r.clerkDead&&!r.clerk.hostile});
  r.spots.push({x:175,y:72,r:26,key:'R',label:()=>r.clerkDead?'Loot the register':'Rob the place'+(player.wp===0?' (need a weapon)':''),act:()=>startRobbery(r),cond:()=>!r.rob&&q.empty<gtime});
  for(const y of[100,150])for(const x of[30,190])P_(x,y,120,14,'shelf','#8a7a5a');P_(318,60,14,130,'shelf','#6a5030');P_(8,60,12,110,'shelf','#6a5030');
  r.deco.push({kind:'neon',x:90,c:'#ff8a20',text:'HARDWARE'},{kind:'poster',x:270,c:'#fc3',text:'CHAINSAWS'});
  r.door={x:r.w/2,y:r.h-4};r.spots.push({x:r.w/2,y:r.h-12,r:18,key:'E',label:'Exit to the street',act:exitInterior});return r;}));
