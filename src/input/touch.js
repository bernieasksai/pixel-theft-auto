// ======================================================================
//  v3m: touchscreen controls (virtual sticks, buttons, tappable menus)
// ======================================================================
var TOUCHUI, DPRS=1, CVL=0, CVT=0, TOUCHCAP=false;
function touchPrefs(){let o={};try{o=JSON.parse(localStorage.getItem('pta_touch')||'{}')||{};}catch(e){}return{mode:o.mode||'auto',steer:o.steer||'dir',vib:o.vib!==false,zoom:o.zoom|0,steerS:Math.min(10,Math.max(1,(o.steerS|0)||5)),steerD:Math.min(2,Math.max(1,+o.steerD||1.4))};}
const STEER_DEF={s:5,d:1.4,dz:.14},STEER_DBG={};
function joyR(){const R=TS.JR||58*DPRS;if(!player.inCar||!TOUCHUI)return R;return Math.min(R*steerParams().mul,Math.min(W,H)*.3);}
function resize(){
  try{TOUCHCAP=(window.matchMedia&&matchMedia('(pointer: coarse)').matches)||('ontouchstart' in window);}catch(e){TOUCHCAP=false;}
  if(TOUCHUI===undefined){const pr=touchPrefs();TOUCHUI=pr.mode==='on'||(pr.mode==='auto'&&TOUCHCAP);}
  DPRS=TOUCHCAP?Math.min(2,window.devicePixelRatio||1):1;
  const rc=cv.getBoundingClientRect();CVL=rc.left||0;CVT=rc.top||0;
  const cw=Math.max(200,Math.round(rc.width||innerWidth)),ch=Math.max(150,Math.round(rc.height||innerHeight));
  W=cv.width=Math.round(cw*DPRS);H=cv.height=Math.round(ch*DPRS);
  PIX=video.grid(H,HIRES);LW=Math.ceil(W/PIX);LH=Math.ceil(H/PIX);
  buf.width=LW;buf.height=LH;U=Math.max((TOUCHUI?.62:.55)*DPRS,Math.min(W/1280,H/720));
  ctx.imageSmoothingEnabled=false;g.imageSmoothingEnabled=false;
  if(window.__ptaBoot)S=baseS();}
// camera zoom: desktop = 11.5 tiles tall (unchanged). Touch: sized from the CSS viewport so sprites keep a
// comfortable on-screen size; landscape ~10.25 tiles tall at 390 css px, portrait ~8 tiles wide at 390 css px (sqrt-scaled by size). Plus user zoom steps.
function viewInfo(){const wc=W/DPRS,hc=H/DPRS,port=hc>wc*1.05;let tiles,S0;
  if(!TOUCHUI){tiles=11.5;S0=LH/(11.5*T);}
  else if(port){tiles=clamp(8*Math.sqrt(wc/390),6.5,11);S0=LW/(tiles*T);}
  else{tiles=clamp(10.25*Math.sqrt(hc/390),8.5,12.5);S0=LH/(tiles*T);}
  const z=window.__ptaBoot?(TS.pref.zoom|0):0;return{port,tiles,S0:S0*Math.pow(1.1,z),z,tilesW:LW/(S0*Math.pow(1.1,z)*T),tilesH:LH/(S0*Math.pow(1.1,z)*T)};}
function baseS(){return viewInfo().S0;}
const TOUCH_TITLE=[['LEFT THUMB','Move / drive'],['RIGHT THUMB','Aim, push past ring = fire'],['ACTION','Cars, doors, shops, loot'],['ROB / MUG','Appears when you can rob'],['RUN / NOS','Sprint / nitro'],['BRAKE','Handbrake (in a car)'],['GUN','Switch weapon'],['\u260e / BAG','Phone + stolen goods']];
const TS={pref:touchPrefs(),joy:null,aim:null,btns:[],held:{},taps:[],menuDrag:null,portraitT:0,lastTouch:-1e9};
function saveTouchPrefs(){try{localStorage.setItem('pta_touch',JSON.stringify(TS.pref));}catch(e){}}
function setTouchUI(v){v=!!v;if(TOUCHUI===v)return;TOUCHUI=v;if(!v)releaseTouch();resize();}
function releaseTouch(){closeWeapPick();TS.joy=null;if(TS.aim){TS.aim=null;mouse.down=false;mouse.last=-99;}for(const k in TS.held){const b=TS.held[k];if(b&&b.key)keys[b.key]=false;}TS.held={};TS.menuDrag=null;}
function touchSysItems(){const P=TS.pref;return[
  {label:'Touch controls: '+(P.mode==='auto'?'AUTO':P.mode==='on'?'ALWAYS ON':'OFF'),act:()=>{P.mode=P.mode==='auto'?'on':P.mode==='on'?'off':'auto';saveTouchPrefs();setTouchUI(P.mode==='on'||(P.mode==='auto'&&(TOUCHCAP||TOUCHUI&&performance.now()-TS.lastTouch<5000)));}},
  {label:'Touch steering: '+(P.steer==='dir'?'POINT & DRIVE':'GAS / STEER'),act:()=>{P.steer=P.steer==='dir'?'tank':'dir';saveTouchPrefs();}},
  {label:'View zoom in  (+)',right:Math.round(100*Math.pow(1.1,P.zoom|0))+'%',act:()=>{P.zoom=Math.min(5,(P.zoom|0)+1);saveTouchPrefs();}},
  {label:'View zoom out  (-)',right:Math.round(100*Math.pow(1.1,P.zoom|0))+'%',act:()=>{P.zoom=Math.max(-5,(P.zoom|0)-1);saveTouchPrefs();}},
  {label:'Vibration: '+(P.vib?'ON':'OFF'),act:()=>{P.vib=!P.vib;saveTouchPrefs();buzz(30);}},
  {label:'Fullscreen',act:()=>toggleFS()}];}
