// ---------------------------------------------------------------- CLIENT
const NETC={on:false,ep:null,eid:0,slot:1,seq:0,ec:0,rc:0,wc:0,states:new Map(),last:0,applied:0,bad:0,rx:[],tx:[],others:new Map(),by:new Map(),helloT:0,welcomed:false,rtt:0,mode:0,room:'',reject:0,desync:0,hashOk:0,snapT:[],lost:0,got:0,token:'',stats:{snaps:0,full:0,err:0,drop:0}};
function netClientRecv(buf){NETC.lastAny=performance.now();const r=new NR(buf),t=r.u8();NETC.rx.push([performance.now(),buf.byteLength]);while(NETC.rx.length&&performance.now()-NETC.rx[0][0]>2000)NETC.rx.shift();
  if(t===NM.welcome){const hv=r.u8();NETC.slot=r.u8();NETC.eid=r.vu();const seed=r.u32();NETC.seedOk=seed===_simSeed;r.u32();if(r.n<r.b.length){NETC.mode=r.u8();NETC.room=r.str();}const hbid=r.n<r.b.length?r.str():'',hgv=r.n<r.b.length?r.str():'';
    if(hv!==NET.ver||hbid!==BUILD_ID){try{if(NET.onRejectInfo)NET.onRejectInfo(2,{ver:hv,gv:hgv,bid:hbid});else if(NET.onReject)NET.onReject(2);}catch(e){}return;}   // defense in depth: the guest checks the host's protocol and build ID too
    NETC.welcomed=true;NETC.states.clear();NETC.last=0;NETC.wT=performance.now();
    player.mpName='P'+(NETC.slot+1);player.mpCol=NET_SLOTCOL[NETC.slot%4];player.shirt=player.mpCol;try{if(NET.onWelcome)NET.onWelcome();}catch(e){}return;}
  if(t===NM.reject){NETC.reject=r.u8();if(NETC.reject===2&&r.n<r.b.length){const hv=r.u8(),hgv=r.str(),hbid=r.n<=r.b.length?r.str():'';try{if(NET.onRejectInfo){NET.onRejectInfo(2,{ver:hv,gv:hgv,bid:hbid});return;}}catch(e){}}try{if(NET.onReject)NET.onReject(NETC.reject);}catch(e){}return;}
  if(t===NM.ping){const t0=r.u32(),echo=r.u8();if(echo)NETC.rtt=Math.max(0,(performance.now()>>>0)-t0);else if(NETC.ep){const w=new NW(8);w.u8(NM.ping);w.u32(t0);w.u8(1);NETC.ep.send(w.out(),{reliable:false});}return;}
  if(t===NM.event){const k=r.u8();if(k===1){const tx=r.str(),col=r.rgb();try{notify(tx,null,null,{col});}catch(e){}}return;}
  if(t!==NM.snap)return;const tick=r.u32(),baseT=r.u32();if(tick<=NETC.last){NETC.stats.drop++;return;}
  if(NETC.last){const miss=Math.max(0,Math.round((tick-NETC.last)/3)-1);NETC.lost+=Math.min(miss,60);}NETC.got++;const nowT=performance.now();NETC.snapT.push(nowT);while(NETC.snapT.length&&nowT-NETC.snapT[0]>2000)NETC.snapT.shift();
  const base=baseT?NETC.states.get(baseT):null;if(baseT&&!base){NETC.stats.err++;NETC.bad=1;return;}// can't decode: ack 0 asks for a full one
  const S={tick,ackSeq:r.u16(),dn:r.u16()/40,self:{},pl:[],ents:new Map(base?base.ents:[])};const s=S.self;
  s.x=r.u16()/4;s.y=r.u16()/4;s.a=r.u16()/65536*TAU;const f=r.u8();s.inCar=!!(f&1);s.dead=!!(f&2);s.inside=!!(f&4);s.active=!!(f&8);s.busted=!!(f&16);
  s.swim=!!(f&32);s.breath=s.swim?r.u8()/255:1;s.car=r.vu();
  s.hp=r.u8();s.armor=r.u8();s.money=r.u32();s.heat=r.u16();s.stars=r.u8();s.wp=r.u8();s.ammo=r.u16();s.xp=r.u32();s.poi=r.u16();s.stam=r.u8();{const nW=Math.min(16,WEAPONS.length),om=r.u16();s.own=[];s.am=[];for(let i=1;i<nW;i++){s.own[i]=!!(om&(1<<i));const a=r.u16();s.am[i]=a===65535?Infinity:a;}}
  const np=r.u8();for(let i=0;i<np;i++){const o={eid:r.vu(),x:r.u16()/4,y:r.u16()/4,a:r.u8()/256*TAU};const g=r.u8();o.inCar=!!(g&1);o.dead=!!(g&2);o.inside=!!(g&4);o.active=!!(g&8);o.swim=!!(g&16);o.car=r.vu();o.stars=r.u8();o.slot=r.u8();S.pl.push(o);}
  if(r.u8()){S.pr={E:r.str(),R:r.str()};}
  const nr=r.vu();for(let i=0;i<nr;i++)S.ents.delete(r.vu());
  const nn=r.vu();for(let i=0;i<nn;i++){const kb=r.u8(),k=kb&127,sp=!!(kb&128),id=r.vu();let o;
    if(sp){o={k};netReadSpawn(k,r,o);}else{const old=S.ents.get(id);if(!old){NETC.stats.err++;NETC.bad=1;return;}o=Object.assign({},old);}
    const n0=r.n;netReadUpd(k,r,o);o.key=String.fromCharCode(k)+r.sub(n0);S.ents.set(id,o);}
  if(r.n+4<=r.b.length){const hs=r.u32();let h=0;for(const [id,e] of S.ents)h=(h+netH(id,e.key))>>>0;S.hashOk=h===hs;if(h===hs)NETC.hashOk++;else{NETC.desync++;NETC.bad=1;}}
  if(S.pr){try{prompts.E=S.pr.E?{label:S.pr.E,act:null,net:1}:null;prompts.R=S.pr.R?{label:S.pr.R,act:null,net:1}:null;}catch(e){}}
  NETC.states.set(tick,S);if(NETC.states.size>64)NETC.states.delete(NETC.states.keys().next().value);NETC.last=tick;NETC.bad=0;NETC.stats.snaps++;if(!baseT)NETC.stats.full++;}
