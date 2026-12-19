// ======================================================================
//  v5m: MIAMI - map generation helpers (loaded before v4a so genRoads4
//  can call them). East: Bayside mainland, Biscayne Bay + marina,
//  causeways to a South Beach barrier island (Collins Ave / Ocean Drive,
//  beach, Atlantic). South: Port of Miami (containers, cranes, piers).
// ======================================================================
var WMODE=0,BRIDGE5=null,RAIL5=null,FOAM5=null,PRE5=null,WET5=null;
const SEA=9,SAND=10,DOCK=11,V5X0=146,V5Y0=146;
const M5={bay:[160,175],isl:{x0:176,x1:203,y0:20,y1:131},ocean:204,marina:{x0:160,x1:168,y0:77,y1:94},
  deco:[],moor:[],cranes:[],ship:null,stats:{}};
// line spans (in line indices) for the 18x18 block map
function v5Span(ax,i){
  if(ax==='v'){if(i<=10)return[2,5,8,10].includes(i)?[0,14]:[0,10];if(i===12||i===13)return[2,14];if(i===15||i===16)return[2,10];return null;}
  if(i<=10)return[2,4,6,8,10].includes(i)?[0,16]:[0,10];if(i>=12&&i<=14)return[2,13];return null;}
function distAt5(x,y){const tx=x/T,ty=y/T;if(tx<122&&ty<122)return(tx<61?0:1)+(ty<61?0:2);
  if(tx>=150&&tx<170&&ty>=75&&ty<97)return 6;
  if(tx>=196&&tx<206&&ty>=20&&ty<132)return 12;
  if(tx>=206)return 11;
  if(tx>=192&&tx<206&&ty>=18&&ty<136)return 8;
  if(tx>=174&&tx<192&&ty>=18&&ty<136)return 7;
  if(ty>=146&&ty<172&&tx<160)return 9;
  if(tx>=144&&tx<160&&ty<146)return 5;
  if(tx<146&&ty<146)return 4;
  return 10;}
