// ---------------------------------------------------------------- connection diagnostics (lobby / connecting / error screens and the NET panel; never drawn in plain gameplay)
// Tracks the signalling step reached, the live ICE / connection / channel states, local+remote candidate types and the selected pair, so a failed
// real-device attempt can be read off the screen (large text) and copied with COPY DIAGNOSTICS.
const MPS_DG={on:false,role:'',steps:[],pc:null,ch:null,loc:{},rem:{},seen:new Set(),pair:'',err:'',t0:0,fail:'',list:{loc:[],rem:[]},added:0,addErr:[],pairsT:[],closedBy:'',iceFailAt:0,closeTag:''};
function dgZero(){return{host:0,mdns:0,srflx:0,prflx:0,relay:0,tcp:0};}
function dgReset(role){Object.assign(MPS_DG,{on:true,role,steps:[],pc:null,ch:null,loc:dgZero(),rem:dgZero(),seen:new Set(),pair:'',err:'',fail:'',t0:performance.now(),list:{loc:[],rem:[]},added:0,addErr:[],pairsT:[],pairs:0,closedBy:'',iceFailAt:0,closeTag:''});}
function dgStep(s){if(!MPS_DG.on)dgReset(MPS.role||'');const L=MPS_DG.steps;const t=((performance.now()-MPS_DG.t0)/1000).toFixed(1)+'s '+s;if(L.length&&L[L.length-1].slice(L[L.length-1].indexOf(' ')+1)===s)return;L.push(t);if(L.length>40)L.splice(0,L.length-40);}
function dgErr(s){if(!MPS_DG.on)return;MPS_DG.err=String(s).slice(0,240);dgStep('ERROR: '+MPS_DG.err);}
function dgCand(side,c){const s=typeof c==='string'?c:(c&&c.candidate)||'';if(!s||!/candidate/.test(s))return;const k=side+'|'+s.replace(/^a=/,'').trim();if(MPS_DG.seen.has(k))return;MPS_DG.seen.add(k);
  const f=s.replace(/^a=/,'').trim().split(/\s+/),m=/ typ (\w+)/.exec(s);let t=m?m[1]:'host';const addr=f[4]||'';if(t==='host'&&/\.local$/i.test(addr))t='mdns';
  const o=MPS_DG[side];o[t]=(o[t]||0)+1;if(/ tcp /i.test(s))o.tcp++;const L=MPS_DG.list[side];if(L.length<10)L.push(t+' '+dgAddr(addr)+(/ tcp /i.test(s)?' tcp':''));}
// address class for the readout: v4/v6, private / CGNAT (carrier) / link-local / public; public addresses are partly masked
function dgAddr(a){a=String(a||'');if(/\.local$/i.test(a))return 'mdns(.local)';if(a.includes(':')){const l=a.toLowerCase();const c=/^fe80/.test(l)?'v6 link-local':/^f[cd]/.test(l)?'v6 private':/^::1$/.test(l)?'v6 loopback':'v6 public';return c+' '+(c==='v6 public'?l.split(':').slice(0,2).join(':')+':\u2026':l.split('%')[0]);}
  const q=a.split('.').map(Number);if(q.length!==4||q.some(isNaN))return a.slice(0,24);const pv=q[0]===10||(q[0]===172&&q[1]>=16&&q[1]<32)||(q[0]===192&&q[1]===168),cg=q[0]===100&&q[1]>=64&&q[1]<128,ll=q[0]===169&&q[1]===254,lo=q[0]===127,z=q[0]===0;
  return pv?'v4 private '+a:cg?'v4 carrier(CGNAT) '+a:ll?'v4 link-local '+a:lo?'v4 loopback':z?'v4 0.0.0.0':'v4 public '+q[0]+'.'+q[1]+'.x.x';}
