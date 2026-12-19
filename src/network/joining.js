// ---------------------------------------------------------------- client
function mpsJoin(code,o){o=o||{};code=mpsNorm(code);if(MPS.role)return;if(code.length!==MPS_LEN&&(o.transport||'peerjs')==='peerjs'){mpsShow('join');return;}
  MPS.role='client';MPS.room=code;MPS.transport=o.transport||'peerjs';NET.role='client';NETC.token=mpsToken(MPS.room);MPS.t0=performance.now();MPS.noRetry=false;
  mpsLog('join '+code+' via '+MPS.transport);mpsShow('connecting');mpsNetBtn(true);mpsDial(false);}
async function mpsDial(retry){
  const attempt=MPS.attempt={};
  const current=()=>MPS.attempt===attempt&&!MPS.noRetry;
  const again=why=>{
    if(!current())return;
    mpsLanRelease();mpsLog('connect failed: '+why);
    if(retry){MPS.state='reconnecting';setTimeout(()=>{if(current())mpsRetry();},3000);}
    else mpsFail(why);
  };
  if(MPS.transport==='bridge'){
    dgReset('join');dgStep('test bridge: asking host '+MPS.room);
    const e=mpsBridgeEp('host');
    e.onopen(()=>{
      if(!current()){e.close();return;}
      dgStep('test bridge link open');mpsClientUp(e);
    });
    try{window.PTA_BRIDGE_OUT('host',-1,MPS.room);}catch(x){e.close();again('nobridge');return;}
    setTimeout(()=>{if(!e.open&&!e.closed&&current()){e.close();again('ice');}},6000);
    return;
  }
  if(MPS.transport==='manual'){mpsShow('manual-join',{});return;}
  MPS.state='broker';
  if(!MPS.peer||MPS.peer.destroyed){
    try{await mpsLoadPeer();}catch(e){again('broker');return;}
    if(!current())return;
    // Supplying a disposable guest ID avoids PeerJS 1.5.4's uncancellable ID
    // lookup, which can start a socket even after the peer was destroyed.
    try{MPS.peer=new Peer(MPS_PREFIX+'guest-'+mpsNewTok(),mpsPeerOpts());}
    catch(e){mpsFail('nowebrtc');return;}
    const pk=MPS.peer;
    pk.on('error',err=>{
      if(MPS.peer!==pk)return;
      const t=err?.type||'error';mpsLog('broker error: '+t);
      if(t==='peer-unavailable')MPS.dialing?.fail('nocode');
      else if(!pk.open&&/network|server-error|socket-error|socket-closed|ssl-unavailable|invalid-key/.test(t))
        MPS.dialing?.fail('broker');
    });
    pk.on('disconnected',()=>setTimeout(()=>{
      if(MPS.peer===pk&&pk.disconnected&&!pk.destroyed)try{pk.reconnect();}catch(e){mpsLog('broker reconnect failed');}
    },2500));
    const failure=await new Promise(resolve=>{
      if(pk.open)return resolve(null);
      const timer=setTimeout(()=>resolve('broker'),12000);
      pk.on('open',()=>{clearTimeout(timer);resolve(null);});
      pk.on('error',err=>{
        if(!pk.open){clearTimeout(timer);resolve(err?.type==='browser-incompatible'?'nowebrtc':'broker');}
      });
    });
    if(!current()||MPS.peer!==pk)return;
    if(failure){mpsDestroyPeer(pk);again(failure);return;}
  }else if(MPS.peer.disconnected){
    try{MPS.peer.reconnect();}catch(e){again('broker');return;}
  }
  const peer=MPS.peer;
  MPS.state=retry?'reconnecting':'connecting';
  await mpsLanPrime();
  if(!current()||MPS.peer!==peer)return;
  dgReset('join');
  if(MPS.lan)dgStep('local Wi-Fi mode '+(MPS.lanOk?'on':'on, but no mic permission'));
  dgStep('room server reached, asking host '+MPS.room);
  const tJ=performance.now();
  let conn;
  try{conn=peer.connect(MPS_PREFIX+MPS.room,{reliable:true,serialization:'raw'});}
  catch(e){again('broker');return;}
  if(!conn){again('broker');return;}
  dgAttach(()=>conn.peerConnection,'peer connection made',0,()=>tJ+MPS_JOIN_MS-500);
  const done=()=>{
    clearTimeout(t);clearInterval(w);
    if(MPS.dialing!==D)return false;
    MPS.dialing=null;
    return current()&&MPS.peer===peer;
  };
  const D=MPS.dialing={fail:why=>{
    if(!done())return;
    MPS_DG.fail=why;dgErr(why==='ice'?dgFailMsg():why);
    MPS_DG.closeTag='game (join deadline)';
    try{conn.close();}catch(e){mpsLog('failed to close pending connection');}
    again(why==='nocode'&&retry?'ice':why);
  }};
  const t=setTimeout(()=>D.fail('ice'),MPS_JOIN_MS);
  const w=setInterval(()=>{
    if(MPS.dialing!==D){done();return;}
    if(conn.dataChannel)MPS_DG.ch=conn.dataChannel;
    if(conn.peerConnection?.signalingState==='closed')D.fail('ice');
  },500);
  conn.on('open',()=>{
    if(!done())return;
    dgStep('data channel open');mpsClientUp(mpsConnEndpoint(conn));
  });
}
function mpsClientUp(ep){MPS.state='joining';mpsLog('link up ('+ep.kind+'), saying hello');ep.onclose(()=>mpsClientLost(ep));
  if(!NETC.on){if(state==='title'||state==='over'){try{MPL.open=false;}catch(e){}startGame(false);}netClientStart(ep);}else netClientSetEp(ep);}