function netClientSend(){if(!NETC.ep||!NETC.welcomed)return;const L=phone.open||menu||INV8.open||state!=='play'||!!NET.uiOpen;const w=new NW(16);w.u8(NM.input);w.u16(NETC.seq=(NETC.seq+1)&65535);w.u32(NETC.bad?0:NETC.last);
  // Keep the 13-byte input record. Bit 5 remains Space (attack / handbrake),
  // bit 6 marks aim and bit 7 independently carries mouse, trigger or stick fire.
  const k=L?{}:Object.assign({},inputDir()),useM=gtime-mouse.last<3;if(!L)netTouchDir(k);let b=(k.up?1:0)|(k.dn?2:0)|(k.lf?4:0)|(k.rt?8:0)|(!L&&(keys.ShiftLeft||keys.ShiftRight)?16:0)|(!L&&keys.Space?32:0)|(!L&&mouse.down?128:0);
  let aim=0;if(useM&&!L){const mw=interior?interiorMouse():mouseWorld(),bd=player.inCar||player;aim=NA16(Math.atan2(mw.y-bd.y,mw.x-bd.x));b|=64;}
  if(L&&NETC.sEc!=null){NETC.ec=NETC.sEc;NETC.rc=NETC.sRc;NETC.wc=NETC.sWc;}else{NETC.sEc=NETC.ec;NETC.sRc=NETC.rc;NETC.sWc=NETC.wc;}   // presses made while paused / in a menu are dropped, not delivered later
  w.u8(b);w.u16(aim);w.u8(NETC.ec);w.u8(NETC.rc);w.u8(NETC.wc);const o=w.out();NETC.ep.send(o,{reliable:false});NETC.tx.push([performance.now(),o.byteLength]);while(NETC.tx.length&&performance.now()-NETC.tx[0][0]>2000)NETC.tx.shift();}
