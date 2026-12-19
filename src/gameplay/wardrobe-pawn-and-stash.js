// ---------------- clothing / wardrobe ----------------
function addOutfitToWardrobe(){for(const k of['top','pants','shoes','hat','glasses']){const p=player.outfit[k];if(p)wardrobe.add(wid(k,p.t,p.c));}}
function withPart(k,t,c){const o=JSON.parse(JSON.stringify(player.outfit));o[k]=t===null?null:{t,c};return o;}
const ownedW=(k,t,c)=>t===null||wardrobe.has(wid(k,t,c));
const wearingW=(k,t,c)=>{const cur=player.outfit[k];return t===null?!cur:!!cur&&cur.t===t&&cur.c===c;};
function wear(k,t,c){
  if(wearingW(k,t,c))return;
  player.outfit[k]=t===null?null:{t,c};addOutfitToWardrobe();sfx('pick');saveT=1;
  if(stars>0&&interior&&!interior.disguised&&k!=='shoes'&&k!=='pants'){interior.disguised=true;const ns=stars-1;heat=ns>0?STAR[ns]+5:0;stars=ns;lastSeen=99;msg('NEW LOOK! THE COPS LOST TRACK OF YOU (-1 STAR)','#8f8',2.5);}
  else msg('LOOKING GOOD','#c8f',1);}
function openClothing(o,ward){const title=ward?'WARDROBE':o.name,sub=()=>(ward?'Wear anything you own for free':'WALLET $'+player.money)+(stars>0?'   (a new look sheds 1 star)':'');
  const cats=()=>{const items=CLOTH_CATS.filter(c=>!(ward&&c.salon)).map(c=>{const cur=player.outfit[c.k];const st=c.styles.find(s=>cur?s.t===cur.t:s.t===null);return{label:c.name,slot:c.k,tone:cur&&cur.c,fittingLabel:c.salon?"SALON":c.name,right:(st?st.name:'')+' \u25b6',outfit:player.outfit,act:()=>styles(c)};});
    items.push({label:'Done',act:closeMenu});openMenu({title,sub:sub(),items,preview:true,home:ward,reopen:cats});};
  const styles=c=>{const f=()=>{const items=[];for(const s of c.styles){if(ward&&s.t!==null&&!c.colors.some(col=>ownedW(c.k,s.t,col[1])))continue;
      const cur=player.outfit[c.k],fabric=s.t===null?null:ward?c.colors.filter(q=>ownedW(c.k,s.t,q[1])):c.colors;
      const col=fabric&&(fabric.some(q=>cur&&cur.c===q[1])?cur.c:fabric[0][1]);
      const status=s.t!==null&&(wearingW(c.k,s.t,col)?'WEARING':!c.salon&&ownedW(c.k,s.t,col)?'OWNED':null);
      items.push({label:s.name,fabric,status,right:s.t===null?(wearingW(c.k,null)?'WEARING':'FREE'):(ward?'':'$'+s.price)+' \u25b6',outfit:s.t===null?withPart(c.k,null):withPart(c.k,s.t,col),
        act:()=>{if(s.t===null)wear(c.k,null);else colors(c,s,col);}});}
    const back=()=>{cats();menu.sel=Math.max(0,menu.items.findIndex(it=>it.slot===c.k));};
    items.push({label:'< Back',act:back});openMenu({title:title+' > '+c.name,sub:sub(),items,preview:true,roomSection:c.name,fittingKey:c.k,salon:c.salon,home:ward,reopen:f,back});};f();};
  const colors=(c,s,shown)=>{const f=()=>{const items=[];for(const col of c.colors){const own=!c.salon&&ownedW(c.k,s.t,col[1]);if(ward&&!own)continue;const on=wearingW(c.k,s.t,col[1]);
      items.push({label:s.name+' - '+col[0],fittingLabel:col[0],swatch:col[1],price:(own||on)?undefined:s.price,right:on?'WEARING':own?'OWNED':null,note:own?'In your wardrobe':c.salon?'A fresh cut':'Buying adds it to your wardrobe',outfit:withPart(c.k,s.t,col[1]),
        act:()=>{if(wearingW(c.k,s.t,col[1]))return;if((c.salon||!ownedW(c.k,s.t,col[1]))&&!ward){if(player.money<s.price){msg('NOT ENOUGH CASH','#f88');sfx('hurt');return;}player.money-=s.price;sfx('cash');if(!c.salon)wardrobe.add(wid(c.k,s.t,col[1]));}wear(c.k,s.t,col[1]);}});}
    const back=()=>{styles(c);menu.sel=Math.max(0,menu.items.findIndex(it=>it.label===s.name));};
    items.push({label:'< Back',act:back});openMenu({title:title+' > '+s.name,sub:sub(),items,preview:true,sel:Math.max(0,items.findIndex(it=>it.swatch===shown)),roomSection:s.name+' / Color',fittingKey:c.k,salon:c.salon,home:ward,reopen:f,back});};f();};
  cats();}