NET.onWelcome=()=>{if(MPS.noRetry||MPS.state==='error')return;MPS.state='connected';mpsLanRelease();dgStep('host said welcome: in the game');MPS.reconnect.on=false;MPS.wT=performance.now();if(MPS.ui&&/connecting|reconnecting|manual-join/.test(MPS.ui.screen))mpsHide();
  mpsLog('welcome: P'+(NETC.slot+1)+' eid '+NETC.eid);try{msg('JOINED ROOM '+MPS.room+' AS P'+(NETC.slot+1)+((NETC.mode&1)?'  (PVP)':'  (CO-OP)'),'#8f8',3);}catch(e){}};
NET.onReject=why=>{if(why===2){if(typeof BV!=='undefined')BV.guest={mine:bvMine(),host:bvLabel(null)};   // older host, no version info: never reuse an earlier attempt's host version
MPS.noRetry=true;MPS.reconnect.on=false;mpsLog('version mismatch');mpsFail('version');try{NETC.ep&&NETC.ep.close();}catch(e){}return;}if(why===5){MPS.noRetry=true;MPS.reconnect.on=false;mpsLog('host started a new game');mpsFail(MPS.transport==='manual'?'newgamem':'newgame');try{NETC.ep&&NETC.ep.close();}catch(e){}return;}if(why===4){try{if(typeof HB!=='undefined')HB.lost=false;}catch(e){}MPS.noRetry=true;MPS.reconnect.on=false;mpsLog('replaced by another tab');mpsFail('replaced');try{NETC.ep&&NETC.ep.close();}catch(e){}return;}MPS.noRetry=true;mpsLog('rejected: '+why);mpsFail('reject',NET_REJ[why]||'Refused by the host.');};
function mpsClientLost(ep){if(typeof HB!=='undefined'&&HB.lost&&MPS.state==='losthb')return;if(NETC.ep!==ep||MPS.noRetry||MPS.state==='error')return;mpsLanRelease();mpsLog('link lost');MPS.state='reconnecting';if(!MPS.reconnect.on)MPS.reconnect={on:true,until:performance.now()+60000,tries:0};
  if(MPS.transport==='manual'){mpsFail('lost');return;}mpsShow('reconnecting');setTimeout(mpsRetry,1500);}
