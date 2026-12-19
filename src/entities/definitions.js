// ---------- game data ----------
const CAR_TYPES={sedan:{L:30,W:15,max:300,acc:240,hp:100,m:1,name:'SEDAN'},sport:{L:29,W:14,max:410,acc:370,hp:80,m:.9,name:'SPORTSTER'},
  van:{L:36,W:17,max:230,acc:170,hp:150,m:1.6,name:'VAN'},taxi:{L:30,W:15,max:310,acc:250,hp:100,m:1,name:'TAXI'},police:{L:31,W:15,max:370,acc:320,hp:170,m:1.3,name:'POLICE CRUISER'}};
const CAR_COLORS=['#b02a2a','#2a5ab0','#2a8a4a','#d8d8d8','#383838','#c07a20','#7a3ab0','#20a0a0','#a09a20','#8a1a3a','#5a4a3a'];
const SKIN=['#f0c8a0','#d8a878','#a87048','#6a4428','#e8b890'],SHIRT=['#c03030','#3050c0','#30a050','#e0e0e0','#e0b030','#8040a0','#30a0a0','#f07030','#606060','#d060a0'],
  PANTS=['#2a2a3a','#3a3a5a','#5a4a3a','#222222','#4a5a6a'],HAIR=['#1a1208','#3a2210','#8a6a30','#202020','#c0c0c0'];
const WEAPONS=[{name:'FISTS',melee:true,rate:.32,dmg:14,range:13,ko:true,kd:.25,spread:0,pellets:1,spd:0,snd:'swing'},
 {name:'BASEBALL BAT',melee:true,rate:.5,dmg:34,range:18,kd:.65,spread:0,pellets:1,spd:0,snd:'swing'},
 {name:'KNIFE',melee:true,rate:.28,dmg:42,range:13,kd:.12,spread:0,pellets:1,spd:0,snd:'swing'},
 {name:'PISTOL',firearm:true,rate:.3,dmg:34,spread:.04,pellets:1,spd:720,snd:'shot'},{name:'S-UZI',firearm:true,rate:.085,dmg:20,spread:.1,pellets:1,spd:760,snd:'smg'},
 {name:'SHOTGUN',firearm:true,rate:.8,dmg:24,spread:.22,pellets:7,spd:650,snd:'shotgun'},{name:'RIFLE',firearm:true,rate:.9,dmg:95,spread:.008,pellets:1,spd:1150,snd:'rifle'}];
const STAR=[0,40,150,320,550,820,1100], MAXCOPS=[0,1,2,3,4,5,6];
const PEDS=85,TRAFFIC=18,PARKED=8;

let cars=[],peds=[],bullets=[],parts=[],pickups=[],explosions=[],skids=[],bloods=[],scorches=[],msgs=[];
let carId=0,state='title',heat=0,stars=0,lastSeen=99,deadT=0,deadMsg='',titleT=0,gtime=0,manageT=0,policeT=0,district=-1,districtT=0,shakeA=0,flashT=0;
const cam={x:WORLD/2,y:WORLD/2},focus={x:WORLD/2,y:WORLD/2};
let S=LH/(11.5*T),camX=0,camY=0,vx0=0,vx1=0,vy0=0,vy1=0;
const player={x:0,y:0,a:0,vx:0,vy:0,hp:100,inCar:null,wp:0,ammo:[Infinity,0,0],money:0,lives:3,active:false,shootT:0,walk:0,hurtT:0,wantEnter:false,
  skin:'#f0c8a0',shirt:'#e2c22a',pants:'#3a2a1a',hair:'#3a2210',gun:true,cop:false,dead:false};

function makeCar(type,x,y,a){const t=CAR_TYPES[type];const col=type==='taxi'?'#e8c020':type==='police'?'#eeeeee':type==='sport'?pick(['#d02020','#e0e0e0','#2050d0','#f0a000','#101010']):pick(CAR_COLORS);
  return{type,x,y,a,vx:0,vy:0,av:0,vf:0,vr:0,L:t.L,W:t.W,max:t.max,acc:t.acc,brake:540,hp:t.hp,maxHp:t.hp,m:t.m,color:col,roof:shade(col,1.15),dark:shade(col,.7),
    driver:null,ai:null,fire:0,wreck:false,skid:false,th:0,st:0,hb:false,smokeT:0,deployed:false,id:carId++,lastSkid:null,byPlayer:false,braking:false,up:{eng:0,brk:0,arm:0,tire:0,nitro:0,bpt:0,ram:0},nos:1,flat:false,keep:false};}
function makePed(x,y,cop){return{x,y,a:R()*TAU,cop:!!cop,hp:cop?60:30,dead:false,deadT:0,state:cop?'chase':'wander',t:rr(1,4),dir:ri(0,3),idle:false,spd:rr(26,40),walk:R()*6,
  skin:pick(SKIN),shirt:cop?'#2a4a9a':pick(SHIRT),pants:cop?'#1a2a4a':pick(PANTS),hair:pick(HAIR),fx:0,fy:0,shootT:rr(.6,1.6),bust:0,gun:!!cop,cash:ri(5,60),brave:R()<.25,kind:cop?'cop':'ped',down:0,ko:false,hostile:false,hostT:0,punchT:0,swingT:0,mugged:false,cool:0};}
function addP(x,y,vx,vy,life,size,col,hi,grow){if(parts.length>520)return;parts.push({x,y,vx,vy,life,max:life,size,col,hi:!!hi,grow:grow||0});}
function addHeat(v){if(state!=='play')return;heat=Math.min(1300,heat+v);lastSeen=0;}
function calcStars(){let s=0;for(let i=1;i<=6;i++)if(heat>=STAR[i])s=i;return s;}
function los(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/12);for(let i=1;i<n;i++){const t=i/n;if(tileW(x0+(x1-x0)*t,y0+(y1-y0)*t)===BLD)return false;}return true;}
