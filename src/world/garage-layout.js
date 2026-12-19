// ======================================================================
//  v6g: MULTI-LEVEL PARKING GARAGE (geometry + level system core)
//  A 10x10-tile, 3-deck garage (ground + deck 2 + open-air roof) replaces
//  one Downtown block. Every car / ped / the player carries .lvl (0..2) and
//  ._gz (draw height). tileAt() reads the level grid while an entity on an
//  upper level is being updated (LVC), so collision, wandering and bullets
//  all work per level. Straight ramps move you between decks.
//  Wrappers (update/draw hooks) live in v6h so they sit outermost.
// ======================================================================
const GAR={list:[],drawing:false,active:false,dim:.24,stats:{built:0},H:[0,.13,.26],tick:0};
// local layout (10x10). 1 = solid at that level.  Ramp A: lane x7-8 rows 3-6, ground(south) -> deck 2(north).
// Ramp B: lane x1-2 rows 3-6, deck 2(north) -> roof(south).
const GAR_SOLID=[
  (x,y)=>(x>=6&&y<=2)||((x===6||x===9)&&y>=3&&y<=6),
  (x,y)=>((x===6||x===9||x===0||x===3)&&y>=3&&y<=6)||(x>=7&&y>=7)||(x<=2&&y>=7),
  (x,y)=>((x===0||x===3)&&y>=3&&y<=6)||(x<=2&&y<=2)];