function dgSdp(side,sdp){for(const l of String(sdp||'').split(/\r?\n/))if(l.startsWith('a=candidate:'))dgCand(side,l.slice(2));}
function dgSdpCount(sdp){return (String(sdp||'').match(/^a=candidate:/gm)||[]).length;}
function dgWatch(pc,label){if(!pc)return;MPS_DG.pc=pc;if(pc._dg)return;pc._dg=1;dgStep(label);
  pc.addEventListener('icecandidate',e=>{if(e.candidate&&e.candidate.candidate)dgCand('loc',e.candidate);else dgStep('my addresses: all found');});
  pc.addEventListener('icegatheringstatechange',()=>dgStep('address search: '+pc.iceGatheringState));
  pc.addEventListener('iceconnectionstatechange',()=>{const st=pc.iceConnectionState;dgStep('ICE '+st);if(st==='failed'&&!MPS_DG.iceFailAt)MPS_DG.iceFailAt=performance.now();if(st==='connected'||st==='completed')MPS_DG.iceFailAt=0;});
  pc.addEventListener('connectionstatechange',()=>dgStep('connection '+pc.connectionState));
  pc.addEventListener('datachannel',e=>{if(!MPS_DG.ch)MPS_DG.ch=e.channel;});
  try{const a=pc.addIceCandidate;pc.addIceCandidate=function(c){try{if(c)dgCand('rem',c);}catch(x){}const p=a.apply(pc,arguments);try{Promise.resolve(p).then(()=>{if(c&&(c.candidate||typeof c==='string'))MPS_DG.added++;},e=>{const m=(e&&(e.name+': '+e.message))||String(e);MPS_DG.addErr.push(m.slice(0,120));dgStep('addIceCandidate error: '+m.slice(0,80));});}catch(x){}return p;};}catch(x){}
  try{const cl=pc.close;pc.close=function(){if(pc.signalingState!=='closed'){const ice=pc.iceConnectionState;MPS_DG.closedBy=(MPS_DG.closeTag||(MPS.transport==='peerjs'?'PeerJS library (it closes the link when ICE fails)':'unknown'))+' at '+((performance.now()-MPS_DG.t0)/1000).toFixed(1)+' s, ICE was '+ice;dgStep('link closed by '+MPS_DG.closedBy);}return cl.apply(pc,arguments);};}catch(x){}
  try{const l=pc.setLocalDescription;pc.setLocalDescription=function(){const p=l.apply(pc,arguments);Promise.resolve(p).then(()=>dgStep('my '+((pc.localDescription&&pc.localDescription.type)||'description')+' made'),e=>dgErr('setLocalDescription: '+(e&&e.message||e)));return p;};}catch(x){}
  try{const r=pc.setRemoteDescription;pc.setRemoteDescription=function(d){try{if(d)dgSdp('rem',d.sdp);}catch(x){}const p=r.apply(pc,arguments);Promise.resolve(p).then(()=>dgStep('their '+((d&&d.type)||'description')+' received'),e=>dgErr('setRemoteDescription: '+(e&&e.message||e)));return p;};}catch(x){}}
// a PeerJS connection creates its RTCPeerConnection a moment later: poll for it
function dgAttach(get,label,ms,hold){const t0=performance.now(),w=setInterval(()=>{let pc=null;try{pc=get();}catch(e){}if(pc){clearInterval(w);dgWatch(pc,label);if(hold)dgHold(pc,hold);}else if(performance.now()-t0>(ms||20000))clearInterval(w);},10);}
// PeerJS closes the RTCPeerConnection the moment ICE reports 'failed' (browsers declare a pair dead after ~15 s without a STUN answer). Keep it open
// until the game's own join deadline instead, so late candidates (slow .local lookups, a second network) still get a chance; the game closes it at the deadline.
function dgHold(pc,until){const f=pc.oniceconnectionstatechange;if(typeof f!=='function')return;pc.oniceconnectionstatechange=function(ev){if(pc.iceConnectionState==='failed'&&performance.now()<until()){dgStep('ICE failed early: keeping the link open until the join deadline');return;}return f.apply(this,arguments);};}
// what ended an attempt, with the real elapsed time and state (not just the deadline)
function dgFailMsg(deadlineMs){const pc=MPS_DG.pc,now=((performance.now()-MPS_DG.t0)/1000).toFixed(1),st=pc?pc.iceConnectionState:'not started';
  if(MPS_DG.iceFailAt)return 'ICE failed after '+((MPS_DG.iceFailAt-MPS_DG.t0)/1000).toFixed(1)+' s (no address pair answered); gave up at '+now+' s';
  if(pc&&st==='closed')return 'link was closed after '+now+' s'+(MPS_DG.closedBy?' by '+MPS_DG.closedBy:'');
  return 'no direct path after '+now+' s (ICE '+st+(pc&&pc.connectionState?', connection '+pc.connectionState:'')+')';}
