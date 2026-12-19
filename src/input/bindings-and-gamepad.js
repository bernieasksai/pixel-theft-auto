// ======================================================================
//  v4k: keyboard remapping (phone > System > Controls) + basic gamepad
//  Game logic keeps reading "canonical" codes (keys.KeyW, onPress('KeyE')...);
//  physical keys are translated through the bindings here. Touch is untouched.
// ======================================================================
const KB_KEY='pta_keys';
// weapon slot keys (v9p): 1-9, 0, minus, equals -> slots 1-12 (fists ... hammer)
const WKEYS=[['Digit1','Numpad1'],['Digit2','Numpad2'],['Digit3','Numpad3'],['Digit4','Numpad4'],['Digit5','Numpad5'],['Digit6','Numpad6'],['Digit7','Numpad7'],
  ['Digit8','Numpad8'],['Digit9','Numpad9'],['Digit0','Numpad0'],['Minus','NumpadSubtract'],['Equal','NumpadAdd']];
const WKEY_NAMES=['fists','bat','knife','pistol','uzi','shotgun','rifle','katana','machete','chainsaw','crowbar','hammers'];
const WKEY_IDX={};WKEYS.forEach((k,i)=>WKEY_IDX[k[0]]=i);
const KB_ACTIONS=[
  {id:'up',label:'Up / accelerate',canon:'KeyW',def:['KeyW','ArrowUp']},
  {id:'down',label:'Down / reverse',canon:'KeyS',def:['KeyS','ArrowDown']},
  {id:'left',label:'Left / steer left',canon:'KeyA',def:['KeyA','ArrowLeft']},
  {id:'right',label:'Right / steer right',canon:'KeyD',def:['KeyD','ArrowRight']},
  {id:'attack',label:'Attack / handbrake',canon:'Space',def:['Space',null]},
  {id:'sprint',label:'Sprint / nitro',canon:'ShiftLeft',def:['ShiftLeft','ShiftRight']},
  {id:'interact',label:'Interact / car in-out',canon:'KeyE',def:['KeyE','KeyF']},
  {id:'rob',label:'Rob / mug / kick door',canon:'KeyR',def:['KeyR',null]},
  {id:'sneak',label:'Sneak (quiet walk) on / off',canon:'SneakKey',def:['KeyX',null]},
  {id:'tow',label:'Tow hook / release (tow truck)',canon:'TowHook',def:['KeyH',null]},
  {id:'fish',label:'Fish: cast / hook / reel',canon:'FishKey',def:['KeyG',null]},
  {id:'phone',label:'Phone',canon:'KeyC',def:['KeyC',null],must:1},
  {id:'bag',label:'Inventory (bag)',canon:'KeyI',def:['KeyI',null]},
  {id:'wnext',label:'Next weapon',canon:'KeyQ',def:['KeyQ','Tab']},
  {id:'wprev',label:'Previous weapon',canon:'WeapPrev',def:['KeyZ',null]},
  ...WKEYS.map((k,i)=>({id:'w'+(i+1),label:'Weapon '+(i+1)+' ('+WKEY_NAMES[i]+')',canon:k[0],def:[k[0],k[1]]})),
  {id:'pause',label:'Pause',canon:'KeyP',def:['KeyP',null]},
  {id:'mute',label:'Mute sound',canon:'KeyM',def:['KeyM',null]}];