function buzz(ms){if(!TOUCHUI||!TS.pref.vib)return;try{navigator.vibrate&&navigator.vibrate(ms);}catch(e){}}
function toggleFS(){try{const d=document;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);}
  else{const el=d.documentElement,rq=el.requestFullscreen||el.webkitRequestFullscreen;if(rq){const pr=rq.call(el,{navigationUI:'hide'});const lock=()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{});}catch(e){}};if(pr&&pr.then)pr.then(lock).catch(()=>{});else lock();}}}catch(e){}setTimeout(resize,250);}
const TL=[[/^(Jack|Get in)/,'ENTER'],[/Pick the lock|Picking/,'PICK'],[/^Rob/,'ROB'],[/Mug/,'MUG'],[/Steal/,'STEAL'],[/Kick/,'KICK'],[/Intimidate|Grab their/,'STOP'],[/Smash/,'SMASH'],
  [/Crack/,'CRACK'],[/Search/,'SEARCH'],[/Sleep/,'SLEEP'],[/wardrobe|outfit/i,'WEAR'],[/stash/i,'STASH'],[/Eat/,'EAT'],[/Watch TV/,'TV'],[/Park|Swap/,'PARK'],[/Take out/,'CAR'],
  [/^Exit/,'EXIT'],[/^(Enter|Sneak)/,'ENTER'],[/^Buy/,'BUY'],[/Shop|counter|Talk|pawnbroker/i,'SHOP'],[/ATM/,'ATM'],[/Hire/,'HIRE'],[/Tip/,'TIP'],[/Drive into|bay/,'GARAGE'],[/Bank|teller/i,'BANK']];
function shortLbl(s){if(!s)return'';for(const [re,l] of TL)if(re.test(s))return l;const w=String(s).split(/[\s(:]/)[0].toUpperCase();return w.slice(0,6);}
const FIRE_R=.5,AIM_DEAD=.22;
function tbtn(id,x,y,r,label,o){return Object.assign({id,x,y,r,label},o||{});}
function touchPad(){const D=DPRS,m=12*D,ts=DISP.touch,port=H>W;
  const B=TS.B||clamp(clamp(Math.min(W,H)/D*.165,52,72)*ts,44,Math.min(W,H)/D*.2)*D;
  const JR=TS.JR||Math.min(58*D*ts,Math.min(W,H)*.2);
  const RJ=(!player||!player.inCar||typeof joyR!=='function')?JR:joyR();
  if(port)return{port:true,D,m,B,BA:B*1.18,JR,RJ,RA:JR,move:{x:m+RJ,y:H-m-RJ,r:RJ},aim:{x:W-m-JR,y:H-m-JR,r:JR}};
  return{port:false,D,m,B,BA:B*1.18,JR,RJ,RA:JR,move:{x:Math.max(W*.15,RJ+14*D),y:H-RJ-26*D,r:RJ},aim:{x:W-(B||60*D)*3.55,y:H-JR-26*D,r:JR}};}
function slotBusy(out,x,y,r,P){const pad=4*(P&&P.D||DPRS);
  const hit=(x2,y2,r2)=>Math.hypot(x-x2,y-y2)<r+r2+pad;
  if(P){if(hit(P.move.x,P.move.y,P.move.r)||hit(P.aim.x,P.aim.y,P.aim.r))return true;}
  for(const b of out){if(b.rect){const R=b.rect,cx=clamp(x,R[0],R[0]+R[2]),cy=clamp(y,R[1],R[1]+R[3]);if(Math.hypot(x-cx,y-cy)<r+pad)return true;}
    else if(hit(b.x,b.y,b.r))return true;}
  return false;}
function pickTouchSlot(out,r,prefer){const P=touchPad(),D=P.D,gap=8*D,slots=[];
  if(!P.port&&prefer&&prefer.length)slots.push(...prefer);
  if(P.port){const midL=P.move.x+P.move.r+gap+r,midR=P.aim.x-P.aim.r-gap-r,y0=P.move.y,pitch=2*r+gap;
    for(let row=0;row<6;row++){const y=y0-row*pitch;if(y-r<H*.40)break;
      if(midR-midL>=-1){const span=Math.max(0,midR-midL),n=Math.max(1,Math.floor((span+gap)/pitch)||1);
        const tw=n*2*r+(n-1)*gap;let x=(midL+midR)/2-tw/2+r;for(let i=0;i<n;i++){slots.push([x,y]);x+=pitch;}}
      else slots.push([(P.move.x+P.move.r+P.aim.x-P.aim.r)/2,y]);}}
  else{const ax=W-P.m-P.BA/2,ay=H-P.m-P.BA/2,BA=P.BA;
    slots.push([ax-BA*1.0,ay-BA*.9],[ax-BA*1.18,ay+BA*.06],[ax-BA*2.2,ay+BA*.06],[ax-BA*1.05,ay-BA*1.05],[ax,ay-BA*1.2],[ax-BA*2.1,ay-BA*1.1],[ax,ay-BA*2.3],[ax-BA*1.2,ay-BA*2.1],[ax-BA*2.0,ay-BA*1.0],[ax-BA*3.2,ay+BA*.06],[ax-BA*2.2,ay-BA*2.0]);}
  for(const sl of slots)if(!slotBusy(out,sl[0],sl[1],r,P))return sl;
  return slots.length?slots[slots.length-1]:[W/2,H-P.m-r];}

function packTouchMid(out){if(state!=='play'||menu||phone.open||fade)return out;const P=touchPad();if(!P||!P.port||!out)return out;
  const mid=b=>!b.rect&&b.id!=='run'&&b.id!=='fs'&&b.id!=='phone'&&b.id!=='bag'&&b.id!=='pause'&&b.y>H*.4;
  const items=out.filter(mid);if(!items.length)return out;
  const D=P.D,gap=8*D,midL=P.move.x+P.move.r+gap,midR=P.aim.x-P.aim.r-gap,y0=P.move.y;
  items.sort((a,b)=>b.y-a.y||a.x-b.x);
  const rows=[];for(const b of items){const row=rows.find(r=>Math.abs(r[0].y-b.y)<Math.max(b.r,r[0].r));if(row)row.push(b);else rows.push([b]);}
  let y=y0;rows.forEach((row,ri)=>{const r=Math.max(...row.map(b=>b.r));if(ri)y-=r+gap+Math.max(...rows[ri-1].map(b=>b.r));
    const tw=row.reduce((s,b)=>s+2*b.r,0)+(row.length-1)*gap;let x=(midL+midR)/2-tw/2;
    for(const b of row){b.x=x+b.r;b.y=y;x+=2*b.r+gap;}});
  return out;}
function hasTouchGun(){const p=player;if(!p||!p.ammo)return false;for(let i=1;i<(WEAPONS||[]).length;i++)if(own8(i))return true;return false;}
function ownedWeapList(){const p=player,L=[];for(let i=0;i<WEAPONS.length;i++){const w=WEAPONS[i],a=p.ammo[i];if(!own8(i))continue;
  let ammo='';if(w.saw)ammo='FUEL '+Math.floor(a||0);else if(w.melee||a===Infinity)ammo=i===0?'∞':'MELEE';else ammo=String(Math.floor(a||0));
  L.push({i,name:w.name,ammo,empty:!(a>0),on:p.wp===i});}return L;}
function weapPickRects(){const D=DPRS,items=ownedWeapList(),n=items.length;if(!n){WP=null;return[];}
  const sc=clamp(DISP.touch||1,.75,1.5),rh=Math.max(58*D,62*D*sc),rw=Math.min(W-16*D,Math.max(300*D,360*D*sc)),fs=Math.round(Math.max(16*D,19*D*sc));
  const headH=46*D,pad=10*D,ph=Math.min(n*rh+headH+pad*2,H*.82),px=W/2-rw/2,py=Math.max(10*D,H/2-ph/2),lt=py+headH,lb=py+ph-pad;
  const maxS=Math.max(0,n*rh-(lb-lt)),pk=TS.pick;let sy=0;if(pk){sy=clamp(pk.scroll||0,0,maxS);pk.scroll=sy;}
  WP={x:px-8*D,y:py,w:rw+16*D,h:ph,lt,lb,maxS,rh};
  const out=[];for(let i=0;i<n;i++){const y=lt+i*rh-sy;if(y+rh<lt||y>lb)continue;
    out.push({i:items[i].i,name:items[i].name,ammo:items[i].ammo,empty:items[i].empty,on:items[i].on,x:px,y,w:rw,h:rh-6*D,fs});}
  return out;}
let WP=null;
function inWeapPanel(x,y){return !!(WP&&x>=WP.x&&x<=WP.x+WP.w&&y>=WP.y&&y<=WP.y+WP.h);}
function hitWeapPick(x,y){if(!TS.pick)return null;const rs=TS.pick.rects=weapPickRects();if(!WP||y<WP.lt||y>WP.lb)return null;
  for(const r of rs)if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)return r;return null;}