async function dgPoll(){const pc=MPS_DG.pc;if(!MPS_DG.on||!pc)return;try{if(pc.localDescription)dgSdp('loc',pc.localDescription.sdp);if(pc.remoteDescription)dgSdp('rem',pc.remoteDescription.sdp);}catch(e){}
  if(!pc.getStats||pc.signalingState==='closed')return;try{const st=await pc.getStats();let sel=null;const C={};
    st.forEach(r=>{if(r.type==='local-candidate'||r.type==='remote-candidate')C[r.id]=r;if(r.type==='transport'&&r.selectedCandidatePairId)sel=r.selectedCandidatePairId;});
    if(!sel)st.forEach(r=>{if(r.type==='candidate-pair'&&r.state==='succeeded'&&(r.nominated||r.selected))sel=r.id;});
    st.forEach(r=>{if(r.type==='remote-candidate'&&r.candidateType==='prflx'&&!MPS_DG.seen.has('rp|'+r.id)){MPS_DG.seen.add('rp|'+r.id);MPS_DG.rem.prflx++;}});
    let pairs=0,inprog=0;const T=[];st.forEach(r=>{if(r.type==='candidate-pair'){pairs++;if(r.state==='in-progress'||r.state==='waiting')inprog++;const lc=C[r.localCandidateId]||{},rc=C[r.remoteCandidateId]||{};
      const fam=c=>c.address||c.ip?(String(c.address||c.ip).includes(':')?'v6':/\.local$/i.test(String(c.address||c.ip))?'mdns':'v4'):'?';
      T.push({l:(lc.candidateType||'?')+' '+fam(lc),r:(rc.candidateType||'?')+' '+fam(rc),state:r.state||'?',nom:!!r.nominated,rqOut:r.requestsSent|0,rsIn:r.responsesReceived|0,rqIn:r.requestsReceived|0,rsOut:r.responsesSent|0});}});
    MPS_DG.pairs=pairs;MPS_DG.pairsChecking=inprog;MPS_DG.pairsT=T.slice(0,8);
    if(sel){const p=st.get?st.get(sel):null;const pr=p||[...st.values()].find(r=>r.id===sel);if(pr){const lc=C[pr.localCandidateId]||{},rc=C[pr.remoteCandidateId]||{};
      MPS_DG.pair=(lc.candidateType||'?')+' '+(lc.protocol||'')+'  to  '+(rc.candidateType||'?')+' '+(rc.protocol||'')+(pr.currentRoundTripTime?'  rtt '+Math.round(pr.currentRoundTripTime*1000)+' ms':'');}}}catch(e){}}
setInterval(()=>{dgPoll();const el=document.getElementById('mpsDiag');if(el)el.textContent=dgText(true);},700);
const dgN=o=>'host '+(o.host|0)+'  mdns '+(o.mdns|0)+'  srflx '+(o.srflx|0)+'  relay '+(o.relay|0)+(o.prflx?'  prflx '+o.prflx:'');
function dgHint(){const D=MPS_DG,L=D.loc,R=D.rem,pc=D.pc;if(!pc)return MPS.transport==='bridge'?'TEST BRIDGE (NO WEBRTC)':'';
  const st=pc.iceConnectionState,lt=(L.host+L.mdns+L.srflx+L.relay),rt=(R.host+R.mdns+R.srflx+R.relay+R.prflx);
  if(st==='connected'||st==='completed')return 'CONNECTED DIRECTLY';
  if(!lt&&pc.iceGatheringState==='complete')return 'THIS DEVICE FOUND NO NETWORK ADDRESSES (WEBRTC BLOCKED?)';
  if(!L.srflx&&pc.iceGatheringState==='complete')return 'NO STUN ANSWER: UDP TO THE INTERNET LOOKS BLOCKED';
  if(!rt&&pc.remoteDescription)return 'NO ADDRESSES RECEIVED FROM THE OTHER DEVICE';
  const T=D.pairsT||[];if((st==='failed'||st==='disconnected'||st==='closed'||D.fail)&&T.length&&T.every(t=>t.rsIn===0)&&T.some(t=>t.rqOut>0))return 'CHECKS WERE SENT BUT NEVER ANSWERED: THE OTHER DEVICE IS NOT REACHABLE AT THE ADDRESSES IT GAVE'+(MPS.lan?'':'. TRY LOCAL WI-FI MODE ON BOTH DEVICES');
  if(st==='failed'||st==='disconnected'||st==='closed'||D.fail){if(!L.host&&!R.host&&(L.mdns||R.mdns))return 'BOTH DEVICES HID THEIR WI-FI ADDRESS (.local NAMES). IF .local CAN\u2019T BE LOOKED UP AND THE ROUTER WON\u2019T LOOP BACK, ONLY A RELAY (TURN) CAN CONNECT';
    if(L.host+L.mdns&&R.host+R.mdns)return 'BOTH SIDES SENT WI-FI ADDRESSES BUT NO PATH WORKED: THE WI-FI MAY BLOCK DEVICE-TO-DEVICE TRAFFIC (CLIENT ISOLATION) OR .local NAMES DON\u2019T RESOLVE';
    return 'NO DIRECT PATH FOUND'+((L.mdns||R.mdns)&&!MPS.lan?'. TRY LOCAL WI-FI MODE ON BOTH DEVICES':'');}
  return st==='checking'?'TRYING ADDRESS PAIRS\u2026':'';}
