// Interior fixtures. Snap both ends of every pixel run to the room buffer so
// lit surfaces and ink edges meet cleanly at fractional camera scales.
function drawProp(q){
  if(drawProp3(q))return;
  const {x,y,w,h}=q,t=interior.type,m=g.getTransform(),ox=x*m.a+m.e,oy=y*m.d+m.f;
  g.save();g.setTransform(1,0,0,1,0,0);
  const ink='#101726',light='#fff3d6',ice='#c9f9ff',mint='#47e2d2',gold='#ffd15c',red='#ff6367',steel='#66809b',
    shade1='#08132659',shade2='#0c102538',shine='#ffffff52',chestnut='#803f39',wood='#cb8050',
    colors=[red,gold,'#50c887','#58b5ef','#fd8842','#c784ed','#eadcc5'];
  const F=(c,i,j,a,b)=>{
    const u=Math.round(ox+i*m.a),v=Math.round(oy+j*m.d);
    g.fillStyle=c;g.fillRect(u,v,Math.round(ox+(i+a)*m.a)-u,Math.round(oy+(j+b)*m.d)-v);
  };
  const disk=(c,i,j,r)=>{
    for(let k=0;k<r;k++){
      const a=Math.round(Math.sqrt(r*r-(k+.5)*(k+.5)));
      F(c,i-a,j+k,a*2,1);F(c,i-a,j-k-1,a*2,1);
    }
  };
  const shadow=(i,j,a,b)=>{F(shade2,i+3,j+4,a,b);F(shade1,i+1,j+2,a,b);};
  const box=(i,j,a,b,c,rim,front,depth=3)=>{
    F(ink,i,j,a,b);F(front,i+1,j+1,a-2,b-2);F(c,i+1,j+1,a-2,b-2-depth);
    F(rim,i+1,j+1,a-2,1);F(shine,i+1,j+2,1,b-3-depth);F(shade2,i+a-2,j+1,1,b-2);
  };
  const cross=(i,j,c)=>{F(c,i-2,j-5,4,10);F(c,i-5,j-2,10,4);};
  const bottle=(i,j,c)=>{
    F(ink,i,j+3,6,9);F(ink,i+1,j,4,4);F(c,i+2,j+1,2,4);F(c,i+1,j+4,4,7);
    F(light,i+2,j,2,1);F(light,i+1,j+6,4,3);F(shine,i+1,j+4,1,6);F(shade2,i+4,j+4,1,7);
  };
  const screen=(i,j)=>{
    F(shade1,i+1,j+3,16,10);F(ink,i+4,j+7,9,5);F(steel,i+6,j+7,5,4);
    box(i,j,17,10,'#164458','#8cb0c5','#253858',1);F(mint,i+3,j+3,6,1);F(mint,i+3,j+5,9,1);F(gold,i+13,j+3,2,3);
  };
  const paper=(i,j)=>{
    F(shade1,i+1,j+1,10,9);F(light,i,j,10,9);F('#548696',i+2,j+2,6,1);F(steel,i+2,j+4,4,1);F(red,i+6,j+6,2,1);
  };
  const pizza=(i,j)=>{
    disk(chestnut,i,j,7);disk('#ee9241',i,j,6);disk(gold,i,j,5);
    for(const [a,b] of [[-3,-3],[1,-2],[-2,1],[2,1]])F('#b72e44',i+a,j+b,2,2);
  };
  const fish=(i,j)=>{
    F('#257694',i,j+1,10,4);F('#286688',i+10,j,3,6);F('#87dee3',i+1,j,7,5);
    F(ice,i+2,j+4,6,1);F(ink,i+2,j+1,2,2);F('#4284ae',i+6,j+1,2,2);
  };
  const meal=(i,j)=>{
    if(t==='pizza'){pizza(i+6,j+5);return;}
    if(t==='seafood'){fish(i,j+2);F(gold,i+4,j+7,3,2);return;}
    if(t==='cuban'){
      F('#a45435',i,j+1,12,8);F('#8fc844',i,j+6,12,1);F('#ffe495',i+1,j+4,10,2);F('#e99137',i,j+1,12,3);
      for(const a of [2,5,8])F('#91491c',i+a,j+1,1,3);return;
    }
    if(t==='diner'){
      disk('#ffeac1',i+5,j+4,4);disk(gold,i+5,j+4,2);F('#a44532',i+9,j+2,2,6);F(red,i+8,j+4,2,3);return;
    }
    F(chestnut,i,j+3,12,7);F('#ffb037',i+1,j+7,10,2);F('#553039',i,j+5,12,2);F('#6cc758',i,j+4,12,1);
    F(t==='taco'?gold:'#ef9440',i+1,j+1,10,3);F(gold,i+3,j,6,1);F(light,i+3,j+1,2,1);F(light,i+7,j+2,2,1);
    if(t==='taco'){
      F('#46a755',i+1,j+2,10,3);F(red,i+2,j+3,2,2);F(red,i+7,j+2,2,2);
      F(gold,i+2,j+5,8,4);F('#d57b2f',i+6,j+6,1,1);
    }
  };
  const accent=({gas:'#ec542f',grocery:'#18a784',bodega:'#e05c32',clothing:'#c14e99',video:'#4668dc',hardware:'#f18432',
    tackle:'#168b89',marina:'#247da5',hosp:'#13889d',hotel:'#af4160',seafood:'#217f9b',pizza:'#148659',taco:'#ef942d',cuban:'#ce6227'})[t]||'#cc3548';
  switch(q.kind){
    case'counter':{
      shadow(0,0,w,h+1);
      if(t==='bank'){
        box(0,-5,w,h+7,'#395763',gold,'#754438',6);
        F('#e7b562',2,10,w-4,1);F('#b3693d',2,h-1,w-4,1);
        for(let i=4;i<w-10;i+=10)F('#462e32',i,11,2,4);
        for(let i=30;i+80<=w;i+=80){
          F('#a9e9e643',i,-9,80,9);F(ice,i,-9,80,1);
          for(let a of[5,8,66])for(let k=0;k<6;k++)F(shine,i+a-k,-8+k,2,1);
          box(i-2,-12,5,22,gold,light,'#885336',4);
          if(i+160>w)box(i+78,-12,5,22,gold,light,'#885336',4);
          screen(i+12,-7);paper(i+56,-1);
          box(i+30,1,20,8,'#223248','#aac3cf','#5d7087',2);F(ink,i+33,4,14,2);F(mint,i+35,5,9,1);
          for(let j=0;j<3;j++){F('#96d8a0',i+58+j*2,1+j*2,10,4);F(gold,i+62+j*2,1+j*2,2,4);}
        }
        break;
      }
      const dark=t==='hotel'||t==='clothing'||t==='video';
      box(0,-4,w,h+6,dark?'#815260':'#c9bc9f',light,accent,6);
      F(ink,1,10,w-2,1);F(shine,1,11,w-2,1);
      for(let i=7;i<w-5;i+=10)F(shade2,i,12,2,5);
      if(SHOP5[t]==='food'||SHOP5[t]==='rest'){
        box(6,-4,37,13,'#47607b',ice,'#1f2a47',1);meal(10,-3);meal(27,-3);
        bottle(46,-5,red);bottle(52,-5,gold);F(light,w-18,-2,10,10);F(accent,w-18,1,10,3);F(red,w-11,-6,1,5);
      }else if(t==='hosp'){
        box(5,-8,21,17,'#f3f4ed','#fff','#98b3bd',2);cross(15,-1,'#eb344d');screen(w-24,-6);paper(33,-1);paper(76,-2);
      }else if(t==='hotel'){
        screen(9,-7);paper(40,-2);paper(49,0);F(ink,88,5,16,3);disk('#97643c',96,2,6);disk(gold,96,1,5);F(light,93,-2,3,2);F(light,94,-6,4,2);
      }else if(t==='marina'){
        disk(ink,16,1,10);disk('#ff6536',16,1,9);F(light,14,-8,4,18);F(light,7,-1,18,4);disk('#347991',16,1,5);
        paper(33,-2);screen(w-28,-6);paper(82,-2);
      }else if(t==='clothing'||t==='video'){
        for(let k=0;k<3;k++)box(10+k*3,1-k*4,21,8,colors[k+3],light,'#3c3151',2);paper(49,-2);
      }else{
        box(31,-2,42,10,'#253147',steel,'#475567',1);
        for(let i=36;i<70;i+=5)F('#435166',i,0,1,5);
        F(red,67,0,1,5);
        if(t==='tackle'){box(7,-2,19,10,'#8ac9dd',ice,steel,1);fish(10,0);}
        else if(t==='hardware'){box(8,-4,19,13,accent,gold,'#973935');F(ink,13,-7,9,3);F(light,16,1,3,5);}
        else if(t!=='gas')for(let i=0;i<3;i++)bottle(6+7*i,-5,colors[i]);
        if(t==='bodega'||t==='grocery'||t==='gas'){
          box(109,-3,16,11,'#995343',gold,'#66303b',1);
          for(let a=0;a<3;a++){F(colors[a],111+a*4,-2,3,7);F(light,111+a*4,0,3,2);}
        }
      }
      break;
    }
    case'register':
      F(shade1,1,0,w+2,h+1);box(-1,-2,16,11,'#70849a',ice,'#384060',2);box(0,-6,14,7,'#143645',steel,'#384060',1);
      F(mint,3,-4,8,2);F(ink,3,6,8,1);F(gold,10,2,3,3);
      for(let i=1;i<9;i+=3){F(light,i,2,2,1);F(light,i,4,2,1);}break;
    case'coffee':
      box(-1,-6,18,15,'#354258',steel,'#202638',2);F(red,2,-4,8,2);F(gold,12,-4,2,2);F(ink,2,-1,12,7);
      F(light,4,0,6,5);F(light,10,1,2,3);F(chestnut,5,0,4,1);break;
    case'glass':{
      shadow(0,0,w,h+1);box(0,-4,w,h+6,'#214459',ice,'#386978',5);
      F('#5ccfcb',2,h-5,w-4,1);
      const tall=h>20;
      if(tall)F(steel,2,13,w-4,2);
      for(let j=0;j<(tall?2:1);j++)for(let i=6;i<w-14;i+=20){
        if(!tall&&i>=84&&i<108)continue;
        const b=j*18+(tall?0:-2);
        if(t==='pharm'){
          if(i===6){F(light,i,b-1,14,12);cross(i+7,b+5,'#cc3442');}
          else{bottle(i,b-2,'#ed8940');bottle(i+7,b-2,'#8ae8d6');}
        }else if(t==='pawn'){
          F('#482b51',i-1,b,17,11);
          if((i+j*20)%40===6){disk(gold,i+7,b+5,5);disk('#482b51',i+7,b+5,3);F(light,i+5,b+8,4,3);}
          else{F(gold,i+5,b,5,11);disk(light,i+7,b+5,4);disk('#334268',i+7,b+5,3);F(ice,i+7,b+3,1,3);}
        }else{
          box(i,b,15,10,'#485469',steel,'#222d40',2);F(gold,i+3,b+3,9,2);F(light,i+6,b+7,3,2);
        }
      }
      for(let i=24;i<w-5;i+=40){
        F(steel,i,-3,2,h-1);F(ice,i,-3,1,h-2);
        for(let j=0;j<h-3;j++){F('#b5faff3b',i+7-(j>>1),j-2,5,1);F('#d7ffff61',i+14-(j>>1),j-2,1,1);}
      }
      break;
    }
    case'shelf':case'ammo':{
      shadow(0,0,w,h+1);
      if(t==='laundry'){
        box(0,-3,w,h+4,'#b9cddd',ice,'#59749b',3);
        const side=(x/60)%2===0;
        for(let i=0;i<(x/60===3?2:3);i++){
          const u=(side?18:3)+i%2,b=-i*4+5;
          box(u,b,18,7,colors[(i+x/60)%6],light,'#465274',1);F(shine,u+3,b+2,2,3);
        }
        bottle(side?5:28,-4,side?'#ef773b':'#2756bc');break;
      }
      if(h>w){
        box(0,-3,w,h+4,'#784534','#e49552','#522f38');
        for(let i=2;i<w-1;i+=4){F(ink,i,1,3,h-6);F('#aabfc2',i,2,1,h-9);F(t==='tackle'?mint:gold,i,h-28,3,19);F(steel,i,h-18,3,2);}
        for(let j=10;j<h-4;j+=36)F('#bb7546',1,j,w-2,3);break;
      }
      box(0,-4,w,h+5,'#29314a',light,t==='video'?'#2a5499':'#596576',4);
      const bays=w<100?3:4,bw=Math.floor((w-4)/bays),rows=h>24?2:1;
      for(let row=0;row<rows;row++)for(let k=0;k<bays;k++){
        const a=3+k*bw,b=(h>24?6+row*18:h-13),v=(k+Math.floor(x/40)+Math.floor(y/50)+row)%6,c=colors[v];
        F(steel,a-2,b-4,1,14);F(ice,a-1,b+9,bw-1,1);
        F(light,a+4,b+10,7,3);F('#613e45',a+6,b+11,3,1);
        if(t==='video'){
          for(let i=0;i<3;i++){
            const u=a+i*8;F(colors[(v+i)%6],u,b-4,7,13);
            F(ink,u+1,b-2,5,6);F(colors[(v+i+2)%6],u+2,b,3,4);F(light,u+1,b+5,5,2);
          }
        }else if(t==='pharm'||t==='hardware'){
          if(t==='hardware'&&y>120){
            box(a+1,b-2,bw-4,11,k%2?'#db533f':accent,gold,'#773932',4);
            F(ink,a+7,b-5,bw-16,3);F(ink,a+2,b+3,bw-6,1);
            for(const u of [a+5,a+bw-10])F(ice,u,b+2,3,3);
            continue;
          }
          for(let i=0;i<3;i++){
            const u=a+i*9,ph=t==='pharm';
            F(ph?ice:steel,u+2,b-4,4,3);F(ph&&k%2?'#ce6b31':ph?'#b4d7de':c,u,b-2,8,11);
            F(ph?light:ink,u,b,8,6);F(ph?'#cf4554':gold,u+3,b+1,2,4);F(ph?'#cf4554':gold,u+2,b+2,4,2);F(shine,u,b-1,1,8);
          }
        }else if(t==='tackle'){
          if(y>120){F('#86bace',a,b-3,bw-2,12);fish(a+1,b-3);fish(a+10,b+2);}
          else for(let i=0;i<3;i++){disk(steel,a+5+i*9,b+3,5);disk(c,a+5+i*9,b+3,4);disk(ink,a+5+i*9,b+3,2);}
        }else if(q.kind==='ammo'){
          box(a,b-4,bw-2,13,k%2?'#6e724e':'#817052','#ccc39c','#3e4748',3);F(gold,a+6,b,13,3);F(ink,a+10,b+1,6,1);
        }else if(t==='pawn'){
          if(k===1){box(a,b-4,24,13,'#212f4a',steel,'#515b7a');disk(steel,a+6,b+2,4);disk(steel,a+18,b+2,4);F(mint,a+10,b,4,2);}
          else {box(a+3,b-3,19,12,'#557888',ice,'#374158',2);F(ink,a+6,b,12,6);disk(steel,a+12,b+2,5);disk(ink,a+12,b+2,3);F(ice,a+11,b,2,2);}
        }else if((t==='grocery'||t==='bodega')&&y===100){
          F('#aa6538',a,b-4,bw-2,13);
          for(let j=0;j<2;j++)for(let i=0;i<4;i++){
            const u=a+4+i*6+j,z=b+j*6;disk(ink,u,z,4);disk([red,'#80ca4c','#ffad2b','#bc79d5'][(k+(x>100?2:0))%4],u,z,3);
            F('#218354',u,z-4,2,2);F(light,u-2,z-1,1,1);
          }
        }else if(v%2){
          for(let i=0;i<bw-6;i+=7)if(i!==7||v!==3)bottle(a+i,b-3,c);
        }else for(let i=0;i<bw-7;i+=8){
          box(a+i,b-3,9,13,c,light,'#793e46',1);F(light,a+i+2,b+1,5,3);F(ink,a+i+3,b+2,3,1);
        }
      }
      break;
    }
    case'fridge':{
      shadow(0,0,w,h+1);
      if(t==='laundry'){
        box(0,-5,w,h+6,'#c6d9e4','#fff','#526688',3);
        F('#2e547f',1,-2,w-2,6);F(ice,3,-1,9,3);F(ink,16,-1,9,4);F(mint,17,0,6,1);disk(gold,30,1,2);
        disk(ink,18,15,11);disk('#f7ffff',18,15,10);disk('#526c8e',18,15,9);disk('#172947',18,15,8);
        const machine=(x-30)/48,spin=machine%2===0?Math.floor(gtime*6+machine)*PI/4:0;
        disk(colors[machine],18-Math.round(3*Math.cos(spin)),16+Math.round(3*Math.sin(spin)),4);
        disk('#59aff0',18+Math.round(3*Math.cos(spin)),16-Math.round(3*Math.sin(spin)),4);F(ice,13,10,2,5);F(ice,15,9,4,2);
        F('#27558a',14,19,9,2);F(mint,17,20,5,1);F(steel,27,12,3,7);break;
      }
      box(0,-4,w,h+6,'#205779',ice,'#365978',4);
      for(let j=0;j<h-14;j+=15){
        F(ice,2,j+10,w-4,2);F(mint,2,j+9,w-4,1);
        if(t==='tackle'){F('#97e1ec',3,j,w-6,8);F('#237898',4,j+2,6,3);}
        else for(let i=0;i<2;i++){
          const a=3+i*4;F(t==='pharm'?ice:colors[(j/15+i)%6],a,j+1,3,8);F(light,a+1,j-1,1,3);F(light,a,j+4,3,2);
        }
      }
      for(let j=0;j<h-15;j+=30){
        F('#8ef2ff33',1,j,w-2,15);F(ice,1,j-2,w-2,1);F(ink,x>100?1:10,j+7,3,12);F(steel,x>100?1:11,j+8,2,9);
        for(let i=0;i<8;i++)F(shine,3+i,j+12-i,1,5);
      }break;
    }
    case'rack':{
      F(shade2,1,5,w,8);
      for(const i of [0,w-7]){
        box(i,1,7,11,steel,ice,'#4f4a63',3);F(ink,i+2,-6,3,15);F(ice,i+2,-4,1,11);
      }
      F(ink,2,-6,w-4,4);F(ice,3,-5,w-6,1);
      for(let k=0;k<6;k++){
        const a=6+15*k,b=k===3?0:-1,c=colors[(k+Math.floor(y/25)+(x>100?2:0))%7];
        F(ink,a+6,-6,3,8);F(gold,a+7,-6,1,5);F(ink,a+2,b-2,11,3);
        F(ink,a,b,15,6);F(ink,a+2,b,11,11);F(c,a+1,b,13,5);F(c,a+3,b-1,9,11);
        F(shade2,a+3,b+3,1,7);F(shade2,a+10,b+4,2,6);F(ink,a+5,b-1,5,2);F(shine,a+1,b,4,1);
        if(y>125){F(light,a+4,b+3,7,2);F(light,a+4,b+7,7,1);}
        else{F(light,a+8,b+3,2,2);F(shine,a+5,b+2,1,6);}
      }break;
    }
    case'mirror':
      shadow(0,0,w,h);box(0,-2,w,h+3,'#739abe',gold,'#975366',3);
      F(ice,2,0,w-4,h-5);F('#83c4d2',4,0,4,h-6);
      for(let i=2;i<w-2;i++){F('#fff',i,15-i,1,5);F('#fff',i,22-i,1,2);F(shine,i,47-i,1,6);}break;
    case'vault':{
      shadow(0,0,w,h);
      box(0,-4,w,h+5,'#778699','#dfebf4','#3c4155',4);
      for(const i of [1,34])for(const j of [0,16])box(i,j,5,9,'#a6b8c5',ice,'#4b5c7c',2);
      disk(ink,20,11,15);disk('#c1d0d9',20,11,14);disk('#43566c',20,11,12);disk(ink,20,11,10);disk(steel,20,11,9);
      for(let k=0;k<8;k++){const i=Math.round(11*Math.cos(k*PI/4)),j=Math.round(11*Math.sin(k*PI/4));F(light,19+i,10+j,2,2);}
      F(ink,11,9,18,4);F(ink,18,2,4,18);F(gold,12,10,16,2);F(gold,19,3,2,16);disk(ink,20,11,5);disk(gold,20,11,4);F(light,18,8,3,2);break;
    }
    case'plant':{
      disk(shade2,10,12,10);box(2,6,12,11,wood,light,chestnut);disk(ink,8,8,8);disk(gold,8,8,7);disk(chestnut,8,8,6);
      for(const [i,j] of [[0,-6],[-6,-4],[6,-3],[-6,3],[6,3],[1,5],[0,-1]]){
        const a=i+8,b=j+5;disk('#103438',a,b,5);disk(j>0?'#1e8059':'#36a164',a,b-1,4);
        F('#80d364',a-2,b-4,3,2);F('#4fc780',a-3,b-2,2,3);
      }break;
    }
    case'rope':{
      for(let i=0;i<w;i+=35)for(let j=0;j<35;j++){
        const d=Math.round(4*Math.sin(j*PI/35));F(shade2,i+j,d+4,1,2);F('#761c37',i+j,d-2,1,3);F(red,i+j,d-2,1,1);
      }
      for(let i=0;i<=w;i+=35){
        disk(ink,i,4,5);disk('#815438',i,4,4);F(gold,i-1,-2,2,7);disk(ink,i,-3,4);disk(gold,i,-3,3);F(light,i-2,-5,2,2);
      }break;
    }
    case'sofa':{
      const vertical=h>w,W=vertical?h:w,H=vertical?w:h,club=t==='club'||t==='strip',edge=vertical?x<100:t==='house'||t==='apt';
      const c=club?'#ba3268':vertical?t==='seafood'?'#297d97':t==='cuban'?'#cd6740':'#cb3546':t==='hotel'?'#308e93':q.c==='#202020'?'#404960':t==='house'?'#735177':'#ad623d';
      const hi=shade(c,1.4),lo=shade(c,.55),A=(col,i,j,a,b)=>vertical?F(col,edge?j:H-j-b,i,b,a):F(col,i,edge?H-j-b:j,a,b);
      shadow(0,0,w,h);F(ink,0,-2,w,h+3);F(lo,1,-1,w-2,h);
      A(c,1,1,W-2,5);A(hi,2,1,W-4,1);
      for(let i=5;i<W-5;i+=7)A(lo,i,3,2,2);
      const n=3;
      for(let i=0;i<n;i++){
        const a=6+Math.round(i*(W-12)/n),b=6+Math.round((i+1)*(W-12)/n)-a-1;
        A(c,a,7,b,H-10);A(hi,a+1,7,b-2,1);A(shade2,a,H-5,b,2);
        if(vertical)for(let j=3;j<b;j+=5)A(shade2,a+j,8,1,H-13);
      }
      for(const i of [1,W-5]){A(c,i,4,4,H-6);A(hi,i,4,3,2);A(hi,i,5,1,H-8);}
      if(!vertical&&!club){A(ink,8,4,10,9);A(gold,8,3,9,9);A(light,9,4,7,1);A(shade2,9,10,7,2);}
      break;
    }
    case'table':{
      const club=t==='strip';
      if(!club){
        for(const i of [-5,w-1]){
          shadow(i,3,6,14);box(i,3,6,14,accent,'#ffc7a0','#793440',2);F(shade2,i+2,5,1,8);
        }
      }
      shadow(0,0,w,h);
      if(club){disk(ink,9,9,10);disk('#e66ea3',9,7,9);disk('#392647',9,7,8);bottle(5,-2,mint);F(gold,12,6,3,5);break;}
      box(0,-3,w,h+4,SHOP5[t]==='food'?'#e0c5a3':wood,light,chestnut);
      F(accent,1,0,w-2,3);F(accent,1,12,w-2,3);disk('#653044',9,7,8);disk(light,9,6,8);meal(3,1);
      const cup=x===270?1:14;
      F(ink,cup,10,5,6);F(red,cup,10,4,5);F(light,cup,10,4,1);F(light,cup+2,7,1,3);break;
    }
    case'bar':{
      shadow(0,0,w,h);box(0,-3,w,h+4,'#703854','#ff99aa','#52234a',5);
      F('#2e1c3a',1,0,9,h-7);F(mint,w-3,0,1,h-5);F('#ff5895',1,h-5,w-2,2);
      for(let j=0;j<10;j++){
        bottle(3,j*14,colors[j%6]);
        if(j%3===0){disk('#3a173e',14,j*14+6,4);disk(ice,14,j*14+6,3);F(gold,13,j*14+5,3,3);F('#91f878',11,j*14+3,3,2);}
      }break;
    }
    case'stage':{
      const k=Math.floor(gtime*3);
      shadow(0,0,w,h);box(0,-4,w,h+5,'#251633','#ff9ef4','#702459',5);
      F(mint,2,h-5,w-4,1);F('#ff4691',2,h-3,w-4,1);
      const cols=8,rows=6,sw=Math.floor((w-6)/cols),sh=Math.floor((h-9)/rows),a=(w-sw*cols)/2,b=(h-8-sh*rows)/2;
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const c=['#703276','#b93180','#723198','#3f2866','#285687','#27638c'][(Math.abs(i-4)+Math.abs(j-3)+k)%6];
        F(c,a+i*sw,b+j*sh,sw-1,sh-1);F(shine,a+i*sw,b+j*sh,sw-1,1);
      }
      for(let i=3;i<w-3;i+=6){F(i%4?mint:light,i,-3,3,2);F(i%4?light:mint,i,h-5,3,3);}
      if(t==='strip'){
        const i=w/2,j=h/2-2;
        disk(ink,i,j,31);disk('#ff89cc',i,j,30);disk('#8b225a',i,j,29);disk('#bd367a',i,j,26);
        for(let n=0;n<16;n++){
          const a=n*PI/8;
          disk((n+k)%2?light:mint,i+Math.round(28*Math.cos(a)),j+Math.round(28*Math.sin(a)),1);
        }
        disk(ink,i,j,5);disk('#d1def0',i,j,4);disk('#737cab',i,j,3);F('#fff',i-1,j-2,2,3);
      }
      break;
    }
    case'curtain':{
      shadow(0,0,w,h);F(ink,0,-3,w,h+4);
      for(let i=2;i<w-4;i+=8){
        const b=i%16===2?h-5:h-3;
        F('#631739',i,0,8,b);F('#ac2250',i,0,6,b-1);F('#ec4174',i+1,1,2,b-5);F(gold,i,b-4,8,2);
      }
      box(-1,-5,w+2,8,gold,light,'#844a3b');
      for(let i=0;i<w;i+=13){disk(ink,i,0,4);disk(gold,i,0,3);}
      for(let i=0;i<9;i++){F(ink,24-i,55+i*6,4+i*2,6);F(gold,22-i,55+i*6,2,6);F(gold,28+i,55+i*6,2,6);}
      break;
    }
    default:F(q.c,0,0,w,h);
  }
  g.restore();
}
