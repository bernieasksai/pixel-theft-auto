// ======================================================================
//  v6s: PHONE > SYSTEM > STEERING - touch driving sensitivity (1..10)
//  and stick drag distance (100%..200%), saved on this device
//  (localStorage 'pta_touch'). Logic lives in v3m (steerParams).
// ======================================================================
function steerName(s){return s<=3?'LOW':s<=7?'MEDIUM':'HIGH';}
function steerSet(k,v){const P=TS.pref;if(k==='s')P.steerS=clamp(Math.round(v),1,10);else P.steerD=clamp(Math.round(v*10)/10,1,2);saveTouchPrefs();}
function steerView(v){const P=TS.pref,sp=steerParams();v.title='STEERING';
  v.lines.push(TOUCHUI?'Tap \u2212 / + to adjust. Try it right away.':'For touch screens (iPad / phone). Keys and gamepad are not affected.');
  v.items.push({label:'Sensitivity',sub:steerName(sp.s)+(sp.s===STEER_DEF.s?' (default)':''),right:String(sp.s),adj:d=>steerSet('s',sp.s+d),act:()=>steerSet('s',sp.s>=10?1:sp.s+1)});
  v.items.push({label:'Drag distance',sub:sp.mul<=1.05?'Short (classic)':sp.mul>=1.75?'Long thumb travel':'Medium'+(Math.abs(sp.mul-STEER_DEF.d)<.01?' (default)':''),right:Math.round(sp.mul*100)+'%',adj:d=>steerSet('d',sp.mul+d*.1),act:()=>steerSet('d',sp.mul>=1.95?1:sp.mul+.1)});
  v.items.push({label:'Style: '+(P.steer==='dir'?'POINT & DRIVE':'GAS / STEER'),sub:P.steer==='dir'?'Point where to go':'Up = gas, left/right = steer',act:()=>{P.steer=P.steer==='dir'?'tank':'dir';saveTouchPrefs();}});
  v.items.push({label:'Reset steering',sub:'Sensitivity '+STEER_DEF.s+', drag '+Math.round(STEER_DEF.d*100)+'%',act:()=>{P.steerS=STEER_DEF.s;P.steerD=STEER_DEF.d;saveTouchPrefs();msg('STEERING RESET','#8cf',1.2);}});
  v.items.push({label:'\u2039 Back to System',act:()=>{phone.app='system';phone.sel=0;}});
  v.foot.push('Lower = gentler steering.','Saved on this device.');}
touchSysItems=hookify('touchSysItems',touchSysItems);
hookWrap('touchSysItems','v6s.touchSysItems',(o=>function(){const L=o();L.unshift({label:'Steering  \u203a',right:steerName(steerParams().s),act:()=>{phone.app='steering';phone.sel=0;}});return L;}));
hookWrap('phoneView','v6s.phoneView',(o=>function(){if(phone.app==='steering'){const v={title:'STEERING',lines:[],items:[],foot:[]};steerView(v);return v;}return o();}));
hookWrap('phoneKey','v6s.phoneKey',(o=>function(code){if(phone.app==='steering'&&(code==='Escape'||code==='Backspace')){phone.app='system';phone.sel=0;return;}return o(code);}));
window.__game&&Object.defineProperties(window.__game,Object.getOwnPropertyDescriptors({get steer(){return{params:steerParams(),def:STEER_DEF,dbg:STEER_DBG,set:steerSet,name:steerName,joyR,touchPrefs};}}));