function openWeapPick(){if(typeof isSimPaused==='function'&&isSimPaused())return;if(state!=='play'||menu||phone.open||fade)return;
  TS.pick={t0:performance.now(),scroll:0,rects:[],hover:null,drag:null};TS.pick.rects=weapPickRects();try{buzz(18);}catch(e){}}
function closeWeapPick(){TS.pick=null;TS.gunHold=null;}
function selectWeapPick(it){if(it){player.wp=it.i;try{sfx('phone');}catch(e){}}closeWeapPick();}
function drawWeapPick(){if(!TS.pick)return;const D=DPRS,rects=TS.pick.rects=weapPickRects();if(!WP)return;
  ctx.save();ctx.fillStyle='rgba(0,0,0,.66)';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(8,8,12,.96)';uiRRect(ctx,WP.x,WP.y,WP.w,WP.h,14*D);ctx.fill();ctx.strokeStyle='#ffd23a';ctx.lineWidth=2.5*D;ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(16*D)+'px '+FONT;outline('WEAPONS',WP.x+WP.w/2,WP.y+17*D,'#ffd23a',3*D);
  ctx.font='bold '+Math.round(10.5*D)+'px '+FONT;outline('TAP A WEAPON  \u00b7  TAP OUTSIDE TO CLOSE',WP.x+WP.w/2,WP.y+35*D,'#9ab',2.5*D);
  ctx.save();ctx.beginPath();ctx.rect(WP.x,WP.lt-2*D,WP.w,WP.lb-WP.lt+4*D);ctx.clip();
  for(const r of rects){const hov=TS.pick.hover===r.i;ctx.fillStyle=hov?'rgba(255,210,58,.4)':r.on?'rgba(255,210,58,.28)':r.empty?'rgba(40,40,48,.8)':'rgba(255,255,255,.1)';
    uiRRect(ctx,r.x,r.y,r.w,r.h,10*D);ctx.fill();if(r.on||hov){ctx.strokeStyle='#ffd23a';ctx.lineWidth=2*D;ctx.stroke();}
    ctx.font='bold '+r.fs+'px '+FONT;ctx.textAlign='left';outline(r.name,r.x+14*D,r.y+r.h/2,r.empty?'#aaa':'#fff',3*D);
    ctx.textAlign='right';ctx.font='bold '+Math.round(r.fs*.85)+'px '+FONT;outline(r.ammo,r.x+r.w-14*D,r.y+r.h/2,r.empty?'#f88':'#cfe',3*D);}
  ctx.restore();
  if(WP.maxS>0){const th=Math.max(24*D,(WP.lb-WP.lt)*(WP.lb-WP.lt)/(WP.lb-WP.lt+WP.maxS)),ty=WP.lt+(WP.lb-WP.lt-th)*(TS.pick.scroll/WP.maxS);ctx.fillStyle='rgba(255,210,58,.6)';uiRRect(ctx,WP.x+WP.w-6*D,ty,3*D,th,2*D);ctx.fill();}
  ctx.restore();}