// ---------------- pawn shop ----------------
function giveAmmo(i,n){player.ammo[i]+=n;player.owned=player.owned||[];player.owned[i]=true;}
const PAWN_STOCK=[
  {name:'Duffel bag (tool)',price:220,note:'+6 kg carrying capacity',ok:()=>!tools.bag,fn:()=>{tools.bag=true;}},
  {name:'Used pistol (+30 ammo)',price:110,fn:()=>giveAmmo(3,30)},{name:'Used S-Uzi (+60 ammo)',price:360,fn:()=>giveAmmo(4,60)},{name:'Sawn-off shotgun (+10)',price:480,fn:()=>giveAmmo(5,10)},
  {name:'Old baseball bat',price:25,ok:()=>!(player.ammo[1]>0),fn:()=>{player.ammo[1]=Infinity;}},{name:'Pocket knife',price:35,ok:()=>!(player.ammo[2]>0),fn:()=>{player.ammo[2]=Infinity;}},
  {name:'Worn body armor (+40)',price:130,fn:()=>{player.armor=Math.min(100,player.armor+40);}},
  {name:'Knock-off aviators',price:20,note:'Goes in your wardrobe',fn:()=>{wardrobe.add(wid('glasses','aviators','#d8a020'));player.outfit.glasses={t:'aviators',c:'#d8a020'};}},
  {name:'Mystery box',price:60,note:'Could be anything',fn:()=>{if(R()<.5){const v=ri(0,180);addMoney(v);msg(v?'IT HAD $'+v+' INSIDE':'IT WAS EMPTY. SUCKER','#ff8');}else{const k=pick(Object.keys(LOOT));if(!addLoot(k))addMoney(30);}}}];
function openPawn(o){if(!o.stock||gtime>o.stockT){o.stockT=gtime+300;const pool=PAWN_STOCK.filter(s=>!s.ok||s.ok()).sort(()=>R()-.5);o.stock=pool.slice(0,6).map(s=>({s,sold:false}));}
  for(const t of ST_TOOLS)if(!o.stock.some(e=>e.s===t))o.stock.unshift({s:t,sold:false});
  const f=()=>{
    const it=[],inv=player.inv.slice();
    // A confirmation belongs to the displayed items, even if the next row has the same name.
    const sell=(first,count,value)=>{
      if(menu!==view||player.inv.length!==inv.length||inv.some((x,i)=>player.inv[i]!==x))return;
      player.inv.splice(first,count);
      addMoney(value);
      sfx('cash');
      gainXP(2*count);
      career.fenced=(career.fenced||0)+count;
    };
    let total=0;
    inv.forEach((x,i)=>{
      const v=pawnOffer(o,x);
      total+=v;
      it.push({label:'Sell '+x.name+(x.hotT>0?'  [HOT]':''),right:'+$'+v,
        note:x.hotT>0?'Hot goods sell cheap. Wait '+Math.ceil(x.hotT/60)+' min (stash it) for a better price.':'Clean goods, fair price.',
        act:()=>sell(i,1,v)});
    });
    if(inv.length>1)it.push({label:'Sell everything',right:'+$'+total,act:()=>sell(0,inv.length,total)});
    if(!inv.length)it.push({label:'(nothing to sell)',dis:true,why:'ROB SOME HOUSES FIRST'});
    for(const e of o.stock){if(e.sold||(e.s.ok&&!e.s.ok()))continue;it.push({label:'Buy: '+e.s.name,price:e.s.price,note:e.s.note||'Used. No refunds.',act:buy(e.s.price,()=>{
        if(e.sold||!o.stock.includes(e)||(e.s.ok&&!e.s.ok())||e.s.fn()===false)return false;
        e.sold=true;
      })});}
    it.push({label:'Leave',act:closeMenu});
    openMenu({title:o.name,sub:'WALLET $'+player.money+'   CARRYING '+carryW()+'/'+carryCap()+' kg',items:it,reopen:f});
    const view=menu;
  };f();}
