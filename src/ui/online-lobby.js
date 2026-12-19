// ---------------------------------------------------------------- big-text overlay UI (DOM; created only when online play is used)
function mpsCSS(){if(document.getElementById('ptaMPcss'))return;const st=document.createElement('style');st.id='ptaMPcss';st.textContent=
 '#ptaMP{position:fixed;inset:0;z-index:60;background:rgba(4,6,20,.94);color:#fff;font:bold clamp(20px,2.6vmin + 10px,34px)/1.35 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5em;padding:3vmin;box-sizing:border-box;overflow:auto;text-align:center;touch-action:manipulation}'+
 '#ptaMP h1{margin:.1em 0;font-size:1.5em;color:#ffd23a}#ptaMP p{margin:.2em 0;max-width:34em}#ptaMP .row{display:flex;flex-wrap:wrap;gap:.5em;justify-content:center}'+
 '#ptaMP button{font:inherit;min-height:2.6em;min-width:5em;padding:.3em .8em;border-radius:.45em;border:3px solid #4fb4ff;background:#16304e;color:#fff;cursor:pointer}'+
 '#ptaMP button.on{background:#ffd23a;color:#111;border-color:#ffd23a}#ptaMP button.go{background:#1d6b2c;border-color:#7dff7a}#ptaMP button.bk{background:#40202a;border-color:#ff8a8a}'+
 '#ptaMP .code{font:900 clamp(56px,14vmin,150px)/1 ui-monospace,monospace;letter-spacing:.12em;color:#7dff7a;background:#000;padding:.1em .3em;border-radius:.15em;border:4px solid #7dff7a}'+
 '#ptaMP .slots{display:flex;gap:.25em}#ptaMP .slot{width:1.4em;height:1.6em;font:900 1.6em/1.6em ui-monospace,monospace;background:#000;border:3px solid #4fb4ff;border-radius:.2em}'+
 '#ptaMP .pad{display:grid;grid-template-columns:repeat(4,1fr);gap:.35em;width:min(92vw,16em)}#ptaMP .pad button{min-height:2.3em;font-size:1.25em;padding:0;min-width:0;width:100%;margin:0}'+
 '#ptaMP textarea{font:16px/1.3 ui-monospace,monospace;width:min(92vw,40em);height:6em;background:#000;color:#9f9;border:2px solid #4fb4ff;border-radius:.3em}'+
 '#ptaMP .small{font-size:.7em;color:#bcd}#ptaMP .err{color:#ff8a8a}'+
 '#ptaMP .cpwarn{font-size:1.15em;color:#ffd23a;background:rgba(60,10,10,.85);border:3px solid #ff5a5a;border-radius:.4em;padding:.35em .7em;max-width:34em}'+
 '#ptaMP{justify-content:safe center}#ptaMP>*{flex-shrink:0}'+
 '#ptaMP .diagwrap{width:min(96vw,44em)}#ptaMP pre.diag{margin:.2em 0;text-align:left;white-space:pre-wrap;word-break:break-word;font:bold clamp(15px,1.4vmin + 9px,22px)/1.35 ui-monospace,monospace;background:#000;color:#bfe;border:2px solid #ffd23a;border-radius:.3em;padding:.4em .6em;max-height:45vh;overflow:auto}'+
 '#ptaMPstat{position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:55;background:rgba(0,0,0,.84);color:#fff;font:bold clamp(17px,1.6vmin + 9px,24px)/1.3 ui-monospace,monospace;padding:.4em .7em;border:3px solid #4fb4ff;border-radius:.4em;max-width:96vw;max-height:80vh;overflow:auto;white-space:pre-wrap}'+
 '#ptaMPstat button{font:inherit;margin:.2em .2em 0 0;padding:.15em .6em;min-height:2em;border-radius:.3em;border:2px solid #ffd23a;background:#332a00;color:#fff}'+
 '#ptaMPnet{position:fixed;right:6px;top:38%;z-index:54;font:900 20px system-ui,sans-serif;width:68px;height:52px;border-radius:12px;border:3px solid #4fb4ff;background:rgba(10,30,60,.85);color:#fff;touch-action:manipulation}';
 document.head.appendChild(st);}
