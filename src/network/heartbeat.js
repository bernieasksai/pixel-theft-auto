// v9hb: connection heartbeat + timeout, so a guest that vanished (phone lost the link without a close) does not stay on the host as a ghost player.
//  * Host and guest already exchange a small ping every 1 s (netPing, v9net). ANY received message counts as alive.
//  * Host: a guest with nothing received for HB.timeout ms is dropped through the normal leave path (netHostDrop: actor parked for the rejoin window,
//    seat held for that player, rejoin later works). A link whose data channel / peer connection is closed/failed/disconnected for more than HB.down ms is dropped too.
//  * Guest: nothing from the host for HB.timeout ms -> big LOST CONNECTION TO HOST screen with REJOIN (existing rejoin flow).
//  * The checks run inside update(), which the hidden-host worker ticker (v9bg) keeps driving, so a hidden host keeps pinging and is not treated as dead.
//  * URL overrides for tests: &hbto=<seconds> (silence timeout), &hbdown=<seconds> (link-down grace).
const HB={every:1000,timeout:10000,down:3000,drops:0,lost:false,lostEp:null};
(()=>{try{const q=new URLSearchParams(location.search),a=+q.get('hbto'),b=+q.get('hbdown');if(a>0)HB.timeout=a*1000;if(b>0)HB.down=b*1000;}catch(e){}})();
function hbLinkDown(ep){try{const pc=ep.pc||(ep.conn&&ep.conn.peerConnection),ch=ep.conn&&ep.conn.dataChannel,bad=s=>s==='closed'||s==='failed'||s==='disconnected';
  if(ch&&(ch.readyState==='closed'||ch.readyState==='closing'))return true;if(ep.conn&&ep.conn.open===false)return true;
  if(pc&&(bad(pc.connectionState)||bad(pc.iceConnectionState)))return true;}catch(e){}return false;}
function hbToast(text){try{let t=document.getElementById('ptaHBtoast');if(t)t.remove();t=document.createElement('div');t.id='ptaHBtoast';t.textContent=text;
  t.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:65;background:rgba(20,6,6,.92);border:3px solid #ff8a5a;border-radius:.5em;padding:.4em .9em;color:#fff;font:bold clamp(26px,4vmin + 12px,52px)/1.25 system-ui,sans-serif;text-align:center;max-width:92vw;pointer-events:none';
  document.body.appendChild(t);setTimeout(()=>{try{t.remove();}catch(e){}},6000);}catch(e){}}
function hbHostDrop(P,why){const name=P.q?P.q.mpName:'A PLAYER';HB.drops++;try{mpsLog(name+' dropped: '+why);}catch(e){}
  try{P.ep.close();}catch(e){}   // close event -> netHostDrop (existing leave cleanup: actor parked in NETH.left for the rejoin window)
  if(!P.dropped)try{netHostDrop(P);}catch(e){}
  hbToast(name+' DISCONNECTED');try{if(MPS.statOpen)mpsStatDraw();}catch(e){}}
function hbHostCheck(){const now=performance.now();
  for(const P of [...NETH.peers.values()]){if(P.dropped||P.rej)continue;
    if(!P.q&&!P.ready){
      // An open channel is not a seat. Only a valid hello ends this deadline.
      if(now-P.t0>HB.timeout){
        MPS.failedJoins++;
        netHostDrop(P);
        P.ep.close();
      }
      continue;
    }
    const lastRx=P.lastAny||P.t0;
    if(hbLinkDown(P.ep)){if(!P.hbDownAt)P.hbDownAt=now;if(now-P.hbDownAt>HB.down){hbHostDrop(P,'link down');continue;}}else P.hbDownAt=0;
    if(now-Math.max(lastRx,P.hbBorn||0)>HB.timeout)hbHostDrop(P,'silent for '+Math.round((now-lastRx)/1000)+' s');}}
function hbGuestLost(){if(HB.lost)return;HB.lost=true;HB.lostEp=NETC.ep;try{mpsLog('nothing from the host for '+HB.timeout/1000+' s');}catch(e){}
  // the link is left open on purpose: a tab that was replaced by another tab may learn that only when it talks again (host re-sends 'replaced')
  MPS.state='losthb';MPS.reconnect.on=false;try{releaseAllInput();}catch(e){}hbShowLost();}
function hbShowLost(){try{mpsCSS();let r=document.getElementById('ptaMP');if(!r){r=mpsRoot();}r.innerHTML='';MPS.ui={screen:'losthb',d:{}};NET.uiOpen=true;
  const h=mpsEl('h1',{class:'err',id:'mpsLostTitle'},['LOST CONNECTION TO HOST']);h.style.fontSize='1.6em';r.appendChild(h);
  r.appendChild(mpsEl('p',{},['Nothing was received from the host for '+Math.round(HB.timeout/1000)+' seconds.']));
  const row=mpsEl('div',{class:'row'});
  if(MPS.transport!=='manual')row.appendChild(mpsBtn('REJOIN',hbRejoin,'go','mpsRejoin'));
  row.appendChild(mpsBtn('BACK TO TITLE',mpsLeave,'bk','mpsLostTitleBtn'));r.appendChild(row);}catch(e){}}
function hbRejoin(){HB.lost=false;try{mpsHide();}catch(e){}MPS.state='reconnecting';MPS.reconnect={on:true,until:performance.now()+60000,tries:0};mpsShow('reconnecting');mpsDial(true);}
function hbGuestCheck(){if(HB.lost&&MPS.ui&&MPS.ui.screen==='losthb'&&MPS.state!=='losthb'){HB.lost=false;}   // another outcome (e.g. replaced by another tab) took over the screen
  if(!NETC.welcomed&&MPS.state==='joining'&&NETC.ep&&performance.now()-NETC.helloAt>HB.timeout){
    mpsLog('no welcome from host');
    NETC.ep.close();
    return;
  }
  if(HB.lost||!NETC.on||!NETC.ep||!NETC.welcomed||MPS.noRetry||MPS.state!=='connected')return;
  const now=performance.now(),lastRx=NETC.lastAny||0,base=Math.max(lastRx,NETC.wT||0);
  if(hbLinkDown(NETC.ep)){if(!NETC.hbDownAt)NETC.hbDownAt=now;if(now-NETC.hbDownAt>HB.down){hbGuestLost();return;}}else NETC.hbDownAt=0;
  if(now-base>HB.timeout)hbGuestLost();}
hookWrap('update','v9hb.update',(o=>function(dt){const r=o.apply(this,arguments);
  try{if(NET.role==='host')hbHostCheck();else if(NET.role==='client'&&!NET.shell)hbGuestCheck();}catch(e){NET.err=String(e&&e.stack||e).slice(0,300);}return r;}));
// a successful (re)join clears the lost screen state
hookWrap('update','v9hb.welcome',(o=>function(dt){if(HB.lost&&NETC.welcomed&&MPS.state==='connected'){HB.lost=false;try{if(MPS.ui&&MPS.ui.screen==='losthb')mpsHide();}catch(e){}}return o.apply(this,arguments);}));
PTA.hb={cfg:()=>({timeout:HB.timeout,down:HB.down}),drops:()=>HB.drops,lost:()=>HB.lost};
