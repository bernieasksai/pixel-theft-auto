// ---------------- outfits ----------------
const TOPC=[['Black','#181818'],['White','#ececec'],['Red','#c02020'],['Royal Blue','#2048c0'],['Forest','#2a6a30'],['Gold','#e2c22a'],['Purple','#7030b0'],['Hot Pink','#ff4aa8'],['Grey','#808088'],['Brown','#6a4024']];
const PANTC=[['Denim','#34486e'],['Black','#161616'],['Khaki','#a08a5a'],['White','#e0e0e0'],['Grey','#5a5a62'],['Brown','#4a3020'],['Red','#902020'],['Olive','#4a5a2a']];
const SHOEC=[['White','#f0f0f0'],['Black','#111111'],['Brown','#5a3418'],['Red','#c02020'],['Blue','#2a50c0'],['Gold','#d8b030']];
const HATC=[['Red','#c02020'],['Black','#151515'],['Blue','#2040c0'],['White','#e8e8e8'],['Tan','#a07a4a'],['Green','#2a7a30'],['Pink','#ff5ab0']];
const HAIRC=[['Black','#141010'],['Dark Brown','#3a2412'],['Brown','#6a4422'],['Blonde','#e8c860'],['Red','#b83a18'],['Grey','#9a9a9a'],['Pink','#ff5ac8'],['Blue','#3a80ff'],['Green','#3ad060']];
const GLASSC=[['Black','#111111'],['Gold Mirror','#d8a020'],['Blue Mirror','#3a8aff'],['Rose','#ff60a0']];
const CLOTH_CATS=[
  {k:'top',name:'TOPS',colors:TOPC,styles:[{t:'tee',name:'T-Shirt',price:40},{t:'tank',name:'Tank Top',price:30},{t:'hoodie',name:'Hoodie',price:85},{t:'jacket',name:'Leather Jacket',price:180},{t:'suit',name:'Suit',price:420}]},
  {k:'pants',name:'PANTS',colors:PANTC,styles:[{t:'jeans',name:'Jeans',price:50},{t:'slacks',name:'Slacks',price:70},{t:'cargo',name:'Cargo Pants',price:60},{t:'shorts',name:'Shorts',price:35}]},
  {k:'shoes',name:'SHOES',colors:SHOEC,styles:[{t:'sneakers',name:'Sneakers',price:60},{t:'boots',name:'Boots',price:90},{t:'dress',name:'Dress Shoes',price:130}]},
  {k:'hat',name:'HATS',colors:HATC,styles:[{t:null,name:'No hat',price:0},{t:'cap',name:'Baseball Cap',price:25},{t:'beanie',name:'Beanie',price:30},{t:'fedora',name:'Fedora',price:95},{t:'cowboy',name:'Cowboy Hat',price:75}]},
  {k:'glasses',name:'EYEWEAR',colors:GLASSC,styles:[{t:null,name:'No glasses',price:0},{t:'shades',name:'Shades',price:45},{t:'aviators',name:'Aviators',price:85}]},
  {k:'hair',name:'SALON (HAIR)',colors:HAIRC,salon:true,styles:[{t:'short',name:'Short',price:35},{t:'buzz',name:'Buzz Cut',price:25},{t:'long',name:'Long',price:45},{t:'ponytail',name:'Ponytail',price:45},{t:'mohawk',name:'Mohawk',price:60},{t:'afro',name:'Afro',price:55},{t:'bald',name:'Shaved',price:20}]}];
