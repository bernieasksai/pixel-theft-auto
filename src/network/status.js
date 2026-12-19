// ---------------------------------------------------------------- status panel + JSON for agents
function dgJSON(){const D=MPS_DG,pc=D.pc;if(!D.on)return null;return{role:D.role,step:D.steps.length?D.steps[D.steps.length-1].replace(/^[\d.]+s /,''):null,steps:D.steps.slice(),signaling:pc?pc.signalingState:null,gathering:pc?pc.iceGatheringState:null,ice:pc?pc.iceConnectionState:null,
  connection:pc?(pc.connectionState||null):null,channel:D.ch?D.ch.readyState:null,local:Object.assign({},D.loc),remote:Object.assign({},D.rem),pair:D.pair||null,pairsTried:D.pairs|0,pairs:(D.pairsT||[]).slice(),addrs:{local:D.list.loc.slice(),remote:D.list.rem.slice()},remoteAdded:D.added,addErrors:D.addErr.slice(),closedBy:D.closedBy||null,iceFailedAtS:D.iceFailAt?+((D.iceFailAt-D.t0)/1000).toFixed(1):null,lanMode:!!MPS.lan,lanPermission:MPS.lanOk==null?null:!!MPS.lanOk,hint:dgHint()||null,failure:D.fail||null,lastError:D.err||null,joinTimeoutMs:MPS_JOIN_MS,iceServers:MPS_ICE.iceServers.map(s=>[].concat(s.urls)).flat()};}
function mpsKB(tx){
  const cutoff=performance.now()-2000;
  while(tx.length&&tx[0][0]<cutoff)tx.shift();
  return typeof netKBps==='function'?+netKBps(tx).toFixed(2):0;}
function mpsStatus(){const host=MPS.role==='host',S={v:NET.ver,build:'p3f',role:MPS.role,state:MPS.state,transport:MPS.transport,room:MPS.room||null,mode:host?MPS.mode:(NETC.mode&1?'pvp':'coop'),ff:host?MPS.ff:!!(NETC.mode&2),
  hostHasPlayer:host?!MPS.nohost:!(NETC.mode&4),bot:!!BOT.on,error:MPS.err?{kind:MPS.err.kind,title:MPS.err.title,text:MPS.err.text}:null,failedJoins:MPS.failedJoins,seed:typeof _simSeed!=='undefined'?_simSeed>>>0:null,log:MPS.log.slice(-8),diag:dgJSON()};
  const me=MPS.role?(host?(localPlayer?{slot:0,name:'P1',eid:player.eid}:{slot:null,name:'HOST (NO PLAYER)',eid:null}):{slot:NETC.slot,name:'P'+(NETC.slot+1),eid:NETC.eid}):null;
  if(me&&(!host||localPlayer)){const b=player.inCar||player;Object.assign(me,{x:Math.round(b.x),y:Math.round(b.y),inCar:!!player.inCar,stars:stars,money:player.money|0,hp:Math.round(player.hp||0)});}S.me=me;
  if(host){S.players=players.length;S.peers=[...NETH.peers.values()].map(P=>({id:String(P.id),name:P.q?P.q.mpName:'?',slot:P.q?P.q.mpSlot:null,eid:P.q?P.q.eid:null,kind:P.meta&&P.meta.kind||'',pingMs:Math.round(P.rtt),
      kbpsUp:mpsKB(P.tx),kbpsDown:mpsKB(P.rx),snapPerSec:+(P.tx.length/2).toFixed(1),inputLossPct:P.gotIn+P.lostIn?+(100*P.lostIn/(P.gotIn+P.lostIn)).toFixed(1):0,lastSnapBytes:P.lastSize|0,entities:P.lastN|0,
      ready:!!P.ready,ackTick:P.ack,traffic:{...P.ep.stats},secs:Math.round((performance.now()-P.t0)/1000),unreliable:P.ep.unrel?P.ep.unrel():true}));
    S.kbpsUp=+S.peers.reduce((a,p)=>a+p.kbpsUp,0).toFixed(2);S.kbpsDown=+S.peers.reduce((a,p)=>a+p.kbpsDown,0).toFixed(2);S.snapPerSec=S.peers.length?+(S.peers.reduce((a,p)=>a+p.snapPerSec,0)/S.peers.length).toFixed(1):0;
    S.lossPct=S.peers.length?+(S.peers.reduce((a,p)=>a+p.inputLossPct,0)/S.peers.length).toFixed(1):0;S.pingMs=S.peers.length?Math.round(S.peers.reduce((a,p)=>a+p.pingMs,0)/S.peers.length):0;
    S.consistency={ok:true,note:'host is authoritative; each client checks every snapshot'};S.rejoins=NETH.stats.rejoins;S.rejoinPending=[...NETH.left.values()].map(v=>({name:v.q.mpName,slot:v.q.mpSlot,secsLeft:Math.max(0,Math.round((NET_REJOIN_MS-(performance.now()-v.t))/1000))}));S.drops=NETH.stats.drops;}
  else if(MPS.role==='client'){const others=[...NETC.others.entries()].map(([eid,g])=>({eid,name:g.mpName,stars:g.mpStars|0,inside:!!g.mpInside}));S.players=others.length+1;S.others=others;
    S.peers=[{id:'host',name:'HOST',pingMs:Math.round(NETC.rtt),connected:MPS.state==='connected',traffic:{...NETC.ep?.stats},unreliable:NETC.ep&&NETC.ep.unrel?NETC.ep.unrel():true}];S.pingMs=Math.round(NETC.rtt);
    S.kbpsUp=mpsKB(NETC.tx);S.kbpsDown=mpsKB(NETC.rx);S.snapPerSec=+(NETC.snapT.length/2).toFixed(1);S.lossPct=NETC.got+NETC.lost?+(100*NETC.lost/(NETC.got+NETC.lost)).toFixed(1):0;
    S.consistency={ok:!NETC.bad,recovering:!!NETC.bad,invalid:NETC.stats.err,checked:NETC.hashOk+NETC.desync,mismatches:NETC.desync,lastTick:NETC.last};S.welcomed=NETC.welcomed;}
  return S;}
