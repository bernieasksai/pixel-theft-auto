// ======================================================================
//  v9sv (CN-18 / p0d stage 9): save format v4.
//  One save object with a version, a player profile, and a world.  A future multiplayer build can keep
//  several profiles next to one world.  Weapons are a list (id + ammo + owned) instead of a 7-slot
//  array, so all 12 weapons and any later ones fit.  Older saves (v3 and the pre-v3 flat keys) are
//  migrated on load without dropping fields.
// ======================================================================
const SV={v:4,starting:false,blocked:true,loaded:false,text:null,lastRaw:null,stats:{saves:0,loads:0,migrated:0,err:0}};
const svWid=i=>(WEAPONS[i]&&WEAPONS[i].name||('w'+i)).toLowerCase().replace(/[^a-z0-9]+/g,'_');
const svAmmo=a=>a===Infinity?-1:(+a||0);
const SV_PREFS=['pta_nightbright','pta_touch','pta_display','pta_gore','pta_rainfx','pta_ticker','pta_lores','pta_kb',KB_KEY];
function svSettingsSnap(){
  const o={};
  for(const k of SV_PREFS){
    try{const v=localStorage.getItem(k);if(v!==null)o[k]=v;}catch(e){}
  }
  return o;
}
function svSettingsApply(o){
  if(!o||typeof o!=='object')return;
  // Settings are saved immediately, independently of checkpoints. Another tab
  // may have changed them since the title loaded. Fill only missing keys.
  for(const k of SV_PREFS){
    let v;
    try{
      v=localStorage.getItem(k);
      if(v===null){
        if(typeof o[k]!=='string')continue;
        v=o[k];
        localStorage.setItem(k,v);
      }
    }catch(e){continue;}
    // The input and display modules initialized before Continue.
    switch(k){
      case 'pta_nightbright': if(Number.isInteger(+v)&&+v>=1&&+v<=10)DN.bright=+v;break;
      case 'pta_gore': if(['0','1','2'].includes(v))V9.gore=+v;break;
      case 'pta_rainfx': if(['0','1','2','3'].includes(v))WX.fx=+v;break;
      case 'pta_ticker': if(TICK_STEPS.includes(+v))TICK_SPEED=+v;break;
      case 'pta_display': Object.assign(DISP,dispPrefs());break;
      case 'pta_touch': {
        const old=TS.pref.mode;
        Object.assign(TS.pref,touchPrefs());
        if(old!==TS.pref.mode)setTouchUI(TS.pref.mode==='on'||(TS.pref.mode==='auto'&&TOUCHCAP));
        break;
      }
      case 'pta_lores': {
        const hires=v!=='1';
        if(HIRES!==hires){HIRES=hires;resize();}
        break;
      }
      case KB_KEY: KB.b=kbLoad();kbRebuild();break;
    }
  }
}
function svWeapList(){const L=[];for(let i=0;i<WEAPONS.length;i++)L.push({id:svWid(i),i,ammo:svAmmo(player.ammo[i]),owned:!!(player.owned&&player.owned[i])});return L;}
function svWeapApply(list,ammoKey,ownedKey,into){const ammo=into[ammoKey]||[],owned=into[ownedKey]||[];
  const byI=[],byId={};if(Array.isArray(list))for(const w of list){if(!w)continue;if(Number.isFinite(w.i))byI[w.i]=w;if(w.id)byId[w.id]=w;}
  const n=Math.max(WEAPONS.length,ammo.length,byI.length,list&&list.length||0);
  const A=[],O=[];for(let i=0;i<n;i++){const w=byI[i]||byId[svWid(i)];
    if(w){A[i]=svAmmo(w.ammo);O[i]=!!w.owned;}else{A[i]=i<ammo.length?svAmmo(ammo[i]===undefined?0:ammo[i]):(i===0?-1:0);O[i]=!!owned[i];}}
  into[ammoKey]=A;into[ownedKey]=O;}
function svStashList(st){if(!st)return{cash:0,items:[],ammo:[]};const ammo=st.ammo||[];
  if(Array.isArray(st.ammo)&&st.ammo[0]&&typeof st.ammo[0]==='object')return{cash:st.cash??0,items:st.items||[],ammo:st.ammo};
  return{cash:st.cash??0,items:st.items||[],ammo:ammo.map((a,i)=>({id:svWid(i),i,ammo:svAmmo(a===Infinity?-1:a)}))};}
function svStashApply(st){if(!st)return st;if(Array.isArray(st.ammo)&&st.ammo[0]&&typeof st.ammo[0]==='object'){const A=[];for(let i=0;i<WEAPONS.length;i++)A[i]=0;
    for(const w of st.ammo){const i=Number.isFinite(w.i)?w.i:WEAPONS.findIndex((_,k)=>svWid(k)===w.id);if(i>=0)A[i]=svAmmo(w.ammo);}st=Object.assign({},st,{ammo:A});}
  return st;}
