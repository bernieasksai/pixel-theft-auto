// Original shop marks. The same art appears on the roof, at the door and inside the store.
const cityArt = (() => {
  const ink='#101726',white='#fff4d8',gold='#ffd15c',mint='#56edcf',pink='#ff78b1',red='#ff6354',blue='#65cfff';
  // Faces, flooring, base tile, second tile, light, sign wings
  const places={
    clothing:['#3a314d','wood','#bd8961','#ad7757',pink,'NEW','DRIP'],
    grocery:['#246162','tile','#d5d2b9','#c9cbb4',mint,'FRESH','SALE'],
    gas:['#723333','concrete','#878380','#8d877d','#ff9856','OPEN','24/7'],
    pawn:['#653a28','wood','#98643f','#815035',gold,'WE BUY','GOLD'],
    gun:['#3b4650','concrete','#5c6872','#59636c','#f6a94a','SUPPLY','RANGE'],
    bank:['#204555','stone','#c2bdb2','#bdb8ae',gold,'SAVE','LOANS'],
    strip:['#4d183b','neon','#35162e','#3c1c3e',pink,'BAR','VIP'],
    house:['#596a73','wood','#bc8e63','#b7855b','#ffba73'],
    apt:['#365262','wood','#b9865d','#ac7853',mint],
    pent:['#2c284a','stone','#393343','#40384d','#cd97ff'],
    video:['#302960','neon','#28294e','#282749','#62dfff','RENT','VHS'],
    pharm:['#1c5e62','tile','#c8d9cc','#bed1c5',mint,'RX','OPEN'],
    bodega:['#6a3b36','tile','#c7a878','#c3a475','#ffaf42','CAFE','LOTO'],
    burger:['#8f3939','check','#f2dbad','#c9ab84',gold,'FRIES','SHAKES'],
    pizza:['#682d34','tile','#dba379','#e6af82','#ff7b5f','SLICES','PIES'],
    taco:['#146664','tile','#eab66b','#dd9d58',gold,'SALSA','SODA'],
    diner:['#823546','check','#d9d5c1','#515562',red,'PIE','24/7'],
    cuban:['#9c573e','tile','#ce985f','#d09a61','#76e6c5','CAFE','DULCE'],
    seafood:['#244b60','wood','#9c7860','#a88363','#81e5fa','FRESH','CRAB'],
    laundry:['#315877','tile','#aec9d2','#b3ced7',blue,'WASH','DRY'],
    hotel:['#674051','stone','#d4ba9c','#dcbf9d','#ffcc73','LOBBY','SUITES'],
    club:['#301958','neon','#1a203c','#241e47','#7bf3ff','LIVE','VIP'],
    hosp:['#2e6171','tile','#c2d9d4','#bfd4d1','#ff6564','ER','CARE'],
    marina:['#245d70','wood','#be9260','#b38659',blue,'BOATS','RENTAL'],
    tackle:['#234e46','wood','#91694d','#9b7759',mint,'BAIT','LINE'],
    hardware:['#364959','concrete','#888882','#908e89','#ffb349','TOOLS','PARTS']
  };
  const font={
    A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
    E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],
    I:[31,4,4,4,4,4,31],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
    M:[17,27,31,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
    Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
    U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,31,27,17],X:[17,17,10,4,10,17,17],
    Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],
    2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
    6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
    '&':[12,18,20,8,21,18,13],"'":[4,4,8],'-':[0,0,0,31],'/':[1,1,2,4,8,16,16],'+':[0,4,4,31,4,4],'.':[0,0,0,0,0,6,6],
    '$':[4,15,20,14,5,30,4],'!':[4,4,4,4,4,0,4]
  };
  function letters(c,str,x,y,maxW,high,color,weight=0){
    const chars=Array.from(str.toUpperCase()),advance=ch=>ch===' '?4:ch==="'"||ch==='.'?3:6,
      units=chars.reduce((n,ch)=>n+advance(ch),-1),sy=high/7,sx=Math.min(sy,maxW/units);
    c.save();c.translate(x-sx*units/2,y-high/2);c.scale(sx,sy);c.fillStyle=color;
    let pen=0;
    for(const ch of chars){
      const rows=font[ch]||[],left=pen-(advance(ch)===3?2:0);
      for(let j=0;j<rows.length;j++){
        let i=0;while(i<5){if(!(rows[j]&(16>>i))){i++;continue;}
          let a=i++;while(i<5&&(rows[j]&(16>>i)))i++;c.fillRect(left+a,j,i-a+weight,1+weight*.5);
        }
      }
      pen+=advance(ch);
    }c.restore();
  }
  // 16x16 hand-pixelled pictograms. Keep these distinguishable without text.
  const marks=new Map();
  function mark(c,t,x,y,size){
    let sprite=marks.get(t);
    if(!sprite){
      sprite=document.createElement('canvas');sprite.width=sprite.height=16;const a=sprite.getContext('2d');
      const f=(s,x,y,w=1,h=1)=>{a.fillStyle=s;a.fillRect(x,y,w,h);};
      const rim=(s,x,y,w,h)=>{f(s,x+1,y,w-2);f(s,x+1,y+h-1,w-2);f(s,x,y+1,1,h-2);f(s,x+w-1,y+1,1,h-2);};
      const stripe=(s,x,y,n,dx,dy,w=1,h=1)=>{for(let i=0;i<n;i++)f(s,x+i*dx,y+i*dy,w,h);};
      switch(t){
        case'clothing':
          f(pink,4,2,8,12);f(pink,2,3,12,4);f(white,1,5,2,3);f(white,13,5,2,3);f('#bc437d',10,7,2,7);
          f(white,5,2,6,2);f(ink,6,2,4);f(white,5,6,2,6);f(white,7,6,2,2);break;
        case'grocery':case'bodega':
          f(mint,3,6,10,7);f(white,1,5,14,2);f('#279683',3,12,10);stripe(ink,5,8,3,2,0,1,3);
          stripe(gold,4,4,3,1,-1,2,1);stripe(gold,10,2,3,1,1,2,1);break;
        case'gas':
          f(red,2,2,8,11);f(white,1,13,10);f(white,3,3,6,4);f(blue,4,4,4,2);f(gold,10,7,2);f(gold,11,8,1,4);f(gold,12,12,2);f(gold,14,5,1,7);stripe(white,11,2,3,1,1,2);break;
        case'bank':case'court':
          for(let i=0;i<4;i++)f(gold,7-i*2,1+i,2+i*4);f(white,1,5,14);stripe(white,3,7,4,3,0,1,5);f(gold,2,12,12);f(white,1,14,14);break;
        case'pawn':
          f(blue,3,3,10,6);f(blue,1,5,14,2);f(blue,5,9,6,2);f(blue,7,11,2,2);f(white,2,6,12);
          stripe(white,7,12,6,-1,-1);stripe(white,8,12,6,1,-1);stripe(white,5,5,3,1,-1);stripe(white,7,7,4,0,1,2);break;
        case'strip':case'club':
          f(pink,4,3,9,3);f(pink,4,5,2,7);f(blue,11,4,2,7);f(pink,1,10,4,4);f(blue,8,9,4,4);f(white,4,2,9);f(white,1,4,2);f(white,2,3,1,3);break;
        case'house':case'apt':
          f(white,3,7,10,7);f(mint,4,8,8,6);f(ink,7,10,3,4);stripe(gold,1,7,7,1,-1,2);stripe(gold,7,1,7,1,1,2);f(white,10,3,2);break;
        case'pharm':case'hosp':
          f(white,5,1,6,14);f(white,1,5,14,6);f(t==='pharm'?mint:red,6,2,4,12);f(t==='pharm'?mint:red,2,6,12,4);break;
        case'burger':
          f(gold,4,2,8,2);f(gold,2,3,12,4);f('#dc792f',1,6,14);stripe(white,4,4,3,3,0);
          f(mint,1,7,14);f(red,2,8,12,2);f('#86382d',1,9,14,2);f(white,2,11,12);f(gold,2,12,12,2);f(gold,4,14,8);break;
        case'pizza':
          f('#ed802a',2,2,12,3);f(gold,3,4,10,3);f(gold,4,7,8,2);f(gold,5,9,6,2);f(gold,6,11,4,2);f(gold,7,13,2);
          f(red,5,5,2,2);f(red,9,7,2,2);f(red,7,10,2,2);f(white,3,2,10);break;
        case'taco':
          f(mint,5,4,6,2);f(mint,2,6,12,6);f(red,4,5,3,2);f(red,10,6,3,2);f(gold,5,6,5,7);f(gold,3,7,9,6);f(gold,2,9,11,4);f('#d78025',2,12,12);stripe(white,4,10,3,2,-1);break;
        case'cuban':case'diner':
          f(white,2,6,9,5);f(white,3,11,7);f(gold,3,7,7);rim(white,10,6,5,5);f(blue,1,13,13);
          stripe(red,4,2,2,3,0,1,3);stripe(red,5,1,2,3,0);break;
        case'marina':
          f(white,7,1,1,10);for(let i=0;i<6;i++)f(blue,6-i,4+i,1+i);for(let i=0;i<6;i++)f(gold,9,4+i,1+i);
          f(white,1,11,14);f(white,3,12,10);f(mint,4,14,8);break;
        case'seafood':case'tackle':
          f(mint,4,5,8,6);f(mint,2,6,11,4);f(white,6,4,4);f(blue,6,11,4);f(ink,4,7,2,2);f(white,4,7);
          stripe(gold,14,4,3,-1,1,1,2);stripe(gold,14,10,3,-1,-1,1,2);f(gold,14,6,1,5);break;
        case'laundry':
          f(white,2,1,12,14);f(blue,3,2,10,2);f(ink,4,5,8,8);rim(white,4,5,8,8);f(blue,5,9,6,3);f(mint,6,8,2);f(red,11,2,2,2);break;
        case'hotel':
          f(gold,1,11,14,2);f(white,2,8,12,2);f(gold,3,6,10,4);f(gold,5,5,6);f(white,7,3,2,2);f(white,6,2,4);f(white,4,7,2,2);break;
        case'video':
          f(blue,1,3,14,10);f(ink,2,4,12,8);f(white,3,6,10,3);f(red,4,7);f(red,11,7);f(pink,5,10,6);break;
        case'hardware':case'garage':case'chop':
          stripe(white,2,12,9,1,-1,2,2);f(blue,8,3,3,4);f(blue,10,5,4,3);f(white,10,1,2,3);f(white,13,4,2,2);rim(gold,1,11,4,4);break;
        case'gun':case'pstation':
          f(blue,2,3,12,6);f(blue,4,9,8,2);f(blue,6,11,4,2);f(white,7,13,2);f(gold,6,4,4,6);f(gold,4,6,8,2);break;
        default:letters(a,'$',8,8,12,12,mint);
      }
      marks.set(t,sprite);
    }
    c.drawImage(sprite,x-size/2,y-size/2,size,size);
  }
  return {letters, mark, places, ink, white, gold, mint};
})();