function layoutTouch(){const D=DPRS,m=12*D,ts=DISP.touch,B=clamp(clamp(Math.min(W,H)/D*.165,52,72)*ts,44,Math.min(W,H)/D*.2)*D,BA=B*1.18,out=[];TS.B=B;TS.JR=Math.min(58*D*ts,Math.min(W,H)*.2);{const P=touchPad();TS.stickL=P.move;TS.stickR=P.aim;}
  const sm=40*D,topRow=(list)=>{const half=Math.ceil(list.length/2),L=list.slice(0,half),Rr=list.slice(half),gap=8*D,mh=95*U;
    const HL=hudLayout();
    if(H>W||HL.rowBelow){const sz=Math.max(30*D,Math.min(HL.rowS,(Math.max(HL.bw,W*.58)-gap*(list.length-1))/list.length));let x=HL.bx+sz/2;for(const q of list){out.push(tbtn(q[0],x,HL.rowY+sz/2,sz/2,q[1],q[2]));x+=sz+gap;}return;}
    const zones=HL.zA?[[HL.zA[0],HL.zA[1],L],[HL.zB[0],HL.zB[1],Rr]]:[[236*U,W/2-mh,L],[W/2+mh,W-6*34*U-10*D,Rr]];let sz=HL.rowS;for(const [a,b,l] of zones)if(l.length)sz=Math.min(sz,(b-a-gap*(l.length+1))/l.length);sz=Math.max(30*D,sz);
    for(const [a,b,l] of zones){const tw=l.length*sz+(l.length-1)*gap;let x=(a+b)/2-tw/2+sz/2;for(const q of l){out.push(tbtn(q[0],x,10*D+sz/2,sz/2,q[1],q[2]));x+=sz+gap;}}};
  if(state==='title'){TS.btns=titleScreen.buttons();return TS.btns;}
  if((phone.open&&!menu)||(menu&&menu.preview)){TS.btns=out;return out;}
  if(menu||phone.open){const ok=phone.open?'Enter':'Enter',bk=phone.open?'Backspace':'Escape';
    out.push(tbtn('back',m+B*.62,H-m-B*.62,B*.62,phone.open&&phone.app==='home'?'CLOSE':'BACK',{key:bk,col:'#f88'}));
    out.push(tbtn('ok',W-m-B*.62,H-m-B*.62,B*.62,menu?'OK':'OPEN',{key:ok,col:'#8f8'}));
    out.push(tbtn('up',W-m-B*.62,H-m-B*1.24-B*1.6,B*.45,'\u25b2',{key:'ArrowUp',rep:true}));out.push(tbtn('dn',W-m-B*.62,H-m-B*1.24-B*.58,B*.45,'\u25bc',{key:'ArrowDown',rep:true}));
    if(phone.open&&phone.app==='home'){out.push(tbtn('lf',m+B*.45,H-m-B*1.24-B*.55,B*.45,'\u25c0',{key:'ArrowLeft'}));out.push(tbtn('rt',m+B*1.45,H-m-B*1.24-B*.55,B*.45,'\u25b6',{key:'ArrowRight'}));}
    TS.btns=out;return out;}
  if(state==='pause'){out.push(tbtn('resume',W/2,H*.68,B*.75,'PLAY',{key:'KeyP',col:'#8f8'}));topRow([['fs','\u26f6',{act:toggleFS}]]);TS.btns=out;return out;}
  const p=player,c=p.inCar,P=touchPad(),ax=W-m-BA/2,ay=H-m-BA/2,pe=prompts.E,pr=prompts.R;
  const hasN=c&&c.up&&c.up.nitro;
  if(P.port){if(!c||hasN)out.push(tbtn('run',P.aim.x,P.aim.y-P.aim.r-8*D-B/2,B/2,c?'NOS':'RUN',{key:'ShiftLeft',hold:true,col:'#6cf'}));
    const put=(id,rr,lab,o)=>{const sl=pickTouchSlot(out,rr);out.push(tbtn(id,sl[0],sl[1],rr,lab,o));};
    put('act',BA/2,pe?shortLbl(pe.label):c&&!interior?'EXIT':'USE',{key:'KeyE',col:'#ffd23a',dim:!pe&&!(c&&!interior),sub:'E'});
    if(hasTouchGun())put('gun',B*.46,'GUN',{key:'KeyQ',col:'#ddd',sub:WEAPONS[p.wp].name.slice(0,7)});
    if(c&&!interior){put('hb',B/2,'BRAKE',{key:'Space',hold:true,col:'#f96'});if(pr)put('rob',B/2,shortLbl(pr.label),{key:'KeyR',col:'#f66',sub:'R'});}
    else if(pr)put('rob',B/2,shortLbl(pr.label),{key:'KeyR',col:'#f66',sub:'R'});}
  else{out.push(tbtn('act',ax,ay,BA/2,pe?shortLbl(pe.label):c&&!interior?'EXIT':'USE',{key:'KeyE',col:'#ffd23a',dim:!pe&&!(c&&!interior),sub:'E'}));
    if(!c||hasN)out.push(tbtn('run',ax,ay-BA*1.1,B/2,c?'NOS':'RUN',{key:'ShiftLeft',hold:true,col:'#6cf'}));
    if(hasTouchGun())out.push(tbtn('gun',ax-BA*1.0,ay-BA*.9,B*.43,'GUN',{key:'KeyQ',col:'#ddd',sub:WEAPONS[p.wp].name.slice(0,7)}));
    if(c&&!interior){out.push(tbtn('hb',ax-BA*1.18,ay+BA*.06,B/2,'BRAKE',{key:'Space',hold:true,col:'#f96'}));
      if(pr)out.push(tbtn('rob',ax-BA*2.2,ay+BA*.06,B/2,shortLbl(pr.label),{key:'KeyR',col:'#f66',sub:'R'}));}
    else if(pr)out.push(tbtn('rob',ax-BA*1.18,ay+BA*.06,B/2,shortLbl(pr.label),{key:'KeyR',col:'#f66',sub:'R'}));}
  topRow([['phone','\u260e',{key:'KeyC'}],['bag','BAG',{key:'KeyI'}],['pause','II',{key:'KeyP'}],['fs','\u26f6',{act:toggleFS}]]);
  TS.btns=out;return out;}