function garBuild(){if(GAR.list.length)return;try{
  const names=DISTRICTS.map(d=>d.name),sx=5*P-1,sy=4*P+6;
  const want=[['DOWNTOWN','DOWNTOWN GARAGE'],['BAYSIDE','BAYSIDE GARAGE'],['SOUTH BEACH','BEACH GARAGE']];
  for(const [dn,label] of want){if(GAR.list.length>=2)break;if(dn!=='DOWNTOWN'&&GAR.list.length>=2)break;let best=null,bd=1e18;
    for(let ry=1;ry<N-12;ry++)for(let rx=1;rx<N-12;rx++){// ring origin: a 10x10 square whose outer ring is all sidewalk
      if(map[ry*N+rx]!==SIDE)continue;if(names[distAt5((rx+5)*T,(ry+5)*T)]!==dn)continue;
      let ok=true;for(let i=0;i<10&&ok;i++){if(map[ry*N+rx+i]!==SIDE||map[(ry+9)*N+rx+i]!==SIDE||map[(ry+i)*N+rx]!==SIDE||map[(ry+i)*N+rx+9]!==SIDE)ok=false;}
      if(!ok)continue;// roads all round, interior has no water / sea
      for(let i=0;i<10&&ok;i++){if(map[(ry-1)*N+rx+i]!==ROAD||map[(ry+10)*N+rx+i]!==ROAD||map[(ry+i)*N+rx-1]!==ROAD||map[(ry+i)*N+rx+10]!==ROAD)ok=false;}
      for(let y=1;y<9&&ok;y++)for(let x=1;x<9;x++){const t=map[(ry+y)*N+rx+x];if(t===WATER||t===SEA||t===ROAD||(typeof BRIDGE5!=='undefined'&&BRIDGE5&&BRIDGE5[(ry+y)*N+rx+x]))ok=false;}
      if(!ok)continue;const X0=rx*T,Y0=ry*T,X1=X0+10*T,Y1=Y0+10*T,inR=(x,y,m)=>x>X0-m&&x<X1+m&&y>Y0-m&&y<Y1+m;
      for(const b of buildings)if(b.x0<X1&&b.x1>X0&&b.y0<Y1&&b.y1>Y0&&(b.poi||b.heli||b.garage))ok=false;
      for(const o of pois)if((o.spot&&inR(o.spot.x,o.spot.y,8))||(o.door&&inR(o.door.x,o.door.y,8)))ok=false;
      if(typeof atms!=='undefined')for(const a of atms)if(inR(a.x,a.y,8))ok=false;for(const c of cams)if(inR(c.x,c.y,20))ok=false;
      if(!ok)continue;const d=(rx+5-sx)**2+(ry+5-sy)**2;if(d<14*14)continue;if(d<bd){bd=d;best={rx,ry};}}
    if(!best)continue;const {rx,ry}=best,X0=rx*T,Y0=ry*T,X1=X0+10*T,Y1=Y0+10*T;
    // clear the block: buildings, trees, lot slots
    for(let i=buildings.length-1;i>=0;i--){const b=buildings[i];if(b.x0<X1&&b.x1>X0&&b.y0<Y1&&b.y1>Y0)buildings.splice(i,1);}
    for(let i=trees.length-1;i>=0;i--){const t=trees[i];if(t.x>X0-4&&t.x<X1+4&&t.y>Y0-4&&t.y<Y1+4)trees.splice(i,1);}
    for(let i=lotSlots.length-1;i>=0;i--){const t=lotSlots[i];if(t.x>X0&&t.x<X1&&t.y>Y0&&t.y<Y1)lotSlots.splice(i,1);}
    const G={id:GAR.list.length,label,dn,tx0:rx,ty0:ry,w:10,h:10,x0:X0,y0:Y0,x1:X1,y1:Y1,cx:X0+5*T,cy:Y0+5*T,H:GAR.H,grid:[],stalls:[],peds:[],seen:false};
    for(let L=0;L<3;L++){const gg=new Uint8Array(100);for(let y=0;y<10;y++)for(let x=0;x<10;x++)gg[y*10+x]=GAR_SOLID[L](x,y)?1:0;G.grid.push(gg);}
    for(let y=0;y<10;y++)for(let x=0;x<10;x++)map[(ry+y)*N+rx+x]=G.grid[0][y*10+x]?BLD:LOT;
    const U=(u,v)=>({x:X0+u*T,y:Y0+v*T});
    G.ramps=[{lo:0,x0:X0+7*T,x1:X0+9*T,y0:Y0+3*T,y1:Y0+7*T,dir:-1,lane:8,
        bot:U(8,8.3),botIn:U(8,6),top:U(8,1.4),topIn:U(8,4)},
      {lo:1,x0:X0+1*T,x1:X0+3*T,y0:Y0+3*T,y1:Y0+7*T,dir:1,lane:2,
        bot:U(2,1.4),botIn:U(2,4),top:U(2,8.3),topIn:U(2,6)}];
    G.exit=U(8,11.6);G.exits=[U(8,11.6),U(-1.6,5),U(5,-1.6)];
    // parked stalls per deck (u,v in tiles, a angle)
    const ST=[[0,1.0,1.3,PI/2],[0,2.4,1.3,-PI/2],[0,3.8,1.3,PI/2],[0,1.2,8.3,-PI/2],[0,4.2,8.3,PI/2],
      [1,3.7,8.4,-PI/2],[1,5.3,8.4,PI/2],[1,4.6,0.6,0],
      [2,7.4,1.3,PI/2],[2,8.8,1.3,-PI/2],[2,8.8,4.3,PI/2],[2,8.8,6.0,-PI/2],[2,0.9,8.3,0]];
    for(const [L,u,v,a] of ST)G.stalls.push({lvl:L,x:X0+u*T,y:Y0+v*T,a,car:null,filled:false});
    G.pedSpots=[[1,4.5,5.0],[1,9.4,0.7],[2,7.6,5.2],[2,7.6,7.4],[2,7.2,3.3]].map(([L,u,v])=>({lvl:L,x:X0+u*T,y:Y0+v*T,ped:null}));
    G.tok={x:X0+9.5*T,y:Y0+7.5*T,tx:rx+9,ty:ry+7,lvl:2};
    // v6j: roof jump on the north parapet, fed by a straight north-bound runway down the middle of the roof (x4-6, rows 9->1: ~8 tiles,
    // clear of both ramp lanes and the stalls); you launch over the street into the park across the road
    G.kick={x:X0+5*T,y:Y0+1.05*T,w:84,h:40,cd:0,dx:0,dy:-1};G.runway={x0:X0+4*T,x1:X0+6*T,y0:Y0+1.7*T,y1:Y0+10*T};
    // pseudo-building so it joins the far-to-near building sort
    const pb={x0:X0,y0:Y0,x1:X1,y1:Y1,h:GAR.H[2],floors:3,seed:777+G.id,det:[],garage:G,wN:'#8c9098',wS:'#8c9098',wE:'#7c8088',wW:'#7c8088',roof:'#6e7178',rim:'#55585e'};
    buildings.push(pb);G.bd=pb;GAR.list.push(G);
    // minimap: grey deck with a lighter rim
    try{const m=mini.getContext('2d');m.fillStyle='rgb(118,122,132)';m.fillRect(rx,ry,10,10);m.fillStyle='rgb(160,164,172)';m.fillRect(rx,ry,10,1);m.fillRect(rx,ry+9,10,1);m.fillRect(rx,ry,1,10);m.fillRect(rx+9,ry,1,10);}catch(e){}}
  GAR.stats.built=GAR.list.length;if(typeof chunkCache!=='undefined')chunkCache.clear();}catch(e){console.error('v6g build',e);}}
