// ---------------------------------------------------------------- hooks (all fall through when NET.role is null)
// RTT: each side pings once a second over the unreliable channel; the other side echoes
let NET_PT=0;function netPing(dt){NET_PT+=dt;if(NET_PT<1)return;NET_PT=0;const w=new NW(8);w.u8(NM.ping);w.u32(performance.now()>>>0);w.u8(0);const b=w.out();
  try{if(NET.role==='client'){if(NETC.ep&&NETC.welcomed)NETC.ep.send(b,{reliable:false});}else for(const P of NETH.peers.values())if(P.ready)P.ep.send(b,{reliable:false});}catch(e){}}
hookWrap('saveGame','v9net.saveGame',(o=>function(){if(NET.role==='client')return;return o.apply(this,arguments);}));
hookWrap('update','v9net.update',(o=>function(dt){if(!NET.role)return o.apply(this,arguments);
  if(NET.role==='client'){if(state==='title'||state==='over')return o.apply(this,arguments);if(!NETC.on){if(NET.shell)netClientStart();else return o.apply(this,arguments);}
    gtime+=dt;if(NETC.ep&&!NETC.welcomed&&gtime-NETC.helloT>1){NETC.helloT=gtime;netClientHello();}netPing(dt);try{if(typeof touchPre==='function')touchPre();}catch(e){}
    netClientSend();netClientApply(dt);for(let i=msgs.length-1;i>=0;i--){msgs[i].t-=dt;if(msgs[i].t<=0)msgs.splice(i,1);}
    const b=player.inCar||player;focus.x=b.x;focus.y=b.y;if(!interior)updateCamera(dt);return;}
  // host
  if(NET.headless&&localPlayer&&state==='play'){const i=players.indexOf(player);if(i>=0)players.splice(i,1);localPlayer=null;player.active=false;eidDrop(player);player.eid=0;MP.on=true;}
  const r=o.apply(this,arguments);if(state==='title'||state==='over')return r;NETH.tick++;
  if(!localPlayer){const q=players.find(x=>x&&x.mpPeer);if(q){const b=plBody(q);cam.x=b.x;cam.y=b.y;focus.x=b.x;focus.y=b.y;}}
  netPing(dt);
  if(NETH.tick%NETH.every===0)for(const P of NETH.peers.values())if(P.q&&P.ready)try{netHostSnap(P);}catch(e){NET.err=String(e&&e.stack||e).slice(0,300);}
  return r;}));
// a remote actor's notifications go to its own screen, not the host's
hookWrap('notify','v9net.notify',(o=>function(text,cat,pri,opt){if(NET.role==='host'&&MP.act&&player.mpPeer){netHostEvent(player.mpPeer,text,opt&&opt.col);return;}return o.apply(this,arguments);}));
// client: keyboard actions become input counters; menus/phone/shops stay closed (host is authoritative)
hookWrap('onPress','v9net.onPress',(o=>function(code){if(NET.role!=='client'||state==='title'||state==='over')return o.apply(this,arguments);
  if(state==='pause'){if(code==='KeyP'||code==='Escape'||code==='KeyM')return o.apply(this,arguments);return;}   // paused: no E/R/Q actions reach the host
  if(code==='KeyE'||code==='Enter'){NETC.ec=(NETC.ec+1)&255;return;}if(code==='KeyR'){NETC.rc=(NETC.rc+1)&255;return;}if(code==='KeyQ'||code==='Tab'){NETC.wc=(NETC.wc+1)&255;return;}
  if(code==='WeapPrev'){cycleWeapon(-1);return;}
  const slot=WKEY_IDX[code];
  if(slot!=null&&slot<WEAPONS.length&&own8(slot)){queueWeaponSlot(slot);return;}
  if(code==='KeyM')return o.apply(this,arguments);
  if(state==='pause'&&(code==='KeyP'||code==='Escape'))return o.apply(this,arguments);}));   // a joiner paused by the screen locking / tab hiding must be able to resume (PLAY / tap / P)
// client: draw the other players on foot, and labels / net banner (big text)
hookWrap('drawWorldOverlays','v9net.drawWorldOverlays',(o=>function(){const r=o.apply(this,arguments);if(NET.role!=='client'||interior)return r;
  // Garage drawing skips elevated actors in the ground pass. Online players
  // live outside the pedestrian list, so project them at their own elevation.
  for(const actor of NETC.others.values())if(actor.active&&!actor.inCar){
    const drawing=GAR.drawing;
    g.save();
    try{
      setWorld(actor._gz||0);GAR.drawing=!!actor._gz;
      drawPed(actor);g_ring(actor);
    }finally{GAR.drawing=drawing;g.restore();}
  }
  return r;}));