function mpsEl(tag,attrs,kids){const e=document.createElement(tag);for(const k in attrs||{}){if(k==='on')for(const ev in attrs.on)e.addEventListener(ev,attrs.on[ev]);else if(k==='text')e.textContent=attrs.text;else e.setAttribute(k,attrs[k]);}for(const c of kids||[])if(c)e.appendChild(typeof c==='string'?document.createTextNode(c):c);return e;}
function mpsBtn(label,fn,cls,id){return mpsEl('button',{class:cls||'',id:id||'',on:{click:ev=>{ev.preventDefault();ev.stopPropagation();fn();}}},[label]);}
function mpsStop(e){e.stopPropagation();}
function mpsRoot(){mpsCSS();let r=document.getElementById('ptaMP');if(!r){r=mpsEl('div',{id:'ptaMP'});for(const ev of['mousedown','mouseup','touchstart','touchend','touchmove','pointerdown','wheel','contextmenu'])r.addEventListener(ev,mpsStop);document.body.appendChild(r);}return r;}
function mpsHide(){if(!MPS.role||MPS.ui?.screen==='lan'||MPS.ui?.screen?.startsWith('manual-'))mpsLanRelease();const r=document.getElementById('ptaMP');if(r)r.remove();MPS.ui=null;NET.uiOpen=false;}
function mpsShow(screen,d){d=d||{};const r=mpsRoot();r.innerHTML='';MPS.ui={screen,d};NET.uiOpen=true;try{releaseAllInput&&releaseAllInput();}catch(e){}const A=(...k)=>{for(const c of k)if(c)r.appendChild(c);};
  const txt=(t,cls)=>mpsEl('p',{class:cls||''},[t]),row=(...b)=>mpsEl('div',{class:'row'},b);
  if(screen==='host'){const o=MPS.hostOpt||(MPS.hostOpt={mode:'coop',ff:false,nohost:false});
    A(mpsEl('h1',{},['HOST AN ONLINE GAME']),txt('Up to 4 players. Your friends join with a room code.'),
      row(mpsBtn('CO-OP',()=>{o.mode='coop';o.ff=false;mpsShow('host');},o.mode==='coop'?'on':'','mpsCoop'),mpsBtn('PVP',()=>{o.mode='pvp';o.ff=true;mpsShow('host');},o.mode==='pvp'?'on':'','mpsPvp')),
      row(mpsBtn('FRIENDLY FIRE: '+(o.ff?'ON':'OFF'),()=>{o.ff=!o.ff;mpsShow('host');},o.ff?'on':'','mpsFF')),
      row(mpsBtn(o.nohost?'HOST SCREEN ONLY (NO PLAYER)':'I PLAY TOO',()=>{o.nohost=!o.nohost;mpsShow('host');},'','mpsNoHost')),row(mpsLanBtn('host',d)),d.note?txt(d.note,MPS.lanOk===false?'err':'small'):null,
      row(mpsBtn('START HOSTING',()=>{mpsHide();mpsHost({mode:o.mode,ff:o.ff,nohost:o.nohost,showRoom:true});},'go','mpsStart'),mpsBtn('COPY-PASTE MODE',()=>{mpsHide();MPS.mode=o.mode;MPS.ff=o.ff;MPS.nohost=o.nohost;mpsHost({mode:o.mode,ff:o.ff,nohost:o.nohost,transport:'manual'});},'','mpsManH'),mpsBtn('BACK',mpsHide,'bk','mpsBack')),
      txt('Keys: ENTER start \u00b7 ESC back','small'));}
  else if(screen==='lan'){const b=d.back||{screen:'join',d:{}};
    A(mpsEl('h1',{},['LOCAL WI-FI MODE']),txt('For two devices on the same Wi-Fi or on a phone\u2019s hotspot.'),
      txt('Your browser will now ASK TO USE THE MICROPHONE. Please allow it. The game switches the microphone off straight away: nothing is recorded or sent.'),
      txt('Why: without that permission the browser hides this device\u2019s Wi-Fi address, and the two devices can\u2019t find each other. Turn this on on BOTH devices.','small'),
      row(mpsBtn('TURN ON (ASKS FOR MIC)',()=>mpsLanSet(true,b),'go','mpsLanOn'),mpsBtn('NO THANKS',()=>{mpsLanRelease();mpsShow(b.screen,b.d);},'bk','mpsLanNo')));}
  else if(screen==='room'){A(mpsEl('h1',{},['YOUR ROOM CODE']),mpsEl('div',{class:'code',id:'mpsRoomCode'},[MPS.state==='hosting'?MPS.room:'\u2026']),
      txt(MPS.state==='hosting'?'Friends: tap JOIN GAME on the title screen and type this code.':'Opening the room\u2026'),txt('The code also stays on your screen. Press F2 or NET for details.','small'),row(mpsBtn('PLAY',mpsHide,'go','mpsPlay'),mpsLanBtn('room',{})),d.note?txt(d.note,'small'):null,MPS_DG.on?dgBox():null);}
  else if(screen==='join'){const slots=mpsEl('div',{class:'slots'});for(let i=0;i<MPS_LEN;i++)slots.appendChild(mpsEl('div',{class:'slot'},[MPS.typed[i]||'']));
    const pad=mpsEl('div',{class:'pad'});for(const ch of MPS_ALPHA)pad.appendChild(mpsBtn(ch,()=>{if(MPS.typed.length<MPS_LEN){MPS.typed+=ch;mpsShow('join',d);}},'','mpsK'+ch));
    A(mpsEl('h1',{},['JOIN A GAME']),txt('Type the host\u2019s room code'),slots,pad,
      row(mpsBtn('\u232b DELETE',()=>{MPS.typed=MPS.typed.slice(0,-1);mpsShow('join',d);},'bk','mpsDel'),mpsBtn('JOIN',()=>{if(MPS.typed.length===MPS_LEN){const c=MPS.typed;mpsHide();mpsJoin(c,{transport:RTCQ&&RTCQ.get('transport')||undefined});}},MPS.typed.length===MPS_LEN?'go':'','mpsJoinGo')),
      row(mpsBtn('COPY-PASTE MODE',()=>{mpsShow('manual-join',{});},'','mpsManJ'),mpsLanBtn('join',{}),mpsBtn('BACK',mpsHide,'bk','mpsBack')),d.note?txt(d.note,'err'):null,txt('Keyboard works too: letters, BACKSPACE, ENTER','small'));}
  else if(screen==='connecting'||screen==='reconnecting'){const s=Math.round((performance.now()-MPS.t0)/1000);
    A(mpsEl('h1',{},[screen==='connecting'?'CONNECTING\u2026':'CONNECTION LOST']),txt(screen==='connecting'?'Joining room '+MPS.room:'Reconnecting to room '+MPS.room+' (try '+MPS.reconnect.tries+')'),
      txt('This can take up to '+MPS_JOIN_MS/1000+' seconds.','small'),dgBox(),row(mpsBtn(screen==='connecting'?'CANCEL':'LEAVE',mpsLeave,'bk','mpsCancel')));}
  else if(screen==='error'){const E=MPS.err||{title:'ERROR',text:''},host=MPS.role==='host';
    A(mpsEl('h1',{class:'err',id:'mpsErrTitle'},[E.title]),txt(E.text),
      row(E.kind==='broker'||E.kind==='ice'?mpsBtn('COPY-PASTE INSTEAD',()=>{if(host){mpsManualHost();}else{mpsShow('manual-join',{});}},'go','mpsErrManual'):null,
        E.kind==='version'?mpsBtn('RELOAD PAGE',()=>{location.href=location.href.split('?')[0];},'go','mpsReload'):null,
        !host&&E.kind!=='reject'&&E.kind!=='version'?mpsBtn(MPS.transport==='manual'?'NEW CODE EXCHANGE':'TRY AGAIN',()=>{const c=MPS.room,tr=MPS.transport;MPS.attempt=null;mpsDestroyPeer();MPS.role=null;NET.role=null;MPS.state='idle';mpsHide();
          if(NETC.on){location.href=location.href.split('?')[0]+(tr==='manual'?'?join=manual&transport=manual':'?join='+c);return;}mpsJoin(c,{transport:tr});},'','mpsRetry'):null,
        host&&state==='play'?mpsBtn('KEEP PLAYING (OFFLINE)',mpsHide,'','mpsKeep'):null,mpsBtn('BACK TO TITLE',mpsLeave,'bk','mpsTitle')),E.kind==='ice'?row(mpsLanBtn('error',{})):null,d.note?txt(d.note,'small'):null,MPS_DG.on?dgBox():null);}
  else if(screen==='manual-host'){let cpy;const ta=mpsEl('textarea',{readonly:'',id:'mpsOffer'});ta.value=d.offer||'';const ra=mpsEl('textarea',{id:'mpsAnswerIn',placeholder:'Paste the reply code here'});
    A(mpsEl('h1',{},['COPY-PASTE CONNECTION']),txt(d.done?'Player connected! Add another or close.':d.busy?'Making your code\u2026':d.waiting?'Connecting\u2026':'1) Send this code to the other player (text, chat, email).'),
      d.offer?ta:null,d.offer?txt('('+(d.n|0)+' network addresses in this code'+(d.n?'':' — NONE FOUND, it cannot work')+')','small'+(d.n?'':' err')):null,d.offer?row(cpy=mpsBtn('COPY CODE',()=>{ta.focus();ta.select();try{ta.setSelectionRange(0,ta.value.length);}catch(e){}mpsCopyText(ta.value,cpy,'COPY CODE');},'','mpsCopy'),navigator.share?mpsBtn('SHARE…',()=>mpsShareText(ta.value,'Pixel Theft Auto code'),'','mpsShare'):null):null,
      d.offer?txt('2) Paste their reply code below, then CONNECT.'):null,d.offer?ra:null,d.offer?row(mpsBtn('CONNECT',()=>mpsManualHostAnswer(ra.value),'go','mpsConnect')):null,d.warn?mpsEl('p',{class:'cpwarn',id:'mpsCpWarn'},[d.warn]):null,d.note?txt(d.note,'err'):null,
      row(d.done?mpsBtn('ADD ANOTHER PLAYER',mpsManualHost,'','mpsAddMore'):null,mpsBtn('CLOSE',mpsHide,'bk','mpsClose')),MPS_DG.on?dgBox():null);}
  else if(screen==='manual-join'){let cpy;const ia=mpsEl('textarea',{id:'mpsOfferIn',placeholder:'Paste the host\u2019s code here'}),ra=mpsEl('textarea',{readonly:'',id:'mpsReply'});ra.value=d.reply||'';for(const ev of['focus','click','select','touchstart'])ra.addEventListener(ev,()=>{MPS.manualDeadline=performance.now()+MPS_MANUAL_WAIT;});
    A(mpsEl('h1',{},['JOIN BY COPY-PASTE']),d.reply?txt('Send this REPLY code back to the host. The game starts when the host connects.'):txt('1) Paste the code the host sent you, then MAKE REPLY.'),
      d.reply?ra:ia,d.reply?mpsEl('p',{class:'small',id:'mpsCount'},['']):null,d.reply?txt('('+(d.n|0)+' network addresses in this reply'+(d.n?'':' — NONE FOUND, it cannot work')+')','small'+(d.n?'':' err')):null,d.reply?row(cpy=mpsBtn('COPY REPLY',()=>{MPS.manualDeadline=performance.now()+MPS_MANUAL_WAIT;ra.focus();ra.select();try{ra.setSelectionRange(0,ra.value.length);}catch(e){}mpsCopyText(ra.value,cpy,'COPY REPLY');},'go','mpsCopyR'),navigator.share?mpsBtn('SHARE…',()=>{MPS.manualDeadline=performance.now()+MPS_MANUAL_WAIT;mpsShareText(ra.value,'Pixel Theft Auto reply');},'','mpsShareR'):null):row(mpsBtn('MAKE REPLY',()=>mpsManualJoinOffer(ia.value),'go','mpsMakeReply')),
      d.warn?mpsEl('p',{class:'cpwarn',id:'mpsCpWarn'},[d.warn]):null,d.note?txt(d.note,'err'):null,row(mpsBtn('BACK',d.reply?mpsLeave:mpsHide,'bk','mpsBack')),MPS_DG.on?dgBox():null);}
  return r;}
