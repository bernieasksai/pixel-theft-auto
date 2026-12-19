// v9bv (buildver): strict multiplayer build check. tools/assemble.py stamps BUILD_ID (first 8 hex of the SHA-256 of the assembled
// game source, stamp placeholder excluded) and GAME_VERSION. The host admits a guest only if its hello carries the same NET.ver AND
// the same BUILD_ID; the guest double-checks the host's BUILD_ID in welcome (and in copy-paste codes). Every device must load the same build.
const BUILD_ID='@BUILD_ID@';
const GAME_VERSION='0.3.1-gl';
const BV={host:null,guest:null,turned:0,lastGuest:null,lastHost:null};
function bvMine(){return GAME_VERSION+'  (BUILD '+BUILD_ID+')';}
function bvLabel(v){if(!v)return 'UNKNOWN (OLDER BUILD)';if(v.gv)return v.gv+'  (BUILD '+(v.bid||'?')+')';return 'PROTOCOL '+(v.ver!=null?v.ver:'?')+'  (OLDER BUILD, NO BUILD ID)';}
// host: a guest was turned away (different protocol or different build)
function bvHostTurned(P,gv,bid){BV.turned++;BV.lastGuest={gv:gv||'',bid:bid||'',ver:P.v};BV.host={mine:bvMine(),guest:bvLabel(BV.lastGuest),t:performance.now(),n:BV.turned};
  try{mpsLog('turned away a player on a different version: '+BV.host.guest);}catch(e){}bvDraw();}
// guest: show the version screen (hostV = what the host reported, if anything)
function bvGuestFail(hostV){BV.lastHost=hostV||null;BV.guest={mine:bvMine(),host:bvLabel(hostV)};
  try{MPS.noRetry=true;if(MPS.reconnect)MPS.reconnect.on=false;}catch(e){}
  try{mpsFail('version');}catch(e){}try{NETC.ep&&NETC.ep.close();}catch(e){}bvDraw();}
// guest pasted a copy-paste offer from a different build: show the version warning ON the paste screen (offer field stays, emptied) so another offer can be pasted without reloading
function bvGuestBadOffer(hostV){BV.lastHost=hostV||null;BV.guest={mine:bvMine(),host:bvLabel(hostV)};
  try{mpsLog('copy-paste offer from a different version');}catch(e){}
  try{mpsShow('manual-join',{note:'DIFFERENT GAME VERSIONS: that code is from a different build, so it was cleared. Paste the code from a host on the same build.'});}catch(e){}bvDraw();}
// a new paste attempt starts clean: drop the version warning left over from an earlier mismatch (a fresh mismatch sets it again with the new IDs)
function bvClearGuest(){BV.guest=null;BV.lastHost=null;try{const b=document.getElementById('ptaBVbox');if(b)b.remove();}catch(e){}}
function bvClearHost(){BV.host=null;try{const w=document.getElementById('ptaBVhost');if(w)w.remove();}catch(e){}}
NET.onRejectInfo=(why,info)=>{if(why===2)bvGuestFail(info);};
// copy-paste: the codes carry the build ID too, so a mismatch is caught before any connection
function bvCodeOk(o){return o&&o.v===NET.ver&&o.b===BUILD_ID;}
// ---------------------------------------------------------------- screens
function bvEl(t,cls,txt){const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function bvBox(title,rows,note){const b=bvEl('div','bvbox');b.id='ptaBVbox';b.appendChild(bvEl('div','bvtitle',title));
  for(const [k,v] of rows){const r=bvEl('div','bvrow');r.appendChild(bvEl('div','bvk',k));r.appendChild(bvEl('div','bvv',v));b.appendChild(r);}
  if(note)b.appendChild(bvEl('div','bvnote',note));return b;}
function bvCSS(){if(document.getElementById('ptaBVcss'))return;const s=document.createElement('style');s.id='ptaBVcss';s.textContent=
  '.bvbox{border:3px solid #ff5a5a;background:rgba(40,6,10,.92);border-radius:.5em;padding:.5em .9em;margin:.3em 0;max-width:36em;font:bold clamp(20px,3vmin + 10px,38px)/1.3 system-ui,sans-serif;color:#fff}'+
  '.bvtitle{color:#ff8a8a;font-size:1.05em;margin-bottom:.2em}.bvrow{margin:.25em 0}.bvk{color:#ffd23a;font-size:.8em}.bvv{font-size:1.15em;color:#fff;word-break:break-word}'+
  '.bvnote{font-size:.7em;color:#ddd;margin-top:.3em}'+
  '#ptaBVhost{position:fixed;left:50%;top:3vmin;transform:translateX(-50%);z-index:70;text-align:center;max-width:94vw}'+
  '#ptaBVhost button{font:bold clamp(16px,2vmin + 8px,24px) system-ui,sans-serif;margin-top:.3em;padding:.3em 1em;border-radius:.4em;border:3px solid #4fb4ff;background:#16304e;color:#fff}';
  document.head.appendChild(s);}
function bvDraw(){try{bvCSS();
  // guest: inside the DIFFERENT GAME VERSIONS error screen
  if(BV.guest&&MPS.ui&&MPS.ui.screen==='error'&&MPS.err&&MPS.err.kind==='version'){const r=document.getElementById('ptaMP');
    if(r&&!document.getElementById('ptaBVbox')){const b=bvBox('DIFFERENT GAME VERSIONS',[['YOUR VERSION',BV.guest.mine],['HOST VERSION',BV.guest.host]],'Every device must load the same game link. Reload this page, and ask the host to reload too.');
      const h=document.getElementById('mpsErrTitle');if(h&&h.nextSibling)r.insertBefore(b,h.nextSibling);else r.appendChild(b);}}
  // guest: copy-paste paste screen after a mismatched offer
  if(BV.guest&&MPS.ui&&MPS.ui.screen==='manual-join'){const r=document.getElementById('ptaMP');
    if(r&&!document.getElementById('ptaBVbox')){const b=bvBox('DIFFERENT GAME VERSIONS',[['YOUR VERSION',BV.guest.mine],['HOST VERSION',BV.guest.host]],'Every device must load the same game link.');const f=document.getElementById('mpsOfferIn');if(f)r.insertBefore(b,f);else r.appendChild(b);}}
  // host: big notice that a player on a different version was turned away
  const old=document.getElementById('ptaBVhost');
  if(BV.host&&MPS.role==='host'&&performance.now()-BV.host.t<20000){if(!old){const w=bvEl('div');w.id='ptaBVhost';
      w.appendChild(bvBox('A PLAYER ON A DIFFERENT VERSION WAS TURNED AWAY',[['THEIR VERSION',BV.host.guest],['YOUR VERSION (HOST)',BV.host.mine]],'They were not let in. Every device must load the same game link.'+(BV.host.n>1?'  ('+BV.host.n+' turned away)':'')));
      const k=bvEl('button','','OK');k.onclick=ev=>{ev.preventDefault();ev.stopPropagation();BV.host=null;w.remove();};w.appendChild(k);document.body.appendChild(w);}}
  else if(old){old.remove();if(BV.host&&performance.now()-BV.host.t>=20000)BV.host=null;}
}catch(e){}}
setInterval(bvDraw,400);
// The title renderer includes both the version and the build ID.
PTA.buildver={id:()=>BUILD_ID,version:()=>GAME_VERSION,turned:()=>BV.turned,host:()=>BV.host,guest:()=>BV.guest};
