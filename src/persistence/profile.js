// ======================================================================
//  v9sv (CN-18 / p0d stage 9): save format v4.
//  One save object with a version, a player profile, and a world.  A future multiplayer build can keep
//  several profiles next to one world.  Weapons are a list (id + ammo + owned) instead of a 7-slot
//  array, so all 12 weapons and any later ones fit.  Older saves (v3 and the pre-v3 flat keys) are
//  migrated on load without dropping fields.
// ======================================================================
const SV={v:4,stats:{saves:0,loads:0,migrated:0,err:0}};
const svWid=i=>(WEAPONS[i]&&WEAPONS[i].name||('w'+i)).toLowerCase().replace(/[^a-z0-9]+/g,'_');
const svAmmo=a=>a===Infinity?-1:(+a||0);
function svSettingsSnap(){const o={};try{for(const k of['pta_nightbright','pta_touch','pta_display','pta_gore','pta_rainfx','pta_ticker','pta_lores','pta_kb']){const v=localStorage.getItem(k);if(v!=null)o[k]=v;}}catch(e){}return o;}
function svSettingsApply(o){if(!o||typeof o!=='object')return;try{for(const k in o)if(k.indexOf('pta_')===0&&typeof o[k]==='string')localStorage.setItem(k,o[k]);}catch(e){}}
function svWeapList(){const L=[];for(let i=0;i<WEAPONS.length;i++)L.push({id:svWid(i),i,ammo:svAmmo(player.ammo[i]),owned:!!(player.owned&&player.owned[i])});return L;}
function svWeapApply(list,ammoKey,ownedKey,into){const ammo=into[ammoKey]||[],owned=into[ownedKey]||[];
  const byI=[],byId={};if(Array.isArray(list))for(const w of list){if(!w)continue;if(Number.isFinite(w.i))byI[w.i]=w;if(w.id)byId[w.id]=w;}
  const n=Math.max(WEAPONS.length,ammo.length,byI.length,list&&list.length||0);
  const A=[],O=[];for(let i=0;i<n;i++){const w=byI[i]||byId[svWid(i)];
    if(w){A[i]=svAmmo(w.ammo);O[i]=!!w.owned;}else{A[i]=i<ammo.length?svAmmo(ammo[i]===undefined?0:ammo[i]):(i===0?-1:0);O[i]=!!owned[i];}}
  into[ammoKey]=A;into[ownedKey]=O;}
function svStashList(st){if(!st)return{cash:0,items:[],ammo:[]};const ammo=st.ammo||[];
  if(Array.isArray(st.ammo)&&st.ammo[0]&&typeof st.ammo[0]==='object')return{cash:st.cash|0,items:st.items||[],ammo:st.ammo};
  return{cash:st.cash|0,items:st.items||[],ammo:ammo.map((a,i)=>({id:svWid(i),i,ammo:svAmmo(a===Infinity?-1:a)}))};}
function svStashApply(st){if(!st)return st;if(Array.isArray(st.ammo)&&st.ammo[0]&&typeof st.ammo[0]==='object'){const A=[];for(let i=0;i<WEAPONS.length;i++)A[i]=0;
    for(const w of st.ammo){const i=Number.isFinite(w.i)?w.i:WEAPONS.findIndex((_,k)=>svWid(k)===w.id);if(i>=0)A[i]=svAmmo(w.ammo);}st=Object.assign({},st,{ammo:A});}
  return st;}