// a joiner on touch: the move stick becomes digital WASD (on foot: 8 directions; driving: throttle / reverse / steer relative to the car)
function netTouchDir(k){if(typeof TOUCHUI==='undefined'||!TOUCHUI||typeof TS==='undefined')return;const j=TS.joy;if(!j||j.l<.25)return;
  const c=player.inCar;if(c&&!interior){
    if(TS.pref.steer==='tank'){
      if(j.vy<-.25)k.up=true;else if(j.vy>.25)k.dn=true;
      if(j.vx>STEER_DEF.dz)k.rt=true;else if(j.vx<-STEER_DEF.dz)k.lf=true;
      return;
    }
    const want=Math.atan2(j.vy,j.vx),d=Math.atan2(Math.sin(want-c.a),Math.cos(want-c.a));if(Math.abs(d)<2.2)k.up=true;else k.dn=true;const dd=Math.abs(d)<2.2?d:-Math.sign(d)*(Math.PI-Math.abs(d));if(dd>.18)k.rt=true;else if(dd<-.18)k.lf=true;return;}
  const a=Math.atan2(j.vy,j.vx),s8=Math.round(a/(Math.PI/4));const dx=Math.round(Math.cos(s8*Math.PI/4)),dy=Math.round(Math.sin(s8*Math.PI/4));if(dx>0)k.rt=true;if(dx<0)k.lf=true;if(dy>0)k.dn=true;if(dy<0)k.up=true;}
function netSmooth(o,x,y,dt){const d=Math.hypot(x-o.x,y-o.y);if(d>80||o._new){o.x=x;o.y=y;o._new=false;return;}const k=Math.min(1,dt*18);o.x+=(x-o.x)*k;o.y+=(y-o.y)*k;}
function netAngle(o,a,dt){const d=Math.atan2(Math.sin(a-o.a),Math.cos(a-o.a));o.a+=Math.abs(d)>1.5?d:d*Math.min(1,dt*18);}
function netClientRemove(o){
  const list=o._k===1?cars:o._k===2?peds:o._k===3?bullets:pickups;
  const i=list.indexOf(o);
  if(i>=0)list.splice(i,1);
  NETC.by.delete(o.eid);
  eidDrop(o);
}
function netClientApply(dt){const S=NETC.states.get(NETC.last);if(!S)return;const fresh=S.tick!==NETC.applied;NETC.applied=S.tick;
  if(typeof DN!=='undefined'&&Math.abs(DN.min-S.dn)>1){DN.min=S.dn;try{dnRefresh();}catch(e){}}
  const by=NETC.by;
  if(player.eid!==NETC.eid)eidAlloc(player,NETC.eid);
  for(const [id,e] of S.ents){let o=by.get(id);
    if(!o||o._k!==e.k){
      if(o)netClientRemove(o);
      if(e.k===1){o=makeCar(e.type||'sedan',e.x,e.y,e.a,id);o.color=e.color;o.roof=shade(e.color,1.15);o.dark=shade(e.color,.7);cars.push(o);}
      else if(e.k===2){o=makePed(e.x,e.y,e.cop,id);Object.assign(o,{kind:e.kindS==='player'?'ped':e.kindS,skin:e.skin,shirt:e.shirt,pants:e.pants,hair:e.hair,state:'wander'});peds.push(o);}
      else if(e.k===3){o={x:e.x,y:e.y,vx:e.vx,vy:e.vy,life:.7,dmg:0,owner:'net'};eidAlloc(o,id);bullets.push(o);}
      else{o={x:e.x,y:e.y,type:e.type,t:0,val:0};eidAlloc(o,id);pickups.push(o);}o._k=e.k;o._new=true;by.set(id,o);}
    if(e.k===1){netSmooth(o,e.x,e.y,dt);netAngle(o,e.a,dt);o.hp=e.hp*o.maxHp;o.wreck=e.wreck;o.siren=e.siren;o.driver=[null,'ai','cop','player'][e.drv];o.braking=e.braking;o.fire=e.fire?1:0;o.lvl=e.lvl;if(!o.ai)o.ai={mode:'cruise',tgtEid:0};o.ai.mode=o.driver==='cop'&&o.siren?'chase':'cruise';}
    else if(e.k===2){const mv=Math.hypot(e.x-o.x,e.y-o.y)>.3;netSmooth(o,e.x,e.y,dt);netAngle(o,e.a,dt);o.dead=e.dead;o.cop=e.cop;o.hostile=e.hostile;o.down=e.down?1:0;o.swim=e.swim;o.gun=e.gun;o.lvl=e.lvl;o.state=e.dead?'dead':'wander';if(mv)o.walk=(o.walk||0)+dt*20;}
    else if(e.k===3){if(fresh){o.x=e.x;o.y=e.y;o.vx=e.vx;o.vy=e.vy;}else{o.x+=o.vx*dt;o.y+=o.vy*dt;}}
    else{o.x=e.x;o.y=e.y;o.t=(o.t||0)+dt;}}
  for(const [id,o] of by)if(!S.ents.has(id))netClientRemove(o);
  // own player
  const s=S.self,p=player;if(s.inside&&s.poi!==65535){const o=pois[s.poi];if(o&&(!interior||interior.poi!==o)){try{interior=buildRoom(o);interior.ret={x:o.spot.x,y:o.spot.y};}catch(e){interior=null;}}}else if(interior)interior=null;
  const mine=s.car?by.get(s.car):null;if(p.inCar!==mine){if(p.inCar&&p.inCar.driver==='player')p.inCar.driver=null;p.inCar=mine||null;}
  if(interior||p.inCar){p.x=s.x;p.y=s.y;}else netSmooth(p,s.x,s.y,dt);if(!p.inCar)netAngle(p,s.a,dt);
  if(Math.hypot(s.x-(p._lx||0),s.y-(p._ly||0))>.3)p.walk=(p.walk||0)+dt*20;p._lx=s.x;p._ly=s.y;
  p.swim=s.swim&&!s.inside&&!s.inCar;p.breath=s.breath;swimArt.track(p,dt);
  Object.assign(p,{active:s.active||s.dead,hp:s.hp,armor:s.armor,money:s.money,wp:s.wp,stam:s.stam});p.ammo[s.wp]=s.ammo===65535?Infinity:s.ammo;if(s.am){p.owned=p.owned||[];for(let i=1;i<s.am.length;i++){p.ammo[i]=s.am[i];p.owned[i]=s.own[i];}p.ammo[s.wp]=s.ammo===65535?Infinity:s.ammo;}heat=s.heat;stars=s.stars;xp=s.xp;
  if(s.dead){if(state!=='dead'){state='dead';deadMsg=s.busted?'BUSTED':'WASTED';deadT=3.5;}}else if(state==='dead')state='play';
  // other players
  const seen=new Set();for(const o of S.pl){seen.add(o.eid);let g=NETC.others.get(o.eid);if(!g){g=netGhost(o.slot);eidAlloc(g,o.eid);g._new=true;NETC.others.set(o.eid,g);}
    const car=o.car?by.get(o.car):null;g.inCar=car||null;netSmooth(g,o.x,o.y,dt);if(!car)netAngle(g,o.a,dt);if(Math.hypot(o.x-(g._lx||0),o.y-(g._ly||0))>.3)g.walk=(g.walk||0)+dt*20;g._lx=o.x;g._ly=o.y;
    g.swim=o.swim&&!o.inside&&!o.inCar;swimArt.track(g,dt);
    g.active=o.active&&!o.inside;g.mpDead=o.dead;g.mpStars=o.stars;g.mpInside=o.inside;}
  for(const [id,g] of NETC.others)if(!seen.has(id)){eidDrop(g);NETC.others.delete(id);}}