function hitBtn(x,y){let best=null,bd=1e9;for(const b of TS.btns){if(b.rect){const r=b.rect;if(x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3])return b;}else{const d=Math.hypot(x-b.x,y-b.y);if(d<=b.r*1.12+4*DPRS&&d/b.r<bd){bd=d/b.r;best=b;}}}return best;}
function pressBtn(b,t){if(b.act){b.act();return;}if(b.id==='gun'){TS.gunHold={id:t,t0:performance.now()};TS.held[t]=Object.assign({},b,{gun:true});return;}if(b.hold){keys[b.key]=true;TS.held[t]=b;return;}
  const k=b.key;if(menu||phone.open)sfx('phone');onPress(k);if(b.rep)TS.held[t]=Object.assign({},b,{repT:performance.now()+380});}
function tpos(t){return[(t.clientX-CVL)*DPRS,(t.clientY-CVT)*DPRS];}
function onTouchStart(e){e.preventDefault();TS.lastTouch=performance.now();
  // Off suppresses on-screen controls. Keep taps on title and existing menus usable.
  if(TS.pref.mode==='off'){
    // A player without a keyboard can still reach the setting deliberately.
    if(e.touches?.length===3&&!MPS.ui){
      TS.pref.mode='auto';saveTouchPrefs();setTouchUI(true);return;
    }
    if(state==='play'&&!menu&&!phone.open)msg('TOUCH OFF - TAP WITH THREE FINGERS TO ENABLE','#8cf',2);
    for(const t of e.changedTouches){
      const [x,y]=tpos(t);
      if(state==='title')titleScreen.click(x,y);
      else if(menu||phone.open)TS.menuDrag={id:t.identifier,x0:x,y0:y,ly:y,moved:false,t0:performance.now()};
    }
    return;
  }
  if(!TOUCHUI)setTouchUI(true);
  initAudio();if(AC&&AC.state==='suspended')AC.resume();layoutTouch();
  for(const t of e.changedTouches){const [x,y]=tpos(t),id=t.identifier;const b=hitBtn(x,y);
    if(state==='title'){titleScreen.click(x,y,TS.btns);continue;}
    if(fade)continue;
    if(TS.pick){const it=hitWeapPick(x,y);if(!it&&b&&b.id==='gun'){closeWeapPick();continue;}if(it||inWeapPanel(x,y)){TS.pick.drag={id,x0:x,y0:y,sy:TS.pick.scroll||0,moved:false,it};if(it)TS.pick.hover=it.i;}else closeWeapPick();continue;}
    if(b){b._down=true;pressBtn(b,id);if(TS.gunHold&&TS.gunHold.id===id){TS.gunHold.x0=x;TS.gunHold.y0=y;}continue;}
    if(state==='pause'){onPress('KeyP');continue;}
    if(menu||phone.open){TS.menuDrag={id,x0:x,y0:y,ly:y,moved:false,t0:performance.now()};continue;}
    if(typeof isSimPaused==='function'&&isSimPaused())continue;
    if(H>W){if(y<H*.28)continue;if(x<W*.5&&!TS.joy)TS.joy={id,ox:x,oy:y,x,y,vx:0,vy:0,l:0};else if(x>=W*.5&&!TS.aim)TS.aim={id,ox:x,oy:y,x,y,vx:0,vy:0,l:0};continue;}
    if(x<W*.42&&!TS.joy)TS.joy={id,ox:x,oy:y,x,y,vx:0,vy:0,l:0};
    else if(x>=W*.42&&!TS.aim)TS.aim={id,ox:x,oy:y,x,y,vx:0,vy:0,l:0};}}