function svPack(){const o=player.outfit;
  const profile={money:player.money,bank,xp,skillPts,stats,career,
    weapons:svWeapList(),wp:player.wp|0,armor:Math.round((state==='dead'?respawnArmor():player.armor)||0),
    outfit:{shirt:o&&o.top?o.top.c:null,pants:o&&o.pants?o.pants.c:null,hat:o&&o.hat?o.hat.c:null},outfit3:o,
    banklog:banklog,wardrobe:typeof wardrobe!=='undefined'&&wardrobe?[...wardrobe]:[],inv:player.inv||[],
    stash:svStashList(typeof stash!=='undefined'?stash:null),
    garages:typeof garages!=='undefined'?garages:{},tools:typeof tools!=='undefined'?tools:{lockpick:false,bag:false},
    apts:typeof pois!=='undefined'?pois.filter(q=>q.type==='apt'&&q.owned).map(q=>q.name):[],
    msgs:typeof imp9Pack==='function'?imp9Pack():null,settings:svSettingsSnap()};
  const world={tod:typeof DN!=='undefined'?Math.round(DN.min*10)/10:null,tday:typeof DN!=='undefined'?DN.day:1,
    seed:typeof _simSeed!=='undefined'?(_simSeed>>>0):null,rng:typeof _simS!=='undefined'?{s:_simS>>>0,seed:_simSeed>>>0}:null,
    wx:typeof WX!=='undefined'?{st:WX.st,left:WX.left,seed:WX.seed,nextBolt:WX.nextBolt,
      cloud:WX.cloud,rain:WX.rain,light:WX.light,wet:WX.wet,pud:WX.pud}:null,
    bb9:typeof BB9!=='undefined'&&BB9&&BB9.items&&BB9.items.length?{shop:BB9.shop.name,sx:BB9.shop.spot.x,sy:BB9.shop.spot.y,items:BB9.items.map(e=>({x:e.x,until:e.until}))}:null,
    // Continue starts alive, even if the player closed the page during the death screen.
    wanted:state==='dead'?{heat:0,stars:0,lastSeen:99}:{heat:+heat||0,stars:stars|0,lastSeen:+lastSeen||0},
    impounds:typeof W4!=='undefined'&&W4.stats?{n:W4.stats.impound|0}:null};
  return{v:SV.v,profile,world};}
// Normalize in memory. Never stage a flat v3 copy in the player's real slot.
function svToFlat(s){
  if(!svValid(s))return null;
  if(s.v!==SV.v){
    const flat={...s};
    if(Array.isArray(s.ammo)){
      flat.ammo=s.ammo.slice();
      while(flat.ammo.length<WEAPONS.length)flat.ammo.push(0);
    }
    if(s.stash)flat.stash=svStashApply(s.stash);
    SV.stats.migrated++;
    return flat;
  }
  const p=s.profile,w=s.world;
  const flat={
    v:3,money:p.money,bank:p.bank,xp:p.xp,skillPts:p.skillPts,stats:p.stats,career:p.career,
    armor:p.armor,outfit:p.outfit,outfit3:p.outfit3,banklog:p.banklog,wardrobe:p.wardrobe,
    inv:p.inv,stash:svStashApply(p.stash),garages:p.garages,tools:p.tools,apts:p.apts,
    tod:w.tod,tday:w.tday,wx:w.wx,bb9:w.bb9,rng:w.rng,
    // Old builds wrote a newer read/clear action to msg9 on a v4 record.
    msg9:Array.isArray(s.msg9)?s.msg9:p.msgs,
    wp:p.wp,_wanted:w.wanted,_impounds:w.impounds,_settings:p.settings
  };
  svWeapApply(p.weapons,'ammo','owned',flat);
  return flat;
}
function svApplyExtra(flat){if(!flat)return;
  if(Number.isFinite(flat.wp)&&flat.wp>=0&&flat.wp<WEAPONS.length)player.wp=flat.wp;
  if(flat._wanted){if(Number.isFinite(flat._wanted.heat))heat=flat._wanted.heat;if(Number.isFinite(flat._wanted.stars))stars=flat._wanted.stars;if(Number.isFinite(flat._wanted.lastSeen))lastSeen=flat._wanted.lastSeen;}
  if(flat._settings)svSettingsApply(flat._settings);
  if(flat._impounds&&typeof W4!=='undefined'&&W4.stats&&Number.isFinite(flat._impounds.n))W4.stats.impound=flat._impounds.n;}

