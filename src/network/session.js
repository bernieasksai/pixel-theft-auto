// v9rtc (p3a / MP phase 3): real online play.
//   Transport: WebRTC DataChannels behind the v9net Endpoint interface. One RTCPeerConnection per joiner, two channels:
//     reliable+ordered (PeerJS DataConnection, serialization 'raw') and unreliable+unordered (a negotiated channel id 900 on the same connection).
//   Signalling: the free PeerJS broker (0.peerjs.com) with short room codes (peer id 'pta3-' + CODE). STUN only, no TURN (yet).
//   Fallback: copy-paste offer/answer (no broker). Test transport 'bridge' lets an automation harness relay bytes between pages.
//   PeerJS 1.5.4 (MIT) is embedded as inert text (<script type="text/plain" id="pta-peerjs">) and only executed when online play starts,
//   so single player never loads it and works with no network at all.
//   URL hooks: ?host=1[&room=CODE][&mode=coop|pvp][&ff=0|1][&nohost=1]  ?join=CODE  [&bot=1] [&status=1] [&seed=N] [&transport=peerjs|manual|bridge] [&broker=host[:port]] [&turn=turn:H:P&turnuser=&turnpass=[&relay=1]]
//   Status for people: F2 / ` key or the NET button.  Status for agents: window.PTA_MP_STATUS (getter) or window.PTA_MP.status().
const RTCQ=(()=>{try{return new URLSearchParams(location.search);}catch(e){return null;}})();
const MPS_ALPHA='ACDEFHJKMNPRTWXY',MPS_LEN=5,MPS_PREFIX='pta3-';   // no look-alikes: B 8, I L 1, O Q 0, S 5, U V, Z 2, G 6
const MPS_ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}]};   // STUN only (no TURN relay yet); one server on the standard 3478 port in case 19302 is blocked
// test hook only (no relay ships with the game): &turn=turn:HOST:PORT&turnuser=U&turnpass=P adds a TURN server you run yourself, &relay=1 forces relay-only, to prove whether a relay fixes a network
try{const tu=RTCQ&&RTCQ.get('turn');if(tu){MPS_ICE.iceServers.push({urls:tu.split(','),username:RTCQ.get('turnuser')||'',credential:RTCQ.get('turnpass')||''});if(RTCQ.get('relay')==='1')MPS_ICE.iceTransportPolicy='relay';}}catch(e){}
const MPS={state:'idle',role:null,room:'',reqRoom:false,mode:'coop',ff:false,nohost:false,transport:'peerjs',peer:null,err:null,log:[],bot:false,statOpen:false,
  failedJoins:0,lastErr:'',reconnect:{on:false,until:0,tries:0},noRetry:false,ui:null,stat:null,netBtn:null,typed:'',manualN:0,t0:0,wT:0,roomShown:false};
function mpsLog(t){MPS.log.push(Math.round(performance.now()/100)/10+'s '+t);if(MPS.log.length>40)MPS.log.shift();}
function mpsCode(){let s='';for(let i=0;i<MPS_LEN;i++)s+=MPS_ALPHA[Math.floor(Math.random()*MPS_ALPHA.length)];return s;}  // Math.random: never the sim RNG
function mpsNorm(c){return String(c||'').toUpperCase().split('').filter(ch=>MPS_ALPHA.includes(ch)).join('').slice(0,MPS_LEN);}
// Rejoin token: kept in sessionStorage (this tab) AND localStorage keyed by room code (a fresh tab/session can take the same player back).
// A tab only adopts the localStorage token if no live tab owns it (heartbeat every 1 s, cleared on pagehide); the record expires with the rejoin window.
const MPS_REJOIN_MS=60000,MPS_MANUAL_WAIT=45000,MPS_JOIN_MS=40000;   // join attempts get 40 s: phones resolve .local names and retry STUN slowly, and Chrome only reports ICE 'failed' after ~30 s
function mpsNewTok(){return Math.random().toString(36).slice(2,10)+Date.now().toString(36);}
function mpsToken(room){let t=null;const key='pta_mp_toks_'+(room||''),oldKey='pta_mp_tok_'+(room||''),now=Date.now();
  try{t=sessionStorage.getItem('pta_mp_token_'+(room||''))||null;}catch(e){}
  // one recovery record PER TOKEN under the room: {token:{hb,live}}. Each live tab heartbeats only its own record.
  const load=()=>{let m={};try{m=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch(e){}
    try{const o=JSON.parse(localStorage.getItem(oldKey)||'null');if(o&&o.t&&!m[o.t]){m[o.t]={hb:o.hb,live:o.live};localStorage.removeItem(oldKey);}}catch(e){}
    for(const k in m)if(!(m[k]&&now-(m[k].hb||0)<MPS_REJOIN_MS))delete m[k];return m;};           // expired records cleaned up
  const save=m=>{try{localStorage.setItem(key,JSON.stringify(m));}catch(e){}};
  if(room){const m=load();
    if(!t){let best=null;for(const k in m){const r=m[k];if((!r.live||now-r.hb>4000)&&(!best||r.hb>m[best].hb))best=k;}   // an abandoned record (owner gone), newest first; never one a live tab owns
      if(best)t=best;}
    if(!t)t=mpsNewTok();
    try{sessionStorage.setItem('pta_mp_token_'+(room||''),t);}catch(e){}
    const put=live=>{const mm=load();mm[t]={hb:Date.now(),live};save(mm);};put(true);
    if(MPS.tokHB)clearInterval(MPS.tokHB);MPS.tokHB=setInterval(()=>put(true),1000);addEventListener('pagehide',()=>put(false));}
  else{if(!t)t=mpsNewTok();try{sessionStorage.setItem('pta_mp_token_',t);}catch(e){}}
  return t;}
function mpsB64(ab){const u=new Uint8Array(ab);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);}
function mpsUnB64(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
function mpsAB(d){if(d instanceof ArrayBuffer)return d;if(d&&d.buffer instanceof ArrayBuffer)return d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength);return null;}
function mpsMaxRemotes(){return MPS.nohost?MP.max:MP.max-1;}
