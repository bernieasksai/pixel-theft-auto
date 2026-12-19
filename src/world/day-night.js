// ======================================================================= v6d: day / night cycle
//  One game clock drives everything (phone clock, ticker clock, fishing time-of-day, lighting, crowds).
//  Lighting: a reduced-res lightmap canvas filled with the night tint, lights punched out with cached
//  sprites (destination-out), drawn over the world buffer, then an additive ('lighter') pass for coloured
//  glows (even lower res - they're already soft). Dawn / dusk get a warm multiply grade. HUD is drawn later
//  on the main canvas, so it is untouched.  (p0d: scales chosen so night lighting is cheaper without a visible change.)
const DN_DAY_REAL_MIN=28;            // real minutes for one full 24h game day
const DN_START_MIN=10*60;            // new games start at 10:00
const DN_LM_SCALE=.35;               // p0d: .5 cost ~1.9ms just to upscale; .35 stays sharp enough for punched pools
const DN_GM_SCALE=.32;               // soft glows (lamps, windows, neon bloom). Neon stroke outlines stay full-res on g.
const DN_BRIGHT_DEF=7;               // Phone > SYSTEM "Night brightness" default (1..10)
const DN={min:DN_START_MIN,day:1,phase:'day',cbs:[],force:null,bright:DN_BRIGHT_DEF,dark:0,warm:0,
  flashes:[],wins:[],lamps:null,spr:{},lm:null,lx:null,stats:{ms:0,n:0,frames:0,last:0},on:true};