const DEFAULT_OUTFIT=()=>({top:{t:'tee',c:'#e2c22a'},pants:{t:'jeans',c:'#34486e'},shoes:{t:'sneakers',c:'#f0f0f0'},hat:null,glasses:null,hair:{t:'short',c:'#3a2412'}});
const wid=(k,t,c)=>k+':'+t+':'+c;
function wpick(a){let s=0;for(const x of a)s+=x[1];let r=R()*s;for(const x of a){r-=x[1];if(r<=0)return x[0];}return a[0][0];}
function pedOutfit(p){const sh=p.shirt||'#888',pa=p.pants||'#333',hc=p.hair||'#222';
  if(p.cop)return{top:{t:'cop',c:'#1c2c5a'},pants:{t:'slacks',c:'#141a30'},shoes:{t:'dress',c:'#111'},hat:{t:'police',c:'#14204a'},glasses:R()<.3?{t:'shades',c:'#111'}:null,hair:{t:'short',c:hc}};
  if(p.kind==='hooker'||p.role==='hostess'||p.role==='escort')return{top:{t:'tank',c:sh},pants:{t:'shorts',c:pa},shoes:{t:'boots',c:pick(['#111','#c02060','#eee'])},hat:null,glasses:R()<.2?{t:'shades',c:'#111'}:null,hair:{t:pick(['long','ponytail','afro','long']),c:hc}};
  if(p.kind==='thug')return{top:{t:'jacket',c:'#141414'},pants:{t:'jeans',c:'#141414'},shoes:{t:'boots',c:'#111'},hat:R()<.5?{t:'beanie',c:'#111'}:null,glasses:{t:'shades',c:'#111'},hair:{t:'buzz',c:hc}};
  if(p.kind==='target')return{top:{t:'suit',c:'#f0f0f0'},pants:{t:'slacks',c:'#e8e8e8'},shoes:{t:'dress',c:'#f0f0f0'},hat:{t:'fedora',c:'#e8e8e8'},glasses:{t:'aviators',c:'#d8a020'},hair:{t:'short',c:hc}};
  if(p.role==='guard')return{top:{t:'cop',c:'#2a2a30'},pants:{t:'slacks',c:'#1a1a1e'},shoes:{t:'boots',c:'#111'},hat:{t:'cap',c:'#1a1a1e'},glasses:null,hair:{t:'buzz',c:hc}};
  if(p.role==='teller'||p.role==='bouncer'||p.role==='bartender')return{top:{t:'suit',c:p.role==='teller'?'#304060':'#141414'},pants:{t:'slacks',c:'#151515'},shoes:{t:'dress',c:'#111'},hat:null,glasses:p.role==='bouncer'?{t:'shades',c:'#111'}:null,hair:{t:pick(['short','buzz','bald']),c:hc}};
  const top=p.role==='clerk'?'tee':wpick([['tee',6],['hoodie',2],['jacket',2],['suit',1],['tank',1]]);
  return{top:{t:top,c:sh},pants:{t:wpick([['jeans',4],['slacks',2],['cargo',1],['shorts',1]]),c:pa},shoes:{t:wpick([['sneakers',3],['boots',1],['dress',1]]),c:pick(SHOEC)[1]},
    hat:R()<.22?{t:wpick([['cap',3],['beanie',2],['fedora',1],['cowboy',.5]]),c:pick(HATC)[1]}:null,glasses:R()<.12?{t:pick(['shades','aviators']),c:pick(GLASSC)[1]}:null,
    hair:{t:wpick([['short',5],['buzz',2],['long',3],['ponytail',1],['mohawk',.4],['afro',1],['bald',1]]),c:hc}};}