window.PTA_MP={status:mpsStatus,host:o=>mpsHost(o||{}),join:(c,o)=>mpsJoin(c,o||{}),leave:mpsLeave,kick:mpsKick,showStatus:v=>{if(!!v!==MPS.statOpen)mpsStatToggle();},
  openHost:()=>mpsShow('host'),openJoin:()=>{MPS.typed='';mpsShow('join');},manualHost:()=>mpsManualHost(),manualHostAnswer:t=>mpsManualHostAnswer(t),manualJoin:t=>mpsManualJoinOffer(t),ui:()=>MPS.ui&&MPS.ui.screen,alphabet:MPS_ALPHA};
Object.defineProperty(window,'PTA_MP_STATUS',{get:mpsStatus,configurable:true});
function mpsNetBtn(on){if(!on||document.getElementById('ptaMPnet'))return;mpsCSS();const b=mpsEl('button',{id:'ptaMPnet',on:{click:ev=>{ev.preventDefault();ev.stopPropagation();mpsStatToggle();}}},['NET']);
  for(const ev of['mousedown','touchstart','touchend','pointerdown'])b.addEventListener(ev,mpsStop);document.body.appendChild(b);if(RTCQ&&RTCQ.get('status')==='1'&&!MPS.statOpen)mpsStatToggle();}
function mpsStatToggle(){MPS.statOpen=!MPS.statOpen;let p=document.getElementById('ptaMPstat');if(!MPS.statOpen){if(p)p.remove();return;}mpsCSS();
  if(!p){p=mpsEl('div',{id:'ptaMPstat'});for(const ev of['mousedown','touchstart','touchend','touchmove','pointerdown'])p.addEventListener(ev,mpsStop);document.body.appendChild(p);}mpsStatDraw();}