try{const b=parseInt(localStorage.getItem('pta_nightbright'),10);if(b>=1&&b<=10)DN.bright=b;}catch(e){}
const dnSmooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function dnRate(){return 1440/(DN_DAY_REAL_MIN*60);}          // game minutes per real second
function dnHourF(m){return ((m==null?DN.min:m)%1440)/60;}
function dnPhaseAt(m){const h=dnHourF(m);return h>=5&&h<7?'dawn':h>=7&&h<18.5?'day':h>=18.5&&h<20.5?'dusk':'night';}
function dnDarkAt(m){const h=dnHourF(m);return h<4.6?1:h<7?1-dnSmooth(4.6,7,h):h<18?0:h<21?dnSmooth(18,21,h):1;}
function dnWarmAt(m){const h=dnHourF(m),b=(c,w)=>Math.max(0,1-Math.abs(h-c)/w);return Math.min(1,Math.max(b(6.1,1.35),b(19.3,1.6)));}
function dnIsDawn(m){return dnHourF(m)<12;}
function dnDate(){const m=Math.floor(DN.min)%1440;return{h:Math.floor(m/60),m:m%60,getHours(){return this.h;},getMinutes(){return this.m;}};}
function dnClockStr(m){const t=Math.floor(m==null?DN.min:m)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
// crowd curves by hour (0..24): busy evening, sparse 2-4 AM, rising toward dawn; South Beach keeps nightlife
const DN_PED_CURVE=[.5,.35,.18,.16,.18,.3,.55,.85,1,1,1,1,1,1,1,1,1,1,1,1,.95,.85,.75,.62,.5];
const DN_CAR_CURVE=[.65,.5,.37,.35,.37,.5,.75,.95,1,1,1,1,1,1,1,1,1,1,1,1,1,.95,.9,.8,.65];
const DN_NIGHTLIFE=new Set(['SOUTH BEACH','OCEAN DRIVE','SOUTH BEACH SANDS']);
function dnCurve(C,m){const h=dnHourF(m),i=Math.floor(h),f=h-i;return C[i]+(C[i+1]-C[i])*f;}
function dnNightlife(){try{const d=DISTRICTS[districtAt(focus.x,focus.y)];return !!(d&&DN_NIGHTLIFE.has(d.name));}catch(e){return false;}}
function dnPedMul(m){let v=dnCurve(DN_PED_CURVE,m);const h=dnHourF(m);if((h>=20||h<5)&&dnNightlife())v=Math.max(v,.62);return v;}
function dnCarMul(m){let v=dnCurve(DN_CAR_CURVE,m);const h=dnHourF(m);if((h>=20||h<5)&&dnNightlife())v=Math.max(v,.7);return v;}
// thin out extra plain pedestrians off-screen when the curve drops (one every half second)
function dnGangMul(){return 1+.6*DN.dark;}
function dnRefresh(){DN.dark=dnDarkAt();DN.warm=dnWarmAt();const p=dnPhaseAt();if(p!==DN.phase){const prev=DN.phase;DN.phase=p;for(const cb of DN.cbs.slice()){try{cb(p,prev);}catch(e){}}}}
function dnSetMin(m,keepDay){const old=DN.min;m=((m%1440)+1440)%1440;if(!keepDay&&m<old)DN.day++;DN.min=m;dnRefresh();}
function dnTick(dt){if(state!=='play'||phone.open||fade)return;DN.min+=dt*dnRate();if(DN.min>=1440){DN.min-=1440;DN.day++;}dnRefresh();
  for(const f of DN.flashes)f.t-=dt;if(DN.flashes.length&&DN.flashes[0].t<=0)DN.flashes=DN.flashes.filter(f=>f.t>0);
  if(DN.dark>.05)for(const b of bullets)if(!b._dn){b._dn=1;if(DN.flashes.length<24)DN.flashes.push({x:b.x,y:b.y,t:.08});}}
hookWrap('update','v6d.daynight',(o=>function(dt){o(dt);dnTick(dt);}));
// ---- wait / sleep until a time
function dnWaitUntil(h,why){
  if(stars>0){DN.lastDeny='WANTED';msg('CAN\'T REST WHILE WANTED - LOSE THE COPS FIRST','#ff6a5a',2.6);sfx&&sfx('deny');return false;}
  if(fade||state!=='play')return false;
  const tgt=h*60;phone.open=false;
  startFade(h<12?'WAITING UNTIL MORNING...':'WAITING UNTIL NIGHT...',()=>{let m=DN.min;if(m>=tgt)DN.day++;DN.min=tgt;dnRefresh();
    player.hp=Math.max(player.hp,Math.min(hpMax?hpMax():100,player.hp+40));if(why==='home'){try{saveGame();}catch(e){}}
    msg('DAY '+DN.day+'  '+dnClockStr()+(why==='home'?'  -  GAME SAVED':''),'#ffd23a',2.4);},.7);
  return true;}
// ---- saves carry the clock
hookWrap('saveGame','v6d.saveGame',(o=>function(){o();try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s){s.tod=Math.round(DN.min*10)/10;s.tday=DN.day;localStorage.setItem(SAVE_KEY,JSON.stringify(s));}}catch(e){}}));
hookWrap('loadGame','v6d.loadGame',(o=>function(){const r=o();if(r){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s&&s.tod!=null){DN.min=clamp(+s.tod||0,0,1439.9);DN.day=s.tday|0||1;}}catch(e){}}dnRefresh();return r;}));
hookWrap('startGame','v6d.startGame',(o=>function(fresh){DN.min=DN_START_MIN;DN.day=1;DN.flashes=[];dnRefresh();return o(fresh);}));
// ---- safehouse: wait spots next to the bed
buildRoom3=hookify('buildRoom3',buildRoom3);
hookWrap('buildRoom3','v6d.buildRoom3',(o=>function(q){const r=o(q);if(r&&r.type==='apt'){
  r.spots.push({x:44,y:172,r:20,key:'E',label:'Wait until morning (6:00)',act:()=>dnWaitUntil(6,'home')});
  r.spots.push({x:112,y:172,r:20,key:'E',label:'Wait until night (21:00)',act:()=>dnWaitUntil(21,'home')});}return r;}));
// ---- phone: CLOCK app + Night brightness in SYSTEM
{const si=APPS.findIndex(a=>a.id==='system');APPS.splice(si<0?APPS.length:si,0,{id:'clock',name:'CLOCK',col:'#6a5ad8',g:'\u25d0'});}
function dnSetBright(b){DN.bright=clamp(b|0,1,10);try{localStorage.setItem('pta_nightbright',String(DN.bright));}catch(e){}}
function dnBrightItem(){return{label:'Night brightness',sub:(DN.bright>=9?'Very bright nights':DN.bright>=6?'Bright nights':DN.bright>=4?'Moody':'Dark')+(DN.bright===DN_BRIGHT_DEF?' (default)':''),right:String(DN.bright),
  adj:d=>dnSetBright(DN.bright+d),act:()=>dnSetBright(DN.bright>=10?1:DN.bright+1)};}
