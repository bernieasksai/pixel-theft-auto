// ---------------------------------------------------------------- client
function mpsJoin(code,o){o=o||{};code=mpsNorm(code);if(MPS.role)return;if(code.length!==MPS_LEN&&(o.transport||'peerjs')==='peerjs'){mpsShow('join');return;}
  MPS.role='client';MPS.room=code;MPS.transport=o.transport||'peerjs';NET.role='client';NETC.token=mpsToken(MPS.room);MPS.t0=performance.now();MPS.noRetry=false;
  mpsLog('join '+code+' via '+MPS.transport);mpsShow('connecting');mpsNetBtn(true);mpsDial(false);}
async function mpsDial(retry){const again=why=>{mpsLog('connect failed: '+why);if(retry){MPS.state='reconnecting';setTimeout(mpsRetry,3000);}else mpsFail(why);};
  if(MPS.transport==='bridge'){dgReset('join');dgStep('test bridge: asking host '+MPS.room);const e=mpsBridgeEp('host');let ok=false;e.onopen(()=>{ok=true;dgStep('test bridge link open');mpsClientUp(e);});try{window.PTA_BRIDGE_OUT('host',-1,MPS.room);}catch(x){again('nobridge');return;}
    setTimeout(()=>{if(!ok){e.close();again('ice');}},6000);return;}
  if(MPS.transport==='manual'){mpsShow('manual-join',{});return;}
  MPS.state='broker';
  if(!MPS.peer||MPS.peer.destroyed){try{await mpsLoadPeer();}catch(e){again('broker');return;}
    try{MPS.peer=new Peer(mpsPeerOpts());}catch(e){mpsFail('nowebrtc');return;}const pk=MPS.peer;
    pk.on('error',err=>{const t=err&&err.type||'error';mpsLog('broker error: '+t);if(MPS.peer!==pk)return;
      if(t==='peer-unavailable'){if(MPS.dialing){MPS.dialing.fail('nocode');}return;}
      if(!pk.open&&/network|server-error|socket-error|socket-closed|ssl-unavailable|invalid-key/.test(t)){if(MPS.dialing)MPS.dialing.fail('broker');else again('broker');}
      if(t==='browser-incompatible')mpsFail('nowebrtc');});
    pk.on('disconnected',()=>{if(MPS.peer===pk&&!pk.destroyed)setTimeout(()=>{try{if(pk.disconnected&&!pk.destroyed)pk.reconnect();}catch(e){}},2500);});
    const opened=await new Promise(res=>{if(pk.open)return res(true);const t=setTimeout(()=>res(false),12000);pk.on('open',()=>{clearTimeout(t);res(true);});pk.on('error',()=>{if(!pk.open){clearTimeout(t);res(false);}});});
    if(!opened){try{pk.destroy();}catch(e){}MPS.peer=null;again('broker');return;}}
  else if(MPS.peer.disconnected){try{MPS.peer.reconnect();}catch(e){}}
  MPS.state=retry?'reconnecting':'connecting';await mpsLanPrime();dgReset('join');if(MPS.lan)dgStep('local Wi-Fi mode '+(MPS.lanOk?'on':'on, but no mic permission'));dgStep('room server reached, asking host '+MPS.room);const tJ=performance.now();const conn=MPS.peer.connect(MPS_PREFIX+MPS.room,{reliable:true,serialization:'raw'});let done=false;dgAttach(()=>conn.peerConnection,'peer connection made',0,()=>tJ+MPS_JOIN_MS-500);
  const dch=setInterval(()=>{if(conn.dataChannel){MPS_DG.ch=conn.dataChannel;clearInterval(dch);}},100);setTimeout(()=>clearInterval(dch),MPS_JOIN_MS);
  const D=MPS.dialing={fail:why=>{if(done)return;done=true;MPS_DG.fail=why;dgErr(why==='ice'?dgFailMsg():why);MPS_DG.closeTag='game (join deadline)';clearTimeout(t);clearInterval(w);MPS.dialing=null;try{conn.close();}catch(e){}if(why==='nocode'&&retry)again('ice');else again(why);}};
  const t=setTimeout(()=>D.fail('ice'),MPS_JOIN_MS),w=setInterval(()=>{const pc=conn.peerConnection;if(pc&&pc.signalingState==='closed')D.fail('ice');},500);   // a 15 s ICE 'failed' waits for the deadline
  conn.on('open',()=>{if(done)return;done=true;clearTimeout(t);clearInterval(w);MPS.dialing=null;dgStep('data channel open');mpsClientUp(mpsConnEndpoint(conn));});}
function mpsClientUp(ep){MPS.state='joining';mpsLog('link up ('+ep.kind+'), saying hello');ep.onclose(()=>mpsClientLost(ep));
  if(!NETC.on){if(state==='title'||state==='over'){try{MPL.open=false;}catch(e){}startGame(false);}netClientStart(ep);}else netClientSetEp(ep);}
NET.onWelcome=()=>{if(MPS.noRetry||MPS.state==='error')return;MPS.state='connected';mpsLanRelease();dgStep('host said welcome: in the game');MPS.reconnect.on=false;MPS.wT=performance.now();if(MPS.ui&&/connecting|reconnecting|manual-join/.test(MPS.ui.screen))mpsHide();
  mpsLog('welcome: P'+(NETC.slot+1)+' eid '+NETC.eid);try{msg('JOINED ROOM '+MPS.room+' AS P'+(NETC.slot+1)+((NETC.mode&1)?'  (PVP)':'  (CO-OP)'),'#8f8',3);}catch(e){}};
