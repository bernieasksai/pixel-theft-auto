// Static shells are cached separately from interactable props, so a room can change as you play.
const roomBackdrops=new WeakMap();
function roomArt(r){
  const t=r.type,w=r.w,h=r.h,cx=w/2,big=t==='apt'&&r.poi.big,home=t==='house'||t==='apt';
  const dark=home&&DN.on&&DN.dark>.46;
  let cached=roomBackdrops.get(r);
  if(cached&&cached.dark===dark)return cached.img;
  const img=document.createElement('canvas');img.width=(w+32)*2;img.height=(h+54)*2;
  const a=img.getContext('2d');a.scale(2,2);a.translate(16,36);a.imageSmoothingEnabled=false;
  const {ink,white,gold,mint,mark,letters}=cityArt;
  const [wall,mat,main,alt,lit,lft,rgt]=cityArt.places[big?'pent':t]||[r.wall,'tile',...r.floor,gold];
  const F=(s,x,y,b,d=1)=>{a.fillStyle=s;a.fillRect(x,y,b,d);};
  const border=(s,x,y,b,d,v=1)=>{F(s,x,y,b,v);F(s,x,y+d-v,b,v);F(s,x,y,v,d);F(s,x+b-v,y,v,d);};
  const poly=(s,pts)=>{a.beginPath();for(let i=0;i<pts.length;i+=2)a.lineTo(pts[i],pts[i+1]);a.closePath();a.fillStyle=s;a.fill();};
  const ring=(s,x,y,z,v=1)=>{a.beginPath();a.arc(x,y,z,0,TAU);a.strokeStyle=s;a.lineWidth=v;a.stroke();};
  const pool=(x,y,rx,ry,s)=>{
    a.save();a.translate(x,y);a.scale(rx,ry);
    const l=a.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,s);l.addColorStop(1,s.slice(0,7)+'00');F(l,-1,-1,2,2);a.restore();
  };
  const dim='#0c162421',light='#fffada25',seed=r.poi.id|0;
  const rng=mulberry32((seed+4711)*103);
  const two=(i)=>String(i).padStart(2,'0');
  // Cutaway wall caps and frame.
  F('#040914',-11,-32,w+22,h+46);F('#132130',-10,-31,w+20,h+43);
  F('#52627a',-9,-30,w+18,h+40);F('#a1afba',-9,-30,w+18);
  F('#202b40',-7,-28,w+14,h+36);F(wall,-5,-26,w+10,h+32);
  for(let x=-8;x<w+5;x+=24)F(dim,x,-30,1,3);
  for(const x of [-10,w+1])for(let y=-25;y<h;y+=24){F('#09182c66',x,y,9);F(light,x,y+1,9);}
  // Materials have a common world pixel scale. Use independent grain, never the simulation stream.
  function surface(x,y,b,d,material,c1,c2){
    a.save();a.beginPath();a.rect(x,y,b,d);a.clip();F(c2,x,y,b,d);
    const wood=material==='wood',stone=material==='stone',cement=material==='concrete',check=material==='check',glow=material==='neon';
    const th=wood?10:stone||cement?32:check?20:16,tw=wood?66:th;
    for(let j=0;j<d/th;j++)for(let i=wood?-1:0;i<b/tw;i++){
      const u=x+tw*i+(wood?(j*23)%tw:0),v=y+th*j;
      F((check||glow?(i+j)%2:rng()>.53)?c1:c2,u,v,tw,th);
      if(wood){
        F('#fff0b62e',u+1,v+1,tw-1);F('#28132c36',u,v,tw);F('#48282d44',u,v,1,th);
        for(let n=0;n<7;n++){
          const len=2+(rng()*24|0);
          F(rng()<.6?'#210a1812':'#ffe49d1f',u+2+(rng()*(tw-len-3)|0),v+2+(rng()*7|0),len);
        }
        if(rng()<.22){F('#66363045',u+14,v+5,5,2);F(light,u+12,v+7,8);}
      }else{
        F(glow?'#10112868':dim,u,v,tw,.7);F(glow?'#10112868':dim,u,v,.7,th);
        F(glow?'#734f9324':light,u+1,v+1,tw-1,.7);F(light,u+1,v+1,.6,th-1);
        if(stone||cement)for(let k=0;k<9;k++){
          const xx=u+(rng()*27|0),yy=v+(rng()*28|0);
          F(k%2?'#07141e15':'#fffde31c',xx,yy,cement?1:3);if(stone)F('#fffada19',xx+2,yy-1,2);
        }
        if(cement){F(dim,u+2,v+2,1,1);F(dim,u+29,v+29,1,1);}
        if(glow){F(lit+'38',u,v,1.5,1.5);if((i+j)%3===0){F('#ff66c52c',u+5,v+6,6);F('#ff66c52c',u+6,v+8,4);}}
        if((t==='pizza'||t==='cuban'||t==='taco')&&material==='tile'){
          const hue=t==='pizza'?'#7435308a':'#1e626786';F(hue,u-1,v-1,3,3);
          if(t==='cuban'){F(hue,u+7,v+6,2,5);F(hue,u+5,v+8,6,1);}
        }
      }
    }
    a.restore();
  }
  surface(0,0,w,h,mat,main,alt);
  if(t==='house'){
    surface(156,0,w-156,96,'tile','#93a59c','#98aca7');surface(0,0,150,96,'tile','#887781','#897a7e');
  }
  if(t==='apt'&&!big){surface(131,0,56,46,'tile','#789397','#7d979a');border('#4332388a',130,0,58,47);}
  if(t==='clothing'||t==='hotel'||t==='bank'){
    const wide=t==='clothing'?36:t==='hotel'?70:48,start=t==='clothing'?56:t==='hotel'?54:64;
    F('#2017273c',cx-wide/2-1,start,wide+2,h-start);
    F(t==='clothing'?'#3b3044':t==='hotel'?'#8c3747':'#22535a',cx-wide/2,start,wide,h-start);
    for(const sg of [-1,1]){
      const xb=cx+sg*(wide/2-3);
      F(lit,xb,start,1,h-start);F(lit+'70',xb-2*sg,start,1,h-start);
      for(let y=start+8;y<h-6;y+=12)F('#ffedc73b',xb-sg*4,y,1,4);
    }
    if(t==='hotel'||t==='bank'){
      const yy=t==='hotel'?137:164;
      for(let i=0;i<3;i++)ring(i===1?'#e3b15e88':gold,cx,yy,16+i*2,.7);
      for(let k=0;k<12;k++){const an=k*PI/6;F(gold,cx+Math.round(Math.sin(an)*14),yy+Math.round(Math.cos(an)*14),1.5,1.5);}
      mark(a,t,cx,yy,22);
      border('#81583766',9,7,w-18,h-14,2);border('#fff1ca77',12,10,w-24,h-20);
    }
    if(t==='clothing'){
      for(const x of [26,w-26]){F('#592d4955',x,10,1,h-20);F('#ffd3887d',x+1,10,1,h-20);}
      for(const y of [93,143])for(const x of [45,w-90])pool(x+25,y,69,39,'#ffe4a749');
      // Two inset window displays on either side of the fitting-room counter.
      for(const x of [47,w-47]){
        F('#271c33',x-25,1,50,20);F('#41304a',x-24,1,48,17);F('#bd668f',x-22,17,44);F('#ffd392',x-22,2,44);
        for(let i=-1;i<=1;i++){
          const xx=x+14*i;F('#aa804c',xx-1,3,2,3);
          F([mint,'#ffd373','#ef8fa7'][i+1],xx-5,6,10,4);F([mint,'#ffd373','#ef8fa7'][i+1],xx-3,6,6,9);
          F(ink,xx-1,6,2);F('#ffffff50',xx-3,7,1,6);F('#25112c62',xx+2,8,1,7);
        }
      }
    }
  }
  if(t==='marina'){
    // Recessed compass mosaic and two painted pool lanes on the rental floor.
    for(const x of [64,w-64]){
      F('#11486488',x-20,12,40,h-24);border('#f6e9c782',x-18,14,36,h-28);
      for(let y=34;y<h-14;y+=22)for(let i=-1;i<=1;i++){F('#aeefed8a',x+i*9-3,y,6);F('#aeefed8a',x+i*9-1,y-1,4);}
      mark(a,x<cx?'marina':'seafood',x,124,34);
    }
    a.save();a.translate(cx,133);
    ring('#315365',0,0,42,3);ring('#ffe0a7',0,0,39);ring('#334b57',0,0,35);
    for(let k=0;k<8;k++){
      const len=k%2?19:32;poly('#193e50',[0,-len,0,0,-6,0]);poly('#ffe6b4',[0,-len,0,0,6,0]);a.rotate(PI/4);
    }ring(gold,0,0,4,3);a.restore();
  }
  if(t==='laundry'||t==='hosp'){
    for(const y of (t==='hosp'?[108,116]:[70,126,176]))F('#258e9959',0,y,w,3);
    if(t==='hosp'){
      for(let i=0;i<4;i++){
        const x=50+90*i;border('#42838a6e',x-31,129,62,94,1);
        F('#326e7e',x-11,125,22,10);letters(a,two(i+1),x,130,16,6,white);
      }
      for(const x of [46,w-46]){F('#e1efded8',x-16,25,32,32);mark(a,'hosp',x,41,24);}
    }else for(const x of [47,w-47]){
      for(let j=0;j<4;j++){ring('#36759c66',x+j*9,106-(j%2)*13,10-j*1.9,1.5);F('#efffffb0',x+j*9-2,100-(j%2)*13+j,3);}
    }
  }
  if(mat==='concrete'){
    for(const y of [61,h-30])for(let x=14;x<w-17;x+=13)F('#ffdb797a',x,y,8,2);
    for(const x of [7,w-18]){F('#233140',x,22,11,10);for(let j=0;j<4;j++)F('#687580',x+1,23+2*j,9);}
  }
  if(mat==='neon'&&t!=='video'){
    for(const x of [9,w-12]){F('#42245b',x-2,0,7,h);F(lit,x,0,1,h);F('#9e53ff',x+2,0,1,h);}
    for(const x of [90,w-90])pool(x,108,130,100,x<cx?'#00afe334':'#ff2c903c');
    for(let j=0;j<8;j++){const yy=157+j*9;F(lit+'45',cx-25+j*2,yy,50-j*4,2);}
  }
  if(['grocery','bodega','pharm','video'].includes(t)){
    for(const x of [26,w-26])F(wall+'a8',x,1,2,h-2);
    for(const y of [77,81]){F(wall+'75',0,y,140,2);F(wall+'75',w-140,y,140,2);}
    for(const x of [64,w-64]){
      const face=t==='video'?'#242146':wall;
      F(ink,x-22,0,44,18);F(face,x-21,1,42,15);
      for(let j=0;j<2;j++)for(let i=0;i<9;i++){
        const u=x-19+i*4.5,v=3+j*7;
        F([lit,'#ffeccb','#f78962','#83d7da','#f8cc46'][(rng()*5)|0],u,v,3,5);
        F(white,u,v+2,3,1);F('#151b30',x-20,v+5,40);
      }
      F('#ae9a76',x-22,16,44);
    }
  }
  if(['food','rest'].includes(SHOP5[t])){
    // Floor runner, checker band and fluted service step.
    for(let x=0;x<w;x+=10){F(wall,x,h-15,5,5);F(wall,x+5,h-10,5,5);}
    F('#1d152238',89,0,w-178,61);border('#fff3d876',91,1,w-182,58);
    for(let x=92;x<w-92;x+=4)F('#150d201e',x,0,2,58);
  }
  // Fast falloff at walls and a warm key on the counter.
  for(let i=0;i<12;i++){
    const fade='rgba(6,13,31,'+(.245*(1-i/12)**2)+')';
    F(fade,0,i,w);F(fade,0,h-1-i,w);F(fade,i,0,1,h);F(fade,w-1-i,0,1,h);
  }
  pool(cx,34,95,61,mat==='neon'?lit+'2d':'#ffe9ba42');
  // The back wall has a lit fascia, timber or enamel wainscoting, and chrome trim.
  F(wall,0,-26,w,26);F('#19182e66',0,-26,w,3);
  for(let j=-23;j<-3;j+=5)for(let i=j%2?-8:0;i<w;i+=16){
    F(dim,Math.max(0,i),j,Math.min(w-i,16),1);F(dim,Math.max(0,i),j,1,5);
    F(light,Math.max(0,i+1),j+1,Math.min(w-i-1,14),.5);
  }
  F(ink,0,-4,w,4);F(lit+'cd',0,-4,w);F('#8da0aa',0,-1,w);
  F('#afc6d082',0,-26,w);F('#e4f3e732',0,-24,w);
  function windowBay(x,b){
    F(ink,x-2,-24,b+4,22);
    const bg=a.createLinearGradient(0,-23,0,-3);
    bg.addColorStop(0,dark?'#141736':'#4394b4');bg.addColorStop(1,dark?'#ba5592':'#ffe2ae');
    F(bg,x,-23,b,19);
    for(let i=0;i<b-3;i+=4){
      const z=3+Math.floor(rng()*11);F(dark?'#171e39':'#3a617a',x+i,-4-z,4,z);
      if(rng()>.5)F(dark?gold:'#a2d6d6',x+i+1,-z-3,1,z*.4);
    }
    for(let j=x+2;j<x+b-18;j+=24){
      poly('#fffbe42c',[j,-23,j+5,-23,j+15,-4,j+10,-4]);
      F(ink,j+18,-23,2,20);
    }
    F('#ded8be',x-2,-4,b+4,2);F('#b47b56',x-2,-2,b+4);
    if(!dark){poly('#ffe5ab22',[x,0,x+b,0,x+b+26,48,x+26,48]);pool(x+b/2,1,b,40,'#fff1ac39');}
  }
  if(home){
    if(big)windowBay(32,w-64);
    else {
      windowBay(21,61);windowBay(w-93,64);
      // A palm print over the kitchen.
      const x=t==='house'?188:112;
      F(ink,x,-23,32,20);F('#ffce80',x+1,-22,30,18);F('#b96865',x+2,-21,28,16);
      F('#ffc173',x+2,-16,28,7);F('#518a93',x+2,-11,28,6);F('#ffe0ab',x+17,-18,6,6);
      for(let j=0;j<8;j++)F(ink,x+7+(j>>2),-6-j,2);F(ink,x+4,-15,10,2);F(ink,x+6,-17,5,2);F(ink,x+3,-13,3,2);F(ink,x+12,-13,3,2);
    }
  }else{
    const signW=Math.min(w-164,Math.max(96,38+7*r.poi.name.length));
    function plaque(x,b,txt,primary){
      const y=primary?-24:-21,H=primary?21:16;
      F('#0f0e2060',x-b/2+1,y+2,b,H);F(ink,x-b/2,y,b,H);
      border(primary?lit:'#d6c4ab',x-b/2+1,y+1,b-2,H-2,.75);
      if(primary){
        F(wall,x-b/2+3,y+3,16,15);mark(a,t,x-b/2+11,y+10,16);
        letters(a,txt,x+9,y+H/2,b-30,9,white,.15);
      }else letters(a,txt,x,y+H/2,b-6,6.5,lit,.12);
    }
    plaque(cx,signW,r.poi.name,true);plaque(41,48,lft||'OPEN',false);plaque(w-41,48,rgt||'OPEN',false);
    for(const x of [Math.round((cx-signW/2+66)/2),Math.round((cx+signW/2+w-66)/2)]){
      F(ink,x-3,-24,6,16);F('#d0ad77',x-4,-22,8,2);F(lit,x-2,-20,4,8);F(white,x-1,-20,2,8);
      pool(x,-16,19,20,lit+'64');pool(x,3,34,39,lit+'30');
    }
  }
  // Exit sill and tread, positioned to match the return action.
  F('#243248',0,h,w,6);F('#73828c',0,h,w,2);
  for(let i=4;i<w-4;i+=20)F('#1b2739',i,h,1,6);
  F('#050913',cx-20,h,40,11);F('#213140',cx-18,h-10,36,15);F(mint,cx-18,h-10,36);
  letters(a,'EXIT',cx,h-4,22,5.5,white);
  for(const x of [cx-19,cx+17]){F(ink,x,h-10,2,18);F(mint,x,h-9,2,12);}
  F('#8591a1',cx-18,h+3,36,2);F('#3c4b61',cx-18,h+7,36,2);
  roomBackdrops.set(r,{dark,img});return img;
}