function dgText(big){const D=MPS_DG,pc=D.pc,ch=D.ch;if(!D.on)return 'NO CONNECTION ATTEMPT YET';const L=[];
  L.push('STEP: '+(D.steps.length?D.steps[D.steps.length-1].replace(/^[\d.]+s /,''):'-'));
  if(pc){L.push('GATHERING: '+pc.iceGatheringState+'   ICE: '+pc.iceConnectionState);L.push('CONNECTION: '+(pc.connectionState||'n/a')+'   CHANNEL: '+(ch?ch.readyState:'none yet'));}
  else L.push('TRANSPORT: '+(MPS.transport||'-')+'   (no WebRTC link yet)');
  L.push('MINE:   '+dgN(D.loc));L.push('THEIRS: '+dgN(D.rem));if(MPS.lan)L.push('LOCAL WI-FI MODE: ON'+(MPS.lanOk===false?' (MIC PERMISSION REFUSED)':MPS.lanOk?' (permission granted)':''));
  if(D.list.loc.length)L.push('MY ADDRS: '+D.list.loc.slice(0,5).join(' | '));if(D.list.rem.length)L.push('THEIR ADDRS: '+D.list.rem.slice(0,5).join(' | '));
  if(pc)L.push('ADDED THEIR ADDRS: '+D.added+' ok'+(D.addErr.length?', '+D.addErr.length+' ERRORS: '+D.addErr[0]:''));
  L.push('PAIR: '+(D.pair||'none yet')+(D.pairs?'   ('+D.pairs+' pairs tried)':''));
  for(const t of (D.pairsT||[]).slice(0,big?4:8))L.push('  '+t.l+' \u2192 '+t.r+'  '+t.state.toUpperCase()+(t.nom?' NOM':'')+'  checks sent '+t.rqOut+' answered '+t.rsIn+' | got '+t.rqIn+' replied '+t.rsOut);
  if(D.closedBy)L.push('CLOSED BY: '+D.closedBy);
  const h=dgHint();if(h)L.push('\u2192 '+h);if(D.err)L.push('LAST ERROR: '+D.err);
  if(!big){L.push('--- steps ---');L.push(...D.steps);}return L.join('\n');}
function dgReport(){const S=(()=>{try{return mpsStatus();}catch(e){return{};}})();return ['PIXEL THEFT AUTO connection diagnostics',new Date().toISOString(),navigator.userAgent,'role '+(MPS.role||'-')+' / '+MPS_DG.role+'  transport '+MPS.transport+'  room '+(MPS.room||'-')+'  state '+MPS.state+'  net v'+NET.ver,
  'ICE servers: '+MPS_ICE.iceServers.map(s=>[].concat(s.urls).join(',')).join(' | '),dgText(false),'--- log ---',...(MPS.log||[]).slice(-20),'error: '+(S.error?S.error.title+' / '+S.error.text:'none')].join('\n');}
// copy text robustly: async clipboard API (needs a tap; may be refused) then a selected-textarea execCommand fallback (iOS Safari needs setSelectionRange on an editable field)
function mpsCopyText(text,btn,label){const done=ok=>{if(btn){btn.textContent=ok?'COPIED \u2713':'SELECT AND COPY BY HAND';setTimeout(()=>{try{btn.textContent=label;}catch(e){}},2500);}};
  const fb=()=>{let ok=false;try{const t=document.createElement('textarea');t.value=text;t.setAttribute('style','position:fixed;left:0;top:0;width:2em;height:2em;opacity:0;font-size:16px');document.body.appendChild(t);t.focus();t.select();try{t.setSelectionRange(0,text.length);}catch(e){}ok=document.execCommand('copy');t.remove();}catch(e){}done(ok);};
  try{if(navigator.clipboard&&navigator.clipboard.writeText&&window.isSecureContext!==false){navigator.clipboard.writeText(text).then(()=>done(true),fb);return;}}catch(e){}fb();}