function openShop(o){if(o.type==='clothing')return openClothing(o,false);if(o.type==='pawn')return openPawn(o);
  const f=()=>openMenu({title:o.name,sub:'WALLET $'+player.money+(o.type==='gun'?'   YOUR REP LV '+level()+' (more stock unlocks with rep)':''),items:shopItems(o),reopen:f});f();}

// ---------------- stash ----------------
function openStash(o){const f=()=>{const it=[],p=player;
    if(p.inv.length)it.push({label:'Stash all stolen goods ('+p.inv.length+')',act:()=>{stash.items.push(...p.inv);p.inv=[];msg('GOODS STASHED','#8cf',1);}});
    stash.items.forEach((x,i)=>it.push({label:'Take: '+x.name+(x.hotT>0?' [HOT]':''),right:x.w+' kg',act:()=>{if(carryW()+x.w>carryCap()){msg('TOO HEAVY','#f88');return;}p.inv.push(x);stash.items.splice(i,1);}}));
    for(const v of[100,500])it.push({label:'Stash $'+v+' cash',dis:p.money<v,why:'NOT ENOUGH CASH',act:()=>{p.money-=v;stash.cash+=v;sfx('cash');}});
    it.push({label:'Stash ALL cash',dis:p.money<=0,why:'NO CASH',act:()=>{stash.cash+=p.money;p.money=0;sfx('cash');}});
    it.push({label:'Take all stashed cash',dis:stash.cash<=0,why:'NO CASH IN THE STASH',right:'$'+stash.cash,act:()=>{addMoney(stash.cash);stash.cash=0;}});
    for(let i=1;i<WEAPONS.length;i++){const W_=WEAPONS[i];if(p.ammo[i]>0)it.push({label:'Stash '+W_.name+(W_.melee?'':' ('+p.ammo[i]+')'),act:()=>{stash.ammo[i]=W_.melee?Infinity:(stash.ammo[i]||0)+p.ammo[i];p.ammo[i]=0;if(p.wp===i)p.wp=0;}});
      if(stash.ammo[i]>0)it.push({label:'Take '+W_.name+(W_.melee?'':' ('+stash.ammo[i]+')'),act:()=>{p.ammo[i]=W_.melee?Infinity:p.ammo[i]+stash.ammo[i];stash.ammo[i]=0;p.owned=p.owned||[];p.owned[i]=true;}});}
    it.push({label:'Done',act:closeMenu});
    openMenu({title:'YOUR STASH',sub:'CASH $'+stash.cash+'   GOODS '+stash.items.length+'   WALLET $'+p.money,note:'The stash is safe when you get WASTED or BUSTED.',items:it,reopen:f});saveT=1;};f();}

// (p0b) the old phone BAG app was retired: the INVENTORY screen (v8i.js) shows the same bag, tools and stash