function netGhost(slot){const g={};for(const k of['skin','pants','hair','outfit','hat','lvl'])if(player[k]!==undefined)g[k]=player[k]&&typeof player[k]==='object'?JSON.parse(JSON.stringify(player[k])):player[k];
  return Object.assign(g,{x:0,y:0,a:0,walk:0,hp:100,active:true,dead:false,shirt:NET_SLOTCOL[slot%4],mpName:'P'+(slot+1),mpCol:NET_SLOTCOL[slot%4],kind:'ped'});}
function netClientStart(ep){if(NETC.on)return;NETC.on=true;netClientSetEp(ep||NET.parentLink('c1'));
  // Discard the locally seeded world before accepting the host's IDs. A
  // reconnect only replaces the endpoint and keeps visible entities in place.
  eidReset(true);EID_BUL.clear();player.eid=0;player.inCar=null;
  player.shirt=NET_SLOTCOL[1];player.mpName='P2';player.mpCol=NET_SLOTCOL[1];cars=[];peds=[];bullets=[];pickups=[];}
// (re)attach the client to a transport endpoint: a fresh hello, full snapshot next
function netClientSetEp(ep){NETC.ep=ep;NETC.welcomed=false;NETC.helloT=-99;NETC.states.clear();NETC.last=0;NETC.bad=0;NETC.reject=0;
  ep.onmessage(b=>{try{netClientRecv(b);}catch(e){NET.err=String(e&&e.stack||e).slice(0,300);}});}
function netClientHello(){const w=new NW(32);w.u8(NM.hello);w.u8(NET.ver);w.u16(Math.round(LW/S));w.u16(Math.round(LH/S));w.str('P2');w.str(NETC.token||'');w.str(BUILD_ID);w.str(GAME_VERSION);NETC.ep.send(w.out(),{reliable:true});}