function stickMove(s,x,y,R){s.x=x;s.y=y;let dx=x-s.ox,dy=y-s.oy,d=Math.hypot(dx,dy);if(d>R){s.ox=x-dx/d*R;s.oy=y-dy/d*R;dx=x-s.ox;dy=y-s.oy;d=R;}s.vx=dx/R;s.vy=dy/R;s.l=d/R;}
function onTouchMove(e){e.preventDefault();if(!TOUCHUI)return;const R=TS.JR||58*DPRS,RJ=joyR();
  for(const t of e.changedTouches){const [x,y]=tpos(t),id=t.identifier;
    if(TS.pick){const pk=TS.pick;
      if(pk.drag&&pk.drag.id===id){const d=pk.drag;if(Math.abs(y-d.y0)>10*DPRS||Math.abs(x-d.x0)>10*DPRS)d.moved=true;
        if(d.moved){pk.hover=null;if(WP&&WP.maxS>0)pk.scroll=d.sy-(y-d.y0);}else{const it=hitWeapPick(x,y);pk.hover=it?it.i:null;}}
      else if(TS.gunHold&&TS.gunHold.id===id){const it=hitWeapPick(x,y);pk.hover=it?it.i:null;}
      continue;}
    if(TS.joy&&TS.joy.id===id)stickMove(TS.joy,x,y,RJ);
    else if(TS.aim&&TS.aim.id===id)stickMove(TS.aim,x,y,R);
    else if(TS.menuDrag&&TS.menuDrag.id===id){const d=TS.menuDrag,step=(menu?30:26)*U;if(Math.abs(y-d.y0)>10*DPRS||Math.abs(x-d.x0)>10*DPRS)d.moved=true;
      while(y-d.ly>step){d.ly+=step;onPress('ArrowUp');}while(d.ly-y>step){d.ly-=step;onPress('ArrowDown');}}}}
function onTouchEnd(e){e.preventDefault();if(!TOUCHUI&&!TS.menuDrag)return;
  for(const t of e.changedTouches){const [x,y]=tpos(t),id=t.identifier;
    if(TS.joy&&TS.joy.id===id)TS.joy=null;
    if(TS.aim&&TS.aim.id===id){TS.aim=null;mouse.down=false;mouse.last=-99;}
    if(TS.pick&&TS.pick.drag&&TS.pick.drag.id===id){const d=TS.pick.drag;TS.pick.drag=null;
      if(!d.moved&&e.type==='touchend'){const it=hitWeapPick(x,y);if(it&&d.it&&it.i===d.it.i){selectWeapPick(it);}else TS.pick.hover=null;}else TS.pick.hover=null;}
    if(TS.gunHold&&TS.gunHold.id===id){const g=TS.gunHold;
      if(TS.pick){const far=g.x0!=null&&Math.hypot(x-g.x0,y-g.y0)>16*DPRS,it=far&&e.type==='touchend'?hitWeapPick(x,y):null;
        if(it)selectWeapPick(it);else{TS.pick.hover=null;TS.gunHold=null;}}
      else{if(e.type==='touchend'&&!(typeof isSimPaused==='function'&&isSimPaused())&&state==='play'&&!menu&&!phone.open)cycleWeapon();TS.gunHold=null;}}
    const h=TS.held[id];if(h){if(h.hold)keys[h.key]=false;delete TS.held[id];}
    for(const b of TS.btns)b._down=false;
    if(TS.menuDrag&&TS.menuDrag.id===id){const d=TS.menuDrag;TS.menuDrag=null;if(!d.moved&&e.type==='touchend'&&(menu||phone.open)&&!(typeof isSimPaused==='function'&&isSimPaused())){for(const r of uiRects)if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h){r.fn();sfx('phone');break;}}}}}
