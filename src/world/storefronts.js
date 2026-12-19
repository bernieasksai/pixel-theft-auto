// v6b: realistic shop footprints.  A storefront (burger joint, pizza, bodega...) used to take a whole building, often a whole 8x8 block.
// Now the shop gets a storefront-sized box on the street side and the rest of its block becomes other buildings (taller offices /
// apartments, sometimes a little alley).  Bodegas are a low side shop on the ground floor of a bigger building.
// Pure data pass at load time: buildings stay axis-aligned rectangles on the tile grid, so collision / rendering cost is unchanged.
const BL8={small:['burger','pizza','taco','diner','cuban','seafood','video','bodega','laundry','pharm','gun','clothing','grocery','pawn','tackle','hardware'],
  annex:['bodega'],stats:{split:0,pieces:0,alleys:0,annex:0,skipped:0},log:[],shopPal:['#c8b8a0','#d0c0a8','#b8a890','#c0b0a0','#a8b8c0','#c8c0b0']};
function blMini(tx,ty,rgb){try{const m=mini.getContext('2d');m.fillStyle='rgb('+rgb.join(',')+')';m.fillRect(tx,ty,1,1);}catch(e){}}
function blSetTile(tx,ty,t){map[ty*N+tx]=t;const C={0:[150,150,150],1:[95,95,95],2:[44,48,58],3:[45,100,40],5:[80,80,84],6:[70,68,66]};if(C[t])blMini(tx,ty,C[t]);}
function blMakeB(tx,ty,w,h,o){const rnd=o.rnd,D=DISTRICTS[districtAt((tx+w/2)*T,(ty+h/2)*T)]||DISTRICTS[0],wall=o.wall||D.walls[Math.floor(rnd()*D.walls.length)];
  const ht=o.h!=null?o.h:(D.hmin+rnd()*(D.hmax-D.hmin));
  const bd={x0:tx*T,y0:ty*T,x1:(tx+w)*T,y1:(ty+h)*T,h:ht,floors:Math.max(1,Math.round(ht*10)),seed:(rnd()*1e6)|0,
    wN:shade(wall,.95),wS:shade(wall,.6),wE:shade(wall,.72),wW:shade(wall,.84),roof:shade(wall,1.2),rim:shade(wall,.88),det:[],heli:false,bl8:o.kind||'piece'};
  if(w>=2&&h>=2&&!o.noDet){const nd=1+Math.floor(rnd()*3);for(let i=0;i<nd;i++){const dw=10+rnd()*Math.min(20,w*T-36),dh=10+rnd()*Math.min(20,h*T-36);if(w*T-16-dw<4||h*T-16-dh<4)continue;
    bd.det.push({x:bd.x0+8+rnd()*(w*T-16-dw),y:bd.y0+8+rnd()*(h*T-16-dh),w:dw,h:dh,c:['#9a9a9a','#7a7a80','#b0b0a8','#606068','#8a8070'][Math.floor(rnd()*5)]});}}
  return bd;}
