// v9bg: a HOSTING tab that is hidden / unfocused keeps the shared world running.
//  * With at least one guest connected the host never auto-pauses on blur / visibilitychange (single player and no-guest hosting keep the old auto-pause).
//  * requestAnimationFrame stops in a hidden tab, which froze the host sim and every snapshot sent to guests. While the host is hidden with a guest, a
//    Web Worker ticker (not throttled like main-thread timers) drives the SAME fixed-step accumulator (simAdvance) and the net sends that live in update().
//    No rendering / audio update while hidden. It shares the rAF clock (`last`), so rAF and the ticker can never double-step, the catch-up is capped
//    (SIM_MAXSTEPS + the 0.25 s clamp: no spiral of death) and the switch back to rAF has no time jump.
//  * Held input is released when the tab is hidden or blurred (v9in / blur handler), so the host's own player is neutral in the meantime.
const BG={w:null,url:null,tm:0,ticks:0,steps:0,starts:0,mode:'',err:'',muted:false};
function bgHostLive(){try{return typeof NET!=='undefined'&&NET.role==='host'&&state!=='title'&&state!=='over'&&players.some(q=>q&&q.mpPeer);}catch(e){return false;}}
function bgTick(){if(!document.hidden||!bgHostLive())return;
  const now=performance.now(),raw=Math.max(0,(now-last)/1000);last=now;BG.ticks++;
  try{BG.steps+=simAdvance(raw);}catch(e){BG.err=String(e&&e.stack||e).slice(0,300);}}
function bgStop(){if(BG.w){try{BG.w.terminate();}catch(e){}BG.w=null;}if(BG.url){try{URL.revokeObjectURL(BG.url);}catch(e){}BG.url=null;}if(BG.tm){clearInterval(BG.tm);BG.tm=0;}BG.mode='';}
function bgStart(){if(BG.w||BG.tm)return;BG.starts++;
  try{BG.url=URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},16)'],{type:'text/javascript'}));BG.w=new Worker(BG.url);BG.w.onmessage=bgTick;BG.mode='worker';}
  catch(e){BG.err='worker: '+String(e&&e.message||e);BG.w=null;BG.tm=setInterval(bgTick,16);BG.mode='timer';}}   // fallback: main-thread timer (browsers may throttle it)
function bgVis(){if(document.hidden){if(typeof NET!=='undefined'&&NET.role==='host')bgStart();}else bgStop();
  if(!document.hidden&&BG.muted){BG.muted=false;try{if(!isSimPaused())muteSfx(false);}catch(e){}}}
document.addEventListener('visibilitychange',bgVis);
// a host that starts (or gets its first guest) while hidden: keep a ticker only while the tab is hidden
setInterval(()=>{if(document.hidden&&typeof NET!=='undefined'&&NET.role==='host'&&!BG.w&&!BG.tm)bgStart();},1000);
window.PTA=window.PTA||{};PTA.hostbg={get live(){return bgHostLive();},get mode(){return BG.mode;},get ticks(){return BG.ticks;},get steps(){return BG.steps;},get starts(){return BG.starts;},get err(){return BG.err;},tick:bgTick,get muted(){return BG.muted;}};