document.addEventListener('touchstart',onTouchStart,{passive:false});document.addEventListener('touchmove',onTouchMove,{passive:false});
document.addEventListener('touchend',onTouchEnd,{passive:false});document.addEventListener('touchcancel',onTouchEnd,{passive:false});
for(const ev of['gesturestart','gesturechange','dblclick'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
addEventListener('keydown',()=>{if(TOUCHUI&&TS.pref.mode==='auto')setTouchUI(false);});
addEventListener('mousemove',e=>{if(TOUCHUI&&TS.pref.mode==='auto'&&performance.now()-TS.lastTouch>1500&&(Math.abs(e.movementX||0)+Math.abs(e.movementY||0))>2)setTouchUI(false);});
addEventListener('orientationchange',()=>{setTimeout(resize,120);setTimeout(resize,500);});
if(window.visualViewport)visualViewport.addEventListener('resize',()=>resize());
// --- feed the sticks into the game ---
function playerScreen(){const p=player;if(interior){const r=interior;if(!r._sc)return[W/2,H/2];return[(p.x*r._sc+r._ox)*PIX,(p.y*r._sc+r._oy)*PIX];}const t=p.inCar||p;return w2s(t.x,t.y);}
// Sticks are local devices. A remote can be the primary world driver on a
// screen-only host, so even touchPre must respect the active input owner.
function localStick(){return TOUCHUI&&!MP.act&&!MP.blockInput?TS.joy:null;}
function touchPre(){
  if(!TOUCHUI||MP.act||MP.blockInput)return;
  const L=state!=='play'||menu||phone.open||INV8.open||fade;
  if(L){
    closeWeapPick();
    TS.joy=null;
    if(TS.aim){TS.aim=null;mouse.down=false;mouse.last=-99;}
  }else if(TS.gunHold&&!TS.pick&&performance.now()-TS.gunHold.t0>=350)openWeapPick();
  if(TS.pick){TS.joy=null;if(TS.aim){TS.aim=null;mouse.down=false;}}
  if(!player.inCar||interior){for(const k in TS.held){const b=TS.held[k];if(b.key==='Space'){keys.Space=false;delete TS.held[k];}}}
  const now=performance.now();for(const k in TS.held){const b=TS.held[k];if(b.rep&&now>b.repT){b.repT=now+110;onPress(b.key);}}
  const a=TS.aim;if(a&&state==='play'&&!L){if(a.l>AIM_DEAD){const [sx,sy]=playerScreen(),d=170*DPRS;mouse.x=sx+a.vx/a.l*d;mouse.y=sy+a.vy/a.l*d;mouse.last=gtime;mouse.down=a.l>FIRE_R;}else mouse.down=false;}
  else if(a)mouse.down=false;
  if(L&&TS.joy)TS.joy=null;}
hookWrap('update','v3m.touchPre',(function(orig){return function(dt){touchPre();orig(dt);};}));
moveOnFoot=hookify('moveOnFoot',moveOnFoot);
hookWrap('moveOnFoot','v3m.moveOnFoot',(function(orig){return function(dt,collide){const j=localStick();if(!j||j.l<.18||phone.open||menu)return orig(dt,collide);
  const p=player,mx=j.vx/j.l,my=j.vy/j.l,amt=Math.min(1,(j.l-.18)/.5);
  const sprint=(keys.ShiftLeft||keys.ShiftRight)&&(p.stam>2||buffs.stam>0);const spd=sprint?150+8*stats.stam:100*(.4+.6*amt);
  if(sprint&&buffs.stam<=0)p.stam=Math.max(0,p.stam-28*dt);else if(!sprint)p.stam=Math.min(stamMax(),p.stam+(16+3*stats.stam)*dt);
  p.x+=mx*spd*dt;p.y+=my*spd*dt;p.vx=mx*spd;p.vy=my*spd;collide();p.walk+=dt*(sprint?28:20*(spd/100));
  return{l:1,mx,my,k:inputDir()};};}));
// touch driving: deadzone + longer stick travel + expo response + steering ramp, tuned by STEER sensitivity (1..10)
function steerParams(){const P=TS.pref,s=clamp(P.steerS|0||STEER_DEF.s,1,10),t=(s-1)/9;return{s,t,dz:STEER_DEF.dz,full:1.25-.8*t,e:1.6-.6*t,xFull:.95-.25*t,rate:3+9*t,mul:clamp(+P.steerD||STEER_DEF.d,1,2)};}
function steerCurve(x,e){const a=Math.min(1,Math.abs(x));return Math.sign(x)*Math.pow(a,e);}
updatePlayer=hookify('updatePlayer',updatePlayer);
hookWrap('updatePlayer','v3m.updatePlayer',(function(orig){return function(dt){orig(dt);const c=player.inCar,j=localStick();if(!c||phone.open||menu||!j){if(c)c._tst=0;return;}
  const P=steerParams();if(j.l<P.dz){c.th=0;c.st=0;c._tst=0;c._rev=false;return;}
  const l=Math.min(1,j.l),mag=Math.min(1,(l-P.dz)/(1-P.dz)),nx=j.vx,ny=j.vy;let tst;
  if(TS.pref.steer==='tank'){c.th=ny<-.25?Math.min(1,-ny*1.4):ny>.25?-Math.min(1,ny*1.4):0;const ax=Math.abs(nx);tst=ax<P.dz?0:Math.sign(nx)*Math.pow(Math.min(1,(ax-P.dz)/(P.xFull-P.dz)),P.e);}
  else{const ta=Math.atan2(ny,nx),diff=angDiff(ta,c.a),vf=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a),f=.45+.55*mag;
    if(c._rev&&Math.abs(diff)<1.25)c._rev=false;else if(!c._rev&&Math.abs(diff)>2.05&&vf<60)c._rev=true;
    if(c._rev){const db=angDiff(ta,c.a+PI);c.th=-Math.min(1,.45+l);tst=-steerCurve(db/P.full,P.e);}
    else if(Math.abs(diff)>2.05){c.th=-1;tst=Math.sign(diff);}
    else{c.th=Math.min(1,.35+l)*(Math.abs(diff)>1.3&&vf>150?.3:1);tst=steerCurve(diff/P.full,P.e)*(Math.abs(diff)>1.3?1:f);}}
  const cur=c._tst||0,back=Math.abs(tst)<Math.abs(cur)||tst*cur<0,r=P.rate*(back?1.8:1)*dt;c._tst=cur+clamp(tst-cur,-r,r);c.st=c._tst;STEER_DBG.tst=tst;STEER_DBG.st=c.st;STEER_DBG.l=l;};}));
hurtPlayer=hookify('hurtPlayer',hurtPlayer);
hookWrap('hurtPlayer','v3m.hurtPlayer',(function(orig){return function(d){const h=player.hp+player.armor;orig(d);if(player.hp+player.armor<h)buzz(d>14?55:22);};}));
explode=hookify('explode',explode);
hookWrap('explode','v3m.explode',(function(orig){return function(c){orig(c);if(c&&Math.hypot(c.x-player.x,c.y-player.y)<320)buzz(110);};}));
// --- overlay drawing ---
function drawStick(s,ghost,x,y,lbl,col){const D=DPRS,R=((s&&s===TS.joy)||(ghost&&lbl==='DRIVE'))?joyR():(TS.JR||58*D);ctx.save();
  if(ghost){ctx.globalAlpha=.22;ctx.strokeStyle='#fff';ctx.lineWidth=2*D;ctx.setLineDash([6*D,6*D]);ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.stroke();ctx.setLineDash([]);
    ctx.globalAlpha=.4;ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(12*D)+'px '+FONT;ctx.fillText(lbl,x,y);ctx.restore();return;}
  ctx.fillStyle='rgba(0,0,0,.25)';ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=2.5*D;ctx.beginPath();ctx.arc(s.ox,s.oy,R,0,TAU);ctx.fill();ctx.stroke();
  if(col){ctx.strokeStyle='rgba(255,80,80,.55)';ctx.setLineDash([5*D,5*D]);ctx.beginPath();ctx.arc(s.ox,s.oy,R*FIRE_R,0,TAU);ctx.stroke();ctx.setLineDash([]);}
  const kx=s.ox+s.vx*R,ky=s.oy+s.vy*R,firing=col&&s.l>FIRE_R;ctx.fillStyle=firing?'rgba(255,70,50,.7)':'rgba(255,255,255,.45)';ctx.beginPath();ctx.arc(kx,ky,R*.42,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.4)';ctx.stroke();ctx.restore();}
function drawTouch(){if(state==='title')return;const D=DPRS;layoutTouch();ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const play=(state==='play'||state==='dead')&&!menu&&!phone.open;
  if(play&&!fade){const P=TS.stickL?{move:TS.stickL,aim:TS.stickR}:touchPad();
    if(TS.joy)drawStick(TS.joy);else drawStick(null,true,P.move.x,P.move.y,player.inCar?'DRIVE':'MOVE');
    if(TS.aim)drawStick(TS.aim,false,0,0,'',true);else drawStick(null,true,P.aim.x,P.aim.y,'AIM/FIRE');}

  for(const b of TS.btns){const held=b._down||Object.values(TS.held).some(h=>h.id===b.id);ctx.globalAlpha=b.dim?.5:1;

    if(b.rect){const [x,y,w,h]=b.rect;ctx.fillStyle=held?'rgba(255,210,58,.55)':'rgba(0,0,0,.55)';uiRRect(ctx,x,y,w,h,12*D);ctx.fill();ctx.strokeStyle='#ffd23a';ctx.lineWidth=2.5*D;ctx.stroke();
      ctx.font='bold '+Math.round(18*D)+'px '+FONT;outline(b.label,x+w/2,y+h/2+1,'#fff',3*D);continue;}
    ctx.fillStyle=held?'rgba(255,210,58,.5)':'rgba(0,0,0,.36)';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,TAU);ctx.fill();
    ctx.strokeStyle=b.col||'rgba(255,255,255,.7)';ctx.globalAlpha*=.85;ctx.lineWidth=2.5*D;ctx.stroke();ctx.globalAlpha=b.dim?.5:1;
    const n=b.label.length,fs=Math.round(b.r*(n<=2?.75:n<=4?.42:n<=5?.36:.3));ctx.font='bold '+fs+'px '+FONT;outline(b.label,b.x,b.y-(b.sub?b.r*.12:0),'#fff',3*D);
    if(b.sub){ctx.font='bold '+Math.round(b.r*.22)+'px '+FONT;outline(b.sub,b.x,b.y+b.r*.42,'rgba(255,255,255,.75)',2*D);}}
  ctx.globalAlpha=1;if(H>W*1.05&&!TS.pick){if(!TS.portraitT)TS.portraitT=gtime;if(gtime-TS.portraitT<4&&!menu&&!phone.open&&!interior&&state!=='title'){const y=rotateBannerY(),w=Math.min(W*.9,300*D);
      ctx.fillStyle='rgba(0,0,0,.75)';uiRRect(ctx,W/2-w/2,y-20*D,w,40*D,10*D);ctx.fill();ctx.strokeStyle='#ffd23a';ctx.lineWidth=2*D;ctx.stroke();
      ctx.font='bold '+Math.round(14*D)+'px '+FONT;outline('\u27f3 ROTATE TO LANDSCAPE',W/2,y,'#ffd23a',3*D);}}else TS.portraitT=0;
  if(TS.pick)drawWeapPick();ctx.restore();}
hookWrap('render','v3m.render',(function(orig){return function(){orig();if(TOUCHUI)drawTouch();};}));
Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get touch(){const P=touchPad(),css=(x,y,r)=>({x:Math.round(x/DPRS+CVL),y:Math.round(y/DPRS+CVT),r:Math.round((r||0)/DPRS)});return{view:viewInfo(),on:TOUCHUI,cap:TOUCHCAP,dpr:DPRS,W,H,U,LW,LH,S,pref:TS.pref,joy:TS.joy,aim:TS.aim,held:Object.keys(TS.held),
  sticks:{move:css(P.move.x,P.move.y,P.move.r),aim:css(P.aim.x,P.aim.y,P.aim.r),port:!!P.port},
  picker:!!TS.pick,pickItems:(TS.pick&&TS.pick.rects||[]).map(r=>({i:r.i,name:r.name,ammo:r.ammo,x:Math.round(r.x/DPRS+CVL),y:Math.round(r.y/DPRS+CVT),w:Math.round(r.w/DPRS),h:Math.round(r.h/DPRS)})),
  hits:layoutTouch().map(b=>{const r=b.rect||[b.x-b.r,b.y-b.r,2*b.r,2*b.r];return{id:b.id,x:r[0]/DPRS+CVL,y:r[1]/DPRS+CVT,w:r[2]/DPRS,h:r[3]/DPRS};}),
  btns:layoutTouch().map(b=>({id:b.id,label:b.label,x:Math.round((b.rect?b.rect[0]+b.rect[2]/2:b.x)/DPRS+CVL),y:Math.round((b.rect?b.rect[1]+b.rect[3]/2:b.y)/DPRS+CVT),r:Math.round((b.r||20)/DPRS)})),rects:uiRects.map(r=>({tag:r.tag,x:Math.round(r.x/DPRS+CVL),y:Math.round(r.y/DPRS+CVT),w:Math.round(r.w/DPRS),h:Math.round(r.h/DPRS)}))};},

  setTouch:v=>setTouchUI(v)}));
window.__ptaBoot=true;resize();
