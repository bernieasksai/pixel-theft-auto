// v9ps: single-player pause gate + SFX bus mute.
//
// Design (SP now, MP later):
//   state==='pause' means the pause UI is up.
//   isSimPaused() means the WORLD and SFX should freeze. Today that is
//     (state==='pause' && PTA.pause.freezeSim). freezeSim is true in single
//     player. A future multiplayer mode can set freezeSim to false so the
//     pause menu can be open without stopping the sim or other players.
//   Audio is split: sfxBus (sirens, engines, rain, one-shots, alarms) and
//     musicBus (BGM). Pause mutes/stops the SFX bus only; the AudioContext
//     is not suspended, so background music would keep playing. There is no
//     BGM yet, so pause is silent except for any future music on musicBus.
//   All "should this interact / spend / tick the world?" checks should go
//     through isSimPaused(), not a raw state==='pause' test.
function isSimPaused(){return state==='pause'&&(typeof PTA==='undefined'||!PTA.pause||PTA.pause.freezeSim!==false);}
const AU9={live:[],sfxMuted:false,hidePaused:false};
function noteSfxOsc(o,gn,until){AU9.live.push({o,gn,until});if(AU9.live.length>24)AU9.live=AU9.live.filter(x=>x.until> (AC?AC.currentTime:0));}
function stopLiveSfx(){if(!AC)return;const t=AC.currentTime;
  for(const x of AU9.live){try{x.o.stop(t);}catch(e){}try{x.o.disconnect();}catch(e){}try{x.gn.disconnect();}catch(e){}}
  AU9.live.length=0;}
function muteSfx(on){if(!AC)return;const t=AC.currentTime,g=sfxBus||master;if(!g)return;
  const v=on||muted?0:1;
  try{g.gain.cancelScheduledValues(t);}catch(e){}
  try{g.gain.value=v;}catch(e){}
  try{g.gain.setValueAtTime(v,t);}catch(e){}
  AU9.sfxLevel=v;
  if(on){stopLiveSfx();
    const zero=n=>{if(!n)return;try{n.gain.cancelScheduledValues(t);n.gain.value=0;n.gain.setValueAtTime(0,t);}catch(e){}};
    zero(sirGain);zero(engGain);if(typeof WX!=='undefined'&&WX.au)zero(WX.au.gn);
    if(sirOsc){try{sirOsc.frequency.cancelScheduledValues(t);}catch(e){}}}
  AU9.sfxMuted=!!on;}
function setPaused(on){if(on){if(state==='play')state='pause';muteSfx(true);}
  else{if(state==='pause')state='play';muteSfx(false);}return isSimPaused();}