// keyboard for the overlay (capture: the game never sees these keys while it is open); F2 / ` toggle the status panel in a session
addEventListener('keydown',e=>{const c=e.code;
  if((c==='F2'||c==='Backquote')&&(MPS.role||NET.uiOpen)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)mpsStatToggle();return;}
  if(!MPS.ui)return;const s=MPS.ui.screen;if(e.target&&e.target.tagName==='TEXTAREA'){if(c==='Escape'){e.preventDefault();mpsHide();}e.stopImmediatePropagation();return;}
  e.stopImmediatePropagation();if(e.repeat&&c!=='Backspace')return;
  if(s==='join'){if(/^Key[A-Z]$/.test(c)&&MPS_ALPHA.includes(c[3])&&MPS.typed.length<MPS_LEN){MPS.typed+=c[3];mpsShow('join');}else if(c==='Backspace'){MPS.typed=MPS.typed.slice(0,-1);mpsShow('join');}
    else if((c==='Enter'||c==='NumpadEnter')&&MPS.typed.length===MPS_LEN){const k=MPS.typed;mpsHide();mpsJoin(k);}else if(c==='Escape')mpsHide();e.preventDefault();return;}
  if(s==='host'){if(c==='Enter'){const o=MPS.hostOpt;mpsHide();mpsHost({mode:o.mode,ff:o.ff,nohost:o.nohost,showRoom:true});}else if(c==='Escape')mpsHide();e.preventDefault();return;}
  if(s==='room'&&(c==='Enter'||c==='Escape'||c==='Space')){mpsHide();e.preventDefault();return;}
  if(c==='Escape'&&(s==='manual-host'||s==='manual-join'))mpsHide();},true);
