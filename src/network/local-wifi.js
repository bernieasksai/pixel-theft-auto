// ---------------------------------------------------------------- errors
const MPS_ERR={
  broker:['CAN\u2019T REACH THE ROOM SERVER','The free PeerJS room server did not answer (no internet, or the server is down). You can still connect with COPY-PASTE: one player sends a code to the other by text or chat.'],
  ice:['COULDN\u2019T CONNECT','The two devices found each other through the room server but could not open a direct link. Common causes: Wi-Fi that blocks device-to-device traffic (guest or mesh networks, \u201cclient isolation\u201d), phones hiding their Wi-Fi address behind .local names, or strict cellular / office / hotel networks. The DIAGNOSTICS box shows where it stopped: tap COPY DIAGNOSTICS and send it. (There is no relay server yet.)'],
  nocode:['NO GAME WITH THAT CODE','Check the room code with the host. The host must be in the game with the code showing.'],
  taken:['ROOM CODE ALREADY IN USE','Someone else is using that room code. Pick another code, or let the game pick one.'],
  lost:['CONNECTION LOST','Could not reconnect to the host for 60 seconds. The host may have left, or the network changed.'],
  reject:['CAN\u2019T JOIN',''],replaced:['YOU REJOINED FROM ANOTHER TAB','This player is now playing from another tab or window. This tab will not reconnect, so the two do not fight over the same player.'],nowebrtc:['ONLINE PLAY NOT SUPPORTED','This browser cannot make direct connections (no WebRTC). Try Chrome, Firefox or Safari.'],
  version:['DIFFERENT GAME VERSIONS',NET_REJ[2]],
  newgame:['THE HOST STARTED A NEW GAME','The host deleted the save and started over, so this room was reset. Tap TRY AGAIN to join the new game with the same code.'],
  newgamem:['THE HOST STARTED A NEW GAME','The host deleted the save and started over, so this room was reset. COPY-PASTE rooms have no room code, so you need a FRESH CODE EXCHANGE: ask the host to tap NET, then ADD PLAYER (NEW CODE), then tap NEW CODE EXCHANGE here, paste their code, and send your reply back.'],
  manual:['COPY-PASTE FAILED',''],nobridge:['TEST BRIDGE MISSING','transport=bridge needs an automation harness.']};
const MPS_HINT_KINDS=new Set(['ice','lost','broker','nocode']);
const MPS_ANDROID_HINT='  ANDROID: ALLOW CHROME\u2019S \u201cNEARBY DEVICES\u201d PERMISSION (SETTINGS > APPS > CHROME > PERMISSIONS), THEN TRY AGAIN.';
function mpsFail(kind,extra){const e=MPS_ERR[kind]||['ERROR',''];try{if(MPS_DG.on&&!MPS_DG.err)dgErr(e[0]+(extra?': '+extra:''));}catch(x){}MPS.state='error';MPS.err={kind,title:e[0]+(kind==='nocode'?': '+MPS.room:''),text:(extra&&kind!=='broker'?extra:e[1])+(kind==='broker'&&extra?' ('+extra+')':'')+(MPS_HINT_KINDS.has(kind)?MPS_ANDROID_HINT:'')};
  MPS.lastErr=kind;mpsLog('ERROR '+kind+(extra?': '+extra:''));if(MPS.dialing){const D=MPS.dialing;MPS.dialing=null;}mpsShow('error');}
// ---------------------------------------------------------------- LOCAL WI-FI MODE
// Without camera/mic permission, browsers only offer the default-route network and hide private addresses behind random .local names (RFC 8828 mode 2).
// Two devices on the same Wi-Fi or on a phone hotspot then often can't find each other (the phone's default route is cellular; .local lookups fail).
// With mic permission granted, Chrome and Safari offer every interface with its real address. We ask for the mic once and switch it off right away:
// nothing is recorded or sent. &lanhold=1 (test hook) keeps the mic open until the link is up, in case a browser only unlocks addresses while capturing.
MPS.lan=(()=>{try{return (RTCQ&&RTCQ.get('lan')==='1')||localStorage.getItem('pta_mp_lan')==='1';}catch(e){return false;}})();MPS.lanOk=null;MPS.lanStream=null;
async function mpsLanPrime(){if(!MPS.lan)return;if(MPS.lanOk&&!(RTCQ&&RTCQ.get('lanhold')==='1'))return;
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)){MPS.lanOk=false;dgStep('local Wi-Fi mode: this browser has no mic access (getUserMedia missing)');return;}
  try{const st=await Promise.race([navigator.mediaDevices.getUserMedia({audio:true,video:false}),new Promise((_,rej)=>setTimeout(()=>rej({name:'no answer to the mic prompt in 20 s'}),20000))]);MPS.lanOk=true;
    if(RTCQ&&RTCQ.get('lanhold')==='1'){if(MPS.lanStream)for(const t of MPS.lanStream.getTracks())t.stop();MPS.lanStream=st;dgStep('local Wi-Fi mode: mic allowed (held open until connected)');}
    else{for(const t of st.getTracks())t.stop();dgStep('local Wi-Fi mode: mic allowed and switched off');}}
  catch(e){MPS.lanOk=false;dgStep('local Wi-Fi mode: mic refused ('+(e&&e.name||e)+')');}}
function mpsLanRelease(){if(MPS.lanStream){for(const t of MPS.lanStream.getTracks())t.stop();MPS.lanStream=null;}}
function mpsLanSet(on,back){MPS.lan=!!on;try{localStorage.setItem('pta_mp_lan',on?'1':'0');}catch(e){}if(!on){MPS.lanOk=null;mpsLanRelease();mpsShow(back.screen,back.d);return;}
  mpsLanPrime().then(()=>mpsShow(back.screen,Object.assign({},back.d,{note:MPS.lanOk?'LOCAL WI-FI MODE IS ON. Turn it on on the other device too.':'The microphone permission was refused, so LOCAL WI-FI MODE cannot help. Allow the mic in the browser settings and try again.'})));}
function mpsLanBtn(screen,d){return mpsBtn('LOCAL WI-FI MODE: '+(MPS.lan?'ON':'OFF'),()=>{if(MPS.lan)mpsLanSet(false,{screen,d});else mpsShow('lan',{back:{screen,d}});},MPS.lan?'on':'','mpsLan');}
