// Two texels per world unit. All panels face right, with a five-texel gutter for mirrors.
// Only the paintwork is cached. Lamps, damage, shadows, occupants and tow gear stay live.
const motorArt=new Map();
function motorSprite(c){
  const t=c.type,key=t+'|'+(c.boat?'sea|':'')+(c.wreck?'wreck':c.color+'|'+(c.trim||''));
  if(motorArt.has(key))return motorArt.get(key);
  const w=c.L*2,h=c.W*2,m=h/2,s=document.createElement('canvas');
  s.width=w+10;s.height=h+10;
  const p=s.getContext('2d');p.translate(5,5);
  const ink='#080f1d',rubber='#1b2434',steel='#55657c',chrome='#a9c5d5',ice='#e2ffff',paper='#fff9e7',gold='#ffbc34';
  const rgb=hexRGB(c.color||'#cccccc');
  // Keep the chosen hue, lifting the midtones and shifting reflected skylight toward blue.
  const base=c.color==='#e8c020'?[255,180,24]:rgb.map((v,i)=>Math.min(255,Math.round(v*1.12+[13,13,19][i])));
  const mix=(target,k)=>'rgb('+base.map((v,i)=>Math.round(v+(target[i]-v)*k)).join(',')+')';
  const dark=mix([14,19,45],.63),low=mix([28,32,68],.32),paint=mix(base,0),lit=mix([255,241,201],.18),shine=mix([255,255,251],.67);
  const rect=(x,y,a,b,col)=>{p.fillStyle=col;p.fillRect(x,y,a,b);};
  const pair=(x,y,a,b,col,other=col)=>{rect(x,y,a,b,col);rect(x,h-b-y,a,b,other);};
  function box(x,y,a,b,r,col){
    rect(x,y+r,a,b-r*2,col);
    for(let i=0;i<r;i++){const d=r-i;rect(x+d,y+i,a-d*2,1,col);rect(x+d,y+b-i-1,a-d*2,1,col);}
  }
  function pane(x,y,a,b,sweep,front){
    for(let i=0;i<b;i++){
      const edge=Math.min(i,b-i-1),d=Math.max(0,sweep-Math.floor(edge/2)),X=x+(front?-d:d);
      rect(X-1,y+i,a+2,1,ink);
      if(!edge)continue;
      rect(X,y+i,a,1,'#18314a');
      const start=Math.max(X,x+Math.floor(i*.5)-3),end=X+a-1;
      if(start<end)rect(start,y+i,end-start,1,front?'#356589':'#305270');
      if(i<b*.42)rect(X,y+i,a-1,1,front?'#477fa1':'#376487');
      for(const j of [0,1,4]){
        const q=x+Math.floor(i*.55)-j;
        if(q>=X&&q<end)rect(q,y+i,1,1,j===0&&front?'#98dadd':'#5e9db5');
      }
      if(edge===1)rect(X,y+i,a-1,1,'#1c3c5a');
      if(i===3&&front)rect(X+2,y+i,2,1,ice);
    }
  }
  function cab(x,a){
    box(x-1,5,a+2,h-10,3,ink);box(x,6,a,h-12,2,dark);
    box(x+1,6,a-2,h-14,2,paint);box(x+2,7,a-4,h-17,1,lit);
    rect(x+3,7,a-6,1,shine);rect(x+1,9,1,5,shine);
    rect(x+3,h-9,a-6,1,low);
    if(a>16){
      for(let j=0;j<5;j++)rect(x+3+j*2,8+j,Math.min(5,a-5-j*2),1,'rgba(255,255,245,.14)');
      pair(x+3,3,4,1,chrome,steel);pair(x+9,2,2,4,ink);
      pair(x+13,3,3,1,'#76a9ba','#3b5e78');
      pair(x+1,1,3,1,steel,chrome);pair(x+11,1,3,1,steel,chrome);
    }
  }
  function mirrors(x){
    pair(x,-2,3,4,ink);pair(x-2,-4,5,4,ink);
    pair(x-1,-3,3,2,chrome,low);pair(x,-3,2,1,shine);
  }
  function wheels(x){
    pair(x,-2,12,5,ink);pair(x-1,-1,14,3,ink);
    pair(x+1,-1,10,1,'#364152',rubber);pair(x+1,0,10,2,rubber);
  }
  function frontEnd(sport){
    const x=w-(sport?7:5);
    rect(w-3,m-6,2,12,ink);rect(w-2,m-5,1,10,steel);
    rect(w-2,m-2,1,4,chrome);
    pair(x,4,4,7,ink);pair(x,5,3,5,chrome);
    pair(x+1,5,2,5,'#fff1b6');pair(x+1,6,2,3,'#ffffff');
    pair(x,4,3,2,'#ffab28');pair(x,5,2,1,'#ffde7a');
    if(sport)pair(x+3,7,2,3,'#d0e2f2');
    else pair(w-2,6,1,4,paper);
    pair(1,4,4,7,ink);pair(1,5,3,5,'#a32042');
    pair(1,5,2,4,'#fc4152');pair(1,5,1,2,'#ff9984');
    rect(1,m-4,2,8,steel);rect(1,m-3,2,6,'#ffdc83');rect(1,m-2,1,4,paper);
    if(sport){pair(w-5,6,2,4,'#fff6cd');pair(w-4,7,1,3,'#ffffff');}
  }
  function sedan(){
    const pol=t==='police',tax=t==='taxi',hood=pol?'#212e45':paint,edge=pol?'#53647c':lit;
    box(0,0,w,h,4,ink);box(2,1,w-4,h-2,3,dark);box(3,1,w-7,h-4,3,low);
    box(4,2,w-9,h-6,2,paint);
    box(4,3,8,h-6,2,hood);box(w-19,3,15,h-6,2,hood);
    pair(w-17,5,11,2,edge,pol?'#152034':low);rect(w-16,7,8,1,edge);
    rect(w-15,4,8,1,pol?steel:shine);rect(6,4,5,1,edge);
    pair(5,1,w-11,1,shine,dark);pair(2,3,1,2,chrome,steel);
    rect(1,6,1,18,chrome);rect(w-2,5,1,20,chrome);
    // Glazing runs around all four edges of the roof.
    box(9,2,w-24,h-4,5,ink);pair(14,3,w-34,2,'#3a6681','#233c53');
    pair(5,10,2,1,dark);rect(6,11,1,8,edge);
    pane(9,4,6,h-8,3,false);pane(w-23,3,8,h-6,4,true);
    cab(15,w-38);mirrors(w-25);
    if(pol){
      pair(18,1,16,2,'#fbfbec','#9fadc4');rect(w-9,m-2,2,4,gold);rect(w-10,m-1,4,2,'#ffe496');
      pair(w-4,10,4,2,rubber);
    }else if(tax){
      for(let i=0;i<6;i++)pair(16+i*3,1+(i%2),3,2,ink);
      box(20,9,12,14,2,dark);box(20,8,11,13,2,ink);
      for(let i=0;i<2;i++)rect(21+i*4,10+i*4,4,4,paper);
      rect(29,9,1,10,'#ffeb83');
    }
    frontEnd(false);
  }
  function sportster(){
    // Wide rear arches, tapering nose, slotted engine cover and a raised wing.
    box(0,1,w-2,h-2,4,ink);box(10,3,w-10,h-6,5,ink);
    pair(5,0,14,3,ink);pair(w-20,0,11,3,ink);
    box(2,2,w-6,h-4,3,dark);box(5,2,w-10,h-6,3,paint);
    pair(6,1,12,3,lit,low);pair(w-19,1,10,3,lit,low);
    pair(6,1,10,1,shine,paint);pair(w-18,1,8,1,shine,paint);
    box(26,4,30,h-8,5,low);box(29,5,26,h-11,4,paint);
    pair(41,5,8,1,shine,low);
    box(9,2,32,h-4,6,ink);pair(15,3,18,2,'#326186','#233c53');
    pair(18,3,6,1,chrome,steel);pair(20,1,4,1,ink);pair(22,3,2,2,rubber);
    pane(9,4,9,h-8,4,false);pane(31,3,10,h-6,5,true);
    for(let x=10;x<18;x+=3){rect(x,6,2,h-12,ink);rect(x,6,1,h-12,steel);}
    cab(18,13);mirrors(31);
    const stripe=rgb.every(v=>v>180)?'#244373':paper;
    pair(5,m-4,4,3,stripe);pair(19,m-4,11,3,stripe);
    pair(42,m-4,12,3,stripe);pair(54,m-4,1,3,chrome);
    pair(45,7,4,2,dark);pair(45,7,3,1,ink);
    frontEnd(true);
    pair(2,7,7,2,ink);pair(0,6,2,2,'#ff6849');box(4,0,5,h,1,ink);rect(5,1,2,h-2,low);
    rect(6,1,1,h-2,shine);pair(4,1,5,2,paint);
  }
  function truck(){
    const tow=t==='tow',med=t==='ambulance',van=t==='van',cabX=tow?w-31:med?w-29:w-23;
    if(tow){
      box(0,2,cabX+3,h-4,2,ink);box(2,4,cabX,h-8,2,'#354158');
      pair(3,3,cabX-4,4,paint,low);pair(4,3,cabX-6,1,shine,paint);
      for(let x=7;x<42;x+=10)pair(x,5,3,2,steel);
      pair(5,8,37,1,steel);pair(6,10,26,2,rubber);
      box(2,m-5,43,10,2,ink);rect(3,m-3,34,6,steel);
      for(let x=5;x<34;x+=7)for(let y=-3;y<3;y++)rect(x-Math.floor(y/2),m+y,3,1,gold);
      box(34,m-7,10,14,2,ink);rect(36,m-5,6,10,steel);
      for(let y=m-4;y<m+5;y+=2)rect(37,y,4,1,chrome);
    }else{
      box(0,0,w-16,h,2,ink);box(2,1,w-20,h-2,1,dark);
      box(3,1,cabX-1,h-4,1,paint);box(4,3,cabX-3,h-8,2,lit);
      pair(4,2,cabX-4,1,shine,low);rect(4,5,1,h-11,shine);
      if(med){
        pair(3,1,cabX-3,4,'#ff3748','#bd1f3e');pair(6,2,7,1,'#ff9285');
        rect(16,m-3,18,6,'#f02d46');rect(22,m-9,6,18,'#f02d46');
        pair(9,7,7,2,chrome);pair(35,7,7,2,chrome);
      }else{
        for(let i=7;i<h-5;i+=5){rect(8,i,26,1,shine);rect(8,i+1,26,1,low);}
        box(37,10,10,13,1,dark);rect(38,10,8,11,steel);
        for(let y=11;y<21;y+=3)rect(39,y,6,1,chrome);
      }
    }
    box(cabX,0,w-cabX,h,4,ink);box(cabX+1,1,w-cabX-3,h-2,3,low);
    box(cabX+2,2,w-cabX-6,h-6,2,paint);
    pair(cabX+4,1,w-cabX-10,1,shine,low);pair(cabX+2,3,w-cabX-15,4,ink);
    pane(w-18,3,8,h-6,3,true);if(!van)cab(cabX,w-18-cabX);
    if(van){rect(cabX-2,4,4,h-9,lit);rect(cabX-1,2,5,2,paint);rect(cabX+2,7,1,h-15,shine);}
    pair(w-9,7,3,1,shine,low);rect(w-6,11,1,12,low);
    mirrors(w-20);frontEnd(false);
    for(let i=12;i<23;i+=2)rect(w-4,i,2,1,chrome);
  }
  function boat(){
    const ski=t==='jetski',fish=t==='fishing',pol=t==='policeboat',trim=pol?'#2952ad':c.trim||'#ef4954';
    // Tapered planks form a curved bow without subpixel seams.
    for(let x=0;x<w;x++){
      const u=Math.max(0,(x/w-.44)/.56);
      const d=Math.max(x<2?2:x<10?1:0,Math.round(m*u*u));
      rect(x,d,1,h-2*d,ink);
      if(x<2||d>=m-1)continue;
      rect(x,d+1,1,h-2*d-2,c.wreck?'#3b3442':low);
      if(c.wreck||d>=m-3)continue;
      rect(x,d+2,1,h-2*d-5,paint);
      pair(x,d+1,1,1,shine,dark);
      if(!fish&&!ski&&x<.84*w)pair(x,d+2,1,2,trim);
    }
    if(c.wreck){box(6,4,w/2,h-8,2,ink);return;}
    if(ski){
      box(3,3,20,10,3,dark);box(5,4,17,8,3,ink);rect(7,5,10,2,steel);
      box(19,2,4,12,1,ink);rect(20,4,2,8,chrome);box(22,4,7,8,2,low);rect(24,6,5,4,lit);return;
    }
    box(-4,m-6,9,12,2,ink);rect(-3,m-4,6,7,rubber);rect(-2,m-3,2,5,steel);rect(-2,m-3,1,4,chrome);
    if(fish){
      box(5,3,45,h-6,2,'#683d36');
      for(let y=4;y<h-4;y+=4){rect(6,y,43,3,'#bc7953');rect(6,y,43,1,'#dc9b6c');rect(12+(y*7)%17,y,1,3,'#744a31');}
      pair(12,5,8,6,'#924e37');pair(12,5,7,5,'#e2b270');pair(14,5,1,5,'#926641');
      pane(51,5,7,h-10,2,true);box(32,4,20,h-8,2,steel);box(33,4,18,h-10,2,paper);
      box(37,9,9,10,1,chrome);rect(38,10,7,7,'#416781');rect(39,11,5,2,'#80bbc4');
      pair(59,8,3,2,'#b7dada');box(60,12,5,6,1,steel);rect(61,13,3,2,paper);
    }else{
      box(6,4,37,h-8,2,dark);box(7,5,34,h-10,2,rubber);
      pair(12,6,8,6,chrome);pair(12,6,4,6,paper);pair(12,6,1,5,'#c69568');
      pair(27,6,7,6,chrome);pair(27,6,4,6,paper);pair(27,6,1,5,'#c69568');
      pane(37,4,9,h-8,3,true);rect(48,m-1,w-54,2,lit);
      rect(47,m,w-55,1,low);rect(49,m-1,7,1,shine);
      pair(49,7,6,1,shine,low);
      if(pol){box(11,5,16,h-10,2,paper);pair(13,5,13,2,chrome);pair(49,8,8,2,trim);}
      else{pair(21,7,3,4,steel);pair(21,7,2,1,chrome);}
    }
  }
  function wreck(){
    box(0,1,w,h-2,5,ink);box(2,2,w-4,h-5,3,'#443846');
    box(7,4,w-20,h-8,5,ink);box(13,6,w-31,h-12,3,'#332c38');
    pair(6,3,w-15,1,'#77625d','#513945');
    for(let i=0;i<32;i++)rect(3+(13*i)%(w-7),4+(7*i+i*i)%(h-10),2+i%3,2,[ink,'#60505a','#25202a','#241e29'][i%4]);
    pair(2,6,2,5,'#673143');rect(w-9,6,5,h-12,rubber);rect(w-8,8,2,4,'#ba5438');rect(w-5,15,1,2,'#ffb457');
  }
  if(c.boat)boat();
  else{
    wheels(5);wheels(w-18);if(t==='tow')wheels(19);
    if(c.wreck)wreck();else if(t==='sport')sportster();else if(t==='van'||t==='tow'||t==='ambulance')truck();else sedan();
  }
  if(motorArt.size>=128)motorArt.delete(motorArt.keys().next().value);
  motorArt.set(key,s);return s;
}