// ---- input: while the sim is paused, only the pause UI and inventory *viewing* work
hookWrap('onPress','v9ps.onPress',(o=>function(code){
  if(code==='KeyP'||(code==='Escape'&&!menu&&!phone.open&&!(typeof INV8!=='undefined'&&INV8.open))){
    if(state==='play'){setPaused(true);return;}
    if(state==='pause'){setPaused(false);return;}
  }
  if(isSimPaused()){
    if(typeof INV8!=='undefined'&&INV8.open)return o.apply(this,arguments); // nav / close only; acts are gated in v8i
    if(code==='KeyI'&&!fade){if(typeof openInv8==='function')openInv8();return;}
    return;
  }
  return o.apply(this,arguments);
}));
// Decide before entering any gameplay hook. The multiplayer driver parks
// local overlays outside this gate so world and network ticks can continue.
hookWrap('update','v9ps.pause',(o=>function(dt){
  if(state==='title'){titleT+=dt;return;}
  if(isSimPaused())return;
  if(state==='play'&&!fade&&!MP.act&&(phone.open||menu||INV8.open)){
    if(phone.open){
      phone.pausedT=(phone.pausedT||0)+dt;
      if(phone.app==='inv8')openInv8();
    }
    touchPre(); // allow menu repeats without advancing gameplay
    return;
  }
  return o.apply(this,arguments);
}));
// shops / phone / bank / fines: a second lock so a missed click path cannot spend
if(typeof activateMenuItem==='function')hookWrap('activateMenuItem','v9ps.activateMenuItem',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof menuKey==='function')hookWrap('menuKey','v9ps.menuKey',(o=>function(code){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof phoneKey==='function')hookWrap('phoneKey','v9ps.phoneKey',(o=>function(code){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof buy==='function')hookWrap('buy','v9ps.buy',(o=>function(price,fn,req){const act=o(price,fn,req);return function(){if(isSimPaused())return;return act.apply(this,arguments);};}));
if(typeof bankTx==='function')bankTx=hookify('bankTx',bankTx);
if(typeof bankTx==='function')hookWrap('bankTx','v9ps.bankTx',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof payFines5==='function')payFines5=hookify('payFines5',payFines5);
if(typeof payFines5==='function')hookWrap('payFines5','v9ps.payFines5',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof openMenu==='function')openMenu=hookify('openMenu',openMenu);
if(typeof openMenu==='function')hookWrap('openMenu','v9ps.openMenu',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof openPhone==='function')hookWrap('openPhone','v9ps.openPhone',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof openShop==='function')openShop=hookify('openShop',openShop);
if(typeof openShop==='function')hookWrap('openShop','v9ps.openShop',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof openGarage==='function')openGarage=hookify('openGarage',openGarage);
if(typeof openGarage==='function')hookWrap('openGarage','v9ps.openGarage',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof openBank==='function')openBank=hookify('openBank',openBank);
if(typeof openBank==='function')hookWrap('openBank','v9ps.openBank',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof openStash==='function')openStash=hookify('openStash',openStash);
if(typeof openStash==='function')hookWrap('openStash','v9ps.openStash',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof openPawn==='function')hookWrap('openPawn','v9ps.openPawn',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof bbBuy9==='function')bbBuy9=hookify('bbBuy9',bbBuy9);
if(typeof bbBuy9==='function')hookWrap('bbBuy9','v9ps.bbBuy9',(o=>function(){if(isSimPaused())return false;return o.apply(this,arguments);}));
if(typeof sellSpare8==='function')sellSpare8=hookify('sellSpare8',sellSpare8);
if(typeof sellSpare8==='function')hookWrap('sellSpare8','v9ps.sellSpare8',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof attBuy8==='function')attBuy8=hookify('attBuy8',attBuy8);
if(typeof attBuy8==='function')hookWrap('attBuy8','v9ps.attBuy8',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));
if(typeof gearBuy8==='function')gearBuy8=hookify('gearBuy8',gearBuy8);
if(typeof gearBuy8==='function')hookWrap('gearBuy8','v9ps.gearBuy8',(o=>function(){if(isSimPaused())return;return o.apply(this,arguments);}));

// tab hidden: mute SFX; in SP also open the pause menu so the world stays frozen
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&typeof bgHostLive==='function'&&bgHostLive()){muteSfx(true);BG.muted=true;return;}   // host with guests: the world keeps running (v9bg); only the sound is muted while hidden
  if(document.hidden){if(state==='play'){AU9.hidePaused=true;setPaused(true);}else muteSfx(isSimPaused()||true);}
  else{if(AU9.hidePaused&&state==='pause'){AU9.hidePaused=false;/* stay paused; SFX stay muted */}
    else if(!isSimPaused())muteSfx(false);}
});
// if something else set state='pause' without setPaused, keep the SFX bus in sync
hookWrap('updateAudio','v9ps.updateAudio',(o=>function(){
  // Resuming while muted leaves the gain at zero. Check the intended
  // level too so either sound toggle can restore it without another pause.
  const silent=isSimPaused()||muted||(document.hidden&&typeof BG!=='undefined'&&BG.muted);
  if(AC&&(AU9.sfxMuted!==silent||AU9.sfxLevel!==(silent?0:1)))muteSfx(silent);
  return o.apply(this,arguments);
}));
function sfxSilent9(){if(!AC)return true;const eps=.02;
  const gv=n=>{if(!n)return 0;try{return n.gain.value;}catch(e){return 0;}};
  const bus=AU9.sfxLevel!=null?AU9.sfxLevel:gv(sfxBus);
  if(bus<=eps)return true; // bus muted (intended level; AudioParam.value can lag)
  if(gv(sirGain)>eps||gv(engGain)>eps)return false;
  if(typeof WX!=='undefined'&&WX.au&&gv(WX.au.gn)>eps)return false;
  const now=AC.currentTime;if(AU9.live.some(x=>x.until>now+0.01))return false;
  return bus<=eps;}
function sfxLiveOsc9(){if(!AC)return[];const out=[],now=AC.currentTime,eps=.02,gv=n=>{try{return n.gain.value;}catch(e){return 0;}};
  if(sirOsc&&gv(sirGain)>eps&&gv(sfxBus)>eps)out.push({kind:'siren',gain:gv(sirGain)});
  if(engOsc&&gv(engGain)>eps&&gv(sfxBus)>eps)out.push({kind:'engine',gain:gv(engGain)});
  for(const x of AU9.live)if(x.until>now)out.push({kind:'oneshot',until:x.until});
  return out;}
window.PTA=window.PTA||{};
PTA.pause={freezeSim:true,isSimPaused,setPaused,muteSfx,
  get paused(){return isSimPaused();},
  get sfxMuted(){return AU9.sfxMuted;}};
PTA.audio={get ac(){return AC;},get master(){return master;},get sfx(){return sfxBus;},get music(){return musicBus;},
  get muted(){return muted;},get sfxLevel(){return AU9.sfxLevel;},silent:sfxSilent9,liveOsc:sfxLiveOsc9,stopLive:stopLiveSfx,
  isSource:typeof isSirenSource==='function'?isSirenSource:()=>false,
  sources(){return (typeof cars!=='undefined'?cars:[]).filter(c=>typeof isSirenSource==='function'&&isSirenSource(c));}};