function g_ring(o){if(o.swim){swimArt.mark(o,o.mpCol);return;}g.strokeStyle=o.mpCol;g.lineWidth=1.5;g.beginPath();g.arc(o.x,o.y,11,0,TAU);g.stroke();}
function netLabel(o,txt,col){const b=o.inCar||o,s=Pj(b.x,b.y-(o.inCar?22:o.swim?24:14),b._gz||0).map(v=>v*PIX),f=Math.round(20*U);ctx.font='bold '+f+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.lineJoin='round';
  ctx.lineWidth=Math.max(3,f*.22);ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(txt,s[0],s[1]);ctx.fillStyle=col;ctx.fillText(txt,s[0],s[1]);}
function netBanner(t,col,y){const f=Math.round(22*U);ctx.font='bold '+f+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.lineJoin='round';ctx.lineWidth=Math.max(3,f*.22);
  ctx.strokeStyle='rgba(0,0,0,.9)';ctx.strokeText(t,W/2,y);ctx.fillStyle=col;ctx.fillText(t,W/2,y);}
hookWrap('drawHUD','v9net.drawHUD',(o=>function(){const r=o.apply(this,arguments);if(!NET.role||state==='title')return r;ctx.save();
  try{const f=Math.round(22*U),y0=H-f*2.4;
    if(NET.role==='client'){if(!interior){for(const g of NETC.others.values())if(g.active)netLabel(g,g.mpName+' '+(g.mpDead?'DOWN':g.mpStars>0?'\u2605'.repeat(g.mpStars):'no stars'),g.mpCol);
        if(player.active)netLabel(player,'P'+(NETC.slot+1)+' (you) '+(stars>0?'\u2605'.repeat(stars):'no stars'),player.mpCol||'#4fb4ff');}
      if(NET.shell)netBanner('CLIENT VIEW  P2   '+netKBps(NETC.rx).toFixed(1)+' KB/s in'+(NETC.welcomed?'':'   CONNECTING...'),'#4fb4ff',y0);else if(NET.banner)NET.banner(y0);}
    else if(NET.shell){let t='HOST VIEW  '+(localPlayer?'P1':'NO LOCAL PLAYER (HEADLESS)');for(const P of NETH.peers.values())t+='   to '+(P.q?P.q.mpName:'?')+': '+netKBps(P.tx).toFixed(1)+' KB/s';netBanner(t,'#ffe040',y0);}
    else if(NET.banner)NET.banner(y0);
  }catch(e){NET.err=String(e);}ctx.restore();return r;}));
// ---------------------------------------------------------------- frame wiring for the ?mp2=1 debug shell
if(NET.role&&NET.shell){
  // keys: the shell sends P2's keys (arrows, . / ' , Right Shift) to the client frame and everything else to the host frame
  const P2K=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Period','Slash','Quote','Comma','ShiftRight']);
  const CMAP={Period:'Space',Slash:'KeyE',Quote:'KeyR',Comma:'KeyQ'};
  const inject=(type,code)=>{const ev={code,repeat:false,preventDefault(){},stopPropagation(){}};try{if(type==='keydown')kbDown(ev);else kbUp(ev);}catch(e){}};
  const mine=code=>NET.role==='client'?P2K.has(code):!P2K.has(code);
  const local=(type,code)=>{if(NET.role==='client')code=CMAP[code]||code;inject(type,code);};
  for(const type of['keydown','keyup'])addEventListener(type,e=>{if(window.parent===window)return;if(mine(e.code)){if(NET.role==='client'&&CMAP[e.code]){e.preventDefault();e.stopImmediatePropagation();local(type,e.code);}return;}
    e.preventDefault();e.stopImmediatePropagation();try{parent.postMessage({kbd:1,type,code:e.code},'*');}catch(x){}},true);
  addEventListener('message',m=>{const d=m.data;if(m.source!==parent||!d||!d.kbd)return;local(d.type,d.code);});
  if(NET.role==='host'){const ep=NET.parentLink('c1');netHostAddPeer('c1',ep);}
  // both frames skip the title: the host continues the save (a client never saves)
  setTimeout(function go(){if(typeof state==='undefined'||state!=='title')return;try{startGame(false);}catch(e){NET.err=String(e);}},400);}
