// ---------- title ----------
// A rear three-quarter view of the Sportster. Draw at a fixed texel pitch so
// the reflections, body seams and wheel spokes scale together on every display.
function titleCoupe(){
  const c=document.createElement('canvas');c.width=532;c.height=208;
  const g=c.getContext('2d'),black='#070b19',shade='#151632',wine='#630e36',red='#ee2344',ice='#8be8ff',sun='#ffdda1';
  function paint(y,z,...cols){
    const p=g.createLinearGradient(0,y,0,z);
    cols.forEach((col,i)=>p.addColorStop(i/(cols.length-1),col));return p;
  }
  function px(col,x,y,w=1,h=1){
    g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function line(col,x,y,u,v,t=1){
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i++)px(col,x+(u-x)*i/n,y+(v-y)*i/n,t,t);
  }
  // Hard pixel contours, including the very shallow slopes on the bodywork.
  function poly(col,...p){
    let top=208,bot=0;
    for(let i=1;i<p.length;i+=2){top=Math.min(top,p[i]);bot=Math.max(bot,p[i]);}
    for(let y=Math.floor(top);y<bot;y++){
      const xs=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>y+.5)!==(p[j+1]>y+.5))xs.push(p[i]+(p[j]-p[i])*(y+.5-p[i+1])/(p[j+1]-p[i+1]));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length;i+=2)px(col,Math.round(xs[i]),y,Math.round(xs[i+1])-Math.round(xs[i]));
    }
  }
  function oval(col,x,y,a,b){
    for(let i=-Math.floor(b);i<=b;i++){
      const k=Math.round(a*Math.sqrt(1-i*i/(b*b)));
      px(col,x-k,y+i,1+k*2);
    }
  }
  // Profile of the far tire, rockers and the black lower edge of the chassis.
  oval(black,69,143,36,38);oval('#111023',55,141,24,37);
  poly(black,14,74,110,51,166,22,207,14,348,17,381,23,448,62,485,67,513,84,520,103,516,130,470,143,294,178,272,191,201,193,26,168,13,153);
  poly('#21162e',36,162,452,113,451,138,213,184);
  // Sunset-lit roof, back glass, louvers and the swept A pillar.
  poly(wine,39,77,140,42,183,20,211,15,343,18,379,23,451,63,251,90);
  poly('#ff5447',56,71,167,30,196,18,220,14,348,18,375,22,442,61,253,77);
  poly('#ff9560',147,38,191,19,224,14,343,18,373,22,386,28,272,28);
  poly('#ffdb89',182,23,206,16,292,16,353,20,310,22);
  line('#fff3be',210,15,339,18,2);line('#fff1a0',203,16,160,32);
  poly('#b42048',198,21,297,21,350,23,365,28,283,34);
  poly(black,82,67,171,29,196,22,300,26,316,30,226,79);
  poly(paint(22,61,'#ffb962','#cb4870','#55275a','#16172f'),99,65,179,29,198,24,302,28,221,74);
  poly('#ffdb944f',131,52,190,26,229,27,153,64);
  poly('#fff5b34d',234,28,260,28,197,64,178,64);
  for(let j=0;j<7;j++){
    const y=33+5*j,x=173-12*j,r=294-11*j;
    poly(black,x,y,r,y+5,r-8,y+10,x-10,y+4);
    line(j<2?'#d86872':'#794062',x,y,r,y+5);
    line('#ffc38a',x+7,y+1,x+32,y+2);
    line('#153656',r-28,y+4,r-4,y+5);
  }
  line('#ff724d',165,28,70,65,2);line('#fff29a',185,21,112,47);
  // Smoked side windows, near seat and skyline reflected in the glass.
  poly('#5b0c2b',203,82,269,41,308,24,328,21,368,22,381,26,450,65,403,74);
  poly(black,222,78,282,40,315,26,335,23,369,24,383,30,445,66);
  poly(paint(26,76,'#ffae75','#9c527b','#433362','#122141','#0b162e'),251,71,301,35,324,27,367,27,378,31,431,64);
  poly('#341d43',270,70,330,27,352,28,299,72);
  poly('#19213d',309,66,337,34,365,36,408,64);
  poly('#0a1124',319,70,336,49,346,46,361,49,366,59,377,66);
  poly('#ffce9559',329,28,344,28,303,57,290,56);
  line('#ffab85',328,28,291,55);line('#d5848f',360,28,332,53);
  for(let j=0;j<29;j++){
    const x=270+j*5,y=58-Math.round(5*Math.sin(j*.62)+4*Math.sin(j*2.39));
    px('#171630',x,y,5,65-y);if(j%4===2)px('#df5776',x+1,y+1,2,1);
  }
  poly('#1a4561',277,69,380,61,411,61,421,65);
  poly(black,273,73,311,27,322,25,294,65,302,70);
  line('#ea5c67',306,31,273,68);line('#879cc5',322,25,292,66);
  line('#e34c5a',370,24,439,64,2);line('#ffb17d',378,27,436,60);
  // Rear quarter, doors, wheel wells and nose.
  poly(paint(66,169,'#ff955c','#ff4742','#d41a44','#71113b','#280e30','#901733'),
    177,91,220,77,448,62,481,67,507,78,514,86,520,106,516,128,488,134,481,108,
    468,86,447,84,430,99,425,120,421,146,312,170,302,123,283,106,246,104,213,145,210,181,187,186);
  poly('#ff604b',193,89,279,72,445,61,475,66,476,70,392,75,305,88);
  poly('#ffbd77',193,89,244,75,441,62,464,65,325,79,270,87);
  line('#fff6b5',221,78,446,62,2);line('#ffed9a',275,81,416,69);
  poly('#ff5949',311,84,453,69,428,78,381,84,330,105,286,106);
  poly('#8d0a30',296,110,348,90,428,78,423,88,332,108,313,155);
  poly('#430b2a',308,116,335,102,421,86,414,99,343,126,326,152,312,155);
  poly(black,315,114,349,103,341,120,328,145,317,148);
  line('#ff663e',316,111,395,90);line('#ed3047',333,143,352,110);
  poly('#a41439',348,118,418,98,409,130,335,148);
  poly('#e53046',373,116,420,103,416,115,361,137);
  line('#fb5362',353,140,414,122);
  for(let i=0;i<4;i++){
    const x=315+3*i,y=114+i*7;
    line(i?'#c82d40':'#ff924d',x,y,347-3*i,y-8,2);
    line('#211329',x,y+2,346-3*i,y-6);
  }
  line('#570f33',317,77,310,88);line('#570f33',310,88,302,109);
  line('#490d29',413,75,423,81);line('#460d2b',423,81,403,139);
  line('#ed4861',425,81,406,137);
  poly('#160f22',322,90,342,86,339,92,322,95);line('#ffb279',325,90,338,88);
  poly(black,302,161,429,132,425,151,309,175);
  poly('#99183f',304,156,427,132,424,144,308,170);
  line('#ff6755',314,157,420,135,2);line('#95e2ff',313,169,425,144);
  line('#195980',314,170,417,147,2);
  poly('#530d30',488,81,514,89,519,103,491,106);
  poly('#fc3546',488,73,504,77,516,88,505,92,491,94);
  poly(black,490,109,519,104,518,119,511,122,495,123);
  line('#6ed1ee',495,124,520,117,2);line('#39aee6',504,128,516,125);
  line('#ffbf5f',501,95,512,93,3);line('#fff3bc',504,95,512,93);
  line('#ffb873',440,63,485,68,2);line('#fff5bd',462,65,479,67);
  // Mirror and bright metal window trim.
  poly(black,399,66,404,57,420,51,437,49,444,53,442,64,429,66,424,71);
  poly(red,411,57,427,51,439,51,442,55,440,60,434,62,415,63);
  line('#ffef9a',414,56,438,51,2);line('#98e7ff',434,63,440,61,2);
  function wheel(x,y,r,k){
    const w=Math.round(k*r),point=(a,s)=>[x+Math.cos(a)*w*s,y+Math.sin(a)*r*s];
    oval('#130f21',x-8,y+1,w+8,r+1);
    oval('#090b19',x-4,y,w+6,r);
    oval('#2b1d35',x,y,w,r);oval(black,x,y+1,w-1,r-1);
    for(let j=0;j<38;j++){
      const a=TAU*j/38;
      line(j<16?'#242039':'#1d1d36',...point(a,.91),...point(a+.04,.98));
    }
    oval(paint(y-r,y+r,'#f3956a','#b76261','#403255','#c0b2c9','#4c9ed1'),x+1,y,w*.79,r*.81);
    oval('#1d1a31',x+1,y,w*.73,r*.73);
    oval(paint(y-r,y+r,'#f9a471','#687d99','#272644','#37445e','#70b6da'),x+2,y+1,w*.68,r*.7);
    oval('#0c1124',x+2,y,w*.59,r*.64);
    oval('#383249',x,y,w*.47,r*.5);
    oval('#1c172b',x,y,w*.39,r*.42);
    for(let i=0;i<5;i++){
      const a=i*TAU/5-.24;
      const pt=(ang,s)=>{const [u,v]=point(ang,s);return [u+2,v];};
      poly(i<2?'#99b1ca':'#f9d4aa',...pt(a-.55,.19),...pt(a-.2,.64),...pt(a+.055,.7),...pt(a+.48,.2));
      poly(i<2?'#48566d':'#8e6170',...pt(a-.08,.63),...pt(a+.09,.67),...pt(a+.45,.25),...pt(a,.14));
      line(i<3?'#93c5ff':'#ffefcb',...pt(a-.55,.19),...pt(a-.2,.64));
    }
    oval('#21192c',x+2,y,w*.23,r*.23);oval('#9996aa',x+3,y,w*.16,r*.16);
    oval('#191529',x+3,y,w*.108,r*.115);px('#ffae4d',x+2,y-1,3,3);
    for(let i=0;i<5;i++)px('#ffe1aa',...point(i*TAU/5,.2),1,2);
    line('#c5edff',x+2,y+r*.77,x+7,y+r*.72);
  }
  function arch(x,y,r,k){
    const w=r*k;
    for(let j=-Math.ceil(w)-6;j<w+6;j++){
      const z=Math.min(1,Math.abs(j/(w+6))),v=Math.round(y-(r+5)*Math.sqrt(1-z*z));
      px(black,x+j,v,1,y+6-v);
      px(j<0?'#ac1c40':'#51203a',x+j,v-5,1,5);
      px(j<0?'#ff9c5c':'#ff584c',x+j,v-6,1,2);
      if(z<.62)px('#ffe49a',x+j,v-7);
      if(z>.85)px(j>0?'#201735':'#692040',x+j,v-2,1,3);
    }
    wheel(x,y,r,k);
  }
  arch(456,117,37,.78);
  arch(267,146,46,.73);
  // Rear haunches, air slots and the reflected orange stripe above the lamp panel.
  poly('#ff423e',15,73,80,57,173,61,257,68,300,76,267,85,192,99,119,88);
  poly('#ff8553',19,73,87,59,133,64,255,70,280,77,209,86,112,85);
  poly('#ffc77c',20,71,83,60,160,67,228,70,259,74,225,78,120,79);
  for(let j=0;j<4;j++){
    line('#74203b',65-j*8,63+j*2,215-j*6,73+j*2,2);
    line('#ffcc82',77-j*8,63+j*2,145-j*5,68+j*2);
  }
  poly('#fb343a',189,89,254,76,293,77,263,88,214,102,211,148,191,164);
  line('#ffe597',181,88,255,75,2);line('#ff744e',250,77,296,76);
  poly('#800c30',197,99,245,87,227,102,207,146,194,154);
  poly('#300c28',191,154,231,137,230,171,199,181);
  line('#e62140',199,158,221,150,3);line('#ef5346',201,173,225,164,2);
  // Map the back fascia onto its sloping plane.
  const face=(x,y)=>[Math.round(15+x),Math.round(72+.081*x+y*(.89+.00062*x))];
  function panel(col,x,y,w,h){
    poly(col,...face(x,y),...face(x+w,y),...face(x+w,y+h),...face(x,y+h));
  }
  poly(black,12,71,195,85,203,96,199,169,192,187,22,165,14,148,9,136);
  panel('#b81032',-2,1,183,87);
  panel(paint(80,155,'#ff8452','#f8393f','#d21635','#731030'),-1,1,181,72);
  panel('#ffad6b',0,0,179,3);panel('#fff9b2',2,0,169,1);
  panel('#8a1936',1,4,177,4);
  panel('#ff4050',6,5,171,1);
  panel('#200e26',1,9,178,32);panel('#080e20',4,10,172,29);
  for(let i=0;i<6;i++)panel('#38203c',11,12+i*5,159,1);
  panel('#ad1e3e',1,40,178,2);panel('#ff6347',3,42,175,2);
  panel('#ff9f68',5,43,158,1);panel('#e51d3b',-2,46,185,13);
  panel('#ff453e',-1,46,181,5);panel('#ef954d',6,47,53,1);
  panel('#77132c',0,59,179,4);panel('#3c0f29',1,62,175,6);
  panel('#161125',2,67,176,23);panel('#380e27',0,66,180,2);
  for(const x of [7,113]){
    panel('#8b152d',x-2,10,63,26);
    panel('#fa132a',x,12,59,22);panel('#fb5052',x+1,13,56,4);
    panel('#ff9f55',x+3,14,54,2);
    panel('#ffdab0',x+4,14,51,1);
    for(let i=0;i<3;i++){
      panel('#810c32',x,18+5*i,59,2);panel('#ff8750',x+4,21+5*i,52,1);
    }
    for(const d of [18,37])panel('#a60d2c',x+d,12,2,22);
    panel('#ffd68c',x+(x<100?1:51),31,7,3);
  }
  panel('#ec3c34',78,18,24,8);panel('#fff4c5',80,19,20,2);panel('#f1a159',86,21,8,3);
  for(const x of [10,140]){
    panel('#140c24',x,50,27,5);panel('#ff3944',x+2,51,23,2);
    panel('#222038',x,70,31,14);
    for(const i of [0,1]){
      const [a,b]=face(x+7+16*i,77);
      oval('#060917',a,b,8,7);oval('#79718b',a,b,7,6);oval('#0c1124',a,b,6,5);
      line('#ffe5b2',a-4,b-5,a+3,b-5);line('#8de1ef',a-3,b+5,a+2,b+5);
    }
  }
  for(let i=0;i<8;i++)panel('#353044',48+i*12,73,3,16);
  panel('#080a18',64,45,53,25);panel('#ec9960',68,47,45,21);
  panel('#ffecbf',69,48,43,17);panel('#f45643',69,48,43,3);
  // Vanity plate.
  const plate=['111101111101110','100100010010001','111100010011111','100000010010001','100000010010001'];
  plate.forEach((row,y)=>[...row].forEach((s,x)=>{if(s==='1')panel('#311739',76+x*2,53+y*2,2,2);}));
  panel('#f55351',0,89,179,2);panel('#9b1d52',3,91,171,1);
  line('#fc9850',194,89,198,144);line('#fe3257',198,145,193,175,2);
  // Rear wing, its two stanchions and highlights.
  for(const x of [45,156]){
    const y=47+Math.round(x*.07);
    poly('#260f24',x,y,x+15,y+2,x+9,y+20,x-6,y+18);
    line('#eb3543',x+15,y+3,x+11,y+19,3);
  }
  poly(black,9,47,34,37,215,50,223,57,209,67,9,55);
  poly('#ee2143',10,46,33,38,212,51,218,54,193,60);
  poly('#ffab61',10,46,31,39,210,52,189,56);
  line('#fffbbb',31,38,208,51,2);line('#ff6252',11,47,199,61,2);
  poly('#9b1633',193,56,223,49,221,57,192,69);
  line('#ffb15f',193,55,222,49,2);line('#ff5737',10,45,10,55,3);
  return c;
}