// split one shop building; returns true if split
function blSplit(o,rnd){const bd=o.bd;if(!bd||bd.nk||bd.garage||bd.rural||bd.ship5||bd.bl8)return false;
  const X0=bd.x0/T,Y0=bd.y0/T,X1=bd.x1/T,Y1=bd.y1/T;if(![X0,Y0,X1,Y1].every(Number.isInteger))return false;
  const s=o.side,vert=s===2||s===3,F=vert?Y1-Y0:X1-X0,Dp=vert?X1-X0:Y1-Y0,annex=BL8.annex.includes(o.type);
  if(!annex&&F<=4&&Dp<=4)return false;if(annex&&F<=3&&Dp<=2)return false;
  // facade coords (f along the street, d into the block) -> tile rect
  const R=(f0,f1,d0,d1)=>{let x0,x1,y0,y1;if(s===0){x0=X0+f0;x1=X0+f1;y0=Y0+d0;y1=Y0+d1;}else if(s===1){x0=X0+f0;x1=X0+f1;y0=Y1-d1;y1=Y1-d0;}
    else if(s===2){x0=X0+d0;x1=X0+d1;y0=Y0+f0;y1=Y0+f1;}else{x0=X1-d1;x1=X1-d0;y0=Y0+f0;y1=Y0+f1;}return{x:x0,y:y0,w:x1-x0,h:y1-y0};};
  let fw=annex?(F>=6?3:2):(F>=7?(rnd()<.5?3:4):Math.min(F,3)),dd=annex?2:3;if(fw>F)fw=F;
  if(Dp-dd===1||dd>Dp)dd=Math.min(Dp,annex?3:4);if(Dp-dd===1)dd=Dp;
  // where along the street: end of the facade at a block corner is preferred (room for a corner entrance), else near the old door
  const cornerAt=f=>{const r=R(f,f+1,0,1);const ox=s===2?-1:s===3?1:0,oy=s===0?-1:s===1?1:0;const sideF=vert?[[0,-1],[0,1]]:[[-1,0],[1,0]];
      const k=f===0?0:1,[ax,ay]=sideF[k];return tileAt(r.x+ax,r.y+ay)===SIDE&&tileAt(r.x+ox,r.y+oy)===SIDE&&tileAt(r.x+ax+ox,r.y+ay+oy)===SIDE;};
  const okA=a=>{const L=a,Rr=F-a-fw;const alL=!annex&&L>=3,alR=!annex&&Rr>=3;const l2=alL?L-1:L,r2=alR?Rr-1:Rr;return (l2===0||l2>=2)&&(r2===0||r2>=2);};
  let opts=[];for(let a=0;a<=F-fw;a++)if(okA(a))opts.push(a);if(!opts.length){fw=F;opts=[0];}
  let a;const corners=opts.filter(x=>(x===0&&cornerAt(0))||(x===F-fw&&cornerAt(F-1)));
  if(!annex&&corners.length&&rnd()<.65)a=corners[Math.floor(rnd()*corners.length)];
  else{const mid=Math.round(F/2-fw/2);opts.sort((p,q)=>Math.abs(p-mid)-Math.abs(q-mid));a=opts[Math.min(opts.length-1,Math.floor(rnd()*Math.min(2,opts.length)))];}
  const pieces=[],L=a,Rr=F-a-fw,alL=!annex&&L>=3,alR=!annex&&Rr>=3;
  const host=annex?{wall:DISTRICTS[districtAt((X0+X1)/2*T,(Y0+Y1)/2*T)].walls[Math.floor(rnd()*4)],h:Math.max(.26,bd.h)}:null;
  const add=(r,kind)=>{if(r.w<=0||r.h<=0)return;const b=blMakeB(r.x,r.y,r.w,r.h,Object.assign({rnd,kind},host||{}));if(!annex&&kind==='piece'&&rnd()<.35)b.h=Math.max(b.h,.3);b.floors=Math.max(1,Math.round(b.h*10));pieces.push(b);};
  if(L>0){if(alL){add(R(0,L-1,0,dd));for(const t of tilesOf(R(L-1,L,0,dd)))blSetTile(t[0],t[1],ALLEY);BL8.stats.alleys++;}else add(R(0,L,0,dd));}
  if(Rr>0){if(alR){add(R(a+fw+1,F,0,dd));for(const t of tilesOf(R(a+fw,a+fw+1,0,dd)))blSetTile(t[0],t[1],ALLEY);BL8.stats.alleys++;}else add(R(a+fw,F,0,dd));}
  if(Dp>dd){if(!annex&&F>=6&&Dp-dd>=3&&rnd()<.6){const k=2+Math.floor(rnd()*(F-3));add(R(0,k,dd,Dp));add(R(k,F,dd,Dp));}else add(R(0,F,dd,Dp));}
  // the shop itself: the old building object shrinks to the storefront (keeps every reference: poi.bd, missions...)
  const S=R(a,a+fw,0,dd);bd.x0=S.x*T;bd.y0=S.y*T;bd.x1=(S.x+S.w)*T;bd.y1=(S.y+S.h)*T;bd.bl8=annex?'annex':'shop';bd.heli=false;bd.det=[];
  bd.h=annex?.075:.1+rnd()*.05;bd.floors=1;if(!annex){const wl=BL8.shopPal[Math.floor(rnd()*BL8.shopPal.length)];bd.wN=shade(wl,.95);bd.wS=shade(wl,.6);bd.wE=shade(wl,.72);bd.wW=shade(wl,.84);bd.roof=shade(wl,1.15);bd.rim=shade(wl,.85);}
  else{const wl=host.wall;bd.wN=shade(wl,1.05);bd.wS=shade(wl,.68);bd.wE=shade(wl,.8);bd.wW=shade(wl,.92);bd.roof=shade('#b8b0a0',1);bd.rim=shade('#8a8270',1);bd.host8=pieces;}
  // door in the middle of the storefront
  const fm=a+fw/2;if(s===0||s===1){o.door={x:(X0+fm)*T,y:s===0?bd.y0:bd.y1};o.spot={x:o.door.x,y:o.door.y+(s===0?-16:16)};}
  else{o.door={x:s===2?bd.x0:bd.x1,y:(Y0+fm)*T};o.spot={x:o.door.x+(s===2?-16:16),y:o.door.y};}
  for(const b of pieces)buildings.push(b);
  for(let ty=S.y;ty<S.y+S.h;ty++)for(let tx=S.x;tx<S.x+S.w;tx++)blMini(tx,ty,annex?[96,84,70]:[78,74,90]);
  BL8.stats.split++;BL8.stats.pieces+=pieces.length;if(annex)BL8.stats.annex++;BL8.log.push([o.type,o.name,F+'x'+Dp,'->',S.w+'x'+S.h,pieces.length]);return true;}
function tilesOf(r){const a=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)a.push([x,y]);return a;}
(function blRun(){try{const rnd=mulberry32(6060);const _po=pois.slice().filter(o=>o.type!=="hardware").concat(pois.filter(o=>o.type==="hardware"));for(const o of _po){if(!BL8.small.includes(o.type))continue;if(!blSplit(o,o.type==="hardware"?(rnd.hw||(rnd.hw=mulberry32(6061))):rnd))BL8.stats.skipped++;}
  if(typeof chunkCache!=='undefined')chunkCache.clear();}catch(e){console.error('v6b split',e);}})();