const DN_PH_NAME={dawn:'DAWN',day:'DAY',dusk:'DUSK',night:'NIGHT'};
hookWrap('phoneView','v6d.phoneView',(o=>function(){const a=phone.app;
  if(a==='clock'){const v={title:'CLOCK',lines:[],items:[],foot:[]};
    v.lines.push('DAY '+DN.day+'   '+dnClockStr()+'   '+DN_PH_NAME[DN.phase]);
    v.items.push({label:'Wait until morning (6:00)',sub:stars>0?'Not while wanted':'',act:()=>dnWaitUntil(6,'phone')});
    v.items.push({label:'Wait until night (21:00)',sub:stars>0?'Not while wanted':'',act:()=>dnWaitUntil(21,'phone')});
    v.items.push(dnBrightItem());
    v.foot.push('A full day lasts '+DN_DAY_REAL_MIN+' real minutes.');v.foot.push('Sleep at your apartment to wait and save.');return v;}
  const v=o();if(a==='system'){let i=v.items.findIndex(it=>/^Controls/.test(it.label));if(i<0)i=v.items.findIndex(it=>/^Display/.test(it.label));v.items.splice(i<0?v.items.length:i+1,0,dnBrightItem());}return v;}));
// ---- windows: lit at night (wraps the building wall painter; same grid + hash as the daytime windows)
const DN_WIN_COL=['#ffd98a','#ffcf70','#ffe6a8','#fff2d6','#9fc4ff'];
wall=hookify('wall',wall);
hookWrap('wall','v6d.wall',(o=>function(p0,p1,q0,q1,col,bd,len,side){o(p0,p1,q0,q1,col,bd,len,side);if(DN.dark<.08||!DN.on||!bd||!bd.floors)return;
  const dep=Math.abs(q0[0]-p0[0])+Math.abs(q0[1]-p0[1])+Math.abs(q1[0]-p1[0])+Math.abs(q1[1]-p1[1]);if(dep<6)return;
  const h=dnHourF(),late=h>=0&&h<5?(h<2?.65:.35):1,thr=.82-.36*late*dnSmooth(.08,.5,DN.dark);
  const F=bd.floors,C=Math.max(1,Math.floor(len/22));
  const pt=(u,t)=>bilerp(p0,p1,q0,q1,u,t);
  for(let f=0;f<F;f++){const t0=(f+.3)/F,t1=(f+.75)/F;for(let c=0;c<C;c++){const hv=hash2(bd.seed+c*13+side*101,f*7+bd.seed);if(hv<=thr)continue;
    const u0=(c+.22)/C,u1=(c+.78)/C,a=pt(u0,t0),b2=pt(u1,t0),c2=pt(u1,t1),d=pt(u0,t1);
    const k=Math.floor(hash2(bd.seed+c*31,f*17+side)*997)%DN_WIN_COL.length,cl=DN_WIN_COL[k];
    if(hv<=.82){g.fillStyle=cl;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b2[0],b2[1]);g.lineTo(c2[0],c2[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();}
    if(DN.wins.length<500){const cx=(a[0]+b2[0]+c2[0]+d[0])/4,cy=(a[1]+b2[1]+c2[1]+d[1])/4,sz=Math.max(Math.abs(b2[0]-a[0])+Math.abs(b2[1]-a[1]),Math.abs(d[0]-a[0])+Math.abs(d[1]-a[1]));
      DN.wins.push([cx,cy,sz,cl,k===4]);}}}}));
// ---- sprites
function dnRGB(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255];}
function dnGlowSpr(col){const key='g'+col;if(DN.spr[key])return DN.spr[key];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),[r,gg,b]=dnRGB(col);
  const gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,`rgba(${r},${gg},${b},1)`);gr.addColorStop(.25,`rgba(${r},${gg},${b},.8)`);gr.addColorStop(.6,`rgba(${r},${gg},${b},.28)`);gr.addColorStop(1,`rgba(${r},${gg},${b},0)`);
  x.fillStyle=gr;x.fillRect(0,0,64,64);return DN.spr[key]=c;}