function svPack(){const o=player.outfit;
  const profile={money:player.money|0,bank:bank|0,xp:xp|0,skillPts:skillPts|0,stats:stats,career:career,
    weapons:svWeapList(),wp:player.wp|0,armor:Math.round(player.armor||0),
    outfit:{shirt:o&&o.top?o.top.c:null,pants:o&&o.pants?o.pants.c:null,hat:o&&o.hat?o.hat.c:null},outfit3:o,
    banklog:banklog,wardrobe:typeof wardrobe!=='undefined'&&wardrobe?[...wardrobe]:[],inv:player.inv||[],
    stash:svStashList(typeof stash!=='undefined'?stash:null),
    garages:typeof garages!=='undefined'?garages:{},tools:typeof tools!=='undefined'?tools:{lockpick:false,bag:false},
    apts:typeof pois!=='undefined'?pois.filter(q=>q.type==='apt'&&q.owned).map(q=>q.name):[],
    msgs:typeof imp9Pack==='function'?imp9Pack():null,settings:svSettingsSnap()};
  const world={tod:typeof DN!=='undefined'?Math.round(DN.min*10)/10:null,tday:typeof DN!=='undefined'?DN.day:1,
    seed:typeof _simSeed!=='undefined'?(_simSeed>>>0):null,rng:typeof _simS!=='undefined'?{s:_simS>>>0,seed:_simSeed>>>0}:null,
    wx:typeof WX!=='undefined'?{st:WX.st,left:Math.round(WX.left),cloud:+WX.cloud.toFixed(3),rain:+WX.rain.toFixed(3),wet:+WX.wet.toFixed(3),pud:+WX.pud.toFixed(3)}:null,
    bb9:typeof BB9!=='undefined'&&BB9&&BB9.items&&BB9.items.length?{shop:BB9.shop.name,sx:BB9.shop.spot.x,sy:BB9.shop.spot.y,items:BB9.items.map(e=>({x:e.x,until:e.until}))}:null,
    wanted:{heat:+heat||0,stars:stars|0,lastSeen:+lastSeen||0},
    impounds:typeof W4!=='undefined'&&W4.stats?{n:W4.stats.impound|0}:null};
  return{v:SV.v,profile,world};}
// flatten v4 (or pass through v3 / unknown) so the existing load wrappers still see the keys they know
function svToFlat(s){if(!s||typeof s!=='object')return s;
  if((s.v|0)<4||!s.profile){const f=Object.assign({},s);if(f.ammo&&f.ammo.length<WEAPONS.length){while(f.ammo.length<WEAPONS.length)f.ammo.push(0);}
    if(f.stash)f.stash=svStashApply(f.stash);SV.stats.migrated++;return f;}
  const p=s.profile||{},w=s.world||{},f={v:3,money:p.money,bank:p.bank,xp:p.xp,skillPts:p.skillPts,stats:p.stats,career:p.career,
    ammo:[],owned:[],armor:p.armor,outfit:p.outfit,outfit3:p.outfit3,banklog:p.banklog,wardrobe:p.wardrobe,inv:p.inv,
    stash:svStashApply(p.stash&&p.stash.ammo&&p.stash.ammo[0]&&typeof p.stash.ammo[0]==='object'?p.stash:{cash:p.stash&&p.stash.cash,items:p.stash&&p.stash.items,ammo:(p.stash&&p.stash.ammo)||[]}),
    garages:p.garages,tools:p.tools,apts:p.apts,tod:w.tod,tday:w.tday,wx:w.wx,bb9:w.bb9,rng:w.rng,msg9:p.msgs,
    wp:p.wp,_wanted:w.wanted,_impounds:w.impounds,_settings:p.settings};
  svWeapApply(p.weapons, 'ammo','owned',f);
  if(f.stash&&Array.isArray(f.stash.ammo)&&f.stash.ammo[0]&&typeof f.stash.ammo[0]==='object')f.stash=svStashApply(f.stash);
  SV.stats.migrated++;return f;}
function svApplyExtra(flat){if(!flat)return;
  if(Number.isFinite(flat.wp)&&flat.wp>=0&&flat.wp<WEAPONS.length)player.wp=flat.wp;
  if(flat._wanted){if(Number.isFinite(flat._wanted.heat))heat=flat._wanted.heat;if(Number.isFinite(flat._wanted.stars))stars=flat._wanted.stars;if(Number.isFinite(flat._wanted.lastSeen))lastSeen=flat._wanted.lastSeen;}
  if(flat._settings)svSettingsApply(flat._settings);
  if(flat._impounds&&typeof W4!=='undefined'&&W4.stats&&Number.isFinite(flat._impounds.n))W4.stats.impound=flat._impounds.n;}
function svWrite(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(svPack()));SV.stats.saves++;}catch(e){SV.stats.err++;}}
hookWrap('saveGame','v9sv.saveGame',(o=>function(){const r=o.apply(this,arguments);svWrite();return r;}));
hookWrap('loadGame','v9sv.loadGame',(o=>function(){let flat=null;try{const raw=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');SV.lastRaw=raw;flat=svToFlat(raw);if(flat)localStorage.setItem(SAVE_KEY,JSON.stringify(flat));}catch(e){SV.stats.err++;}
  const r=o.apply(this,arguments);if(r){try{svApplyExtra(flat);svWrite();}catch(e){SV.stats.err++;}SV.stats.loads++;}return r;}));
window.PTA=window.PTA||{};PTA.save={v:SV.v,pack:svPack,migrate:svToFlat};