function mpsRetry(){if(!MPS.reconnect.on||MPS.state==='connected')return;if(performance.now()>MPS.reconnect.until){MPS.reconnect.on=false;mpsFail('lost');return;}MPS.reconnect.tries++;if(MPS.ui&&MPS.ui.screen==='reconnecting')mpsShow('reconnecting');mpsDial(true);}
async function mpsManualJoinOffer(txt){try{bvClearGuest();}catch(e){}   // a new offer attempt: drop a stale DIFFERENT GAME VERSIONS banner (a fresh mismatch shows it again)
  try{const o=await mpsUnpack(txt);if(o.t!=='o')throw new Error("Paste the HOST's code (it starts with PTA1).");if(!bvCodeOk(o)){bvGuestBadOffer({ver:o.v,gv:o.gv||'',bid:o.b||''});return;}
    MPS.attempt=null;MPS.noRetry=true;MPS.reconnect.on=false;mpsDestroyPeer();MPS.err=null;MPS.noRetry=false;MPS.state='connecting';dgReset('copy-paste join');dgStep('host code pasted ('+dgSdpCount(o.sdp)+' addresses in it)');
    MPS.role='client';NET.role='client';MPS.transport='manual';NETC.token=mpsToken('');mpsNetBtn(true);await mpsLanPrime();const ep=mpsManualEndpoint();MPS.manualEp=ep;dgWatch(ep.pc,'peer connection made');
    await ep.pc.setRemoteDescription({type:'offer',sdp:o.sdp});await ep.pc.setLocalDescription(await ep.pc.createAnswer());await mpsGather(ep.pc,15000);
    const sdp=ep.pc.localDescription.sdp,n=dgSdpCount(sdp);const code=await mpsPack({t:'a',v:NET.ver,b:BUILD_ID,gv:GAME_VERSION,sdp});dgStep('reply code ready ('+n+' addresses, '+code.length+' characters)');mpsShow('manual-join',{reply:code,n});ep.onopen(()=>{dgStep('data channel open');mpsClientUp(ep);});
    // The guest can't see when the host pastes the reply, so it waits MPS_MANUAL_WAIT for the host (about the host's own 20 s ICE limit) and shows a countdown;
    // touching the reply screen (COPY REPLY, selecting the text) restarts it so a person relaying the code by chat isn't cut off. ICE failure ends it at once.
    MPS.manualDeadline=performance.now()+MPS_MANUAL_WAIT;let hidAt=0;const vis=()=>{if(document.hidden)hidAt=performance.now();else{if(hidAt)MPS.manualDeadline+=performance.now()-hidAt;hidAt=0;MPS.manualDeadline=Math.max(MPS.manualDeadline,performance.now()+15000);}};document.addEventListener('visibilitychange',vis);
    const w=setInterval(()=>{if(ep.open||ep.closed||MPS.state==='connected'){clearInterval(w);document.removeEventListener('visibilitychange',vis);return;}if(document.hidden)return;const left=MPS.manualDeadline-performance.now(),c=document.getElementById('mpsCount');
      if(c)c.textContent='Giving up in '+Math.max(0,Math.ceil(left/1000))+' s (touch COPY REPLY to wait longer)';
      if(left<=0){clearInterval(w);document.removeEventListener('visibilitychange',vis);MPS_DG.fail=MPS_DG.iceFailAt?'ice failed':'timeout';dgErr(dgFailMsg());MPS_DG.closeTag='game (copy-paste deadline)';try{ep.pc.close();}catch(e){}mpsFail('ice');}},500);}
  catch(e){mpsLanRelease();// bad offer: stay on JOIN BY COPY-PASTE (paste field starts empty) with a specific warning
    const k=await mpsCodeKind(txt);let warn;
    if(k==='empty')warn='NOTHING WAS PASTED - PASTE THE CODE THE HOST SENT YOU';
    else if(k==='a')warn='THAT\u2019S A REPLY CODE - PASTE THE CODE THE HOST SENT YOU';
    else if(k==='o')warn='THAT HOST CODE COULD NOT BE USED - ASK THE HOST TO COPY IT AGAIN IN FULL';
    else warn='CODE NOT RECOGNISED - CHECK IT WAS COPIED IN FULL';
    mpsShow('manual-join',{warn});}}
function mpsLeave(){
  MPS.attempt=null;MPS.noRetry=true;MPS.reconnect.on=false;
  mpsLanRelease();
  mpsDestroyPeer();
  for(const ep of [...MPS_BR.values()])ep.close();
  NETC.ep?.close();
  for(const peer of [...NETH.peers.values()])peer.ep.close();
  MPS.manualEp?.close();
  location.href=location.href.split('?')[0].split('#')[0];
}