function mpsShareText(text,title){try{if(navigator.share){navigator.share({title:title||'Pixel Theft Auto',text}).catch(()=>{});return true;}}catch(e){}return false;}
function dgBox(){const box=mpsEl('div',{class:'diagwrap'});const pre=mpsEl('pre',{id:'mpsDiag',class:'diag'},[dgText(true)]);let b;b=mpsBtn('COPY DIAGNOSTICS',()=>mpsCopyText(dgReport(),b,'COPY DIAGNOSTICS'),'','mpsDiagCopy');
  box.appendChild(pre);box.appendChild(mpsEl('div',{class:'row'},[b]));return box;}
// plain base64 JSON: the compressed 'PTA1Z' form needed DecompressionStream('deflate-raw'), which older iPad Safari lacks
async function mpsPack(o){const j=JSON.stringify(o);return 'PTA1J'+btoa(unescape(encodeURIComponent(j)));}
async function mpsUnpack(raw){raw=String(raw||'');   // the code may arrive wrapped in other chat text, or split over lines by a messaging app
  const C=[],t=/PTA1[ZJ][A-Za-z0-9+\/=]+/.exec(raw),j=/PTA1[ZJ][A-Za-z0-9+\/=]+/.exec(raw.replace(/\s+/g,''));if(t)C.push(t[0]);if(j&&(!t||j[0]!==t[0]))C.push(j[0]);if(!C.length)C.push(raw.replace(/\s+/g,''));
  let err=null;for(const c of C){try{return await mpsUnpack1(c);}catch(e){err=err||e;}}throw err;}
async function mpsUnpack1(s){
  if(s.startsWith('PTA1Z')){if(typeof DecompressionStream==='undefined')throw new Error('This code came from an older build. Ask the other player to reload the game page and make a new code.');return JSON.parse(await new Response(new Blob([mpsUnB64(s.slice(5))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());}
  if(s.startsWith('PTA1J'))return JSON.parse(decodeURIComponent(escape(atob(s.slice(5)))));throw new Error('That is not a Pixel Theft Auto connection code.');}
// test transport: an automation harness provides window.PTA_BRIDGE_OUT(peer, rel 1/0 | -1 connect | -2 close, base64) and calls PTA_BRIDGE.open/recv/close
const MPS_BR=new Map();
// a replaced (stale) tab may have missed the 'replaced' notice while it was suspended: when it talks again, tell it again and close it
const MPS_REPLACED=new Set();
function mpsBridgeReplaced(peer){const w=new NW(4);w.u8(NM.reject);w.u8(4);try{window.PTA_BRIDGE_OUT(peer,1,mpsB64(w.out()));window.PTA_BRIDGE_OUT(peer,-2,'');}catch(x){}}
function mpsBridgeEp(peer){const e=new NetEndpoint('bridge:'+peer);e.kind='bridge';e.peer=peer;MPS_BR.set(peer,e);
  e._send=(buf,rel)=>{window.PTA_BRIDGE_OUT(peer,rel?1:0,mpsB64(buf));};
  e.close=()=>{
    if(e.closed)return;
    if(MPS_BR.get(peer)===e){
      MPS_BR.delete(peer);
      try{window.PTA_BRIDGE_OUT(peer,-2,'');}catch(x){}
    }
    e._emitClose();
  };return e;}
window.PTA_BRIDGE={recv(peer,rel,b){const e=MPS_BR.get(peer);if(e&&e.open)e._recv(mpsUnB64(b),{reliable:!!rel});else if(MPS.role==='host'&&MPS_REPLACED.has(peer))mpsBridgeReplaced(peer);},
  open(peer){if(MPS.role==='host'){MPS_REPLACED.delete(peer);const e=mpsBridgeEp(peer);e._emitOpen();mpsHostAccept(peer,e);}else{const e=MPS_BR.get(peer);if(e&&!e.open)e._emitOpen();}},
  close(peer){const e=MPS_BR.get(peer);if(e){MPS_BR.delete(peer);if(e.open)e._emitClose();}}};
