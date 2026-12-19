// ---------------------------------------------------------------- HOST
const NETH={peers:new Map(),left:new Map(),tick:0,every:3,hist:64,margin:250,stats:{snaps:0,full:0,bytes:0,rejoins:0,drops:0}};
function netHostAddPeer(id,ep,meta){const old=NETH.peers.get(id);if(old){
    if(old.ep===ep)return old;
    netHostDrop(old);
    try{old.ep.close();}catch(e){mpsLog('old host link failed to close');}
  }
  const P={id,ep,q:null,hist:new Map(),ack:0,seq:-1,view:{w:660,h:370},tx:[],rx:[],ready:false,rtt:0,gotIn:0,lostIn:0,token:'',t0:performance.now(),meta:meta||{}};NETH.peers.set(id,P);
  ep.onmessage((buf,meta)=>{if(P.dropped||NETH.peers.get(id)!==P)return;P.lastAny=performance.now();P.rx.push([performance.now(),buf.byteLength]);if(P.rx.length>400)P.rx.splice(0,200);try{netHostRecv(P,buf);}catch(e){NET.err=String(e&&e.stack||e).slice(0,300);}});ep.onclose(()=>netHostDrop(P));return P;}
function netHostDrop(P){if(P.dropped)return;P.dropped=1;const listed=NETH.peers.get(P.id)===P;if(listed)NETH.peers.delete(P.id);NETH.stats.drops++;
  const q0=P.q;P.q=null;if(!listed)return;   // already replaced/removed: never touch the player again
  if(q0){const q=q0,i=players.indexOf(q);if(i>=0)players.splice(i,1);if(q.inCar){q.inCar.driver=null;q.inCar=null;}eidDrop(q);q.eid=0;if(q.mpPeer===P.id)q.mpPeer=null;if(P.token)NETH.left.set(P.token,{q,t:performance.now()});}
  try{if(NET.onPeerDrop)NET.onPeerDrop(P,q0);}catch(e){}
  return;}
// slots held by connected remotes AND by recently dropped players still inside the rejoin window (they may come back)
const NET_REJOIN_MS=60000;
function netLeftPrune(){const t=performance.now();for(const [k,v] of NETH.left)if(t-v.t>NET_REJOIN_MS)NETH.left.delete(k);}
function netFreeSlot(except){netLeftPrune();const used=new Set(players.filter(x=>x&&x.mpPeer&&x!==except).map(x=>x.mpSlot));if(localPlayer)used.add(0);
  for(const v of NETH.left.values())if(v.q!==except)used.add(v.q.mpSlot);for(let s=localPlayer?1:0;s<4;s++)if(!used.has(s))return s;return -1;}
function netSetSlot(q,slot){q.mpSlot=slot;q.mpName='P'+(slot+1);q.mpCol=NET_SLOTCOL[slot%4];q.shirt=q.mpCol;}
function netNewRemote(P){
  const slot=netFreeSlot();
  if(slot<0)return null;
  const base=cityPosition(localPlayer);
  const spot=findCitySidewalk(base.x,base.y,22,Infinity,(x,y)=>
    !carNear(x,y,22)&&!players.some(p=>p&&p.active&&!plInsideOf(p)&&Math.hypot(x-p.x,y-p.y)<12));
  if(!spot)return null;
  // Copy the appearance only. A fresh guest never inherits the host's
  // swimming state, floor, cooldowns, movement, inventory or progression.
  const q={
    x:spot.x,y:spot.y,a:-PI/2,vx:0,vy:0,lvl:0,walk:0,swim:false,breath:1,
    active:true,dead:false,gun:true,cop:false,lives:3,wantEnter:false,
    inCar:null,pick:null,money:0,inv:[],hp:100,maxHp:100,stam:100,armor:0,
    shootT:0,hurtT:0,swingT:0,wp:3,ammo:WEAPONS.map((_,i)=>i===0?Infinity:i===3?48:0),
    owned:[false,false,false,true],skin:player.skin,hair:player.hair,pants:player.pants,
    outfit:JSON.parse(JSON.stringify(player.outfit||DEFAULT_OUTFIT())),hat:player.hat,
    shirt:NET_SLOTCOL[slot%4],mpName:'P'+(slot+1),mpCol:NET_SLOTCOL[slot%4],mpSlot:slot,mpPeer:P.id,
    mpIn:{up:0,dn:0,lf:0,rt:0,press:0,fire:0,sprint:0,aimOk:0,aim:0,ec:0,rc:0,wc:0}
  };
  q.mpG=mpFreshG();eidAlloc(q);players.push(q);
  if(localPlayer){player.mpName='P1';player.mpCol=NET_SLOTCOL[0];player.mpSlot=0;}
  MP.on=true;try{if(typeof PTA!=='undefined'&&PTA.pause)PTA.pause.freezeSim=false;}catch(e){}return q;}