function v5Fill(x0,y0,x1,y1,t,keepRoad){for(let y=Math.max(0,y0);y<=Math.min(N-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(N-1,x1);x++){const k=y*N+x;if(keepRoad&&map[k]===ROAD)continue;map[k]=t;}}
function v5Ground(){
  DISTRICTS.push({name:'BAYSIDE',park:0,lot:0,water:0,hmin:.3,hmax:.6,big:0,walls:['#8fb4c8']},{name:'MARINA',park:0,lot:0,water:0,hmin:.1,hmax:.2,big:0,walls:['#e0e0d8']},
    {name:'SOUTH BEACH',park:0,lot:0,water:0,hmin:.12,hmax:.24,big:0,walls:['#f4b8c8']},{name:'OCEAN DRIVE',park:0,lot:0,water:0,hmin:.12,hmax:.24,big:0,walls:['#a8e6d8']},
    {name:'PORT OF MIAMI',park:0,lot:0,water:0,hmin:.08,hmax:.14,big:0,walls:['#7a8088']},{name:'BISCAYNE BAY',park:0,lot:0,water:0,hmin:.1,hmax:.1,big:0,walls:['#888']},
    {name:'ATLANTIC OCEAN',park:0,lot:0,water:0,hmin:.1,hmax:.1,big:0,walls:['#888']},
    {name:'SOUTH BEACH SANDS',park:0,lot:0,water:0,hmin:.1,hmax:.1,big:0,walls:['#f4b8c8']});
  for(let ty=0;ty<N;ty++)for(let tx=0;tx<N;tx++)if(tx>=V5X0||ty>=V5Y0)map[ty*N+tx]=SEA;
  v5Fill(144,0,159,170,GRASS);          // Bayside mainland (+ Biscayne Blvd column)
  v5Fill(0,146,159,170,LOT);            // port land
  const I=M5.isl;v5Fill(I.x0,I.y0,I.x1,I.y1,SAND);v5Fill(I.x0+2,I.y0+2,195,I.y1-2,GRASS);
  PRE5=map.slice();}
function v5AfterCarve(){BRIDGE5=new Uint8Array(N*N);RAIL5=new Uint8Array(N*N);let nb=0;
  for(let k=0;k<N*N;k++)if(PRE5[k]===SEA&&map[k]===ROAD){BRIDGE5[k]=1;nb++;}
  for(let ty=1;ty<N-1;ty++)for(let tx=1;tx<N-1;tx++){const k=ty*N+tx;if(!BRIDGE5[k])continue;for(const d of[-N,N,-1,1]){const j=k+d;if(map[j]===SEA)RAIL5[j]=1;}}
  M5.stats.bridgeTiles=nb;}
function v5Nodes(){for(const nd of NODES){if(!(nd.ix>=12||nd.iy>=13))continue;nd.city=true;nd.stopBack=T;
    const h=hash2(nd.ix*7+3,nd.iy*13+5);nd.ctrl=(nd.V.major||nd.H.major)?'light':(h<.7?'stop':'none');}}
// ---------------------------------------------------------------- dressing
function v5Dress(){const rnd=mulberry32(5150),rp=a=>a[Math.floor(rnd()*a.length)];
  const STY={
    deco:{walls:['#f4b8c8','#a8e6d8','#f6e3a1','#c9b8f0','#9fd8f0','#f8f4ec','#ffcba4','#b8f0c8'],h:[.13,.24],neon:.75,roof:1.12},
    glass:{walls:['#8fb4c8','#a0a8b8','#d8dce0','#6a90a8','#b8c8d0'],h:[.3,.62],neon:.15,roof:1.08,heli:.35},
    ware:{walls:['#7a8088','#5a6a7a','#8a7a60','#6a7068','#9a9080'],h:[.08,.13],neon:0,roof:1.05},
    box:{walls:['#c03020','#2050a0','#2a8040','#d08020','#808890','#a02060','#e0c030'],h:[.055,.085],neon:0,roof:1.18}};
  const addB=(x,y,w,h,st,extra)=>{v5Fill(x,y,x+w-1,y+h-1,BLD);const wall=rp(st.walls);const ht=st.h[0]+rnd()*(st.h[1]-st.h[0]);
    const bd=Object.assign({x0:x*T,y0:y*T,x1:(x+w)*T,y1:(y+h)*T,h:ht,floors:Math.max(1,Math.round(ht*10)),seed:(rnd()*1e6)|0,
      wN:shade(wall,.95),wS:shade(wall,.6),wE:shade(wall,.72),wW:shade(wall,.84),roof:shade(wall,st.roof),rim:shade(wall,.88),det:[],heli:false,m5:true},extra||{});
    if(rnd()<st.neon)bd.neon5=rp(['#ff40c0','#40f0ff','#ffe040','#80ff60','#ff8040','#c070ff']);
    if(st.heli&&w*h>=40&&rnd()<st.heli)bd.heli=true;
    else if(st!==STY.box){const nd=1+Math.floor(rnd()*3);for(let i=0;i<nd;i++){const dw=10+rnd()*16,dh=10+rnd()*16;if(bd.x1-bd.x0-16-dw<4||bd.y1-bd.y0-16-dh<4)continue;
      bd.det.push({x:bd.x0+8+rnd()*(bd.x1-bd.x0-16-dw),y:bd.y0+8+rnd()*(bd.y1-bd.y0-16-dh),w:dw,h:dh,c:rp(['#9a9a9a','#7a7a80','#b0b0a8','#606068','#8a8070'])});}}
    buildings.push(bd);return bd;};
  const palm=(x,y)=>{if(tileW(x,y)===ROAD||tileW(x,y)===BLD)return;trees.push({x,y,r:6,c:rp(['#2f8a3a','#3a9a40','#2a7a34']),palm:true,rot:rnd()*TAU});};
  // a block: sidewalk ring + buildings split along the long axis with alleys
  const block=(x0,y0,x1,y1,st,opt)=>{opt=opt||{};v5Fill(x0,y0,x1,y1,SIDE,true);const ix0=x0+1,iy0=y0+1,ix1=x1-1,iy1=y1-1;if(ix1<ix0||iy1<iy0)return;
    v5Fill(ix0,iy0,ix1,iy1,opt.ground||ALLEY);const W=ix1-ix0+1,H=iy1-iy0+1,vert=H>=W,len=vert?H:W;let u=0;
    while(u<len){let L=opt.seg?opt.seg(rnd):5+Math.floor(rnd()*5);if(len-u-L<4)L=len-u;
      if(opt.gapEvery&&rnd()<opt.gapEvery&&L>3){/* courtyard / lot */const a=vert?[ix0,iy0+u,W,L]:[ix0+u,iy0,L,H];if(opt.lot)opt.lot(...a);}
      else if(vert)addB(ix0,iy0+u,W,L,st);else addB(ix0+u,iy0,L,H,st);u+=L+1;}};
  const HR=[[26,47],[50,70],[75,95],[98,119],[122,143]];
  // ---- Bayside mainland (Brickell-style towers) x 146..155
  for(const [y0,y1] of HR)block(146,y0,155,y1,STY.glass);
  for(const [y0,y1] of[[146,155],[158,167]])block(146,y0,155,y1,STY.ware);
  v5Fill(146,0,157,23,GRASS,true);// Bayfront Park
  for(let i=0;i<14;i++)palm((146.5+rnd()*11)*T,(1+rnd()*21)*T);
  // waterfront promenade + palms
  for(let y=0;y<=170;y++)for(const x of[158,159]){const k=y*N+x;if(map[k]!==ROAD)map[k]=SIDE;}
  for(let y=1;y<170;y+=3)palm(159.6*T,(y+.5)*T);
  for(let y=26;y<168;y+=4)palm(146.5*T,(y+.5)*T);   // Biscayne Blvd palms
  // Biscayne Blvd west kerb (county side) gets a sidewalk too
  for(let y=24;y<=169;y++){const k=y*N+143;if(map[k]!==ROAD&&map[k]!==BLD)map[k]=SIDE;}
  // ---- marina: boardwalk + finger piers, boats moored in the slips
  const Mr=M5.marina;v5Fill(Mr.x0,Mr.y0,Mr.x0+1,Mr.y1,DOCK);
  for(const fy of[80,85,90])v5Fill(Mr.x0+2,fy,Mr.x1,fy,DOCK);
  for(const fy of[80,85,90])for(const s of[-1,1])for(let i=0;i<2;i++){const cx=(Mr.x0+3.6+i*2.9)*T,cy=fy*T+(s<0?-9:T+9);M5.moor.push({x:cx,y:cy,a:0,kind:null,zone:'marina'});}
  M5.moor.push({x:(Mr.x0+3.6)*T,y:95*T+10,a:0,kind:'police',zone:'marina'});
  // ---- island: Collins Ave (VL15) / Ocean Drive (VL16), art-deco blocks, beach
  const I=M5.isl;
  for(const [y0,y1] of HR.slice(0,4))block(182,y0,191,y1,STY.deco,{seg:r=>4+Math.floor(r()*4)});
  for(let y=I.y0+2;y<=I.y1-2;y++){for(const x of[179,194]){const k=y*N+x;if(map[k]!==ROAD)map[k]=SIDE;}const k=y*N+195;if(map[k]!==ROAD)map[k]=DOCK;}
  for(let y=I.y0;y<=I.y1;y++)for(let x=196;x<=I.x1;x++){const k=y*N+x;if(map[k]!==ROAD)map[k]=SAND;}
  for(let y=I.y0;y<=I.y1;y++)for(const x of[176,177]){const k=y*N+x;if(map[k]!==ROAD)map[k]=SAND;}
  for(let y=I.y0+2;y<I.y1-1;y+=3){palm(194.55*T,(y+.5)*T);palm(178.5*T,(y+.5)*T);}
  for(let i=0;i<10;i++)palm((183+rnd()*8)*T,(123+rnd()*6)*T);
  // beach dressing: lifeguard towers, umbrellas, towels
  const LGC=['#ff5a8a','#40d0e0','#ffd040','#8a60ff','#ff8a30','#60e070'];
  for(let y=I.y0+6,i=0;y<I.y1-4;y+=15,i++)M5.deco.push({k:'guard',x:200.3*T,y:(y+.5)*T,c:LGC[i%LGC.length]});
  for(let i=0;i<46;i++){const x=(196.6+rnd()*5.8)*T,y=(I.y0+1+rnd()*(I.y1-I.y0-2))*T;M5.deco.push({k:rnd()<.55?'umb':'towel',x,y,c:rp(['#ff4060','#40a0ff','#ffe040','#40e090','#ff9a30','#f0f0f0','#d050ff']),a:rnd()*PI});}
  // jet skis on the sand (rental) + a couple of boats tied up on the bay side of the island
  M5.moor.push({x:204*T+6,y:61*T,a:PI/2,kind:'jetski',zone:'beach'},{x:204*T+6,y:62.6*T,a:PI/2,kind:'jetski',zone:'beach'},{x:204*T+6,y:104*T,a:PI/2,kind:'jetski',zone:'beach'});
  v5Fill(173,60,175,60,DOCK);M5.moor.push({x:174*T,y:60*T-9,a:PI,kind:'speedboat',zone:'island'},{x:174*T,y:61*T+9,a:PI,kind:'fishing',zone:'island'});
  // ---- port: container yards, warehouses, quay apron, piers, a cargo ship + cranes
  const PX=[[0,23],[26,59],[62,95],[98,119],[122,143]];
  for(const [x0,x1] of PX)for(const [y0,y1] of[[146,155],[158,167]]){v5Fill(x0,y0,x1,y1,SIDE,true);v5Fill(x0+1,y0+1,x1-1,y1-1,LOT);
    const W=x1-x0-1;if(rnd()<.4&&W>=12){addB(x0+2,y0+2,Math.min(14,W-2),6,STY.ware);}
    else for(let yy=y0+2;yy<=y1-3;yy+=3)for(let xx=x0+2;xx<=x1-4;xx+=5)if(rnd()<.78)addB(xx,yy,3+(rnd()<.5?1:0),1,STY.box);}
  for(let x=0;x<=159;x++){const k=170*N+x;if(map[k]!==ROAD)map[k]=SIDE;}
  for(const px of[30,70,136])v5Fill(px,171,px+1,178,DOCK);
  for(const px of[30,70,136])for(const s of[-1,1])M5.moor.push({x:(px+(s<0?-.45:2.45))*T,y:175*T,a:PI/2,kind:'fishing',zone:'port'});
  {const sx=98,sy=174,sw=30,sh=5;v5Fill(sx,sy,sx+sw-1,sy+sh-1,BLD);const bd={x0:sx*T,y0:sy*T,x1:(sx+sw)*T,y1:(sy+sh)*T,h:.11,floors:1,seed:777,wN:'#8a2a24',wS:'#5a1a18',wE:'#6a2020',wW:'#7a2622',
      roof:'#4a5058',rim:'#2a2a2e',det:[],heli:false,m5:true,ship5:true};
    for(let i=0;i<9;i++)for(let j=0;j<2;j++)bd.det.push({x:bd.x0+40+i*90,y:bd.y0+14+j*64,w:78,h:52,c:rp(STY.box.walls)});buildings.push(bd);M5.ship=bd;}
  for(const cx of[103,112,121])M5.cranes.push({x:cx*T,y:169*T});
  M5.stats.buildings5=buildings.filter(b=>b.m5).length;
  // palms along Sunset Blvd (city) sidewalks
  for(let x=4;x<CITYN-2;x+=4)for(const y of[70,75]){const t=tileAt(x,y);if(t===SIDE&&x%P>2&&x%P<P-1)palm((x+.5)*T,(y+.5)*T);}
  // ---- v5b: beach extras (own RNG so the rest of the map stays identical)
  {const r2=mulberry32(9191),rp2=a=>a[Math.floor(r2()*a.length)],SK=['#f0c8a0','#d8a070','#a06a40','#6a4028','#f4d4b8'],SW=['#ff3060','#2060ff','#ffe020','#20c080','#ff7a20','#c040ff','#111'];
    const gy=M5.deco.filter(d=>d.k==='guard').map(d=>d.y/T);M5.beach={nets:[],castles:0,bathers:0};
    for(const d of M5.deco)if(d.k==='towel'&&r2()<.6){d.bath={skin:rp2(SK),suit:rp2(SW),hair:rp2(['#2a1a0a','#6a4a20','#e8c870','#111','#a03a1a']),fl:r2()<.5};M5.beach.bathers++;}
    for(let i=0;i<22;i++){const x=(197+r2()*5.2)*T,y=(I.y0+2+r2()*(I.y1-I.y0-4))*T;if(gy.some(v=>Math.abs(v*T-y)<40&&Math.abs(200.3*T-x)<40))continue;
      M5.deco.push({k:'towel',x,y,c:rp2(['#ff4060','#40a0ff','#ffe040','#40e090','#ff9a30','#f0f0f0','#d050ff']),a:PI/2+rr2(r2,-.3,.3),bath:{skin:rp2(SK),suit:rp2(SW),hair:rp2(['#2a1a0a','#6a4a20','#e8c870','#111']),fl:r2()<.5}});M5.beach.bathers++;}
    for(const ny of[48,108]){M5.deco.push({k:'vball',x:198.6*T,y:ny*T});M5.beach.nets.push({x:198.6*T,y:ny*T});}
    for(let i=0;i<8;i++){M5.deco.push({k:'castle',x:(201.6+r2()*1.4)*T,y:(I.y0+4+r2()*(I.y1-I.y0-8))*T,s:.8+r2()*.5});M5.beach.castles++;}
    for(let y=I.y0+3;y<I.y1-2;y+=4){if(gy.some(v=>Math.abs(v-y-.5)<1.6))continue;if(Math.abs(y-48)<4||Math.abs(y-108)<4)continue;palm(196.75*T,(y+.5)*T);}}
  // foam mask (sea tiles that touch land)
  FOAM5=new Uint8Array(N*N);for(let ty=0;ty<N;ty++)for(let tx=0;tx<N;tx++){const k=ty*N+tx;if(map[k]!==SEA)continue;let m=0;
    for(let d=0;d<4;d++){const x=tx+DX[d],y=ty+DY[d];if(x<0||y<0||x>=N||y>=N)continue;const j=y*N+x,t=map[j];if(t!==SEA&&!BRIDGE5[j])m|=1<<d;}FOAM5[k]=m;}
  WET5=new Uint8Array(N*N);for(let ty=1;ty<N-1;ty++)for(let tx=1;tx<N-1;tx++){const k=ty*N+tx;if(map[k]!==SAND)continue;let m=0;for(let d=0;d<4;d++){if(map[(ty+DY[d])*N+tx+DX[d]]===SEA)m|=1<<d;}WET5[k]=m;}}
function rr2(r,a,b){return a+r()*(b-a);}
function v5Mini(id){for(let i=0;i<N*N;i++){if(BRIDGE5&&BRIDGE5[i]){id.data[i*4]=120;id.data[i*4+1]=120;id.data[i*4+2]=128;}
    else if(map[i]===SAND){const w=WET5&&WET5[i];id.data[i*4]=w?205:240;id.data[i*4+1]=w?178:212;id.data[i*4+2]=w?120:140;}
    else if(map[i]===SEA&&FOAM5&&FOAM5[i]){let s=false;for(let d=0;d<4;d++){const j=i+DX[d]+DY[d]*N;if(j>=0&&j<N*N&&map[j]===SAND)s=true;}if(s){id.data[i*4]=150;id.data[i*4+1]=205;id.data[i*4+2]=235;}}}}
// tile solidity with the current water mode: 0 land things (sea solid), 1 swimmer, 2 boat (only sea + under bridges), 3 player car (sea ok, bridge rails solid)
var PONDOK=false;
function solidAt(tx,ty){const t=tileAt(tx,ty);if(t===WATER&&PONDOK)return false;if(!WMODE)return t===BLD||t===WATER||t===SEA;
  if(WMODE===2){if(t===SEA)return false;if(t===ROAD&&BRIDGE5&&BRIDGE5[ty*N+tx])return false;return true;}
  if(WMODE===3&&t===SEA&&RAIL5&&RAIL5[ty*N+tx])return true;
  return t===BLD||t===WATER;}
