// ---------- city ----------
const T=32,P=12,B=10,NB=18,CITYN=B*P+2,N=NB*P+2,WORLD=N*T;
const ROAD=0,SIDE=1,BLD=2,GRASS=3,WATER=4,LOT=5,ALLEY=6;
const map=new Uint8Array(N*N), buildings=[], trees=[], lotSlots=[];
let LVC=0;const tileAt=(tx,ty)=>(tx<0||ty<0||tx>=N||ty>=N)?BLD:LVC?garTile(tx,ty):map[ty*N+tx];
const tileW=(x,y)=>tileAt(Math.floor(x/T),Math.floor(y/T));
const solid=t=>t===BLD||t===WATER||(t===9&&!WMODE);
const walkable=t=>t===SIDE||t===ALLEY||t===GRASS||t===LOT||t===10||t===11;
const DISTRICTS=[
 {name:'DOWNTOWN',park:.06,lot:.08,water:.02,hmin:.28,hmax:.55,big:.55,walls:['#7d8796','#8e8a80','#6a7488','#9aa2ae','#5e6878','#84786a']},
 {name:'OLD TOWN',park:.14,lot:.08,water:.05,hmin:.12,hmax:.26,big:.12,walls:['#a0624a','#b07a50','#8a5a48','#c09060','#986850','#7a6a58']},
 {name:'INDUSTRIAL',park:.04,lot:.26,water:.06,hmin:.09,hmax:.2,big:.7,walls:['#6e6a5e','#7a7260','#5c6066','#857a64','#6a7060']},
 {name:'RIVERSIDE',park:.2,lot:.08,water:.18,hmin:.12,hmax:.3,big:.2,walls:['#c8b898','#a8b0a0','#b89888','#9ab0b8','#b0a080']}];
const districtAt=(x,y)=>distAt5(x,y);
function genCity(){
  const rnd=mulberry32(90210);
  for(let ty=0;ty<N;ty++)for(let tx=0;tx<N;tx++){const mx=tx%P,my=ty%P;let t;
    if(mx<2||my<2)t=ROAD;else if(mx===2||mx===P-1||my===2||my===P-1)t=SIDE;else t=ALLEY;map[ty*N+tx]=t;}
  const rp=a=>a[Math.floor(rnd()*a.length)];
  for(let by=0;by<B;by++)for(let bx=0;bx<B;bx++){
    const ox=bx*P+3, oy=by*P+3, D=DISTRICTS[(bx<B/2?0:1)+(by<B/2?0:2)];
    const rect=(x,y,w,h,t)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)map[(oy+y+j)*N+ox+x+i]=t;};
    const addB=(x,y,w,h)=>{rect(x,y,w,h,BLD);const wall=rp(D.walls);const ht=(D.hmin+rnd()*(D.hmax-D.hmin))*(w*h<20?.85:1);
      const bd={x0:(ox+x)*T,y0:(oy+y)*T,x1:(ox+x+w)*T,y1:(oy+y+h)*T,h:ht,floors:Math.max(1,Math.round(ht*10)),seed:(rnd()*1e6)|0,
        wN:shade(wall,.95),wS:shade(wall,.6),wE:shade(wall,.72),wW:shade(wall,.84),roof:shade(wall,1.2),rim:shade(wall,.88),det:[],heli:false};
      const nd=1+Math.floor(rnd()*4);
      for(let i=0;i<nd;i++){const dw=10+rnd()*20,dh=10+rnd()*20;bd.det.push({x:bd.x0+8+rnd()*(bd.x1-bd.x0-16-dw),y:bd.y0+8+rnd()*(bd.y1-bd.y0-16-dh),w:dw,h:dh,c:rp(['#9a9a9a','#7a7a80','#b0b0a8','#606068','#8a8070'])});}
      if(w*h>=40&&ht>.38&&rnd()<.6){bd.heli=true;bd.det=bd.det.slice(0,1);}
      buildings.push(bd);};
    let r=rnd(); if((bx===4||bx===5)&&(by===4||by===5)) r=1;
    if(r<D.park){rect(0,0,8,8,GRASS);const pond=rnd()<.35;if(pond)rect(2,2,4,4,WATER);
      const nt=5+Math.floor(rnd()*6);for(let i=0;i<nt;i++){const rx=.5+rnd()*7,ry=.5+rnd()*7;if(pond&&rx>1.5&&rx<6.5&&ry>1.5&&ry<6.5)continue;
        trees.push({x:(ox+rx)*T,y:(oy+ry)*T,r:9+rnd()*6,c:rp(['#2f7a2a','#3a8a30','#28682a','#4a9038'])});}}
    else if(r<D.park+D.lot){rect(0,0,8,8,LOT);for(let i=0;i<8;i++)for(const row of[1,6])lotSlots.push({x:(ox+i+.5)*T,y:(oy+row+.5)*T,a:(row===1?-PI/2:PI/2)+(rnd()<.5?PI:0)});}
    else if(r<D.park+D.lot+D.water){rect(0,0,8,8,GRASS);rect(1,1,6,6,WATER);
      for(let i=0;i<4;i++)trees.push({x:(ox+.5+(i%2)*7)*T,y:(oy+.5+(i>>1)*7)*T,r:10+rnd()*4,c:'#2f7a2a'});}
    else{const L=rnd(),q=(1-D.big)/3;
      if(L<D.big)addB(0,0,8,8);
      else if(L<D.big+q){const a=3+Math.floor(rnd()*2);addB(0,0,a,8);addB(a+1,0,7-a,8);}
      else if(L<D.big+2*q){const a=3+Math.floor(rnd()*2);addB(0,0,8,a);addB(0,a+1,8,7-a);}
      else{const a=3+Math.floor(rnd()*2),c=3+Math.floor(rnd()*2);addB(0,0,a,c);addB(a+1,0,7-a,c);addB(0,c+1,a,7-c);addB(a+1,c+1,7-a,7-c);}}
  }
}
genCity();
// minimap image
const mini=document.createElement('canvas');mini.width=N;mini.height=N;
(()=>{const m=mini.getContext('2d'),id=m.createImageData(N,N);const C={0:[150,150,150],1:[95,95,95],2:[44,48,58],3:[45,100,40],4:[40,70,140],5:[80,80,84],6:[70,68,66]};
 for(let i=0;i<N*N;i++){const c=C[map[i]];id.data[i*4]=c[0];id.data[i*4+1]=c[1];id.data[i*4+2]=c[2];id.data[i*4+3]=255;}m.putImageData(id,0,0);})();

// ---------- ground chunk cache ----------
const CH=8,CHP=CH*T,chunkCache=new Map();
function getChunk(cx,cy){const k=cx+cy*1000;let c=chunkCache.get(k);if(c){chunkCache.delete(k);chunkCache.set(k,c);return c;}
  c=renderChunk(cx,cy);chunkCache.set(k,c);if(chunkCache.size>90)chunkCache.delete(chunkCache.keys().next().value);return c;}