// takeover: tell the old tab it was replaced (it must not auto-reconnect and fight for the seat), then close its link
function netHostReplace(o){o.rej=1;try{if(typeof MPS_REPLACED!=='undefined'){MPS_REPLACED.add(String(o.id));if(MPS_REPLACED.size>64)MPS_REPLACED.delete(MPS_REPLACED.values().next().value);}}catch(e){}const w=new NW(4);w.u8(NM.reject);w.u8(4);try{o.ep.send(w.out(),{reliable:true});}catch(e){}setTimeout(()=>{try{o.ep.close();}catch(e){}},400);}
function netHostReject(P,why,info){P.rej=1;const w=new NW(4);w.u8(NM.reject);w.u8(why);if(why===2&&info){w.u8(info.ver);w.str(info.gv);w.str(info.bid);}   // v5: a version reject also tells the guest the host's version + build ID
  try{P.ep.send(w.out(),{reliable:true});}catch(e){}
  if(why===3||why===5){if(P.token)NETH.left.delete(P.token);P.token='';netHostDrop(P);}   // kicked / room reset: the seat is free at once (no rejoin hold)
  setTimeout(()=>{try{P.ep.close();}catch(e){}netHostDrop(P);},300);}
function netHostRecv(P,buf){if(P.rej||P.dropped||NETH.peers.get(P.id)!==P)return;   // stale/replaced connection: ignore everything
  const r=new NR(buf),t=r.u8();
  if(t===NM.ping){const t0=r.u32(),echo=r.u8();if(echo)P.rtt=Math.max(0,(performance.now()>>>0)-t0);else{const w=new NW(8);w.u8(NM.ping);w.u32(t0);w.u8(1);P.ep.send(w.out(),{reliable:false});}return;}
  if(t===NM.hello){const v=r.u8();P.v=v;P.view={w:r.u16(),h:r.u16()};P.name=r.str();P.token=r.n<r.b.length?r.str():'';P.bid=r.n<r.b.length?r.str():'';P.gv=r.n<r.b.length?r.str():'';   // v5: hello carries the build ID + version string
    if(v!==NET.ver||P.bid!==BUILD_ID){try{if(typeof bvHostTurned==='function')bvHostTurned(P,P.gv,P.bid);}catch(e){}netHostReject(P,2,{ver:NET.ver,gv:GAME_VERSION,bid:BUILD_ID});return;}   // strict: same protocol AND same build, checked before any seat or game stateif(state==='title'||state==='over')return;
    netLeftPrune();
    if(!P.q&&P.token){for(const o of NETH.peers.values())if(o!==P&&o.q&&o.token===P.token){if(performance.now()-(o.rx.length?o.rx[o.rx.length-1][0]:o.t0)>4000){netHostReplace(o);netHostDrop(o);}else P.token='';break;}}   // same player coming back before the host noticed the old link died
    if(!P.q&&P.token&&NETH.left.has(P.token)){const L=NETH.left.get(P.token);let slot=L.q.mpSlot;
      const clash=players.some(x=>x&&x.mpPeer&&x.mpSlot===slot)||(localPlayer&&slot===0)||[...NETH.left.entries()].some(([k,v])=>k!==P.token&&v.q.mpSlot===slot);
      if(clash){slot=netFreeSlot(L.q);if(slot<0){netHostReject(P,1);return;}netSetSlot(L.q,slot);}
      NETH.left.delete(P.token);const q=L.q;q.mpPeer=P.id;q.mpIn={up:0,dn:0,lf:0,rt:0,press:0,fire:0,sprint:0,aimOk:0,aim:0,ec:0,rc:0,wc:0};delete q.mpInL;eidAlloc(q);players.push(q);P.q=q;NETH.stats.rejoins++;}
    if(!P.q&&P.cap!=null&&[...NETH.peers.values()].filter(o=>o!==P&&o.q&&!o.rej).length>=P.cap){netHostReject(P,1);return;}
    if(!P.q){P.q=netNewRemote(P);if(!P.q){netHostReject(P,1);return;}}P.ack=0;P.hist.clear();P.ready=true;const w=new NW(32);w.u8(NM.welcome);w.u8(NET.ver);w.u8(P.q.mpSlot);w.vu(P.q.eid);w.u32(_simSeed);w.u32(NETH.tick);w.u8((MP.mode==='pvp'?1:0)|(MP.ff?2:0)|(localPlayer?0:4));w.str(NET.room||'');w.str(BUILD_ID);w.str(GAME_VERSION);P.ep.send(w.out(),{reliable:true});}   // v5: welcome carries the host's build ID + version
  else if(t===NM.input&&P.q&&P.q.mpPeer===P.id){const seq=r.u16(),ack=r.u32(),b=r.u8(),aim=r.u16(),ec=r.u8(),rc=r.u8(),wc=r.u8();
    if(P.seq>=0&&(seq===P.seq||((seq-P.seq)&65535)>=32768))return;if(P.seq>=0)P.lostIn+=Math.min(60,((seq-P.seq)&65535)-1);P.gotIn++;P.seq=seq;if(ack&&P.hist.has(ack))P.ack=ack;else if(ack===0)P.ack=0;
    const m=P.q.mpIn||(P.q.mpIn={});Object.assign(m,{up:b&1,dn:b&2,lf:b&4,rt:b&8,sprint:b&16,press:b&32,fire:b&128,aimOk:b&64,aim:aim/65536*TAU,ec,rc,wc,t:performance.now()});}}