function mpsStatDraw(){const p=document.getElementById('ptaMPstat');if(!p)return;const S=mpsStatus(),L=[];
  L.push('ONLINE  '+(S.role||'-').toUpperCase()+'   ROOM '+(S.room||'-')+'   '+(S.state||'').toUpperCase());
  L.push('ME: '+(S.me?S.me.name+(S.me.eid?' (id '+S.me.eid+')':''):'-')+'   '+(S.mode||'').toUpperCase()+(S.ff?' + FRIENDLY FIRE':'')+'   PLAYERS '+(S.players||0)+'/4');
  L.push('PING '+(S.pingMs|0)+' ms   UP '+(S.kbpsUp||0).toFixed(1)+' KB/s   DOWN '+(S.kbpsDown||0).toFixed(1)+' KB/s');
  L.push('SNAPSHOTS '+(S.snapPerSec||0)+'/s   LOSS '+(S.lossPct||0)+'%   '+(S.role==='client'?'SYNC '+(S.consistency?.recovering?'RESYNCING':'OK')+' ('+((S.consistency&&S.consistency.checked)|0)+' checked)':'SYNC: HOST'));
  if(S.role==='host'){for(const q of S.peers||[])L.push('  '+q.name+': ping '+q.pingMs+' ms, up '+q.kbpsUp.toFixed(1)+' / down '+q.kbpsDown.toFixed(1)+' KB/s, loss '+q.inputLossPct+'%, '+q.entities+' things');if(!(S.peers||[]).length)L.push('  WAITING FOR PLAYERS \u2026 CODE: '+(S.room||''));if(S.failedJoins)L.push('  FAILED JOIN ATTEMPTS: '+S.failedJoins);}
  if(S.error)L.push('ERROR: '+S.error.title);if(S.bot)L.push('TEST BOT DRIVING');if(MPS_DG.on){L.push('--- LAST CONNECTION ('+MPS_DG.role+') ---');L.push(dgText(true));}
  p.textContent=L.join('\n');const r=mpsEl('div');if(MPS_DG.on){let cb;cb=mpsBtn('COPY DIAGNOSTICS',()=>mpsCopyText(dgReport(),cb,'COPY DIAGNOSTICS'),'','mpsStatDiag');r.appendChild(cb);}if(S.role==='host')for(const q of S.peers||[])r.appendChild(mpsBtn('KICK '+q.name,()=>mpsKick(q.id),'','mpsKick'+q.slot));
  if(S.role==='host'&&MPS.transport==='manual')r.appendChild(mpsBtn('ADD PLAYER (NEW CODE)',()=>{MPS.statOpen=false;const e=document.getElementById('ptaMPstat');if(e)e.remove();mpsManualHost();},'','mpsStatAdd'));
  r.appendChild(mpsBtn('LEAVE GAME',mpsLeave,'','mpsLeaveBtn'));r.appendChild(mpsBtn('CLOSE',mpsStatToggle,'','mpsStatClose'));p.appendChild(r);}
setInterval(()=>{if(MPS.statOpen)mpsStatDraw();if(MPS.ui&&/connecting|reconnecting/.test(MPS.ui.screen)&&MPS.state!=='connected'){const h=document.querySelector('#ptaMP .small');if(h)h.textContent='Waiting '+Math.round((performance.now()-MPS.t0)/1000)+' s (gives up after '+MPS_JOIN_MS/1000+' s)';}},500);
// on-screen banner (canvas, big): room code for the host; joiner's slot for 10 s
NET.banner=function(y){if(!MPS.role)return;y=Math.round(52*U);const f=Math.round(22*U);let t='',col='#ffe040';
  if(MPS.role==='host')t=MPS.state==='hosting'?'ROOM '+MPS.room+'   \u00b7   '+players.length+'/4 PLAYERS':MPS.state==='broker'?'OPENING ROOM\u2026':MPS.state==='error'?'OFFLINE (ROOM NOT OPEN)':'';
  else{col='#4fb4ff';if(MPS.state==='reconnecting')t='RECONNECTING TO '+MPS.room+'\u2026';else if(!NETC.welcomed)t='CONNECTING\u2026';else if(performance.now()-MPS.wT<10000)t='ROOM '+MPS.room+'   \u00b7   YOU ARE P'+(NETC.slot+1);}
  if(t)netBanner(t,col,y);};
// joiner: phone / menus / pause are not networked yet -> clear message; ESC / P open the status panel instead
hookWrap('onPress','v9rtc.onPress',(o=>function(code){if(NET.role==='client'&&!NET.shell&&state==='play'){
    if(code==='Escape'||code==='KeyP'){mpsStatToggle();return;}if(code==='KeyC'||code==='KeyI'){try{msg('PHONE AND MENUS ARE OFF WHEN YOU JOIN A GAME (HOST ONLY FOR NOW)','#fc8',2.5);}catch(e){}return;}}
  if(state==='title'&&!MPS.role&&!(typeof MPL!=='undefined'&&MPL.open)){if(titleScreen.key(code))return;if(code==='KeyH'){mpsShow('host');return;}if(code==='KeyJ'){MPS.typed='';mpsShow('join');return;}}
  return o.apply(this,arguments);}));
// Title click and tap actions share titleScreen.buttons().
