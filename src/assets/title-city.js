// Build the bay once at the current display size. No external art, web fonts
// or gameplay RNG. The main canvas can redraw the moving lights independently.
function cityCover(layout){
  const {port,cw,cx,base,sky}=layout;
  const c=document.createElement('canvas'),w=W,h=H;
  const fit=Math.min(1,Math.sqrt(4800000/(w*h)));
  c.width=Math.round(w*fit);c.height=Math.round(h*fit);
  const a=c.getContext('2d'),u=Math.min(h/800,w/(port?690:1250)),rnd=mulberry32(52877);
  a.scale(c.width/w,c.height/h);
  const unit=Math.max(1,Math.round(u*1.22)),pick=arr=>arr[Math.floor(rnd()*arr.length)];
  const rect=(col,x,y,b=unit,d=unit)=>{
    a.fillStyle=col;a.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(x+b)-Math.round(x)),Math.max(1,Math.round(y+d)-Math.round(y)));
  };
  function grad(x,y,r,t,p){
    const g=a.createLinearGradient(x,y,r,t);
    p.forEach(([k,col])=>g.addColorStop(k,col));return g;
  }
  const wash=(x,y,r,col)=>{
    const g=a.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    rect(g,x-r,y-r,r*2,r*2);
  };
  const poly=(col,...p)=>{
    a.beginPath();for(let i=0;i<p.length;i+=2)a.lineTo(Math.round(p[i]),Math.round(p[i+1]));a.closePath();a.fillStyle=col;a.fill();
  };
  const line=(col,x,y,b,d,sz=unit)=>{
    const n=Math.ceil(Math.max(Math.abs(b-x),Math.abs(d-y))/unit);
    for(let j=0;j<=n;j++){
      const k=n?j/n:0;rect(col,x+(b-x)*k,y+(d-y)*k,sz,sz);
    }
  };
  const sunX=w*(port?.535:.627),radius=Math.min(port?w*.21:w*.128,h*(port?.095:.201)),sunY=sky-radius*(port?1:1.04);
  const water=sky+Math.min(58*u,cw*.068),rail=water+12*u;
  const beacons=[],lights=[],ripples=[];
  // Dusk sky and a bank of low, sunlit clouds.
  rect(grad(0,0,0,sky,[[0,'#070e30'],[.19,'#23215b'],[.39,'#683373'],[.59,'#c64a78'],[.79,'#ff745e'],[1,'#ffb961']]),0,0,w,sky+3);
  wash(sunX,sunY,radius*2.38,'#ff6e498f');wash(sunX,sunY,radius*1.36,'#ffb745ad');
  for(let i=0;i<200;i++){
    const x=rnd()*w,y=sky*rnd()*.59;
    if(Math.hypot(x-sunX,y-sunY)<radius*1.3)continue;
    rect(pick(['#ffefe9','#c696dd88','#dec9ec77','#88c8ff99']),x,y);
    if(i%19===0){rect('#94cbff61',x-unit*1.5,y,unit*4);rect('#c6eaff84',x,y-unit*2,unit,unit*5);}
  }
  function cloud(x,y,b,z){
    const lit=y>sky*.54;
    const hue=lit?'#9e356866':'#58246977',tip=lit?'#ffb363ba':'#f0689299';
    for(let i=0;i<21;i++){
      const k=rnd(),height=z*Math.pow(Math.sin(k*PI),2)*(.25+rnd()*.75);
      const wide=b*(.06+rnd()*.2),left=x+k*b-wide/2;
      const top=y-height;
      rect(hue,left,top,wide,height);rect(tip,left+wide*.25,top,wide*.77,unit);
      if(i%3===0)rect(tip,left-wide*.7,top+2*unit,wide*.87,unit);
    }
    rect(hue,x-b*.2,y,b*1.3,3*unit);rect(tip,x+b*.05,y+3*unit,b*1.03,unit);
  }
  for(let i=0;i<12;i++)cloud(w*rnd()-.15*w,sky*(.26+rnd()*.66),w*(.088+rnd()*.23),u*(7+rnd()*27));
  for(let i=0;i<146;i++){
    const x=rnd()*w,y=(.28+rnd()*.69)*sky;
    rect(y>sky*.6?'#ffbf7444':'#ed81b624',x,y,w*(.004+.061*rnd()),unit);
  }
  // A slatted disc. The strip gaps widen gradually below the equator.
  const solar=grad(0,sunY-radius,0,sunY+radius,[[0,'#fffaca'],[.28,'#ffea7b'],[.52,'#ffb038'],[.77,'#ff6142'],[1,'#f12979']]);
  const step=Math.max(1,Math.round(radius/139));
  for(let j=-Math.floor(radius);j<radius;j+=step){
    const q=j/radius,b=Math.round(Math.sqrt(1-q*q)*radius);
    if(q>-.12&&((q+.12)*11)%1<.06+q*.61)continue;
    rect(solar,sunX-b,sunY+j,b*2,step);
  }
  for(let i=0;i<18;i++){
    const x=sunX+radius*(rnd()>.5?.62:-1.47),y=sunY+radius*(.04+rnd()*.72);
    rect('#ff9c5955',x,y,radius*(.23+rnd()*.66),unit);
  }
  // Three overlapping planes of apartment blocks, deco hotels and office towers.
  for(let p=0;p<3;p++){
    let x=-26*u;
    while(x<w){
      const b=u*(6+rnd()*13)*(1+p*.38),a=Math.min(1,Math.abs(x+b*.5-sunX)/(radius*.97));
      const z=u*(.24+.76*a)*(22+(p===0?108:p===1?85:53)*rnd()),y=sky-z;
      const col=[a>.6?'#b14665':'#cf5360','#703568','#382453'][p];
      rect(col,x,y,b,z+2);rect(col,x+b*.12,y-4*u,b*.65,5*u);
      if(rnd()<.44)rect(col,x+b*.25,y-13*u,unit,14*u);
      rect('#ff985777',x+(x<sunX?b-2*u:0),y,1.7*u,z);
      for(let yy=y+4*u;yy<sky-3*u;yy+=6*u){
        if(rnd()>.42)rect(p===2?'#e6778f88':'#ffb45f8c',x+3*u,yy,b*.49,unit);
      }
      x+=b+u*rnd()*3;
    }
  }
  function tower(tallX,height,width,kind,hue){
    const x=tallX*w,b=width*u,z=height*u,y=sky-z,west=x<sunX;
    const side=west?x+b*.74:x,front=west?x:x+b*.26;
    const glass=grad(0,y,0,sky,[[0,'#162049'],[.45,'#37224f'],[1,'#191943']]);
    const warm=grad(0,y,0,sky,[[0,'#74316a'],[.55,'#d54c65'],[1,'#5f2c57']]);
    const edge=west?x+b-2*u:x;
    const bar=(yy,d)=>{rect('#121738',x-2*u,yy,b+4*u,d);rect(hue,x-2*u,yy,b+4*u,unit);};
    if(kind===1){
      rect('#302351',x+.13*b,y-12*u,b*.74,13*u);rect('#141938',x+.22*b,y-23*u,b*.56,11*u);
      for(const level of [12,16,20])rect(hue,x+.22*b,y-level*u,b*.56,unit);
      for(const dx of [.28,.59]){
        rect('#142043',x+b*dx,y-47*u,1.5*u,29*u);rect('#ec9281',x+b*dx+unit,y-36*u,unit,13*u);
        beacons.push([x+b*dx,y-47*u]);
      }
    }else if(kind===2){
      poly('#101535',x,y,x+b*.84,y-b*.7,x+b,y-b*.7,x+b,y+unit,x,y+unit);
      line(hue,x,y,x+b*.83,y-b*.7,2*u);
      for(let k=1;k<5;k++)rect('#443266',x+b*(k*.16),y-b*.117*k,unit,b*.117*k);
    }else{
      rect('#1d1c3e',x+b*.13,y-5*u,b*.64,6*u);rect('#1d1638',x+b*.24,y-10*u,b*.21,9*u);
      rect('#0e1737',x+b*.68,y-15*u,unit,16*u);
    }
    rect(glass,x,y,b,z+1);rect(warm,side,y,b*.26,z+1);
    rect('#131b41',front+b*.14,y,b*.2,z);
    rect('#f58370',edge,y,1.7*u,z);
    for(let row=0;row<height-7;row+=7){
      const yy=y+row*u;
      rect('#100d2b80',x,yy,b,2*u);
      const floor=rnd();
      for(let j=0;j<width*.72-5;j+=6){
        const xx=front+u*(j+3);
        if(floor>.35&&rnd()<.5)rect(rnd()>.43?hue:'#ffaf78',xx,yy+3*u,u*(rnd()>.72?4:2.5),2.2*u);
        else rect('#40467b',xx,yy+3*u,3*u,2*u);
      }
      if(row%14===0)rect('#fc947866',side+unit,yy+2*u,b*.18,2*u);
    }
    if(kind===2||kind===1){
      for(const j of [.09,.61])rect(hue,front+j*b,y,unit,kind===1?z*.42:z*.85);
      rect(hue,edge,y,2*u,z*.77);wash(edge,y,17*u,hue+'55');
    }
    if(kind!==2)bar(y,5*u);
    if(kind===3)for(let j=0;j<4;j++)bar(y+10*u*(1+j),3*u);
  }
  const pink='#ff4176',cyan='#51edf2',gold='#ffb058';
  const hotels=port?[[.03,134,49,1,pink],[.147,95,38,2,cyan],[.23,57,49,3,gold],[.762,102,53,3,cyan],[.86,147,50,2,pink],[.7,60,34,1,gold]]:
    [[.21,135,73,2,cyan],[.31,183,57,1,pink],[.356,142,45,3,gold],[.426,106,63,0,cyan],[.48,158,51,2,pink],[.535,89,43,3,cyan],
     [.72,88,61,3,pink],[.77,167,48,2,cyan],[.81,239,67,1,pink],[.873,188,51,3,gold],[.924,282,73,2,cyan],[.973,121,68,0,pink]];
  for(const row of hotels)tower(...row);
  // Illuminated causeway. Thin cables frame the lower edge of the sun.
  const bx=sunX,span=radius*1.18,deck=sky-14*u;
  for(let i=-2;i<=2;i++){
    const xx=bx+(i-.5)*span;
    if(i===-2)continue;
    const z=i===0||i===1?Math.min(radius*.52,69*u):31*u;
    rect('#24183e',xx-3*u,deck-z,6*u,z+20*u);rect('#ffbd62',xx-3*u,deck-z,unit,z);
    if(i===0||i===1)beacons.push([xx,deck-z]);
    if(i===2)continue;
    const z1=i===-1||i===0?Math.min(radius*.52,69*u):31*u;
    for(let j=0;j<=100;j++){
      const t=j*.01,x=xx+t*span,dy=(z*(1-t)+z1*t)*(.12+.88*(1-2*t)**2);
      rect('#4c284b',x,deck-dy,span*.015,2*u);
      if(j%5===0)rect('#542b4966',x,deck-dy,unit,dy);
    }
  }
  rect('#110f29',0,deck,w,5*u);rect('#ffab6d',0,deck,w,unit);
  for(let x=0;x<w;x+=17*u){rect('#141532',x,deck-7*u,unit,9*u);rect('#ffdd8d',x-2*u,deck-7*u,4*u,unit);rect('#ff9345',x+8*u,deck,3*u,unit);}
  rect('#0e1334',0,sky-6*u,w,8*u);
  for(let j=0;j<152;j++){
    const x=rnd()*w,y=sky-(rnd()*5+2)*u;
    rect(pick(['#42e9fa','#ed5b8b','#fff1a8']),x,y,2.3*u);
  }
  // A broken path of gold light on the water.
  rect(grad(0,sky,0,water,[[0,'#522659'],[.32,'#aa3e67'],[1,'#271d49']]),0,sky,w,water-sky+2);
  rect(grad(sunX-radius,0,sunX+radius,0,[[0,'#ff613300'],[.5,'#ff955d'],[1,'#ff613300']]),sunX-radius,sky,2*radius,water-sky);
  for(let i=0;i<1300;i++){
    const x=rnd()*w,y=sky+rnd()*(water-sky),lit=Math.abs(x-sunX)<radius*(.14+rnd()*.54);
    rect(lit?pick(['#fff78cbc','#ff9439','#ffbe6c']):pick(['#12143490','#302855','#ff68997c','#6a75bc']),x,y,(2+rnd()*22)*u,unit);
    if(i%32===1)ripples.push([x,y,lit?'#fff5b2':'#ace5ff',u*(2+rnd()*15)]);
  }
  for(let i=0;i<18;i++){
    const x=rnd()*w,col=pick(['#fc6e86a1','#3cced9ba','#ffb26f84']);
    for(let j=0;j<12;j++)rect(col,x+(rnd()-.5)*u*14,sky+rnd()*(water-sky),u*(2+rnd()*8));
  }
  // A palm crown is a curved spine with split tapered leaflets on both sides.
  function palm(x,y,size,lean){
    const ink='#0a0f25',z=size*u,tx=x*w,ty=sky-y*u,bx=tx+lean*z;
    for(let i=0,n=Math.ceil((rail-ty)/unit);i<n;i++){
      const t=i/n,left=tx+(bx-tx)*t**1.55,r=z*(.028+.035*t);
      rect(ink,left-r,ty+i*unit,r*2+1,unit+1);
      if(i%5===3)rect('#321d3b',left-.88*r,ty+i*unit,r*.8,unit);
      rect('#bc456a99',left+(tx<sunX?r-1:-r),ty+i*unit,unit,unit);
    }
    for(const [dx,dy,bow] of [[-.91,.15,.24],[.85,.14,.3],[-.61,-.33,.12],[.54,-.43,.12],[-.81,.55,.23],[.7,.59,.3],[-.24,-.56,.06],[-.38,.79,.16],[.24,.74,.2],[.9,-.16,.17],[-.88,-.13,.18]]){
      const side=dx>0?1:-1;
      let lastX=tx,lastY=ty;
      for(let j=1;j<=29;j++){
        const t=j/29,xx=tx+dx*t*z,yy=ty+(dy*t-Math.sin(t*PI)*bow)*z;
        const l=z*(.028+.168*Math.sin(t*PI)**.8)*(.54+rnd()*.55);
        line(ink,lastX,lastY,xx,yy,Math.max(unit,(1-t)*.028*z));
        if(j<28){
          const ww=side*z*.027;
          poly(ink,lastX,lastY+unit,xx+ww,yy,xx+l*side*.51,yy+l,xx+l*side*.22,yy+l*.67);
          if(j%3===1)line('#151229',lastX,lastY,xx+l*side*.2,yy+l*1.07);
        }
        lastX=xx;lastY=yy;
      }
    }
    rect(ink,tx-z*.05,ty-z*.034,z*.12,z*.14);
  }
  if(port){
    palm(.04,Math.min(216,sky*.72/u),144,-.48);palm(.109,105,73,-.7);
    palm(.94,Math.min(193,sky*.69/u),110,.61);
  }else{
    palm(.021,Math.min(331,sky*.73/u),196,-.37);
    palm(.402,Math.min(139,sky*.38/u),75,.27);
    palm(.462,Math.min(193,sky*.47/u),110,-.34);
    palm(.958,Math.min(386,sky*.828/u),185,.34);
    palm(.904,Math.min(247,sky*.51/u),114,.55);
  }
  // Seawall, reflectors, fine horizontal pavement texture and tire marks.
  rect('#0a1123',0,water,w,h-water);rect('#58345e',0,water,w,5*u);
  rect('#ff975f',0,water+unit,w,unit);rect('#1d1735',0,water+6*u,w,unit);
  for(let x=2*u;x<w;x+=58*u){
    rect('#141125',x,water-5*u,7*u,24*u);rect('#ef744d',x,water-5*u,6*u,unit);rect('#e3af8d',x+2*u,water-3*u,2*u,4*u);
  }
  rect(grad(0,rail,0,h,[[0,'#522449'],[.17,'#2d2243'],[.53,'#231937'],[1,'#090e25']]),0,rail,w,h-rail);
  const roadH=h-rail;
  for(let i=0;i<46;i++){
    const x=rnd()*w,r=(6+rnd()*38)*u;
    const col=pick(['#ff353b35','#f9722f33','#0d91bb54','#080c2877']);
    rect(grad(x-r,0,x+r,0,[[0,'#120f1900'],[.5,col],[1,'#120f1900']]),x-r,rail,r*2,roadH);
  }
  for(let i=0;i<1850;i++){
    const x=rnd()*w,t=rnd(),y=rail+t*roadH;
    const color=pick(['#0e102c66','#0609228a','#50305855','#68335255','#bc4d573b','#f4655929','#d4377134','#42478555']);
    rect(color,x,y,unit*(2+rnd()*(16+t*55)),unit*(.6+t*rnd()*1.55));
    if(i%7===0)rect('#040c2a88',x+u*14,y+unit*1.8,u*(8+rnd()*72),unit);
  }
  for(let i=0;i<15;i++){
    const x=(i*.38+.023)*w;
    poly('#ed975198',x,rail+12*u,x+.16*w,rail+12*u,x+.155*w,rail+15*u,x-.005*w,rail+15*u);
  }
  // Low perspective lane lines and a patchwork of glints on wet asphalt.
  const stripeY=base+cw*.042;
  for(let j=0;j<2;j++){
    const y=stripeY+j*13*u;
    poly('#fb6b4633',0,y+27*u,w,y-15*u,w,y-8*u,0,y+42*u);
    line('#fb995538',w*.38,y+21*u,w*.96,y-12*u,unit*2);
  }
  if(!port)rect(grad(0,0,w*.52,0,[[0,'#050921d6'],[.44,'#090e29be'],[.62,'#0a0c248d'],[1,'#090f2100']]),0,0,w*.52,h);
  const scale=cw/532,x0=cx-cw/2,y0=base-194*scale;
  a.save();a.translate(x0,y0);a.scale(scale,scale);
  // Tail lamp and sky reflections taper out below the tires.
  const car=titleCoupe();
  for(let i=0;i<370;i++){
    const x=rnd()*538,f=rnd(),y=191-x*.085+f*112;
    const col=x<206?'#ff223f':'#ff7862';
    a.globalAlpha=(1-f)*rnd()*.47;
    rect(col,x-(rnd()*18),y,1+rnd()*30,1+rnd()*2);
  }
  a.globalAlpha=1;
  for(let i=0;i<150;i++){
    const t=rnd(),x=rnd()*507,y=194-x*.09+108*t;
    a.globalAlpha=.27*(1-t);
    a.drawImage(car,x,Math.max(10,181-x*.127-t*147),24,2,x-10,y,27+rnd()*36,1+rnd()*4);
  }
  a.globalAlpha=1;
  poly('#090718cb',-34,182,6,167,407,124,537,138,455,162,268,201,120,201);
  poly('#050918',-7,179,54,141,503,124,513,142,259,195,105,193);
  wash(44,188,72,'#ff003e66');wash(155,195,64,'#ff1c335e');
  a.imageSmoothingEnabled=false;a.drawImage(car,0,0);a.globalCompositeOperation='lighter';
  for(const x of [50,157]){
    const y=93+(x-15)*.08;
    a.save();a.translate(x,y);a.scale(1.75,1);
    wash(0,0,30,'#ff102d62');wash(0,0,18,'#ff473446');a.restore();
    rect('#ff122a33',x-67,y-5,135,1);
    lights.push([x0+x*scale,y0+y*scale]);
  }
  wash(510,95,25,'#ffb05169');a.restore();
  if(port) rect(grad(0,base-4*u,0,h,[[0,'#080f2300'],[.17,'#090c21a9'],[1,'#05081aed']]),0,base,w,h-base);
  rect(grad(0,h*.91,0,h,[[0,'#04091c00'],[1,'#04091cd9']]),0,h*.91,w,h*.09);
  return {canvas:c,u,beacons,ripples,lights};
}
