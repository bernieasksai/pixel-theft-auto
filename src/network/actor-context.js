// v9mp (p1a / MP phase 1): per-player foundation, no networking.
//   Single player never enters any of this: every hook below falls straight
//   through to o() unless MP.on (set only by the ?p2=1 debug flag for now).
//   Design: an "actor window". The world code still talks to `player` and the
//   wanted globals; to run code for another player we swap that player's data
//   into the `player` object (and its heat/stars/lastSeen/xp/stats/... into the
//   globals), run, and swap back. Each player keeps its own money, XP, weapons,
//   wanted level and death/busted state. Cops chase the nearest WANTED player;
//   the cop total is MAXCOPS of the highest wanted level (split, not added).
//   Pause / phone / menus are local overlays in MP: the world keeps running.
//   Nothing here assumes a local player exists (a headless host may have none).
stepBullet=hookify('stepBullet',stepBullet);
const MP={on:false,mode:'sp',ff:false,act:null,max:4,prev:{},keys:{
    up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',fire:'Period',enter:'Slash',weap:'Comma',sprint:'ShiftRight',rob:'Quote',view:'Backslash'},view:0,
  stats:{win:0,p2kills:0,p2deaths:0,p2busts:0},err:''};
(function(){try{const q=new URLSearchParams(location.search);if(q.get('p2')==='1'){MP.on=true;MP.mode=q.get('pvp')==='1'?'pvp':'coop';MP.ff=MP.mode==='pvp';}}catch(e){}})();
// ---- helpers usable by the rest of the game ----
function mpOthers(){const r=[];for(const q of players)if(q&&q!==player)r.push(q);return r;}
function plStars(o){return o&&o.mpG?o.mpG.stars:stars;}          // wanted level of a player object (outside or inside a window)
function plWanted(o){return plStars(o)>0;}
function mpByEid(id){if(!id)return null;for(const q of players)if(q&&q.eid===id)return q;return null;}
function mpIsLocal(o){return !!o&&o===player&&!MP.act;}
// cops: keep their current target if it is still alive and wanted, else the nearest wanted player, else nearest
function mpChaseTarget(c){const ai=c&&c.ai;let p=ai&&ai.tgtEid?mpByEid(ai.tgtEid):null;if(p&&plAlive(p)&&plWanted(p))return p;
  const x=c?c.x:focus.x,y=c?c.y:focus.y;let b=null,bd=1e15,n=null,nd=1e15;
  for(const q of players){if(!plAlive(q))continue;const t=plBody(q),d=Math.hypot(t.x-x,t.y-y);if(plWanted(q)&&d<bd){bd=d;b=q;}if(d<nd){nd=d;n=q;}}
  return b||n||localPlayer||player;}
// ---- the actor window ----
// per-player slices of the stealth (ST), 911 queue (AL), dispatcher (W9.st) and CR9 state
const MP_ST=['ctx','noise','light','vis','crouch','calls','pop','showT','task','lastEject','lightT','lastHp','lastCar','picked','spotT','spotKind'];
const MP_AL=['pq','gate','near','defer','deferLbl'];
function mpGetG(){const pr={};for(const k in prompts)pr[k]=prompts[k];const st={},al={};for(const k of MP_ST)st[k]=ST[k];for(const k of MP_AL)al[k]=AL[k];
  return{sw:V9.sw,saw:V9.saw,rep:career.rep,repCd:V7.cd,
    heat,stars,lastSeen,xp,skillPts,buffs,state,deadT,deadMsg,interior,stats:Object.assign({},stats),prompts:pr,st,al,w9:W9.st,crp:CR9pend,crq:CR9post};}
function mpSetG(o){
  // Charge, release edges, trails and fuel fractions belong to this fighter.
  V9.sw=o.sw;
  V9.saw=o.saw;
  career.rep=o.rep;
  V7.cd=o.repCd;
  heat=o.heat;stars=o.stars;lastSeen=o.lastSeen;xp=o.xp;skillPts=o.skillPts;buffs=o.buffs;state=o.state;deadT=o.deadT;deadMsg=o.deadMsg;interior=o.interior||null;
  Object.assign(stats,o.stats);for(const k in prompts)prompts[k]=null;Object.assign(prompts,o.prompts);
  for(const k of MP_ST)ST[k]=o.st[k];for(const k of MP_AL)AL[k]=o.al[k];W9.st=o.w9;CR9pend=o.crp;CR9post=o.crq;}
function freshWeaponState(){
  return {sw:{hold:0,was:false,trail:null},saw:{rev:false,t:0,hum:0,heatT:0}};
}
function mpFreshG(){return{...freshWeaponState(),rep:null,repCd:{},
  heat:0,stars:0,lastSeen:99,xp:0,skillPts:0,buffs:{regen:0,dmg:0,stam:0},state:'play',deadT:0,deadMsg:'',interior:null,
  stats:{hp:0,stam:0,melee:0,drive:0,aim:0},prompts:{E:null,R:null},
  st:{ctx:null,noise:0,light:1,vis:1,crouch:false,calls:[],pop:null,showT:0,task:null,lastEject:null,lightT:0,lastHp:null,lastCar:null,picked:null,spotT:0,spotKind:null},
  al:{pq:[],gate:null,near:null,defer:false,deferLbl:null},w9:{phase:'none',t:0,unit:null,due:0,ep:0},crp:null,crq:[]};}
function plInsideOf(o){return o&&o.mpG?o.mpG.interior||null:(o===player?interior:null);}
function mpSwapFields(a,b){const ta=Object.assign({},a),tb=Object.assign({},b);
  for(const k in ta)if(!(k in tb))delete a[k];Object.assign(a,tb);for(const k in tb)if(!(k in ta))delete b[k];Object.assign(b,ta);}
function mpMapFix(){for(const q of players)if(q&&q.eid)EID.map.set(q.eid,q);}
const MP_IN_STALE=400;// ms: a remote's held buttons expire when no input packet arrived for this long (link stalled / tab frozen)
function mpInStale(m){return m&&m.t!=null&&performance.now()-m.t>MP_IN_STALE;}
function mpPlayerKeys(){const m=player.mpIn;if(m){for(const k in keys)keys[k]=false;if(mpInStale(m)){MP.stats.staleIn=(MP.stats.staleIn|0)+1;return;}keys.KeyW=!!m.up;keys.KeyS=!!m.dn;keys.KeyA=!!m.lf;keys.KeyD=!!m.rt;keys.Space=!!m.press;keys.ShiftLeft=!!m.sprint;
    mouse.down=!!m.fire;
    if(m.aimOk)mouse.remoteAim=m.aim;
    return;}
  const P=KB.phys,K=MP.keys;for(const k in keys)keys[k]=false;
  keys.KeyW=!!P[K.up];keys.KeyS=!!P[K.down];keys.KeyA=!!P[K.left];keys.KeyD=!!P[K.right];keys.Space=!!P[K.fire];keys.ShiftLeft=!!P[K.sprint];}
// run fn with q (a non-local player object) as `player`. input=true also gives it its own keys.
// A guest drives the outdoor world when P1 is indoors or the host is screen-only.
// During that step MP.act===MP.headWin, and other remotes are
// reached by NESTING a second window on top of it, so shooter/driver/target effects land on the right actor, like a playing host.
function mpBase(){return !MP.act||(MP.headWin&&MP.act===MP.headWin);}
function mpRun(q,fn,input){const nest=MP.nestOk;MP.nestOk=false;if(!q||q===player)return fn();
  // q===MP.act means 'already in q's window' - except for a nested call whose actor's data is NOT in `player` (the attacker is the outer window): that one swaps back out
  const unwind=q===MP.act&&nest&&q.eid!==player.eid;if(q===MP.act&&!unwind)return fn();if(MP.act&&!unwind&&!(nest&&q.eid!==player.eid)&&!(MP.headWin&&MP.act===MP.headWin&&q.eid!==player.eid))return fn();const prevAct=MP.act,prevOuter=MP.outer;MP.outer=prevAct;
  const fx=focus.x,fy=focus.y,cx=cam.x,cy=cam.y,mn=menu,po=phone.open,fd=fade,sh=shakeA,fl=flashT,md=mouse.down,ml=mouse.last,ma=mouse.remoteAim,ks=input?Object.assign({},keys):null,dist=district,dT=districtT;
  const pix=players.indexOf(player)<0?players.indexOf(q):-1;mpSwapFields(player,q);q.mpG=mpGetG();mpSetG(player.mpG);delete player.mpG;if(pix>=0)players[pix]=player;mpMapFix();
  MP.act=unwind?(prevOuter||null):q;MP.stats.win++;const b=player.inCar||player;focus.x=b.x;focus.y=b.y;menu=null;phone.open=false;fade=null;mouse.down=false;mouse.last=-99;mouse.remoteAim=null;if(input)mpPlayerKeys();
  try{return fn();}catch(e){MP.err=String(e&&e.stack||e).slice(0,300);console.error(e);}
  finally{const g=mpGetG();mpSetG(q.mpG);delete q.mpG;if(pix>=0)players[pix]=q;mpSwapFields(player,q);q.mpG=g;mpMapFix();MP.act=prevAct||null;MP.outer=prevOuter;
    focus.x=fx;focus.y=fy;cam.x=cx;cam.y=cy;menu=mn;phone.open=po;fade=fd;shakeA=sh;flashT=fl;mouse.down=md;mouse.last=ml;mouse.remoteAim=ma;district=dist;districtT=dT;
    if(ks){for(const k in keys)keys[k]=false;Object.assign(keys,ks);}}}
// A world tick may already be running for a guest. A hit still belongs to
// its victim, even when that means temporarily returning to an outer actor.
function mpAsActor(q,fn){
  if(q===player)return fn();
  MP.nestOk=true;
  return mpRun(q,fn);
}