const LONG_SLEEVE={hoodie:1,jacket:1,suit:1,cop:1};
// Pedestrian art faces down its local pixel grid. Keep each outfit's pieces together
// so a walking crowd only needs a handful of nearest-neighbour blits per person.
const pedTiles=new Map();
function pedDye(hex){
  const h=(hex||'#888').slice(1),n=parseInt(h.length===3?h.replace(/./g,'$&$&'):h,16);
  const tone=(f,r,g,b)=>'rgb('+[clamp((n>>16)*f+r,0,255),clamp((n>>8&255)*f+g,0,255),clamp((n&255)*f+b,0,255)].join(',')+')';
  return [tone(.4,6,9,22),tone(.68,9,10,25),tone(.93,11,10,21),tone(.77,63,62,66),tone(.53,127,122,117)];
}
function pedTile(p,o,closed){
  const {top,pants,shoes,hair,hat,glasses}=o;
  const key=[p.skin,top.t,top.c,pants.t,pants.c,shoes.t,shoes.c,hair.t,hair.c,hat&&hat.t,hat&&hat.c,
    glasses&&glasses.t,glasses&&glasses.c,p.medic,p.role,p.mpCol,closed].join('|');
  const cached=pedTiles.get(key);if(cached)return cached;
  const tile=document.createElement('canvas');tile.width=64;tile.height=48;
  const q=tile.getContext('2d'),ink='#0d1120',ivory='#fff8df',gold='#ffd15c',red='#ff5258';
  const skin=pedDye(p.skin||'#f0c8a0'),cloth=pedDye(top.c),tr=pedDye(pants.c),shoe=pedDye(shoes.c);
  const t=top.t,tank=t==='tank',hood=t==='hoodie',leather=t==='jacket',cop=t==='cop',suit=t==='suit';
  const rect=(c,x,y,w=1,h=1)=>{q.fillStyle=c;q.fillRect(x,y,w,h);};
  const band=(c,y,r,h=1)=>rect(c,-r,y,r*2,h);
  const steps=(c,y,...widths)=>{for(const w of widths)band(c,y++,w);};
  const pair=(c,x,y,w=1,h=1)=>{rect(c,x,y,w,h);rect(c,-x-w,y,w,h);};
  // Trouser cuffs, footwear and sleeves. Mirrored pieces share a light from the left.
  for(let i=0;i<2;i++){
    const side=i?1:-1;
    q.setTransform(1,0,0,1,6+i*12,34);
    const boots=shoes.t==='boots',sneaks=shoes.t==='sneakers';
    band(ink,-10,4,20);band(ink,10,3);
    band(tr[1],-9,3,16);rect(tr[2],-3,-8,4,14);rect(tr[3],-3,0,1,5);
    if(pants.t==='shorts'){band(tr[0],3,3);band(skin[1],4,3,3);rect(skin[2],-2,4,3,3);}
    if(pants.t==='cargo'){rect(ink,side*4-1,0,3,6);rect(tr[i?2:3],side*4-1,1,3,2);rect(tr[1],side*4-1,3,3,2);}
    if(pants.t==='slacks')rect(tr[0],1,-4,1,10);
    if(pants.t==='jeans')band(tr[3],4,3);
    band(shoe[0],boots?4:5,3,5);band(shoe[2],6,3,3);rect(shoe[3],-3,7,4,2);
    rect(shoe[1],1,6,2,3);band(sneaks?ivory:shoe[1],9,3);
    if(sneaks){band(shoe[1],6,2);rect(shoe[4],-2,8,3);}
    else if(boots){band(shoe[3],5,2);rect(gold,-2,4);}
    else rect(shoe[4],-2,7,2);
    q.setTransform(1,0,0,1,30+i*12,34);
    const sleeve=LONG_SLEEVE[t]?cloth:skin;
    band(ink,-9,3,17);band(ink,-10,2);band(ink,8,2);
    band(sleeve[1],-9,2,14);rect(sleeve[2],-2,-9,3,13);rect(sleeve[i?2:3],-2,0,1,4);
    if(LONG_SLEEVE[t]){band(cloth[0],2,2);band(suit?ivory:cloth[3],3,2);}
    band(skin[1],4,2,4);rect(skin[2],-2,4,3,3);rect(skin[3],-2,5,2);
    rect(skin[0],side>0?1:-2,4,1,1);
  }
  // Open palms are a distinct silhouette even at street scale.
  q.setTransform(1,0,0,1,56,36);
  steps(ink,-11,2,4,4,4,5,5,5,4,3,3);band(ink,-1,3,8);band(ink,7,2);
  band(skin[1],-9,3,5);band(skin[2],-8,3,4);band(skin[3],-7,2,3);
  rect(skin[3],-1,-10,2,3);rect(skin[3],-3,-9,1,2);pair(skin[2],3,-6,1,2);
  band(skin[1],-4,2,4);band(skin[2],-3,1,4);
  const cuff=LONG_SLEEVE[t]?cloth:skin;
  band(cuff[0],-1,2,7);band(cuff[2],0,2,5);rect(cuff[3],-2,1,1,4);
  if(suit)band(ivory,-1,2);
  // Shoulder contours and the front of the shirt.
  q.setTransform(1,0,0,1,16,12);
  const yoke=tank?skin:cloth;
  steps(ink,-8,6,10,12,13);band(ink,-4,14,7);steps(ink,3,13,11,9,8,6);
  band(yoke[0],-6,9,11);band(yoke[1],-5,11,9);band(yoke[1],-4,12,7);band(yoke[1],-3,13,5);
  band(yoke[2],-5,10,7);band(yoke[2],-4,11,6);rect(yoke[2],-12,-3,5,5);
  rect(yoke[3],-10,-5,5,2);rect(yoke[3],-12,-3,3,3);rect(yoke[4],-11,-4,2);
  rect(yoke[3],7,-5,3);rect(yoke[3],10,-4,2);rect(yoke[0],11,2,2);
  band(cloth[0],-5,8,11);band(cloth[0],6,6);band(cloth[1],-4,7,10);
  band(cloth[2],-3,7,8);rect(cloth[3],-7,1,2,3);
  if(tank){pair(skin[2],7,-3,2,5);pair(cloth[3],6,-2,1,5);pair(cloth[1],6,3,1,2);}
  if(t==='tee'){pair(cloth[0],9,2,3);pair(cloth[3],9,1,3);rect(cloth[1],3,3,3,2);rect(cloth[3],3,3,3);}
  if(suit||leather||cop){
    pair(cloth[0],5,1,2,4);pair(cloth[3],5,1,1,3);
    steps(cloth[0],1,6,5,5,4,3,2);steps(cop?cloth[1]:ivory,1,4,4,3,2,2);
    if(suit){band(top.c==='#c02020'?ink:red,2,1,5);rect(ivory,-7,2,3,1);}
    if(leather){pair(cloth[4],8,-4,3);pair(cloth[3],9,-3,2);pair(ivory,4,2);rect(gold,2,4);}
  }
  if(cop){pair(ink,8,-4,3,5);pair(cloth[4],7,-5,4);pair(cloth[3],8,-3,3);pair(gold,9,-2,1,2);rect(gold,-7,1,3,2);rect(gold,-6,3);rect(ivory,-6,1);}
  if(hood){
    steps(ink,-12,6,8,9,10,10,11,11);steps(cloth[2],-11,6,8,9,9,10,10);
    band(cloth[1],-6,9,7);pair(cloth[3],7,-10,1,9);pair(cloth[3],8,-8,1,5);
    pair(cloth[0],4,1,2,4);pair(ivory,4,1,1,4);pair(cloth[4],8,0,1,2);
  }
  if(p.role==='clerk'||p.role==='teller'){rect(ink,5,1,4,3);rect(ivory,5,1,4);rect('#47e2d2',5,2,3);}
  if(p.role==='bouncer'){pair(gold,9,0,3,1);pair(cloth[3],9,-2,3);rect(ivory,-10,-2,1,4);}
  if(p.role==='bartender'){band(ivory,2,4,3);pair(red,1,2,2,3);band(ink,3,1);}
  if(p.medic){pair(red,9,-4,2,6);pair(red,8,-2,4,2);}
  if(p.mpCol){pair(ink,8,-3,4,5);pair(p.mpCol,8,-3,4,4);pair(ivory,8,-3,3);pair(p.mpCol,8,2,3);}
  // Head, with long hair and ponytails behind the ears and the crown in front.
  q.setTransform(1,0,0,1,48,16);
  const hr=pedDye(hair.c),cut=hair.t,style=hat&&hat.t;
  if(cut==='long'){
    steps(ink,-14,5,8,9,9,8,9,9);band(ink,-7,8,7);pair(ink,5,-3,3,6);
    steps(hr[1],-13,5,8,8,7,8,8);band(hr[1],-7,7,8);pair(hr[2],6,-11,1,11);
    pair(hr[3],3,-12,2,7);pair(hr[0],5,-11,1,6);rect(hr[3],-8,-9,2,3);pair(hr[2],6,-5,1,7);pair(hr[3],6,-3,1,2);
  }else if(cut==='ponytail'){
    steps(ink,-16,2,3,4,4,4,3,2,2);steps(hr[1],-15,2,3,3,3,2,1,1);
    rect(hr[3],-2,-14,3,2);band(gold,-11,2);
  }else if(cut==='afro'&&!hat){
    steps(ink,-14,3,6,8,8,9,10,10,9,10,10,9,8,8,6,5);
    steps(hr[1],-13,3,6,7,8,9,9,8,9,9,8,7,7,5);
  }
  steps(ink,-10,3,5,6,7,7,7,8,8,8,7,6,6,4,2);
  steps(skin[1],-9,3,5,6,6,6,6,7,7,6,5,5,3);
  band(skin[2],-7,4,9);band(skin[2],-6,5,6);rect(skin[3],-4,-6,4,4);
  pair(skin[2],6,-3,1,2);pair(skin[0],5,-2,1,2);
  if(closed)pair(ink,2,0,3);
  else{pair(skin[0],2,-2,3);pair(ink,2,-1,2,2);}
  band(skin[3],0,1,2);band(skin[1],2,1);
  if(!hat){
    if(cut==='bald'){rect(skin[4],-3,-7,3);rect(skin[4],-4,-6,2,2);}
    else if(cut==='mohawk'){rect(ink,-2,-12,4,10);band(ink,-11,3,8);band(hr[1],-11,1,9);
      band(hr[2],-10,2,7);rect(hr[4],-1,-10,1,6);rect(hr[3],0,-8,1,6);}
    else if(cut==='buzz'){steps(hr[0],-9,3,5,6,6,6,6,2);steps(hr[1],-9,3,5,6,6,5);
      rect(hr[2],-4,-8,6,3);rect(hr[3],-4,-7,3);pair(hr[0],5,-4,1,3);}
    else if(cut==='afro'){
      steps(hr[2],-12,3,6,8,9,9,8,9,8,7,6);pair(hr[1],5,-5,2,4);
      rect(hr[3],-6,-10,5,3);rect(hr[3],-8,-8,5,2);rect(hr[3],-3,-12,4,3);
      rect(hr[4],-5,-10,2);rect(hr[4],-7,-8,2);rect(hr[3],1,-9,3,2);
      rect(hr[1],3,-7,4,3);rect(hr[0],5,-6,3,2);rect(hr[1],-2,-5,4,3);
    }else{
      steps(ink,-11,4,6,7,7,7,7,7,7);steps(hr[1],-10,4,6,6,6,6,6,6,5);
      steps(hr[2],-10,3,5,6,6,5,4,3);pair(hr[0],5,-5,1,4);
      rect(hr[3],-4,-9,5,2);rect(hr[3],-5,-8,3,3);rect(hr[4],-4,-8,3);
      if(cut==='short'){
        rect(ink,2,-12,3,3);rect(ink,-6,-11,2,3);rect(hr[2],1,-10,3,3);
        rect(hr[0],-2,-4,6,2);rect(hr[2],0,-6,3,3);rect(hr[3],-2,-7,5,2);
        rect(hr[1],-3,-5,2,3);rect(hr[0],-3,-3,1,2);rect(hr[0],1,-3,2,2);
      }else{rect(hr[3],-2,-7,1,3);rect(hr[3],1,-9,1,4);rect(hr[0],0,-10,1,6);pair(hr[1],4,-5,2,3);}
    }
  }else{
    const cap=pedDye(hat.c),police=style==='police';
    if(style==='fedora'||style==='cowboy'){
      const western=style==='cowboy';
      steps(ink,-12,5,7,8,9,9,10,10,10,10,10,9,8,6);
      steps(cap[1],-11,5,7,8,8,9,9,9,9,9,8,7,5);
      if(western){
        pair(ink,8,-10,2,9);pair(ink,9,-9,2,8);pair(ink,10,-7,2,5);
        pair(cap[2],8,-9,1,7);pair(cap[3],9,-8,1,6);pair(cap[4],10,-7,1,4);
      }
      else{pair(cap[3],8,-7,1,4);band(cap[3],-1,6);}
      steps(ink,-11,3,5,6,6,6,6,6,6,5,4);steps(cap[2],-10,3,5,5,5,5,5,4,3);
      band(cap[1],-9,2,5);band(cap[0],-8,1,3);rect(cap[3],-5,-8,2,4);rect(cap[4],-4,-9,2,2);
      if(western){band('#904625',-3,5);band(gold,-3,1,2);}
      else{band(ink,-3,5);rect(red,-4,-4,1,2);}
    }else{
      steps(ink,-12,4,6,7,8,8,8,8,8,8,7,6);steps(cap[1],-11,4,6,7,7,7,7,7,7,6,4);
      steps(cap[2],-11,4,6,6,5,5,5,5,4);rect(cap[3],-5,-9,4,4);rect(cap[4],-5,-9,3);
      if(style==='beanie'){
        band(ink,-5,8,3);band(cap[2],-5,7,2);band(cap[3],-5,6);pair(cap[1],3,-10,1,4);
        rect(ivory,-4,-5,2,2);
      }else{
        steps(ink,-5,6,6,6,5,4);steps(police?'#1e293e':cap[1],-4,5,5,4);
        band(police?'#657a95':cap[3],-2,4);
        if(police){band(cap[3],-10,5);band(ink,-6,7,2);band(gold,-7,2,3);band(gold,-4,1);rect(ivory,-1,-7,2);}
        else if(p.medic){band(ivory,-10,1,6);band(ivory,-8,3,2);}
        else if(p.role==='guard'){band(gold,-7,3,1);band(gold,-6,2);band(gold,-5,1);}
        else{band(cap[1],-11,1,7);band(cap[4],-9,1,2);rect(cap[3],1,-5,3);}
      }
    }
  }
  if(glasses){
    const lens=pedDye(glasses.c),avi=glasses.t==='aviators';
    band(avi?gold:ink,-1,7);pair(ink,1,-1,5,3);pair(ink,1,2,avi?3:4);band(skin[3],2,1,1);
    pair(lens[2],2,0,3,2);pair(lens[1],avi?4:2,1,avi?1:3);
    rect(ivory,-4,0,2);rect(lens[4],3,0,1);
  }
  if(pedTiles.size>=192)pedTiles.delete(pedTiles.keys().next().value);
  pedTiles.set(key,tile);return tile;
}
function drawPed(p,G){
  G=G||g;
  const o=p.outfit||(p.outfit=pedOutfit(p)),lying=!!(p.dead||p.down>0||p.sleep),tile=pedTile(p,o,lying);
  G.save();G.translate(p.x,p.y);G.imageSmoothingEnabled=false;
  G.fillStyle='rgba(9,13,29,.38)';G.beginPath();G.ellipse(1.3,1.9,7.8,6.9,0,0,TAU);G.fill();
  G.rotate(p.a-PI/2);G.scale(.625,.625);
  const sw=Math.round(Math.sin(p.walk||0)*6),isP=p===player||!!p.mpName,wpi=isP&&p.wp!=null?p.wp:(p.gun?3:p.bat?1:-1),
    sT=p.swingT||0,ext=sT>0?Math.sin((1-sT/.18)*PI)*5:0;
  const leg=(i,y)=>{
    const cut=Math.max(0,8-y);
    G.drawImage(tile,i*12,24+cut,12,22-cut,i?-2:-10,y-10+cut,12,22-cut);
  };
  const arm=(i,x,y)=>{
    const cut=Math.max(0,8-y);
    G.drawImage(tile,24+i*12,24+cut,12,20-cut,x-6,y-10+cut,12,20-cut);
  };
  const torso=(y)=>G.drawImage(tile,0,0,32,24,-16,y-12,32,24);
  const head=(y)=>G.drawImage(tile,32,0,32,24,-16,y-16,32,24);
  if(lying){
    G.save();G.rotate(PI);leg(0,10);leg(1,12);
    G.save();G.translate(-10,0);G.rotate(.91);arm(0,0,1);G.restore();
    G.save();G.translate(10,0);G.rotate(-.48);arm(1,0,2);G.restore();
    torso(2);G.restore();head(13);
    G.restore();if(p.sleep&&!p.dead){G.save();G.translate(p.x,p.y);G.fillStyle='#fff';G.font='bold 6px '+FONT;G.textAlign='center';const k=(gtime*.8)%1;G.globalAlpha=1-k;G.fillText('z',4+k*4,-8-k*8);G.globalAlpha=1;G.restore();}
    else if(!p.dead){G.save();G.translate(p.x,p.y);G.fillStyle=p.ko?'#ffe040':'#fff';for(let i=0;i<3;i++){const a=gtime*4+i*TAU/3;G.fillRect(Math.cos(a)*6-1,-9+Math.sin(a)*2.5-1,2,2);}G.restore();}
    return;}
  leg(0,2+sw);leg(1,2-sw);
  const stride=Math.round(sw*.5);
  if(p.handsUp){
    for(let i=0;i<2;i++){
      G.save();G.translate(i?14:-14,-2);G.rotate(i?-.18:.18);G.drawImage(tile,48,24,16,24,-8,-12,16,24);G.restore();
    }
  }else if(wpi>=3){
    G.save();G.translate(4,6);G.rotate(.53);arm(1,0,0);G.restore();
    G.save();G.translate(-5,4);G.rotate(-.42);arm(0,0,0);G.restore();
  }else if(wpi===1||wpi===2){arm(0,-11,-2);arm(1,-4,2+Math.round(ext*(wpi===1?1.1:1.84)));}
  else if(isP||p.hostile){arm(0,-9,-stride);arm(1,9,stride+Math.round(ext*1.84));}
  else{arm(0,-11,-1-stride);arm(1,11,-1+stride);}
  torso(0);head(Math.abs(sw)>4?-2:-1);
  // Equipment retains the original pivot, scale and swing.
  G.rotate(PI/2);G.scale(1.15/.625,1.15/.625);
  if(!p.handsUp&&wpi>=3){G.fillStyle='#111';const L=wpi===6?9:wpi===5?8:4;G.fillRect(6.6,-1.5,L,2.4);if(wpi===6){G.fillStyle='#5a3a1a';G.fillRect(3.6,-1.6,3.4,2.6);}}
  else if(!p.handsUp&&wpi===1){G.save();G.translate(4.4+ext*.6,2.2);G.rotate(-.6+(sT>0?(1-sT/.18)*1.6:0));G.fillStyle='#8a5a2a';G.fillRect(0,-1.2,13,2.4);G.fillStyle='#5a3a18';G.fillRect(0,-1.2,3,2.4);G.fillStyle='rgba(255,255,255,.2)';G.fillRect(3,-1.2,10,.7);G.restore();}
  else if(!p.handsUp&&wpi===2){G.fillStyle='#ccc';G.fillRect(5+ext,1.4,5,1.6);G.fillStyle='#222';G.fillRect(4+ext,1,2,2.4);}
  G.restore();
  if(p.calling>0){G.save();G.translate(p.x,p.y);G.fillStyle=Math.floor(gtime*6)%2?'#f33':'#fff';G.font='bold 8px '+FONT;G.textAlign='center';G.fillText('911',0,-11);G.restore();}}