// soft round ground pool: bright-ish core, long smooth falloff, no rim (used by streetlamps)
function dnPoolSpr(col){const key='p'+col;if(DN.spr[key])return DN.spr[key];const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),[r,gg,b]=dnRGB(col);
  const gr=x.createRadialGradient(48,48,0,48,48,48);gr.addColorStop(0,`rgba(${r},${gg},${b},1)`);gr.addColorStop(.12,`rgba(${r},${gg},${b},.9)`);gr.addColorStop(.32,`rgba(${r},${gg},${b},.45)`);gr.addColorStop(.6,`rgba(${r},${gg},${b},.14)`);gr.addColorStop(.82,`rgba(${r},${gg},${b},.04)`);gr.addColorStop(1,`rgba(${r},${gg},${b},0)`);
  x.fillStyle=gr;x.fillRect(0,0,96,96);return DN.spr[key]=c;}
// Both lamps share one cached draw per lighting pass. Coordinates are in
// vehicle space, with the two lens centers at (0, -offset) and (0, offset).
const DN_BEAM_PAD=3;
function dnHeadlights(offset,reach){
  const key='head/'+offset+'/'+reach;
  if(DN.spr[key])return DN.spr[key];
  const c=document.createElement('canvas');
  c.width=DN_BEAM_PAD+reach+1;
  c.height=2*Math.ceil(offset+6+reach*.36);
  const x=c.getContext('2d'),image=x.createImageData(c.width,c.height),rgba=image.data;
  // A narrow bright core and softer spill, both reaching zero before the texture edge.
  const falloff=v=>{const m=Math.max(0,1-v*v);return m*m*m;};
  for(let i=0;i<c.width;i++){
    const dx=i+.5-DN_BEAM_PAD,d=Math.max(0,dx),t=d/reach;
    if(dx<=-2||t>=1)continue;
    const light=dnSmooth(-2,0,dx)*(1-t)*(1-t)*(1+1.35*t);
    const axis=offset+.096*d,core=2.7+.155*d,spill=4.3+.257*d;
    for(let j=0;j<c.height;j++){
      const y=j+.5-c.height/2;
      const a=y-axis,b=y+axis;
      const strength=.77*(falloff(a/core)+falloff(b/core))+.23*(falloff(a/spill)+falloff(b/spill));
      const k=4*(j*c.width+i);
      rgba[k]=255;rgba[k+1]=242-7*t;rgba[k+2]=215-28*t;
      rgba[k+3]=255*light*strength;
    }
  }
  x.putImageData(image,0,0);
  return DN.spr[key]=c;
}
function dnDrawHeadlights(ctx,l,k,glow){
  // Identical light footprints in the darkness mask and the warm additive pass.
  const [,x,y,ca,sa,sprite,on]=l,s=S*k;
  ctx.globalAlpha=on*(glow ? .41 : .94);
  ctx.setTransform(ca*s,sa*s,-sa*s,ca*s,x*k,y*k);
  ctx.drawImage(sprite,-DN_BEAM_PAD,-sprite.height/2);
  ctx.setTransform(1,0,0,1,0,0);
}
// ---- streetlights: sidewalk tiles beside a road, every 4th tile along the curb, bucketed in 12x12 tile cells
const DN_NEON_COL=['#ff4fd8','#3ff0ff','#b86bff','#5dffb0','#ff7a3a','#ffe14a'];
const DN_NEON_D=new Set(['SOUTH BEACH','OCEAN DRIVE']);
function dnNeonOf(bd){if(bd._neon!==undefined)return bd._neon;let n=null;if(!bd.garage&&bd.h){const cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2,ds=DISTRICTS[districtAt(cx,cy)],nm=ds&&ds.name;
    const sd=(bd.seed|0)+Math.round(cx*3+cy*7),hv=hash2(sd,913);if((nm&&DN_NEON_D.has(nm)&&hv<.85)||(bd.poi&&/club|bar/.test(bd.poi.type||'')))n=DN_NEON_COL[Math.floor(hash2(sd,377)*997)%DN_NEON_COL.length];}
  return bd._neon=n;}