const KB_BY={},KB_IDX={};KB_ACTIONS.forEach((a,i)=>{KB_BY[a.id]=a;KB_IDX[a.id]=i;});
const KB_RESERVED=new Set(['Escape','MetaLeft','MetaRight','OSLeft','OSRight','ContextMenu','Fn','F11','F12']);
const KB_UI_RAW=new Set(['Escape','Enter','NumpadEnter','Backspace','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
const KB_FALLBACK=['KeyC','KeyJ','KeyK','KeyL','KeyU','KeyO','KeyY','KeyT','KeyG','KeyB','KeyN','KeyV','KeyX'];
const kbOkCode=c=>typeof c==='string'&&/^[A-Za-z][A-Za-z0-9]{0,23}$/.test(c)&&!KB_RESERVED.has(c);
function kbDefaults(){const b={};for(const a of KB_ACTIONS)b[a.id]=a.def.slice();return b;}
// load + validate (like the Display prefs: anything odd falls back to defaults, never throws)
function kbLoad(){let o=null;try{o=JSON.parse(localStorage.getItem(KB_KEY)||'null');}catch(e){o=null;}
  const src=(o&&typeof o==='object'&&o.v===1&&o.b&&typeof o.b==='object'&&!Array.isArray(o.b))?o.b:{};const b={},used=new Set();
  // user-set entries claim their keys first, then defaults fill missing actions
  const order=[...KB_ACTIONS.filter(a=>Array.isArray(src[a.id])),...KB_ACTIONS.filter(a=>!Array.isArray(src[a.id]))];
  for(const a of order){const raw=Array.isArray(src[a.id])?src[a.id]:a.def;let v=[0,1].map(i=>kbOkCode(raw[i])&&!used.has(raw[i])?raw[i]:null);
    if(v[0]===v[1])v[1]=null;if(!v[0]&&v[1]){v[0]=v[1];v[1]=null;}
    if(!v[0]&&a.must)v[0]=[...a.def,...KB_FALLBACK].find(c=>c&&!used.has(c))||null;
    for(const c of v)if(c)used.add(c);b[a.id]=v;}
  return b;}
const KB={b:kbLoad(),map:{},phys:{},cap:null,note:'',swallow:{}};
function kbRebuild(){KB.map={};for(const a of KB_ACTIONS)for(const c of KB.b[a.id])if(c)(KB.map[c]=KB.map[c]||[]).push(a.id);}
kbRebuild();
function kbSave(){try{localStorage.setItem(KB_KEY,JSON.stringify({v:1,b:KB.b}));}catch(e){}}
// human names for codes
const KB_NAMES={Space:'SPACE',ShiftLeft:'SHIFT',ShiftRight:'R-SHIFT',ControlLeft:'CTRL',ControlRight:'R-CTRL',AltLeft:'ALT',AltRight:'R-ALT',Tab:'TAB',Enter:'ENTER',NumpadEnter:'NUM ENTER',
  Backspace:'BKSP',CapsLock:'CAPS',ArrowUp:'\u25b2',ArrowDown:'\u25bc',ArrowLeft:'\u25c0',ArrowRight:'\u25b6',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",
  Comma:',',Period:'.',Slash:'/',Backslash:'\\',Backquote:'`',Insert:'INS',Delete:'DEL',Home:'HOME',End:'END',PageUp:'PGUP',PageDown:'PGDN',WeapPrev:'-'};
function KN(c){if(!c)return'\u2014';if(KB_NAMES[c])return KB_NAMES[c];let m;if((m=/^Key([A-Z])$/.exec(c)))return m[1];if((m=/^Digit(\d)$/.exec(c)))return m[1];if((m=/^Numpad(.+)$/.exec(c)))return'NUM '+m[1].toUpperCase();
  return c.replace(/(Left|Right)$/,'').toUpperCase().slice(0,8);}
function KL(id){const a=KB.b[id];return a&&a[0]?KN(a[0]):'\u2014';}
function kbPair(id){const a=KB.b[id];return KN(a[0])+(a[1]?' / '+KN(a[1]):'');}
function kbNorm(id){const v=KB.b[id];if(!v[0]&&v[1]){v[0]=v[1];v[1]=null;}if(v[0]&&v[0]===v[1])v[1]=null;}
// bind code to (id, slot); conflicts are swapped (the other action gets our old key) and reported
function kbAssign(id,slot,code){const a=KB_BY[id];if(!a)return false;
  if(!kbOkCode(code)){KB.note=KN(code)+' is reserved (Esc always pauses / closes).';msg(KB.note.toUpperCase(),'#f88',1.6);return false;}
  const cur=KB.b[id][slot];if(cur===code){KB.note='No change.';return true;}let note='';
  for(const o of KB_ACTIONS)for(const s of[0,1]){if(o.id===id&&s===slot)continue;if(KB.b[o.id][s]!==code)continue;
    if(o.id===id){KB.b[id][s]=cur;note='Swapped primary and secondary.';continue;}
    const left=KB.b[o.id][1-s];
    if(o.must&&!cur&&!left){KB.note=KN(code)+' is the only '+o.label+' key - give it another key first.';msg(KB.note.toUpperCase(),'#f88',2);return false;}
    KB.b[o.id][s]=cur;kbNorm(o.id);note=KN(code)+' was on "'+o.label+'"'+(cur?' - swapped, it now uses '+KN(cur)+'.':' - removed from it.');}
  KB.b[id][slot]=code;kbNorm(id);kbRebuild();kbSave();KB.note=note||(a.label+': '+KN(code)+'.');if(note)msg('KEY CONFLICT: SWAPPED','#ffd23a',1.6);else msg(a.label.toUpperCase()+': '+KN(code),'#8f8',1.2);
  return true;}
function kbClear(id,slot){const a=KB_BY[id];if(!a)return;if(slot===0&&a.must&&!KB.b[id][1]){KB.note='The phone always needs a key.';return;}KB.b[id][slot]=null;kbNorm(id);kbRebuild();kbSave();KB.note='Cleared.';}
function kbResetAction(id){const a=KB_BY[id];const nv=[null,null];
  a.def.forEach((c,i)=>{if(!c)return;for(const o of KB_ACTIONS){if(o.id===id)continue;const v=KB.b[o.id];for(const s of[0,1])if(v[s]===c){if(o.must&&!v[1-s])return;v[s]=null;kbNorm(o.id);}}
    if(!KB_ACTIONS.some(o=>o.id!==id&&KB.b[o.id].includes(c)))nv[i]=c;});
  KB.b[id]=nv;kbNorm(id);if(!KB.b[id][0]&&a.must)KB.b[id]=a.def.slice();kbRebuild();kbSave();KB.note=a.label+' reset.';}
function kbReset(){KB.b=kbDefaults();KB.cap=null;kbRebuild();kbSave();KB.note='All keys back to defaults.';}
function kbStartCapture(id,slot){KB.cap={id,slot,t:performance.now()};KB.note='';}
function kbCancel(why){KB.cap=null;KB.note=why||'Cancelled - nothing changed.';}
// ---------------- keyboard event translation ----------------
// P2's physical keys are reserved for the shared keyboard session only.
// Never remove those alternatives from the preferences written by kbSave().
function p2OwnsKey(code){return coopKb()&&Object.values(MP.keys).includes(code);}
function kbUiCtx(){return state!=='play'||!!menu||!!phone.open||!!fade;}
function kbDown(e){const code=e.code;if(!code)return;
  if(KB.cap){e.preventDefault();if(e.repeat)return;if(code==='Escape')kbCancel();else if(kbAssign(KB.cap.id,KB.cap.slot,code))KB.cap=null;else KB.cap=null;KB.swallow[code]=1;KB.phys[code]=true;return;}
  if(p2OwnsKey(code)){e.preventDefault();KB.phys[code]=true;return;}
  const acts=KB.map[code]||[];
  if(acts.length||code==='Space'||code==='Tab'||/^Arrow/.test(code)||code==='Backspace')e.preventDefault();
  if(KB.phys[code])return;KB.phys[code]=true;
  if(state==='title'||state==='over'){onPress(code);return;}
  if(code==='Escape'||(kbUiCtx()&&KB_UI_RAW.has(code))){onPress(code==='NumpadEnter'?'Enter':code);return;}
  if(!acts.length){if(code==='Enter'||code==='NumpadEnter')onPress('Enter');return;}// legacy: Enter = interact
  for(const id of acts){const c=KB_BY[id].canon,was=keys[c];keys[c]=true;if(!was||c==='WeapPrev')onPress(c);}}
function kbUp(e){const code=e.code;if(!code)return;KB.phys[code]=false;if(KB.swallow[code]){delete KB.swallow[code];return;}
  for(const id of KB.map[code]||[]){const c=KB_BY[id].canon;keys[c]=kbHeldCanon(c)||!!GP.held[c];}}
addEventListener('blur',()=>{KB.phys={};KB.swallow={};});
hookWrap('onPress','v4k.onPress',(o=>function(code){if(code==='WeapPrev'){if(state==='play'&&!menu&&!phone.open&&!fade){cycleWeapon(-1);}return;}return o(code);}));
// ---------------- phone screens ----------------
function kbSysIdx(){const v=phoneViewBase('system');return Math.max(0,v.items.findIndex(it=>/^Controls/.test(it.label)));}
const phoneViewBase=a=>{const s=phone.app;phone.app=a;const v=phoneView();phone.app=s;return v;};
function kbView(v){if(phone.app==='keys'){v.title='CONTROLS';
    v.lines.push(TOUCHUI?'Keyboard keys (touch uses the on-screen buttons).':'Pick an action to change its keys. Esc closes.');if(KB.note)v.lines.push(KB.note);
    KB_ACTIONS.forEach(a=>v.items.push({label:a.label,right:kbPair(a.id),act:()=>{phone.app='keybind';phone.kbAct=a.id;phone.sel=0;KB.note='';}}));
    v.items.push({label:'Reset all to defaults',act:()=>{kbReset();msg('CONTROLS RESET','#8cf',1.4);}});
    v.items.push({label:'\u2039 Back to System',act:()=>{phone.app='system';phone.sel=kbSysIdx();}});
    v.foot.push('Saved on this device.  Mouse aims + fires.',gpStatus());return;}
  const a=KB_BY[phone.kbAct]||KB_ACTIONS[0],b=KB.b[a.id];v.title='SET KEYS';
  if(KB.cap&&performance.now()-KB.cap.t>12000)kbCancel('No key pressed - cancelled.');
  v.lines.push(a.label.toUpperCase(),'Primary:    '+KN(b[0]),'Secondary:  '+(b[1]?KN(b[1]):'(none)'));
  if(KB.cap){v.lines.push('','>>> PRESS A KEY FOR '+(KB.cap.slot?'SECONDARY':'PRIMARY')+' <<<','Esc cancels.');v.items.push({label:'Cancel',act:()=>kbCancel()});return;}
  if(KB.note)v.lines.push(KB.note);
  v.items.push({label:'Change primary key',right:KN(b[0]),act:()=>kbStartCapture(a.id,0)});
  v.items.push({label:'Change secondary key',right:b[1]?KN(b[1]):'',act:()=>kbStartCapture(a.id,1)});
  if(b[1])v.items.push({label:'Clear secondary key',act:()=>kbClear(a.id,1)});
  v.items.push({label:'Reset this action',right:a.def.filter(Boolean).map(KN).join(' / '),act:()=>kbResetAction(a.id)});
  v.items.push({label:'\u2039 Back to Controls',act:()=>{phone.app='keys';phone.sel=KB_IDX[a.id];KB.note='';}});
  v.foot.push('Taken keys are swapped, not lost.');}
hookWrap('phoneView','v4k.phoneView',(o=>function(){const a=phone.app;if(a==='keys'||a==='keybind'){const v={title:'CONTROLS',lines:[],items:[],foot:[]};kbView(v);return v;}
  const v=o();if(a==='system'){const i=v.items.findIndex(it=>/^Display/.test(it.label));v.items.splice(i+1,0,{label:'Controls / key bindings  \u203a',right:'',act:()=>{phone.app='keys';phone.sel=0;KB.note='';}});}return v;}));
hookWrap('phoneKey','v4k.phoneKey',(o=>function(code){
  if(KB.cap){kbCancel();return;}// only taps / clicks / wheel get here while capturing; they cancel
  if(code==='Escape'){phone.open=false;return;}// Esc always closes the phone
  if(code==='Backspace'&&(phone.app==='keys'||phone.app==='keybind')){if(phone.app==='keybind'){phone.app='keys';phone.sel=KB_IDX[phone.kbAct]||0;}else{phone.app='system';phone.sel=kbSysIdx();}KB.note='';return;}
  return o(code);}));
// title-screen controls list from the live bindings
function titleKeyLines(){const P=id=>KB.b[id][0],S=id=>KB.b[id][1],mv=['up','left','down','right'];
  const def=mv.every(id=>P(id)===KB_BY[id].def[0]),arr=mv.every(id=>S(id)===KB_BY[id].def[1]);
  const prim=def?'WASD':mv.map(id=>KN(P(id))).join(' '),sec=arr?'ARROWS':mv.some(S)?mv.map(id=>KN(S(id))).join(' '):'';
  const two=id=>KN(P(id))+(S(id)?' / '+KN(S(id)):''),wdef=WKEYS.every((k,i)=>P('w'+(i+1))===k[0]);
  return[[prim+(sec?' / '+sec:''),'Walk / Drive'],['MOUSE','Aim (click to attack)'],[two('attack'),'Attack on foot / Handbrake'],[two('sprint'),'Sprint / Nitro'],[two('interact'),'Interact: cars, doors, buy, pick locks'],[two('rob'),'Rob / mug / kick a door in'],
    [KL('phone')+' / '+KL('bag'),'Phone / Inventory (stolen goods)'],[KL('wnext')+' / '+KL('wprev')+(wdef?' / 1-9, 0, -, =':''),'Next / prev weapon'+(wdef?' (1 = fists)':'')],[KL('pause')+' / '+KL('mute'),'Pause / Mute'],['PHONE > SYSTEM','Controls: change your keys']];}
function hintBarText(){return KL('interact')+': interact   '+KL('rob')+': rob/mug   '+KL('phone')+': phone   '+KL('wnext')+': weapon   '+KL('sprint')+': sprint';}
// prompt key badge (E / R slots show the bound key; long names get a wider badge)
function kbBadge(k,u){const kk=KL(k==='R'?'rob':'interact'),f=ctx.font;ctx.font='bold '+Math.round((kk.length>2?10:16)*u)+'px '+FONT;const w=Math.max(22*u,ctx.measureText(kk).width+8*u);ctx.font=f;return{kk,w,ex:w-22*u,fs:'bold '+Math.round((kk.length>2?10:16)*u)+'px '+FONT};}
// ---------------- basic gamepad (standard mapping) ----------------
// sticks / d-pad move, A interact (OK in menus), B rob (back in menus), X handbrake / attack, Y bag,
// LB / RB prev / next weapon, LT sprint / nitro, RT fire, right stick aims, Back phone, Start pause / close.
const GP={on:false,held:{},prevB:[],nav:{},navT:{},fire:false,id:''};
function gpStatus(){return GP.on?'Gamepad: '+(GP.id||'connected').slice(0,26):'Gamepad: plug one in + press a button';}
function gpPoll(){const list=navigator.getGamepads?navigator.getGamepads():[];let gp=null;for(const g of list||[])if(g&&g.connected){gp=g;break;}
  if(!gp){if(GP.on){for(const c in GP.held)if(GP.held[c]){GP.held[c]=false;keys[c]=kbHeldCanon(c);}if(GP.fire){mouse.down=false;GP.fire=false;}}GP.on=false;return;}
  GP.on=true;GP.id=gp.id;const ax=gp.axes||[],bt=i=>!!(gp.buttons[i]&&(gp.buttons[i].pressed||gp.buttons[i].value>.5)),ui=kbUiCtx();
  const up=(ax[1]||0)<-.45||bt(12),dn=(ax[1]||0)>.45||bt(13),lf=(ax[0]||0)<-.45||bt(14),rt=(ax[0]||0)>.45||bt(15);
  const held={KeyW:!ui&&up,KeyS:!ui&&dn,KeyA:!ui&&lf,KeyD:!ui&&rt,Space:!ui&&bt(2),ShiftLeft:!ui&&(bt(6)||bt(10))};
  for(const c in held)if(held[c]!==!!GP.held[c]){GP.held[c]=held[c];keys[c]=held[c]||kbHeldCanon(c);}
  const now=performance.now();
  if(ui){for(const [k,on] of [['ArrowUp',up],['ArrowDown',dn],['ArrowLeft',lf],['ArrowRight',rt]]){if(on&&(!GP.nav[k]||now>GP.navT[k])){onPress(k);GP.navT[k]=now+(GP.nav[k]?120:380);}GP.nav[k]=on;}}else GP.nav={};
  const edge=i=>bt(i)&&!GP.prevB[i];
  if(state==='title'||state==='over'){if(edge(0)||edge(9))onPress('Enter');}
  else{if(edge(0))onPress(ui?'Enter':'KeyE');if(edge(1))onPress(ui?'Backspace':'KeyR');if(edge(3))onPress('KeyI');if(edge(5))onPress('KeyQ');if(edge(4))onPress('WeapPrev');if(edge(11))onPress('SneakKey');
    if(edge(8))onPress('KeyC');if(edge(9))onPress(phone.open||menu?'Escape':'KeyP');}
  // right stick aim + RT fire (same trick as the touch aim stick)
  const rx=ax[2]||0,ry=ax[3]||0,rl=Math.hypot(rx,ry),fire=bt(7);
  if(state==='play'&&!ui){if(rl>.3){const [sx,sy]=playerScreen(),d=170*DPRS;mouse.x=sx+rx/rl*d;mouse.y=sy+ry/rl*d;mouse.last=gtime;}
    if(fire!==GP.fire){mouse.down=fire;GP.fire=fire;}}else if(GP.fire){mouse.down=false;GP.fire=false;}
  GP.prevB=gp.buttons.map((b,i)=>bt(i));}
function kbHeldCanon(c){for(const a of KB_ACTIONS)if(a.canon===c)return KB.b[a.id].some(k=>k&&KB.phys[k]&&!KB.swallow[k]&&!p2OwnsKey(k));return false;}
(function gpLoop(){try{if(GP.on||navigator.getGamepads&&[...(navigator.getGamepads()||[])].some(g=>g&&g.connected))gpPoll();}catch(e){}requestAnimationFrame(gpLoop);})();
window.__game.kb={KB,KB_ACTIONS,assign:kbAssign,clear:kbClear,reset:kbReset,resetAction:kbResetAction,load:kbLoad,KN,KL,titleKeyLines,hintBarText,get cap(){return KB.cap;},GP,gpPoll};
