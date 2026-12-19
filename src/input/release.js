// v9in (CN-22): Firefox Shift+right-click still opens a context menu (preventDefault is
// ignored by design). keyup/mouseup are dropped, so WASD / fire stay "held".
// releaseAllInput() clears every held key, mouse button, and touch/joystick state.
// Called on contextmenu (we still preventDefault for normal right-click), blur,
// visibilitychange hidden, pointercancel / lostpointercapture (mouse and pen only;
// touch is left to touchend so phone and menu taps still register), mouseleave of
// the window/document (skipped while a touch gesture is held), and fullscreenchange. Blur still pauses SP (CN-21). Sneak is a
// toggle (ST.crouch) and is left alone; sprint is a held Shift and is released.
// The right mouse button is not used in-game (only button 0 aims/fires).
function releaseAllInput(){
  for(const k in keys)keys[k]=false;
  if(typeof KB!=='undefined'&&KB){KB.phys={};KB.swallow={};}
  mouse.down=false;
  if(typeof releaseTouch==='function')releaseTouch();
  if(typeof GP!=='undefined'&&GP){GP.held={};GP.fire=false;GP.nav={};}
  return true;}
function reconcileModifiers(e){
  if(!e)return;
  const phys=typeof KB!=='undefined'&&KB?KB.phys:null;
  const off=(a,b)=>{keys[a]=false;keys[b]=false;if(phys){phys[a]=false;phys[b]=false;}};
  const on=(a,b)=>{if(!keys[a]&&!keys[b]){keys[a]=true;if(phys)phys[a]=true;}};
  const sync=(a,b,v)=>{if(v)on(a,b);else off(a,b);};
  if('shiftKey' in e)sync('ShiftLeft','ShiftRight',!!e.shiftKey);
  if('ctrlKey' in e)sync('ControlLeft','ControlRight',!!e.ctrlKey);
  if('altKey' in e)sync('AltLeft','AltRight',!!e.altKey);
  if(typeof e.getModifierState==='function'){
    if(!e.getModifierState('Meta')&&!e.getModifierState('OS')){
      keys.MetaLeft=keys.MetaRight=keys.OSLeft=keys.OSRight=false;
      if(phys)phys.MetaLeft=phys.MetaRight=phys.OSLeft=phys.OSRight=false;}}
}
function healMouseButtons(e){
  if(!e||e.buttons==null)return;
  if(e.buttons===0||!(e.buttons&1)){
    if((typeof GP==='undefined'||!GP.fire)&&(typeof TS==='undefined'||!TS.aim))mouse.down=false;}
}
function touchGestureActive(){return typeof TS!=='undefined'&&TS&&!!(TS.menuDrag||TS.joy||TS.aim||TS.gunHold||(TS.pick&&TS.pick.drag)||(TS.held&&Object.keys(TS.held).length));}
function onInputInterrupt(e){
  if(e&&e.type==='contextmenu'){try{e.preventDefault();}catch(err){}}
  // Chrome (Android and desktop touch) fires lostpointercapture, and sometimes
  // pointercancel, at the end of a tap *before* touchend. Releasing here used
  // to clear TS.menuDrag so in-game phone / menu taps never registered (drags
  // still scrolled because they run on touchmove). Leave those gestures to the
  // touchend / touchcancel handlers. Mouse and pen interrupts still release
  // (the CN-22 Firefox context-menu case).
  if(e&&(e.type==='lostpointercapture'||e.type==='pointercancel')){
    if(e.pointerType==='touch'||(!e.pointerType&&touchGestureActive()))return;}
  if(e&&e.type==='mouseleave'&&touchGestureActive())return;
  releaseAllInput();}
addEventListener('contextmenu',onInputInterrupt,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAllInput();});
addEventListener('pointercancel',onInputInterrupt,true);
addEventListener('lostpointercapture',onInputInterrupt,true);
const _ml=e=>onInputInterrupt(e);
addEventListener('mouseleave',_ml);
document.addEventListener('mouseleave',_ml);
if(document.documentElement)document.documentElement.addEventListener('mouseleave',_ml);
addEventListener('fullscreenchange',onInputInterrupt);
document.addEventListener('fullscreenchange',onInputInterrupt);
document.addEventListener('webkitfullscreenchange',onInputInterrupt);
addEventListener('keydown',e=>reconcileModifiers(e),true);
addEventListener('keyup',e=>reconcileModifiers(e),true);
addEventListener('mousemove',e=>{reconcileModifiers(e);healMouseButtons(e);},true);
// pause always drops held keys so unpausing after blur / a context menu is clean
if(typeof setPaused==='function')setPaused=hookify('setPaused',setPaused);
if(typeof setPaused==='function')hookWrap('setPaused','v9in.setPaused',(o=>function(on){if(on)releaseAllInput();return o.apply(this,arguments);}));
window.PTA=window.PTA||{};
PTA.input={releaseAllInput,reconcileModifiers,healMouseButtons};
try{window.__game=window.__game||{};if(window.PTA&&PTA.hooks)__game.hooks=PTA.hooks;}catch(e){}

if(typeof layoutTouch==='function'&&typeof packTouchMid==='function'){
  if(!layoutTouch._hook)layoutTouch=hookify('layoutTouch',layoutTouch);
  hookWrap('layoutTouch','v9in.packTouchMid',(o=>function(){const out=o();packTouchMid(out);TS.btns=out;return out;}));
}
