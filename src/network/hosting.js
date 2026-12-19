// ---------------------------------------------------------------- host
function mpsHost(o){o=o||{};if(MPS.role)return;MPS.role='host';MPS.mode=o.mode==='pvp'?'pvp':'coop';MPS.ff=o.ff!=null?!!o.ff:MPS.mode==='pvp';MPS.nohost=!!o.nohost;
  MPS.transport=o.transport||'peerjs';MPS.reqRoom=!!o.room;MPS.room=mpsNorm(o.room)||mpsCode();MPS.t0=performance.now();
  try{if(typeof MPL!=='undefined')MPL.open=false;}catch(e){}MP.on=false;if(state==='title'||state==='over')startGame(false);// (MP.on first would add a local keyboard P2)
  MP.on=true;MP.mode=MPS.mode;MP.ff=MPS.ff;NET.role='host';NET.headless=MPS.nohost;NET.room=MPS.room;
  try{if(typeof PTA!=='undefined'&&PTA.pause)PTA.pause.freezeSim=false;}catch(e){}
  mpsLog('host '+MPS.mode+(MPS.ff?' ff':'')+(MPS.nohost?' no-player':'')+' via '+MPS.transport);mpsNetBtn(true);
  if(MPS.transport==='peerjs'){mpsLanPrime();mpsBrokerHost(MPS.room,0);}else{MPS.state='hosting';if(MPS.transport==='manual')return mpsManualHost();}
  if(o.showRoom&&MPS.transport==='peerjs')mpsShow('room');}
async function mpsBrokerHost(code,tries){MPS.state='broker';try{await mpsLoadPeer();}catch(e){mpsFail('broker',String(e.message||e));return;}
  if(MPS.role!=='host'||MPS.transport!=='peerjs'||MPS.noRetry)return;
  let pk;try{pk=new Peer(MPS_PREFIX+code,mpsPeerOpts());}catch(e){mpsFail('nowebrtc');return;}MPS.peer=pk;let opened=false;
  const to=setTimeout(()=>{if(!opened&&MPS.peer===pk){mpsDestroyPeer(pk);mpsFail('broker','No answer from the room server in 12 seconds.');}},12000);
  pk.on('open',()=>{if(MPS.peer!==pk)return;opened=true;clearTimeout(to);MPS.room=NET.room=code;MPS.state='hosting';mpsLog('room '+code+' is open');if(MPS.ui&&MPS.ui.screen==='room')mpsShow('room');});
  pk.on('error',err=>{if(MPS.peer!==pk)return;const t=err&&err.type||'error';mpsLog('broker error: '+t);
    if(!opened&&t==='unavailable-id'){clearTimeout(to);mpsDestroyPeer(pk);if(MPS.reqRoom||tries>=4)mpsFail('taken');else mpsBrokerHost(mpsCode(),tries+1);return;}
    if(!opened&&/network|server-error|socket-error|socket-closed|ssl-unavailable|browser-incompatible|invalid-key/.test(t)){clearTimeout(to);mpsDestroyPeer(pk);mpsFail(t==='browser-incompatible'?'nowebrtc':'broker');}});
  pk.on('disconnected',()=>{if(MPS.peer===pk&&!pk.destroyed){mpsLog('broker link dropped, retrying');setTimeout(()=>{try{if(MPS.peer===pk&&pk.disconnected&&!pk.destroyed)pk.reconnect();}catch(e){}},2500);}});
  pk.on('connection',conn=>MPS.peer===pk?mpsHostIncoming(conn,pk):conn.close());}
function mpsHostIncoming(conn,pk=MPS.peer){let ok=false;mpsLog('player '+conn.peer.slice(0,6)+' connecting');dgReset('host');dgStep('player '+conn.peer.slice(5,11)+' knocked (their offer came through the room server)');const tJ=performance.now();dgAttach(()=>conn.peerConnection,'peer connection made',0,()=>tJ+MPS_JOIN_MS-500);
  const dch=setInterval(()=>{if(conn.dataChannel){MPS_DG.ch=conn.dataChannel;clearInterval(dch);}},100);setTimeout(()=>clearInterval(dch),MPS_JOIN_MS);
  const fail=why=>{if(ok)return;ok=true;clearTimeout(t);clearInterval(w);clearInterval(dch);if(MPS.peer!==pk)return;mpsLanRelease();MPS.failedJoins++;MPS_DG.fail=why;dgErr('join attempt failed: '+dgFailMsg());MPS_DG.closeTag='game (host join deadline)';mpsLog('player '+conn.peer.slice(0,6)+' could not connect ('+why+')');
    try{msg("A PLAYER TRIED TO JOIN BUT THE CONNECTION FAILED (STRICT NETWORK?)",'#fa8',4);}catch(e){}try{conn.close();}catch(e){}};
  const t=setTimeout(()=>fail(MPS_DG.iceFailAt?'ice failed':'timeout'),MPS_JOIN_MS),w=setInterval(()=>{const pc=conn.peerConnection;if(pc&&pc.signalingState==='closed')fail('closed');},500);   // ICE 'failed' alone no longer ends it early (see dgHold)
  conn.on('open',()=>{if(ok)return;ok=true;clearTimeout(t);clearInterval(w);clearInterval(dch);if(MPS.peer!==pk)return;dgStep('data channel open');mpsHostAccept(conn.peer,mpsConnEndpoint(conn));});}
