// ---------------- v4t ground rendering: lane paint, stop lines, crosswalks, one-way arrows, countryside ----------------
// Street details are stamped once into the 256px ground chunks. All variation comes
// from map coordinates, so the same paving, repairs and wear survive cache eviction.
function streetIron(q,x,y){
  // Inset cast-iron lid, a grooved rim and two lines of drainage slots
  q.fillStyle='#667486';q.fillRect(x-3,y+6,6,1);
  q.fillStyle='#242f40';q.fillRect(x-3,y-6,6,12);q.fillRect(x-5,y-5,10,10);q.fillRect(x-6,y-3,12,6);
  q.fillStyle='#536173';q.fillRect(x-3,y-5,6,10);q.fillRect(x-4,y-4,8,8);q.fillRect(x-5,y-3,10,6);
  q.fillStyle='#86909a';q.fillRect(x-2,y-5,4,1);q.fillRect(x-4,y-4,2,1);q.fillRect(x-5,y-2,1,3);
  q.fillStyle='#313c4e';for(let i=-2;i<=2;i+=2){q.fillRect(x-3,y+i,3,1);q.fillRect(x+1,y+i,2,1);}
}
function streetSurface(q,x,y,tx,ty,lot){
  const k=ty*N+tx,junction=NODEAT[k]>=0,vert=vAt[k]>=0,rural=isRuralT(tx,ty);
  const h=hash2(tx+38,ty+151),h2=hash2(ty+701,tx+443);
  const across=vert?tx:ty,along=vert?ty:tx;
  const crossing=!lot&&!junction&&(vert?(NODEAT[k-N]>=0||NODEAT[k+N]>=0):(NODEAT[k-1]>=0||NODEAT[k+1]>=0));
  if(!lot&&!junction&&!rural){
    // Fine gutter shadow, with occasional steel catch basins
    for(let s=-1;s<=1;s+=2){
      const adj=vert?tileAt(tx+s,ty):tileAt(tx,ty+s);
      if(adj!==SIDE&&adj!==ALLEY)continue;
      const edge=(u,v,w,b,c)=>{q.fillStyle=c;const e=s<0?u:T-u-w;
        if(vert)q.fillRect(x+e,y+v,w,b);else q.fillRect(x+v,y+e,b,w);};
      edge(0,0,3,T,'#313c4d');edge(0,0,1,T,'#212b3c');
      if(!crossing&&(along+across*3)%7===0){
        edge(0,9,5,13,'#212937');edge(1,10,3,11,'#617081');
        for(let i=11;i<21;i+=2)edge(1,i,3,1,'#242d3e');
      }else if(h>.65)edge(1,2+(h2*17|0),1,7,'#525e70');
    }
  }
  if(crossing||(!lot&&(vert?VL[vAt[k]]:HL[hAt[k]])?.ow&&along%P===6))return;
  const u=x+10+(h2*12|0),v=y+10+(hash2(tx-59,ty)*12|0);
  if(!rural&&(junction?(tx%P===0&&ty%P===1):h<.033))streetIron(q,u,v);
  else if(h>.88){
    // A cracked seam or a rectangle of fresher asphalt
    q.fillStyle='#1a26395c';
    if(h2<.65){
      q.fillRect(u-8,v+3,4,1);q.fillRect(u-4,v+2,3,1);q.fillRect(u-1,v,2,2);
      q.fillRect(u+1,v-1,3,1);q.fillRect(u+4,v-3,1,2);q.fillRect(u+5,v-4,3,1);
      q.fillRect(u-1,v-2,1,2);q.fillRect(u-3,v-3,2,1);
    }else{
      q.fillRect(u-6,v-9,12,18);q.fillStyle='#3d4659';q.fillRect(u-5,v-8,10,16);
      q.fillStyle='#526073';q.fillRect(u-6,v+8,7,1);
      q.fillStyle='#293748';q.fillRect(u-5,v-4,2,1);q.fillRect(u+4,v+3,2,1);
      q.fillStyle='#445165';q.fillRect(u,v-7,3,2);q.fillRect(u-3,v+4,2,2);
    }
  }
}
function streetPaving(q,x,y,tx,ty){
  const w=tileAt(tx-1,ty),e=tileAt(tx+1,ty),n=tileAt(tx,ty-1),s=tileAt(tx,ty+1);
  const h=hash2(tx+21,ty+53),h2=hash2(ty-7,tx+313);
  if(h<.058&&n!==ROAD){
    // access panel set into a single slab
    const u=x+(h2>.5?19:3),v=y+4;
    q.fillStyle='#ded6c4';q.fillRect(u,v,11,10);q.fillStyle='#555967';q.fillRect(u,v,11,9);
    q.fillStyle='#83868b';q.fillRect(u+1,v+1,9,7);q.fillStyle='#545967';
    for(let i=2;i<9;i+=2)q.fillRect(u+i,v+2,1,5);
  }else if(h>.91){
    const u=x+6+(h2*18|0),v=y+5+(hash2(tx-34,ty)*21|0);
    q.fillStyle='#28283640';q.fillRect(u,v,4,3);q.fillRect(u+5,v-2,2,1);
    q.fillStyle='#f3e9cd';q.fillRect(u-1,v-1,4,3);q.fillStyle='#be7662';q.fillRect(u,v,2,1);
  }
  for(let d=0;d<4;d++){
    const adj=d===0?e:d===1?s:d===2?w:n;
    if(adj!==ROAD&&adj!==BLD)continue;
    const vert=(d&1)===0,lit=d>=2;
    const edge=(u,v,a,b,c)=>{q.fillStyle=c;const e=lit?u:T-u-a;
      if(vert)q.fillRect(x+e,y+v,a,b);else q.fillRect(x+v,y+e,b,a);};
    if(adj===BLD){
      edge(0,0,lit?6:2,T,'#151e3b38');edge(0,0,lit?2:1,T,'#141f353a');continue;
    }
    const crossing=vert?(n===ROAD||s===ROAD):(w===ROAD||e===ROAD);
    edge(0,0,4,T,'#817c7e');edge(1,0,2,T,'#ded5c4');
    edge(lit?0:2,0,1,T,'#f9edd2');edge(0,0,4,1,'#928887');edge(0,16,4,1,'#9b9290');
    if(crossing){
      edge(0,5,3,22,'#b5514c');edge(1,5,2,22,'#f57860');
      // Tactile curb ramp with raised brass studs
      edge(4,10,5,12,'#bb8e50');edge(4,10,4,11,'#e7b558');
      for(let i=11;i<22;i+=3){edge(5,i,1,1,'#ffe198');edge(7,i,1,1,'#ffe198');}
    }
  }
}
function streetMeadow(q,x,y,tx,ty){
  // Irregular tufts, small patches of clover and scattered wildflowers
  const rural=isRuralT(tx,ty),cover=hash2(tx+9,ty+44);
  if(cover>.6){
    const x0=x+8+(hash2(tx,ty)*10|0),y0=y+5+(hash2(ty,tx)*21|0);
    q.fillStyle=cover>.78?'#0d5b451e':'#c8d95b22';
    q.fillRect(x0-3,y0-3,9,2);q.fillRect(x0-6,y0-1,17,2);q.fillRect(x0-4,y0+1,13,2);
    q.fillRect(x0-1,y0+3,9,1);q.fillRect(x0+11,y0+1,2,1);q.fillRect(x0-8,y0-2,2,1);
  }
  for(let i=0;i<1+cover*5;i++){
    const u=x+2+(hash2(tx*11+i,ty-78)*26|0),v=y+3+(hash2(ty*13+i,tx-20)*27|0);
    const h=hash2(ty+i,tx+i*53);
    q.fillStyle=rural?'#407746':'#287257';q.fillRect(u-1,v,4,1);q.fillRect(u,v-1,1,1);
    q.fillStyle=rural?'#93bb53':'#75b55d';
    if(h<.38){q.fillRect(u,v-1,2,1);q.fillRect(u+3,v-1,1,1);}
    else{q.fillRect(u-1,v-2,1,2);q.fillRect(u+1,v-1,1,1);q.fillRect(u+2,v-2,1,1);}
    if(h>.91){q.fillStyle=h>.97?'#ffede0':'#f9ce55';q.fillRect(u,v-2,2,2);q.fillRect(u+3,v-3,1,1);}
  }
  for(let d=0;d<4;d++){
    const adj=tileAt(tx+DX[d],ty+DY[d]);if(adj!==SIDE&&adj!==ROAD&&adj!==WATER)continue;
    q.fillStyle=adj===WATER?'#255f50':'#17283a50';
    if(d&1)q.fillRect(x,y+(d===1?30:0),T,2);else q.fillRect(x+(d===0?30:0),y,2,T);
  }
}
function streetCrossing(q,x,y,tx,ty,vert){
  for(let z=0;z<4;z++){
    const p=3+z*7,wear=hash2(tx+z*7,ty-14),u=4+(wear*14|0);
    const bar=(a,b,w,h,c)=>{q.fillStyle=c;if(vert)q.fillRect(x+p+a,y+b,w,h);else q.fillRect(x+b,y+p+a,h,w);};
    bar(0,6,4,20,'#e9e5d7');bar(3,6,1,20,'#cecfc8');
    bar(0,Math.max(6,u),1,2,'#9ca3a7');if(wear>.5)bar(2,24,2,2,'#697584');
    bar(0,11,4,2,'#44516828');bar(0,20,4,1,'#44516836');
  }
}
// Scratch rows cover a single synchronous tile. Float64 preserves the
// original wave phase, including the thresholds that select bright glints.
const foamRow=new Float64Array(T),lightRow=new Float64Array(T),lightCol=new Float64Array(T);
function renderChunk(cx,cy){
  const c=document.createElement('canvas');c.width=c.height=CHP;const q=c.getContext('2d');if(!V4READY)return c;
  const img=q.createImageData(CHP,CHP),d=img.data;
  // Resolve tile material and lane direction once per tile.
  for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){
    const tx=cx*CH+i,ty=cy*CH+j,t=tileAt(tx,ty),k=ty*N+tx,rural=isRuralT(tx,ty);
    const lane=NODEAT[k]>=0?0:vAt[k]>=0?1:2;
    const coastal=t===9&&tx>=M5.ocean&&tx<M5.ocean+9&&ty>=M5.isl.y0&&ty<=M5.isl.y1;
    if(coastal)for(let z=0;z<T;z++){
      const y=ty*T+z;
      foamRow[z]=12*Math.sin(y*.043+Math.sin(y*.013)*2);
      lightRow[z]=Math.sin(y*.19);
      lightCol[z]=Math.sin((tx*T+z)*.16);
    }
    for(let ly=0;ly<T;ly++)for(let lx=0;lx<T;lx++){
      const wx=tx*T+lx,wy=ty*T+ly,px=i*T+lx,py=j*T+ly,n=hash2(wx,wy);
      let r,gg,bb,v;
      switch(t){
        case ROAD:{
          const track=lane===1?lx:ly;
          v=n*8+hash2(wx>>1,wy>>1)*6;
          if(lane&&Math.abs((track&15)-8)<3)v-=5;
          if(hash2(wx>>2,wy>>2)>.934)v-=6;
          if(n<.012)v-=12;else if(n>.992)v+=12;
          if(rural){r=66+v;gg=66+v;bb=73+v;}else{r=54+v;gg=65+v;bb=84+v;}break;}
        case SIDE:{
          const u=lx&15,w=ly&15;
          v=162+hash2(wx>>4,wy>>4)*10+n*8;
          if(!u||!w)v-=28;else if(u===1||w===1)v+=16;else if(u===15||w===15)v-=9;
          if(n<.008)v-=24;r=v+6;gg=v;bb=v-7;break;}
        case ALLEY:{
          const u=(wx+((wy&8)?8:0))&15,w=ly&7;
          v=108+n*10+(!u||!w?-18:w===1?10:0);r=v+8;gg=v;bb=v+1;break;}
        case GRASS:{
          v=hash2(wx>>1,wy>>1)*11+hash2(wx>>3,wy>>3)*7+n*5;
          if(rural){r=78+v;gg=130+v;bb=56+v*.55;}else{r=51+v;gg=128+v;bb=78+v*.65;}break;}
        case WATER:v=hash2(wx>>3,wy>>1);r=27+n*5;gg=100+n*6+v*12;bb=151+n*9+v*12;break;
        case LOT:v=68+n*9+hash2(wx>>2,wy>>2)*5;r=v;gg=v+9;bb=v+20;break;
        case FIELD:{const cb=hash2(tx/P|0,ty/P|0),vert=cb>.5,row=((vert?wx:wy)>>2)&3,kind=Math.floor(cb*7)%3;
          if(kind===0){r=196+n*30;gg=168+n*26;bb=70+n*18;if(row===0){r-=50;gg-=50;bb-=30;}}        // wheat
          else if(kind===1){r=70+n*20;gg=120+n*30;bb=40+n*10;if(row===0){r=96;gg=72;bb=46;}}       // green rows
          else{r=110+n*18;gg=82+n*14;bb=56+n*10;if(row===0){r-=26;gg-=22;bb-=16;}}break;}          // ploughed
        case DIRT:r=146+n*20;gg=118+n*16;bb=80+n*12;if(hash2(wx>>2,wy>>1)>.92){r-=20;gg-=18;bb-=14;}break;
        case 9:{const w=hash2(wx>>3,wy>>2),f=FOAM5?FOAM5[ty*N+tx]:0;r=22+n*6+w*6;gg=92+n*10+w*12;bb=150+n*14+w*14;if(ty>=171||tx>=204){r-=8;gg-=14;bb-=6;}
          if(tx>=160&&tx<176&&ty<146){r+=4;gg+=16;bb+=4;}
          if(coastal){
            const dist=wx-M5.ocean*T;
            const edge=Math.min(wy-M5.isl.y0*T,(M5.isl.y1+1)*T-wy);
            const shore=clamp(1-(dist+foamRow[ly]+5*Math.cos(wy*.067+dist*.04))/247,0,1)*Math.min(1,edge/64);
            const light=Math.sin(wx*.21+lightRow[ly])+Math.cos(wy*.34+lightCol[lx]);
            const caustic=(light>1.69?15:light>1.38?7:0)+w*5;
            const sq=shore*shore;r+=sq*(17+caustic)+sq*sq*sq*43;gg+=shore*(124+caustic);bb+=shore*(43+caustic);
          }
          if(f){const e=Math.min(f&1?T-1-lx:99,f&2?T-1-ly:99,f&4?lx:99,f&8?ly:99);if(e<9){const a=(9-e)/9;r+=(150-r)*a*.55;gg+=(200-gg)*a*.55;bb+=(210-bb)*a*.5;}}
          if(BRIDGE5&&ty>0&&BRIDGE5[(ty-1)*N+tx]&&ly<10){r*=.6;gg*=.6;bb*=.65;}break;}
        case 10:{const h1=hash2(wx*3+1,wy*7+2),h2=hash2(wx>>1,wy>>1);r=226+n*14;gg=198+n*12;bb=140+n*12;
          const rip=Math.sin(wx*.42+Math.sin(wy*.09+wx*.013)*2.6);if(rip>.9){r-=9;gg-=9;bb-=8;}else if(rip<-.97){r+=5;gg+=5;bb+=4;}
          if(h2>.972){r-=36;gg-=34;bb-=26;}else if(h1>.995){r=252;gg=246;bb=232;}else if(h1<.0035){r=240;gg=176;bb=166;}else if(h1<.007){r-=22;gg-=26;bb-=30;}
          const wm=WET5?WET5[ty*N+tx]:0;if(wm){const e=Math.min(wm&1?T-1-lx:99,wm&2?T-1-ly:99,wm&4?lx:99,wm&8?ly:99);const W2=29+3*Math.sin(wy*.21+wx*.05);
            if(e<W2){const a=Math.min(1,(W2-e)/W2);r+=(166-r)*a*.85;gg+=(134-gg)*a*.85;bb+=(92-bb)*a*.8;if(e<5){r+=(232-r)*.35;gg+=(236-gg)*.35;bb+=(228-bb)*.35;}else if(h1>.97&&a>.4){r+=20;gg+=22;bb+=24;}}}
          break;}
        case 11:{v=(wy>>3)&1;const sp=(wx%32)<2||(ly%8===0);r=150+n*14-(sp?40:0);gg=112+n*10-(sp?32:0);bb=70+n*8-(sp?24:0);if(v){r-=8;gg-=6;}break;}
        default:r=gg=bb=30;}
      const p=(py*CHP+px)*4;d[p]=r;d[p+1]=gg;d[p+2]=bb;d[p+3]=255;}}
  q.putImageData(img,0,0);
  const WH='#e2dfcf',YL='#ffbf44';
  for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const tx=cx*CH+i,ty=cy*CH+j,ox=i*T,oy=j*T;
    if(tx>=N||ty>=N)continue;const k=ty*N+tx,t=map[k];
    if(t===ROAD){const nd=NODEAT[k],vi=vAt[k],hi=hAt[k];
      streetSurface(q,ox,oy,tx,ty,false);
      if(nd>=0)continue;
      if(vi>=0){const L=VL[vi],o=tx-L.i*P,rural=isRuralT(tx,ty);
        // lane separators on the east edge of this tile
        if(o<L.mx){const center=!L.ow&&o===L.offs[L.offs.length/2-1];if(center){q.fillStyle=YL;if(rural){if(ty%2===0)q.fillRect(ox+T-1,oy+4,2,16);}else{q.fillRect(ox+T-2,oy,1.5,T);q.fillRect(ox+T+.5,oy,1.5,T);if(ty%2===0){q.fillStyle='#805d34';q.fillRect(ox+T-1,oy+15,2,3);q.fillStyle='#ffe99d';q.fillRect(ox+T-1,oy+15,2,2);}}}
          else{q.fillStyle=WH;q.fillRect(ox+T-1,oy+3,2,11);q.fillRect(ox+T-1,oy+19,2,11);}}
        if(rural){q.fillStyle='#c8c8c0';if(o===L.mn)q.fillRect(ox+1,oy,2,T);if(o===L.mx)q.fillRect(ox+T-3,oy,2,T);}
        if(tileAt(tx-1,ty)===BLD){q.fillStyle='#b8b8b0';q.fillRect(ox,oy,3,T);}if(tileAt(tx+1,ty)===BLD){q.fillStyle='#b8b8b0';q.fillRect(ox+T-3,oy,3,T);}
        // crosswalk + stop line next to an intersection
        for(const s of[1,-1]){const nk=NODEAT[(ty+s)*N+tx];if(nk===undefined||nk<0)continue;const n2=NODES[nk];const dIn=s>0?1:3,inLane=(L.lanes[dIn]||[]).includes(o);
          if(n2.city)streetCrossing(q,ox,oy,tx,ty,true);
          if(inLane&&n2.ctrl!=='none'){q.fillStyle='#f0f0e8';q.fillRect(ox+1,n2.city?(s>0?oy:oy+T-3):(s>0?oy+T-4:oy+1),T-2,3);}}
        // one-way arrows mid-block
        if(L.ow&&ty%P===6){const up=L.ow<0;q.fillStyle='#e8e8e0';q.beginPath();const ax=ox+T/2,ay=oy+T/2;
          if(up){q.moveTo(ax,ay-12);q.lineTo(ax-6,ay-4);q.lineTo(ax-2,ay-4);q.lineTo(ax-2,ay+12);q.lineTo(ax+2,ay+12);q.lineTo(ax+2,ay-4);q.lineTo(ax+6,ay-4);}
          else{q.moveTo(ax,ay+12);q.lineTo(ax-6,ay+4);q.lineTo(ax-2,ay+4);q.lineTo(ax-2,ay-12);q.lineTo(ax+2,ay-12);q.lineTo(ax+2,ay+4);q.lineTo(ax+6,ay+4);}q.closePath();q.fill();}}
      else if(hi>=0){const L=HL[hi],o=ty-L.i*P,rural=isRuralT(tx,ty);
        if(o<L.mx){const center=!L.ow&&o===L.offs[L.offs.length/2-1];if(center){q.fillStyle=YL;if(rural){if(tx%2===0)q.fillRect(ox+4,oy+T-1,16,2);}else{q.fillRect(ox,oy+T-2,T,1.5);q.fillRect(ox,oy+T+.5,T,1.5);if(tx%2===0){q.fillStyle='#805d34';q.fillRect(ox+15,oy+T-1,3,2);q.fillStyle='#ffe99d';q.fillRect(ox+15,oy+T-1,2,2);}}}
          else{q.fillStyle=WH;q.fillRect(ox+3,oy+T-1,11,2);q.fillRect(ox+19,oy+T-1,11,2);}}
        if(rural){q.fillStyle='#c8c8c0';if(o===L.mn)q.fillRect(ox,oy+1,T,2);if(o===L.mx)q.fillRect(ox,oy+T-3,T,2);}
        if(tileAt(tx,ty-1)===BLD){q.fillStyle='#b8b8b0';q.fillRect(ox,oy,T,3);}if(tileAt(tx,ty+1)===BLD){q.fillStyle='#b8b8b0';q.fillRect(ox,oy+T-3,T,3);}
        for(const s of[1,-1]){const nk=NODEAT[ty*N+tx+s];if(nk===undefined||nk<0)continue;const n2=NODES[nk];const dIn=s>0?0:2,inLane=(L.lanes[dIn]||[]).includes(o);
          if(n2.city)streetCrossing(q,ox,oy,tx,ty,false);
          if(inLane&&n2.ctrl!=='none'){q.fillStyle='#f0f0e8';q.fillRect(n2.city?(s>0?ox:ox+T-3):(s>0?ox+T-4:ox+1),oy+1,3,T-2);}}
        if(L.ow&&tx%P===6){const lf=L.ow<0;q.fillStyle='#e8e8e0';q.beginPath();const ax=ox+T/2,ay=oy+T/2;
          if(lf){q.moveTo(ax-12,ay);q.lineTo(ax-4,ay-6);q.lineTo(ax-4,ay-2);q.lineTo(ax+12,ay-2);q.lineTo(ax+12,ay+2);q.lineTo(ax-4,ay+2);q.lineTo(ax-4,ay+6);}
          else{q.moveTo(ax+12,ay);q.lineTo(ax+4,ay-6);q.lineTo(ax+4,ay-2);q.lineTo(ax-12,ay-2);q.lineTo(ax-12,ay+2);q.lineTo(ax+4,ay+2);q.lineTo(ax+4,ay+6);}q.closePath();q.fill();}}}
    else if(t===SIDE||t===ALLEY)streetPaving(q,ox,oy,tx,ty);
    else if(t===GRASS)streetMeadow(q,ox,oy,tx,ty);
    else if(t===LOT){streetSurface(q,ox,oy,tx,ty,true);const my=ty%P,mx=tx%P,rel=my-3;if(rel===1||rel===6){q.fillStyle='#d0d0c8';q.fillRect(ox,oy+(rel===1?0:4),2,T-4);if(mx===P-2)q.fillRect(ox+T-2,oy+(rel===1?0:4),2,T-4);}
    }else if(t===WATER){q.fillStyle='rgba(200,230,255,.5)';
      if(tileAt(tx-1,ty)!==WATER)q.fillRect(ox,oy,2,T);if(tileAt(tx+1,ty)!==WATER)q.fillRect(ox+T-2,oy,2,T);
      if(tileAt(tx,ty-1)!==WATER)q.fillRect(ox,oy,T,2);if(tileAt(tx,ty+1)!==WATER)q.fillRect(ox,oy+T-2,T,2);}
    else if(t===FIELD){// fence posts along field edges
      q.fillStyle='#6a5030';if(tileAt(tx-1,ty)!==FIELD)for(let z=2;z<T;z+=10)q.fillRect(ox,oy+z,2,3);if(tileAt(tx,ty-1)!==FIELD)for(let z=2;z<T;z+=10)q.fillRect(ox+z,oy,3,2);}
  }
  return c;}