garBuild();
function garAt(x,y,pad){pad=pad||0;for(const G of GAR.list)if(x>=G.x0-pad&&x<G.x1+pad&&y>=G.y0-pad&&y<G.y1+pad)return G;return null;}
// tile lookup on an upper level (only called while LVC>0)
function garTile(tx,ty){for(const G of GAR.list){const x=tx-G.tx0,y=ty-G.ty0;if(x>=0&&y>=0&&x<10&&y<10)return G.grid[LVC][y*10+x]?BLD:LOT;}return BLD;}
// level + draw height from position (ramps move you between decks)
function garRampTick(e){const G=garAt(e.x,e.y,0);if(!G){if(e.lvl)e.lvl=0;e._gz=0;e._rmp=null;return;}
  const L=e.lvl|0;let on=null;for(const r of G.ramps)if((L===r.lo||L===r.lo+1)&&e.x>=r.x0&&e.x<r.x1&&e.y>=r.y0&&e.y<r.y1){on=r;break;}
  if(on){let z=on.dir<0?(on.y1-e.y)/(on.y1-on.y0):(e.y-on.y0)/(on.y1-on.y0);z=Math.max(0,Math.min(1,z));e.lvl=z>=.5?on.lo+1:on.lo;e._gz=G.H[on.lo]+(G.H[on.lo+1]-G.H[on.lo])*z;e._rmp=on;}
  else{e._gz=G.H[L]||0;e._rmp=null;}}
// where something on level L should head to reach level TL (ramp waypoints); returns a point at least 60px ahead
// same deck, but e is still in a ramp lane: walk out of the lane end first (the lane walls block a straight line)
function garLaneOut(G,e,L,me){for(const r of G.ramps){if(r.lo!==L&&r.lo+1!==L)continue;const inL=q=>q.x>=r.x0-4&&q.x<=r.x1+4&&q.y>=r.y0-4&&q.y<=r.y1+4;
    if(!(e._rmp===r||inL(e))||inL(me))continue;const p=r.lo===L?r.bot:r.top,dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<10)return null;const k=Math.max(60,d)/d;return{x:e.x+dx*k,y:e.y+dy*k};}return null;}
function garRoute(G,e,L,TL){let p;
  // zone in front of a ramp end: the lane, up to 2.6 tiles beyond that end
  const zone=(r,bottom)=>{if(e.x<r.x0-6||e.x>r.x1+6)return false;const ye=(r.dir<0)===bottom?r.y1:r.y0,out=(r.dir<0)===bottom?1:-1,d=(e.y-ye)*out;return d>=-4&&d<=2.6*T;};
  if(TL>L){const r=G.ramps.find(r=>r.lo===L);if(!r)return null;if(e._rmp===r)p=r.top;else if(zone(r,true))p=r.botIn;else p=r.bot;}
  else{const r=G.ramps.find(r=>r.lo===L-1);if(!r)return null;if(e._rmp===r)p=r.bot;else if(zone(r,false))p=r.topIn;else p=r.top;}
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,k=Math.max(60,d)/d;return{x:e.x+dx*k,y:e.y+dy*k};}