function mpsHostAccept(id,ep){mpsLanRelease();const P=netHostAddPeer(id,ep,{kind:ep.kind});P.cap=mpsMaxRemotes();   // capacity is checked at hello, AFTER the reconnect token is resolved (a returning player may be replacing its own silent link)
  mpsLog('player '+String(id).slice(0,6)+' connected ('+ep.kind+')');
  if(MPS.ui&&MPS.ui.screen==='room')mpsHide();}
NET.onPeerDrop=(P,q)=>{q=q||P.q;if(P.rej)return;mpsLog((q?q.mpName:'player')+' left');try{if(q&&state==='play')msg(q.mpName+' DISCONNECTED (CAN REJOIN WITH THE SAME CODE)','#fc8',3);}catch(e){}};
function mpsKick(id){const P=NETH.peers.get(id);if(P)netHostReject(P,3);}
// copy-paste host: one offer per joiner
async function mpsManualHost(){if(MPS.role!=='host')return mpsHost({transport:'manual',mode:MPS.mode,ff:MPS.ff,nohost:MPS.nohost});else{MPS.transport='manual';MPS.state='hosting';MPS.err=null;mpsDestroyPeer();}
  await mpsLanPrime();dgReset('copy-paste host');const ep=mpsManualEndpoint(),id='m'+(++MPS.manualN);MPS.manualEp=ep;dgWatch(ep.pc,'peer connection made');mpsShow('manual-host',{offer:'',busy:true});
  try{await ep.pc.setLocalDescription(await ep.pc.createOffer());await mpsGather(ep.pc,15000);
    const sdp=ep.pc.localDescription.sdp,n=dgSdpCount(sdp);const code=await mpsPack({t:'o',v:NET.ver,b:BUILD_ID,gv:GAME_VERSION,sdp});dgStep('offer code ready ('+n+' addresses, '+code.length+' characters)');MPS.manualOffer=code;MPS.manualOfferN=n;mpsShow('manual-host',{offer:code,n});}catch(e){mpsFail('manual',String(e.message||e));return;}
  ep.onopen(()=>{dgStep('data channel open');mpsHostAccept(id,ep);mpsShow('manual-host',{offer:'',done:true});});}
async function mpsManualHostAnswer(txt){const ep=MPS.manualEp;if(!ep)return;try{bvClearHost();}catch(e){}   // a new reply attempt: drop a stale TURNED AWAY notice (a fresh mismatch shows it again)
  try{const o=await mpsUnpack(txt);if(o.t!=='a')throw new Error('Paste the REPLY code from the joining player.');
    if(!bvCodeOk(o)){try{bvHostTurned({},o.gv||'',o.b||'');}catch(e){}
      // keep the current offer code, the reply field and CONNECT on screen (reply field starts empty) so the host can paste the right reply
      mpsShow('manual-host',{offer:MPS.manualOffer||'',n:MPS.manualOfferN|0,note:'A PLAYER ON A DIFFERENT VERSION WAS TURNED AWAY. Their reply code is from another build, so it was cleared. Paste the reply from a player on the same build. Every device must load the same game link.'});return;}
    dgStep('reply code pasted ('+dgSdpCount(o.sdp)+' addresses in it)');await ep.pc.setRemoteDescription({type:'answer',sdp:o.sdp});mpsShow('manual-host',{offer:'',waiting:true});
    let t0=performance.now();const vis=()=>{if(!document.hidden)t0=Math.max(t0,performance.now()-5000);};document.addEventListener('visibilitychange',vis);
    const w=setInterval(()=>{if(ep.open){clearInterval(w);document.removeEventListener('visibilitychange',vis);return;}const st=ep.pc.iceConnectionState;if(st==='closed'||performance.now()-t0>MPS_JOIN_MS){clearInterval(w);document.removeEventListener('visibilitychange',vis);MPS_DG.fail=MPS_DG.iceFailAt?'ice failed':'timeout';dgErr(dgFailMsg());MPS_DG.closeTag='game (copy-paste deadline)';try{ep.pc.close();}catch(e){}mpsFail('ice');}},500);}
  catch(e){// any bad reply: keep the current offer code, the reply field and CONNECT (reply field starts empty) so the host can paste again
    const k=await mpsCodeKind(txt);let warn;
    if(k==='empty')warn='NOTHING WAS PASTED - PASTE THE OTHER PLAYER\u2019S REPLY CODE';
    else if(k==='o')warn='THAT\u2019S A HOST CODE (MAYBE YOUR OWN) - PASTE THE OTHER PLAYER\u2019S REPLY';
    else if(k==='a')warn='THAT REPLY COULD NOT BE USED - ASK THE OTHER PLAYER TO COPY IT AGAIN IN FULL';
    else warn='CODE NOT RECOGNISED - CHECK IT WAS COPIED IN FULL';
    if(MPS.manualOffer)mpsShow('manual-host',{offer:MPS.manualOffer,n:MPS.manualOfferN|0,warn});else mpsShow('manual-host',{offer:'',note:String(e.message||e)});}}
// classify a pasted copy-paste code: 'empty', or its type 'o' (host offer) / 'a' (guest reply), or 'bad' (garbage / truncated / not ours)
async function mpsCodeKind(txt){if(!String(txt||'').trim())return 'empty';try{const o=await mpsUnpack(txt);return o&&o.t||'bad';}catch(e){return 'bad';}}