function netInterest(P){const q=P.q,b=plBody(q),hw=P.view.w/2+NETH.margin,hh=P.view.h/2+NETH.margin,inside=!!(q.mpG&&q.mpG.interior);const out=[];
  if(inside||!q.active&&!(q.mpG&&q.mpG.state==='dead'))return out;
  const inR=e=>Math.abs(e.x-b.x)<hw&&Math.abs(e.y-b.y)<hh;
  for(const c of cars)if(inR(c)||(c.driver==='cop'&&c.ai&&(c.ai.mode==='chase'||c.ai.mode==='respond')&&mpChaseTarget(c)===q))out.push([1,c]);
  for(const p of peds)if(inR(p))out.push([2,p]);for(const bl of bullets)if(inR(bl))out.push([3,bl]);for(const k of pickups)if(inR(k))out.push([4,k]);return out;}
function netSelf(q,w){const G=q.mpG||{},b=q;w.u16(NQ(b.x));w.u16(NQ(b.y));w.u16(NA16(b.a||0));
  const ins=G.interior;w.u8((q.inCar?1:0)|(G.state==='dead'?2:0)|(ins?4:0)|(q.active?8:0)|(G.deadMsg==='BUSTED'?16:0)|(q.swim?32:0)|netDeckFlag(plBody(q)));
  netWriteDeck(plBody(q),w);
  if(q.swim)w.u8(Math.ceil(255*clamp(q.breath??1,0,1)));
  w.vu(q.inCar&&q.inCar.eid||0);
  w.u8(Math.max(0,Math.min(255,Math.round(q.hp||0))));w.u8(Math.max(0,Math.min(255,Math.round(q.armor||0))));w.u32(Math.max(0,q.money|0));w.u16(Math.round(G.heat||0));w.u8(G.stars|0);
  w.u8(q.wp|0);const am=q.ammo&&q.ammo[q.wp];w.u16(am===Infinity?65535:Math.min(65534,am|0));w.u32(G.xp|0);w.u16(ins&&ins.poi?pois.indexOf(ins.poi):65535);w.u8(Math.round(q.stam||0));
  {let om=0;const nW=Math.min(16,WEAPONS.length);for(let i=1;i<nW;i++)if(q.owned&&q.owned[i])om|=1<<i;w.u16(om);for(let i=1;i<nW;i++){const a=q.ammo&&q.ammo[i];w.u16(a===Infinity?65535:Math.min(65534,Math.max(0,a|0)));}}}   // whole loadout, so the touch weapon wheel sees a crate pickup of a weapon that is not in hand