// ---------------- prompts ----------------
function poiPrompt3(o,d,cand){
  if(o.type==='house'){if(o.locked&&gtime>o.unlockT){if(player.pick)cand('E',d,'Picking the lock...',()=>{});else cand('E',d,'Pick the lock: '+o.name+(tools.lockpick?'':' (slow)'),()=>startPick(o));cand('R',d,tools.cutter?'Cut the glass (quiet)':'Kick the door in (loud)',()=>kickDoor(o));}
    else cand('E',d,(o.empty>gtime?'(cleaned out) ':'')+'Sneak into '+o.name,()=>enterInterior(o));return true;}
  if(o.type==='apt'){if(o.owned){cand('E',d,'Enter '+o.name,()=>enterInterior(o));const parked=garages[o.id];
      if(parked&&mpIsLocal(player))cand('R',d,'Take out your '+CAR_TYPES[parked.type].name.toLowerCase(),()=>takeCar(o,parked));}
    else cand('E',d,mpIsLocal(player)?'Buy '+o.name+' ($'+o.price+')':'Buy '+o.name+' (host only)',()=>buyApt(o));return true;}
  return false;}
function carPrompt3(c,sp,cand){for(const o of pois){if(o.type!=='apt'||!o.owned)continue;const d=Math.hypot(c.x-o.spot.x,c.y-o.spot.y);
  if(d<38&&sp<80&&canStoreCar(o,c)){
    const parked=garages[o.id];
    cand('E',d,parked?'Swap with your stored '+CAR_TYPES[parked.type].name.toLowerCase():'Park it in your garage',()=>storeCar(o,c,parked));
  }}}
function interiorPrompt3(cand){const r=interior;for(const n of r.npcs){if(n.role!=='resident'||n.dead||n.state!=='call')continue;const d=Math.hypot(player.x-n.x,player.y-n.y);if(d<45)cand('R',d,player.wp>0?'Intimidate them (stop the call)':'Grab their phone',()=>intimidate(n));}}

// ---------------- HUD ----------------
function drawHUD3(){if(state==='title')return;const u=U,p=player;ctx.save();ctx.textBaseline='top';ctx.lineJoin='round';
  if(p.inv.length){const HL=hudLayout();ctx.textAlign='left';ctx.font='bold '+Math.round(HL.f(12))+'px '+FONT;outline('BAG '+carryW()+'/'+carryCap()+' kg  '+p.inv.length+' item'+(p.inv.length>1?'s':'')+(TOUCHUI?'':'  ['+KL('bag')+']'),HL.bx+2*u,HL.bagY,'#ffd080',3*u);}
  if(p.pick)bar(W/2-150*u,H*.3,300*u,16*u,p.pick.t/p.pick.dur,'#ffd040','#332','PICKING THE LOCK...');
  const r=interior;if(r&&r.type==='house'){bar(W/2-110*u,H*.2,220*u,12*u,r.noise/100,r.noise>70?'#f44':r.noise>40?'#fa0':'#4c4','#222','NOISE');
    if(r.alarmT>0){ctx.textAlign='center';ctx.font='bold '+Math.round(22*u)+'px '+FONT;outline('ALARM IN '+Math.ceil(r.alarmT)+'s',W/2,H*.2+18*u,Math.floor(gtime*4)%2?'#f44':'#fff',4*u);}
    if(r.task)bar(W/2-150*u,H*.3,300*u,16*u,r.task.t/r.task.dur,'#4cf','#123',r.task.label);}
  ctx.restore();}

// ---------------- update / init / save ----------------
// Only the primary actor advances the shared stash. Every actor owns the
// timers for their carried items and the house they are entering or raiding.
function updateV3(dt){
  for(const x of stash.items)if(x.hotT>0)x.hotT-=dt;
  updateActorV3(dt);
}
function updateActorV3(dt){for(const x of player.inv)if(x.hotT>0)x.hotT-=dt;
  if(interior){if(interior.type==='house'&&state==='play')updateHouse(interior,dt);}else if(state==='play')updatePick(dt);}
function initV3(){player.outfit=DEFAULT_OUTFIT();player.inv=[];player.pick=null;stash={cash:0,items:[],ammo:WEAPONS.map(()=>0)};garages={};tools={lockpick:false,bag:false};wardrobe=new Set();addOutfitToWardrobe();
  for(const o of pois){if(o.type==='apt')o.owned=!!o.starter;if(o.type==='house'){o.unlockT=0;o.empty=0;o.visits=0;}if(o.type==='pawn')o.stock=null;}}
