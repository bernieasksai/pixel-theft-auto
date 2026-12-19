// ---------------- props / deco for new rooms ----------------
const PROP3=new Set(['rug','wallseg','bed','kitchen','fridge3','dtable','tv','tvon','stand','console','stereo','dresser','nightstand','desk','painting','shelfbox','guitar','safe','panel','wardrobe','stash']);
// Paint each prop once at the game's pixel scale. Leave clearance above for
// raised backs and below for shadows. Only visual states enter the cache.
const roomSprites3=new Map();
function drawProp3(q){
  const {kind:k,x,y,w,h,c,gone,open}=q;
  if(!PROP3.has(k))return false;
  const penthouse=interior?.type==='apt'&&!!interior.poi?.big;
  const animated=k==='tv'||k==='tvon'||k==='panel'||k==='stereo'||(k==='bed'&&c==='#e8eef4');
  const phase=animated?Math.floor(gtime*3)%4:0;
  const key=[k,w,h,c,!!gone,!!open,phase,penthouse].join('/');
  let sprite=roomSprites3.get(key);
  if(!sprite){
    sprite=document.createElement('canvas');
    sprite.width=w+28;sprite.height=h+32;
    const p=sprite.getContext('2d');p.translate(14,22);
    paintRoomProp3(p,q,phase,penthouse);
    roomSprites3.set(key,sprite);
  }
  g.drawImage(sprite,x-14,y-22);
  return true;
}
function paintRoomProp3(p,q,phase,penthouse){
  const {kind:k,w,h,c,gone}=q,m=w>>1,n=h>>1;
  const ink='#101726',wood=penthouse?'#30243e':'#643c34',oak=penthouse?'#684961':'#b47149';
  const rim='#ffd794',ivory='#fff5d8',aqua='#47e2d2',gold='#ffd15c',coral='#ff6367';
  const F=(c,x,y,w=1,h=1)=>{p.fillStyle=c;p.fillRect(x,y,w,h);};
  const bevel=(x,y,w,h,c,hi,lo)=>{
    F(ink,x,y,w,h);F(lo,x+1,y+1,w-2,h-2);F(hi,x+1,y+1,w-3,h-3);F(c,x+2,y+2,w-4,h-4);
  };
  const round=(c,x,y,w,h,d=1)=>{F(c,x+d,y,w-d*2,h);F(c,x,y+d,w,h-d*2);};
  const shadow=(x=0,y=0,a=w,b=h)=>{
    round('#120e2444',x+2,y+3,a,b,2);round('#100e2080',x,y+1,a+1,b,1);
  };
  const diamond=(x,y,r,c)=>{for(let i=-r;i<=r;i++)F(c,x-r+Math.abs(i),y+i,1+2*(r-Math.abs(i)));};
  const shine=(x,y)=>{F(gold,x-2,y,5);F(gold,x,y-2,1,5);F('#fffef2',x-1,y,3);F('#fffef2',x,y-1,1,3);};
  const handle=(x,y)=>{F('#45252b',x-3,y,6,2);F(rim,x-2,y,4);};
  if(k==='rug'){
    const edge=shade(c,.52),light=shade(c,1.55),thread=c==='#6a2a8a'?'#e3a466':c==='#2a4a6a'?'#6fbbb6':'#d29274';
    F('#100e2044',1,2,w+1,h);
    for(let i=1;i<h;i+=3)for(const a of [-3,w]){F('#60464c',a,i+1,3);F('#deb786',a,i,3);}
    F(edge,0,0,w,h);F(light,1,1,w-2,h-2);F(c,2,2,w-4,h-4);
    F(edge,5,5,w-10,h-10);F(thread,7,7,w-14,h-14);F(c,8,8,w-16,h-16);
    for(let i=0;i<4;i++){
      p.save();p.translate(i&1?w:0,i&2?h:0);p.scale(i&1?-1:1,i&2?-1:1);
      diamond(6,6,4,edge);diamond(6,6,2,thread);
      for(let a=11;a<m-1;a+=6)F(light,a,3,3);
      for(let a=11;a<n-1;a+=6)F(light,3,a,1,3);
      for(let a=0;a<5;a++){F(light,10+a*3,22-a*3,3,3);F(edge,10+a*3,18-a*3,3,2);}
      p.restore();
    }
    for(const dx of [-28,0,28]){
      const r=dx?9:19;
      diamond(m+dx,n,r,edge);diamond(m+dx,n,r-2,light);diamond(m+dx,n,r-4,c);
      if(!dx){diamond(m,n,10,thread);diamond(m,n,9,edge);diamond(m,n,6,light);}
      diamond(m+dx,n,3,edge);diamond(m+dx,n,1,thread);
    }
    for(let i=10;i<h-8;i+=4)F('#100e2018',8,i,w-16);
    return;
  }
  if(k==='wallseg'){
    shadow();F(ink,0,-5,w,h+5);F(shade(c,.65),1,0,w-2,h-2);
    F(shade(c,1.12),1,-4,w-2,h-2);F(shade(c,1.75),1,-4,w-2);F(shade(c,1.5),1,-3,1,h-4);
    F('#211829',1,h-6,w-2);F(shade(c,.85),1,h-3,w-2);
    return;
  }
  // The house builder uses #222 for items in its randomized loot pool.
  const loot=!gone&&c==='#222';
  if(gone&&!['desk','dresser','nightstand'].includes(k)){
    // A faded mark stays on the floor where a solid prop was removed.
    if(k==='panel'){
      bevel(0,0,w,h,'#382737','#796578','#1d2031');F(coral,3,3,3);F('#202531',5,4,2,2);F('#708594',3,4,1,3);return;
    }
    F('#24193140',0,0,w,h);F('#ffedbe22',1,1,w-2,h-2);
    for(const x of [0,w-4])for(const y of [0,h-1])F('#ffe4b67a',x,y,4);
    return;
  }
  if(!['guitar','painting','dtable','tv','tvon'].includes(k))shadow();
  switch(k){
    case'bed':{
      const med=c==='#e8eef4',sil='#9ab8c8',steel='#41657e',sheet=med?'#9bdded':c;
      const frame=med?steel:wood,cap=med?'#e4fbff':rim;
      // High headboard, recessed mattress and pillowcases.
      bevel(0,-6,w,h+6,frame,cap,ink);
      bevel(2,-5,w-4,10,med?'#58bdb7':penthouse?'#50334f':'#915144',med?sil:oak,frame);
      for(let i=5;i<w-4;i+=6)F(med?steel:wood,i,-2,2,5);
      for(const x of [0,w-4]){F(ink,x,-6,4,14);F(med?sil:oak,x+1,-5,2,13);F(cap,x+1,-5,2,2);}
      round('#7f7780',2,3,w-4,h-8,2);round('#c3c7c5',2,2,w-5,h-9,2);F('#efe6d5',4,3,w-9,16);
      const pw=m-6;
      for(const x of med?[8]:[5,m+1]){
        const a=med?w-16:pw;
        round('#7c8291',x,5,a,11,2);round('#d3d8df',x,4,a,10,2);round('#fffefa',x,4,a-1,8,2);
        F('#e3dbd2',x+1,10,3);F('#d4d7dc',x+a-4,6,3);F('#f4efdf',x+2,12,a-5);
      }
      round(shade(sheet,.55),1,16,w-2,h-20,2);
      round(shade(sheet,.76),1,16,w-3,h-22,2);
      round(sheet,3,16,w-7,h-25,2);
      F('#ffffff40',3,19,2,h-31);F('#13213c30',w-8,19,2,h-31);
      for(const x of [9,w-15]){F('#141d3930',x,22,2,6);F('#141d3930',x+1,28,1,3);F('#ffffff25',x-1,22,1,5);}
      round('#15274573',2,17,w-4,6);round(med?'#effffc':'#fff2d7',2,15,w-4,6);
      F(med?sil:'#dfbea7',3,20,w-6);F('#fff',4,15,w-8);F(med?'#38abbe':sheet,3,17,w-6);
      F('#ffffff32',6,h-13,w-14,2);F('#ffffff55',5,h-10,w-12);
      if(med){
        // Side rails, mattress strap, casters and a pulse monitor on the head post.
        F('#3a919f',3,h-16,w-6,2);F('#ecfffa',4,h-17,w-9);
        F('#138397',m-2,27,4,12);F('#138397',m-6,31,12,4);
        for(const x of [0,w-4]){bevel(x,14,4,27,sil,cap,steel);F('#5498ab',x+1,20,2,14);F(cap,x+1,20,1,10);round(ink,x,h-2,4,5);F(sil,x+1,h,2);}
        F(steel,w-6,-10,2,8);bevel(w-13,-19,16,11,ink,cap,steel);
        for(const [i,j,d] of [[2,6,1],[5,5,2],[6,3,3],[7,6,2],[8,5,2],[9,6,1]])F(aqua,w-13+i,-19+j,i===2?3:i===9?4:1,d);
        F('#eefff6',w-10+phase*3,-13);
      }else{
        F('#18244b44',3,h-12,w-6,4);F(shade(sheet,1.25),4,h-12,w-8,2);
        F('#ffffff26',7,h-18,1,6);F('#101d3d30',8,h-17,2,5);
        for(let x=10;x<w-6;x+=8){diamond(x,h-10,2,shade(sheet,.72));diamond(x,h-10,1,'#ffffff75');}
      }
      bevel(1,h-6,w-2,6,frame,cap,med?steel:'#37212b');F(med?sil:oak,3,h-4,w-6);break;
    }
    case'kitchen':{
      // Sink and draining board, range and a checked tea towel.
      bevel(0,-5,w,h+5,wood,rim,'#382632');
      for(let x=2;x<w-6;x+=15){bevel(x,7,16,8,'#a86547','#d99766','#6a3731');handle(x+8,9);}
      bevel(0,-6,w,15,'#e4cfa8','#fff5da','#947568');F('#c49d80',2,-4,w-4,2);
      bevel(18,-3,21,10,'#6096ac','#4d6177','#f4fffe');F('#91cdd4',21,0,15,4);F('#42667a',27,1,2,2);
      F(ink,26,-6,4,7);F('#c0d9dd',27,-6,2,5);F('#fff',27,-6,1,4);
      F(coral,22,-5,2,2);F('#488dbf',32,-5,2,2);
      for(let i=41;i<51;i+=2)F('#ac9480',i,-2,1,7);
      bevel(60,-5,25,20,'#31394d','#fafff6','#818693');
      for(let y=-3;y<6;y+=5)for(const x of [63,74]){round(ink,x,y,8,4);round('#636f7e',x+1,y,6,3);F(ink,x+2,y+1,4);}
      F('#acb4bb',62,6,21,2);for(let i=64;i<82;i+=5)F('#404151',i,6,2,2);
      F(ink,63,9,19,4);F('#545566',65,10,9);F('#b9f4ed',77,10,3);
      F('#523436',45,7,10,8);F('#f6eacd',45,6,9,8);F('#d4514c',47,6,2,8);F('#d4514c',45,11,9);
      F('#997259',91,-2,14,8);F('#ce9155',91,-2,13,7);round('#faf4d7',93,-2,9,6);round(coral,95,-2,4,4);round('#65935c',99,0,3,3);
      round('#794038',5,0,8,6);F('#cd7040',6,2,5,3);round('#175147',3,-4,10,6);round('#54a555',6,-7,6,7);F('#b1d465',4,-4,5,2);break;
    }
    case'fridge3':{
      bevel(0,-6,w,h+6,'#3b5363','#fcffef','#253141');F('#b3ced1',1,-4,w-2,3);
      for(const [y,b] of [[-2,13],[10,h-11]]){
        bevel(0,y,w,b,'#e2efe6','#fffdf2','#849fae');
        F('#bbd8d9',w-4,y+2,2,b-4);F('#fcfff7',2,y+2,1,b-4);
        const t=y<0?y+5:y+3;
        round('#344559',3,t,4,7);F('#98a6b5',4,t+1,2,5);F('#fdfff5',4,t+1,1,4);
      }
      F('#5e8694',w-9,1,6,2);F('#bafbef',w-8,1,4);
      F('#92a3a9',10,15,7,9);F('#fff19f',9,14,7,9);
      F(coral,11,13,3,3);F('#9f7552',10,18,4);F('#9f7552',10,20,3);F('#369ca2',w-6,h-7,3,2);
      F('#7798a8',3,h-2,w-6);break;
    }
    case'dtable':{
      const dark=c==='#222';
      for(const x of [-9,w-2])for(const y of [2,h-14]){
        shadow(x,y,11,11);bevel(x,y,11,11,dark?'#476571':'#934646',dark?'#86b1ad':'#ed9d6b',wood);
        bevel(x===-9?x-1:x+8,y-1,4,13,wood,rim,wood);
      }
      shadow();bevel(0,-2,w,h+2,wood,rim,'#35212d');
      bevel(0,-3,w,h-1,dark?'#3d4058':'#bd784e',dark?'#abb4bb':rim,dark?'#202436':'#8e4d3d');
      for(let i=3;i<h-6;i+=6)F('#28152222',2,i,w-4);
      for(const x of [5,w-14])for(const y of [0,h-18]){
        F('#2615284d',x-1,y+1,12,10);round('#9497a1',x,y,9,9,2);round('#fffcec',x,y,9,8,2);round('#dad7ca',x+2,y+2,5,4);
        F(ivory,x+10,y+1,1,6);
      }
      F(dark?'#256269':'#9e4142',m-6,-2,12,h-1);
      for(const x of [m-5,m+4])F(rim,x,-2,1,h-1);
      round(ink,m-6,n-6,13,10,2);round(ivory,m-6,n-7,12,9,2);
      for(const [x,y,c] of [[-4,-6,'#e28c31'],[0,-5,'#e14443'],[-3,-4,'#79bd46'],[-1,-8,gold]]){round(c,m+x,n+y,5,4);F(ivory,m+x+1,n+y+1);}
      break;
    }
    case'stand':
      bevel(0,-1,w,h+1,wood,oak,'#432635');F(ink,3,3,w-6,3);
      for(let x=4;x<w-9;x+=5)F(['#687880','#acc8c4','#914147'][x%3],x,3,3,2);
      F('#ffeac4',w-10,4,4);break;
    case'tv':case'tvon':{
      const top=h-22;
      shadow(0,0,w,h);F(ink,m-9,h-3,18,3);F('#536078',m-7,h-3,14);F('#344052',m-3,h-5,6,3);
      bevel(0,top,w,18,'#2c3446','#8598a2','#191a27');round(ink,2,top+2,w-9,14);
      // Miniature late-night broadcast and a moving crawl.
      p.save();p.translate(3,top+3);
      round('#416ac7',0,0,w-11,12);F('#2c4092',2,3,w-15,6);
      for(let j=0;j<3;j++){F('#75c9ee',2+j*3,2,2,4-j);F('#75c9ee',2+j*3,7-j,2);}
      const a=w-22;round('#11193c',a-2,6,10,4);F('#ffdaaa',a,2,5,5);F('#3b1d32',a,1,6,2);F('#3b1d32',a+4,3,2,2);
      F('#fff6de',a+1,7,3,2);F(coral,a+2,7,1,2);
      F('#f45263',0,9,6,2);F('#97dfee',6,9,w-17,2);
      for(let i=7+phase;i<w-13;i+=4)F('#3769ae',i,10,2);
      for(let j=1;j<12;j+=3)F('#ffe3ff20',1,j,w-13);
      p.restore();
      for(let y=top+4;y<top+9;y+=2)F(ink,w-6,y,4);
      F(aqua,w-5,top+13,2);break;
    }
    case'console':
      bevel(0,-2,w,h+2,'#a7adb7','#e6e6db','#575a70');F(ink,4,-1,6,3);F('#575a70',5,-1,4,2);
      F('#515363',2,4,9);F(aqua,2,1,1,2);F(coral,11,1,1,2);
      round(ink,8,4,8,5);F('#728299',9,5,6,2);F(ink,10,5,2);F(coral,13,5);break;
    case'stereo':
      bevel(0,-3,w,h+3,'#252b46','#677490','#201d31');
      for(const y of [-1,h-13]){
        round(ink,2,y,10,10,2);round('#a7b4b7',3,y+1,8,8,2);round('#3a485a',4,y+2,6,6);round(ink,5,y+3,4,4);F('#8c9bb0',6,y+4,2);
      }
      F(ink,2,9,10,4);for(let j=0;j<4;j++)F(j===phase?gold:aqua,3+j*2,j===phase?9:10,1,j===phase?3:2);break;
    case'desk':case'dresser':case'nightstand':{
      const count=k==='desk'?3:w>=26?2:1,dw=w/count|0;
      bevel(0,-3,w,h+3,wood,oak,'#352033');
      for(let i=0;i<count;i++){
        bevel(i*dw,h-8,dw,7,'#98563c','#cf8d5a','#5d3030');handle(i*dw+(dw>>1),h-5);
      }
      bevel(0,-4,w,h-2,oak,rim,wood);
      if(k==='desk'){
        F('#633836',5,-1,8,6);F('#f3dfbd',4,-2,8,6);F('#896067',5,-1,4);F('#896067',5,1,6);
        round('#e7efdb',37,-2,6,6);F('#773930',38,-1,4,3);F('#fff8db',42,0,3,2);
        if(loot){
          bevel(14,-10,20,13,'#2f6eb4','#99abb1','#313c57');F('#97f0f4',17,-6,13,6);F('#6499d9',17,-6,13,2);
          F('#d5ebe9',19,-3,6,3);bevel(13,1,22,7,'#28314c','#d1e1df','#677695');
          for(let i=16;i<33;i+=2)F('#778694',i,3,1,2);F('#b6c3c7',22,5,5);shine(33,-8);
        }
      }else if(k==='dresser'){
        // Perfume bottles beside the velvet jewelry box.
        round('#93d9ce',21,-3,5,6);F('#5f425c',22,-5,3,2);F('#f4fbea',22,-2,1,3);F('#b42649',18,-1,3,5);F(rim,18,-2,3);
        if(loot){
          bevel(3,-7,13,12,'#833152',rim,'#6d3341');F('#eb8365',4,-1,11);F(gold,6,0,7,3);
          diamond(9,0,3,'#fee48c');diamond(9,-1,2,'#e4215b');F(ivory,8,-2,2);shine(14,-5);
        }
      }else if(loot){
        F('#633134',6,-5,4,10);F(gold,7,-5,2,10);round(ink,4,-4,8,8,2);round(gold,5,-3,6,6);F(ivory,6,-2,4,4);F(ink,8,-2,1,3);F(ink,7,0,2);shine(11,-3);
      }else if(!gone){
        round(ink,2,-3,10,6);for(let i=4;i<11;i+=2)F(coral,i,-2,1,3);
        round(wood,15,-1,8,5);F(rim,18,-7,2,9);
        round(ink,13,-11,12,8);round('#e19b46',14,-10,10,6);F(gold,15,-11,8,6);F(ivory,16,-10,3,5);F('#fff3b1',14,-5,10);
      }
      break;
    }
    case'painting':
      shadow(0,-13,w,15);bevel(0,-15,w,18,'#44273c','#ffdc6c','#ad6c39');
      F('#7552a2',3,-12,w-6,12);F(coral,3,-9,w-6,5);
      round(gold,13,-10,7,7,2);F('#3995a3',3,-5,w-6,5);
      F('#ffee8a',14,-5,5);F('#ffdca0',15,-3,3);
      F(ink,3,-6,9,6);F(ink,5,-8,5,2);F(ink,6,-10,2,2);F(ink,20,-7,3,7);shine(23,-13);break;
    case'shelfbox':
      F(ink,4,-3,6,3);bevel(0,-1,w,h+1,'#293346','#d2dfe3','#1e2231');F('#c2d2d4',1,1,12,2);
      round(ink,4,0,9,9,2);round('#71889b',5,1,7,7);round('#142644',6,2,5,5);F(aqua,7,3,2);F(ivory,7,4);F(coral,2,4);shine(3,-2);break;
    case'guitar':{
      const a=h>40?22:16,y=h-a;
      round('#130c2455',3,y+2,w,a,3);
      F('#484154',m-1,2,4,y);F(ink,m-2,2,4,y+7);F('#af7047',m-1,3,2,y+6);
      for(let i=5;i<y;i+=4)F('#ffce91',m-1,i,2);
      round(ink,m-3,-1,6,7);F(oak,m-2,0,4,5);for(const i of [0,3])F(ivory,m-3,i,6);
      round(ink,0,y+5,w,a-5,2);round(ink,1,y-1,w-2,9,2);
      round('#ab2744',1,y+6,w-2,a-7,2);round('#df3345',2,y,w-4,9);round(coral,1,y+6,3,a-9);
      // Narrow waist and flared lower bout.
      const waist=y+6;
      for(const x of [0,w-3]){
        p.clearRect(x,waist-2,3,5);F(ink,x,waist+3,3);F(ink,x===0?2:x,waist-2,1,5);
        F(ink,x===0?1:x+1,waist-2,1,2);F(ink,x===0?1:x+1,waist+2);
      }
      F(ivory,m-1,y+2,3,a-6);F(ink,m-2,h-5,5,2);F(gold,m-1,3,1,h-7);F(ink,m-1,y+3,3,2);
      if(loot)shine(w-2,y+1);break;
    }
    case'safe':
      bevel(0,-4,w,h+4,'#434e63','#8296a1','#202637');F('#61778c',2,-2,w-4,2);
      if(q.open){
        bevel(1,0,w-2,h-1,ink,'#30384a','#6e7780');F('#424055',3,12,w-6,2);
        bevel(w-3,0,7,h,'#748294','#9fafb6','#34435a');F(ink,w-2,6,2,6);
      }else{
        bevel(1,0,w-2,h-1,'#526478','#b7c8ca','#2f3c54');
        round(ink,3,4,10,10,2);round('#cedce0',4,5,8,8,2);round('#475574',5,6,6,6);F(gold,7,5,2,3);F('#abb3c1',7,8,2,2);
        for(const y of [3,12])F('#8a9caa',15,y,2,3);
      }break;
    case'panel':
      bevel(0,-2,w,h+2,'#43475e','#d6d1c9','#222635');F(phase%2?'#fff5a7':coral,2,0,6,2);
      for(const x of [2,4,6])for(const y of [3,5])F(ivory,x,y);break;
    case'wardrobe':{
      bevel(0,-7,w,h+7,wood,oak,'#311e2b');
      bevel(0,-7,w,7,oak,rim,wood);
      for(const x of [1,13]){
        bevel(x,-1,12,h-1,oak,penthouse?'#a17086':'#d79559',wood);
        bevel(x+2,3,8,41,wood,ink,penthouse?'#af8998':'#cf8553');
        bevel(x+2,46,8,12,wood,ink,penthouse?'#af8998':'#c17d50');
        F(ink,x<10?x+8:x+1,30,3,9);F(gold,x<10?x+8:x+1,31,2,6);
      }
      // Brass rail and a teal jacket hanging on the left door. Right door mirror.
      F('#7295a8',17,5,4,36);for(const y of [9,13,32])for(let i=0;i<4;i++)F('#bbe4df',17+i,y-i,1,2);
      F(gold,6,5,3);F(gold,7,6,1,3);
      round(ink,1,9,13,16,2);F(ink,3,18,9,10);round('#24857f',2,10,11,14,2);F('#3bbeb0',4,10,6,16);
      F('#f4e7b7',6,10,3,4);F('#236773',7,14,1,12);F('#1f565a',3,13,1,10);F('#1f565a',10,13,1,10);break;
    }
    case'stash':
      bevel(0,-4,w,h+4,wood,'#e2ac68',wood);
      for(let i=-2;i<h-4;i+=5){F(penthouse?'#4e3452':'#b96640',2,i,w-4,4);F(penthouse?'#79566e':'#d8884b',3,i,w-6);}
      F(ink,1,5,w-2,3);F('#edac5b',1,5,w-2);
      for(const x of [5,w-11]){bevel(x,-4,6,h+4,'#384459','#839899','#212a36');for(const y of [-1,9,16])F('#ffdb7d',x+2,y,2,2);}
      round(ink,m-5,1,10,11);round(gold,m-4,2,8,9);F(ivory,m-2,3,4);F(ink,m-2,5,4,2);F(ink,m-1,7,2,2);
      for(const x of [1,w-6])F('#d58d45',x,h-5,5,4);break;
  }
}