function netPlayers(P,w){const ls=players.filter(o=>o&&o!==P.q);w.u8(ls.length);
  for(const o of ls){const b=plBody(o),ins=!!plInsideOf(o),dead=o.mpG?o.mpG.state==='dead':state==='dead';w.vu(o.eid||0);w.u16(NQ(b.x));w.u16(NQ(b.y));w.u8(NA8(o.a||0));
    w.u8((o.inCar?1:0)|(dead?2:0)|(ins?4:0)|(o.active?8:0)|(o.swim?16:0)|netDeckFlag(b));
    netWriteDeck(b,w);w.vu(o.inCar&&o.inCar.eid||0);w.u8(plStars(o));w.u8(o.mpSlot|0);}}
function netHostSnap(P){const q=P.q;if(!q)return;const ents=netInterest(P),base=P.ack&&P.hist.get(P.ack)||null,cur=new Map();const w=new NW(1024);
  w.u8(NM.snap);w.u32(NETH.tick);w.u32(base?P.ack:0);w.u16(P.seq<0?0:P.seq);w.u16(Math.round(((typeof DN!=='undefined'?DN.min:600)%1440)*40));netWriteWeather(w);netSelf(q,w);netPlayers(P,w);netPrompts(P,w);
  const recs=new NW(1024),rw=new NW(32);let nrec=0,hs=0;
  for(const [k,e] of ents){if(!e.eid)eidAlloc(e);rw.n=0;netUpd(k,e,rw);const prefix=netSpawnKey(k,e),key=prefix+rw.key();cur.set(e.eid,key);hs=(hs+netH(e.eid,key))>>>0;const old=base&&base.get(e.eid);
    if(old===key)continue;const sp=!old||!old.startsWith(prefix);recs.u8(k|(sp?128:0));recs.vu(e.eid);if(sp)netSpawn(k,e,recs);recs.raw(rw.b.subarray(0,rw.n));nrec++;}
  const rem=[];if(base)for(const id of base.keys())if(!cur.has(id))rem.push(id);
  w.vu(rem.length);for(const id of rem)w.vu(id);w.vu(nrec);w.raw(recs.b.subarray(0,recs.n));w.u32(hs+netFrameHash(w.b,w.n));
  const out=w.out();
  if(P.ep.send(out,{reliable:false})===false){
    // Prompt repeats count accepted sends, not skipped frames.
    P.prLeft=Math.max(1,P.prLeft|0);
    return;
  }
  P.hist.set(NETH.tick,cur);if(P.hist.size>NETH.hist){const it=P.hist.keys().next().value;P.hist.delete(it);}
  const now=performance.now();P.tx.push([now,out.byteLength]);while(P.tx.length&&now-P.tx[0][0]>2000)P.tx.shift();
  NETH.stats.snaps++;if(!base)NETH.stats.full++;NETH.stats.bytes+=out.byteLength;P.lastSize=out.byteLength;P.lastN=ents.length;P.lastRec=nrec;}
// the actor's E / R prompt labels (so the joiner's touch buttons and hints match); sent for a few snapshots after a change and every 2 s
function netPrompts(P,w){const G=P.q.mpG||{},pr=G.prompts||{},e=pr.E&&pr.E.label||'',r=pr.R&&pr.R.label||'',k=e+'|'+r;if(k!==P.prKey){P.prKey=k;P.prLeft=6;}
  if(P.prLeft>0||NETH.tick%120===0){P.prLeft=Math.max(0,(P.prLeft|0)-1);w.u8(1);w.str(e);w.str(r);}else w.u8(0);}
function netKBps(tx){if(tx.length<2)return 0;const dt=(tx[tx.length-1][0]-tx[0][0])/1000;let b=0;for(let i=1;i<tx.length;i++)b+=tx[i][1];return dt>0?b/dt/1024:0;}
function netHostEvent(peerId,text,col){const P=NETH.peers.get(peerId);if(!P)return;const w=new NW(64);w.u8(NM.event);w.u8(1);w.str(text);w.rgb(col||'#ffffff');P.ep.send(w.out(),{reliable:true});}