// Reject incomplete profiles before any subsystem starts assigning default values.
// Old flat saves are intentionally less strict than the versioned profile format.
function svValid(s){
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const list=x=>x===undefined||Array.isArray(x);
  const number=x=>x===undefined||Number.isFinite(x);
  const weapon=w=>obj(w)&&Number.isFinite(w.ammo)&&(
    w.i==null?typeof w.id==='string':Number.isInteger(w.i)&&w.i>=0&&w.i<WEAPONS.length);
  const ammo=a=>a===null||Number.isFinite(a);
  if(!obj(s)||(s.v!==undefined&&(!Number.isInteger(s.v)||s.v<1||s.v>SV.v)))return false;
  const p=s.v===SV.v?s.profile:s;
  if(!obj(p)||!Number.isFinite(p.money)||!number(p.bank)||!number(p.xp))return false;
  if(s.v===SV.v){
    if(!obj(s.world)||!Number.isFinite(p.bank)||!Number.isFinite(p.xp)||
       !obj(p.stats)||!obj(p.career)||!obj(p.stash)||!Array.isArray(p.inv)||
       !Array.isArray(p.weapons)||!p.weapons.length)return false;
    if(!p.weapons.every(weapon))return false;
  }
  // Attachment reconciliation counts down to each saved ownership total.
  const own=p.career?.inv8?.own;
  if(own&&(!obj(own)||!Object.values(own).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647)))return false;
  if(!list(p.ammo)||!list(p.owned)||!list(p.apts)||!list(p.banklog)||!list(p.wardrobe)||
     !list(p.inv)||(p.inv&&!p.inv.every(obj))||!number(p.armor)||!number(p.skillPts))return false;
  if(p.ammo&&!p.ammo.every(ammo))return false;
  if(p.stash){
    const st=p.stash;
    if(!obj(st)||!number(st.cash)||!list(st.ammo)||!list(st.items)||(st.items&&!st.items.every(obj)))return false;
    if(st.ammo&&!st.ammo.every(obj(st.ammo[0])?weapon:ammo))return false;
  }
  if(p.outfit3&&(!obj(p.outfit3.top)||!obj(p.outfit3.pants)))return false;
  return true;
}

// No separate writes for time, weather, gear, messages or randomness. A failed
// serialization or setItem leaves the previously committed slot untouched.
function svCanSave(){
  return !SV.starting&&!SV.blocked&&!MP.act&&NET.role!=='client'&&!(NET.role==='host'&&NET.headless)&&
    !(MPS.role==='host'&&MPS.nohost);
}
function svWrite(messagesOnly=false){
  if(!svCanSave()||(messagesOnly&&!SV.loaded))return false;
  try{
    // A second tab may have advanced this profile since Continue.
    if(localStorage.getItem(SAVE_KEY)!==SV.text){
      SV.blocked=true;
      msg('SAVE CHANGED IN ANOTHER TAB - RELOAD TO CONTINUE','#f88',6);
      return false;
    }
    const record=messagesOnly?JSON.parse(SV.text):svPack();
    if(messagesOnly){
      if(record.v===SV.v){record.profile.msgs=imp9Pack();delete record.msg9;}
      else record.msg9=imp9Pack();
    }
    if(!svValid(record))throw new Error('Incomplete profile');
    const text=JSON.stringify(record);
    localStorage.setItem(SAVE_KEY,text);
    SV.text=text;
    SV.loaded=true;
    if(!messagesOnly){SV.stats.saves++;saveT=30;}
    return true;
  }catch(e){
    SV.stats.err++;
    return false;
  }
}
function svTick(dt){
  if(state!=='play'||!svCanSave())return;
  saveT-=dt;
  if(saveT<=0){
    saveT=30;
    if(!saveGame())msg('AUTOSAVE FAILED - CHECK STORAGE','#f88',4);
  }
}

hookWrap('loadGame','v9sv.loadGame',o=>function(text){
  SV.lastRaw=null;
  SV.loaded=false;
  SV.blocked=true;
  try{
    SV.text=text===undefined?localStorage.getItem(SAVE_KEY):text;
    if(SV.text===null){SV.blocked=false;return false;}
    const raw=JSON.parse(SV.text);
    const flat=svToFlat(raw);
    if(!flat)throw new Error('Unsupported or incomplete profile');
    if(!o.call(this,flat))throw new Error('Could not load profile');
    svApplyExtra(flat);
    SV.lastRaw=raw;
    SV.loaded=true;
    SV.blocked=false;
    SV.stats.loads++;
    return true;
  }catch(e){
    SV.stats.err++;
    return false;
  }
});
window.PTA=window.PTA||{};PTA.save={v:SV.v,pack:svPack,migrate:svToFlat};