NET.onReject=why=>{if(why===2){if(typeof BV!=='undefined')BV.guest={mine:bvMine(),host:bvLabel(null)};   // older host, no version info: never reuse an earlier attempt's host version
MPS.noRetry=true;MPS.reconnect.on=false;mpsLog('version mismatch');mpsFail('version');try{NETC.ep&&NETC.ep.close();}catch(e){}return;}if(why===5){MPS.noRetry=true;MPS.reconnect.on=false;mpsLog('host started a new game');mpsFail(MPS.transport==='manual'?'newgamem':'newgame');try{NETC.ep&&NETC.ep.close();}catch(e){}return;}if(why===4){try{if(typeof HB!=='undefined')HB.lost=false;}catch(e){}MPS.noRetry=true;MPS.reconnect.on=false;mpsLog('replaced by another tab');mpsFail('replaced');try{NETC.ep&&NETC.ep.close();}catch(e){}return;}MPS.noRetry=true;mpsLog('rejected: '+why);mpsFail('reject',NET_REJ[why]||'Refused by the host.');};
function mpsClientLost(ep){if(typeof HB!=='undefined'&&HB.lost&&MPS.state==='losthb')return;if(NETC.ep!==ep||MPS.noRetry||MPS.state==='error')return;mpsLog('link lost');MPS.state='reconnecting';MPS.reconnect={on:true,until:performance.now()+60000,tries:0};
  if(MPS.transport==='manual'){mpsFail('lost');return;}mpsShow('reconnecting');setTimeout(mpsRetry,1500);}
function mpsRetry(){if(!MPS.reconnect.on||MPS.state==='connected')return;if(performance.now()>MPS.reconnect.until){MPS.reconnect.on=false;mpsFail('lost');return;}MPS.reconnect.tries++;if(MPS.ui&&MPS.ui.screen==='reconnecting')mpsShow('reconnecting');mpsDial(true);}
async function mpsManualJoinOffer(txt){try{bvClearGuest();}catch(e){}   // a new offer attempt: drop a stale DIFFERENT GAME VERSIONS banner (a fresh mismatch shows it again)
  try{const o=await mpsUnpack(txt);if(o.t!=='o')throw new Error("Paste the HOST's code (it starts with PTA1).");if(!bvCodeOk(o)){bvGuestBadOffer({ver:o.v,gv:o.gv||'',bid:o.b||''});return;}
    try{if(MPS.peer)MPS.peer.destroy();}catch(e){}MPS.peer=null;MPS.err=null;MPS.noRetry=false;MPS.state='connecting';dgReset('copy-paste join');dgStep('host code pasted ('+dgSdpCount(o.sdp)+' addresses in it)');
    MPS.role='client';NET.role='client';MPS.transport='manual';NETC.token=mpsToken('');mpsNetBtn(true);await mpsLanPrime();const ep=mpsManualEndpoint();MPS.manualEp=ep;dgWatch(ep.pc,'peer connection made');
    await ep.pc.setRemoteDescription({type:'offer',sdp:o.sdp});await ep.pc.setLocalDescription(await ep.pc.createAnswer());await mpsGather(ep.pc,15000);
    const sdp=ep.pc.localDescription.sdp,n=dgSdpCount(sdp);const code=await mpsPack({t:'a',v:NET.ver,b:BUILD_ID,gv:GAME_VERSION,sdp});dgStep('reply code ready ('+n+' addresses, '+code.length+' characters)');mpsShow('manual-join',{reply:code,n});ep.onopen(()=>{dgStep('data channel open');mpsClientUp(ep);});
    // The guest can't see when the host pastes the reply, so it waits MPS_MANUAL_WAIT for the host (about the host's own 20 s ICE limit) and shows a countdown;
    // touching the reply screen (COPY REPLY, selecting the text) restarts it so a person relaying the code by chat isn't cut off. ICE failure ends it at once.
    MPS.manualDeadline=performance.now()+MPS_MANUAL_WAIT;let hidAt=0;const vis=()=>{if(document.hidden)hidAt=performance.now();else{if(hidAt)MPS.manualDeadline+=performance.now()-hidAt;hidAt=0;MPS.manualDeadline=Math.max(MPS.manualDeadline,performance.now()+15000);}};document.addEventListener('visibilitychange',vis);
    const w=setInterval(()=>{if(document.hidden)return;if(ep.open||MPS.state==='connected'){clearInterval(w);return;}const left=MPS.manualDeadline-performance.now(),c=document.getElementById('mpsCount');
      if(c)c.textContent='Giving up in '+Math.max(0,Math.ceil(left/1000))+' s (touch COPY REPLY to wait longer)';
      if(left<=0){clearInterval(w);document.removeEventListener('visibilitychange',vis);MPS_DG.fail=MPS_DG.iceFailAt?'ice failed':'timeout';dgErr(dgFailMsg());MPS_DG.closeTag='game (copy-paste deadline)';try{ep.pc.close();}catch(e){}mpsFail('ice');}},500);}
  catch(e){// bad offer: stay on JOIN BY COPY-PASTE (paste field starts empty) with a specific warning
    const k=await mpsCodeKind(txt);let warn;
    if(k==='empty')warn='NOTHING WAS PASTED - PASTE THE CODE THE HOST SENT YOU';
    else if(k==='a')warn='THAT\u2019S A REPLY CODE - PASTE THE CODE THE HOST SENT YOU';
    else if(k==='o')warn='THAT HOST CODE COULD NOT BE USED - ASK THE HOST TO COPY IT AGAIN IN FULL';
    else warn='CODE NOT RECOGNISED - CHECK IT WAS COPIED IN FULL';
    mpsShow('manual-join',{warn});}}
function mpsLeave(){try{if(MPS.peer)MPS.peer.destroy();}catch(e){}try{for(const e of MPS_BR.values())e.close();}catch(e){}location.href=location.href.split('?')[0].split('#')[0];}
