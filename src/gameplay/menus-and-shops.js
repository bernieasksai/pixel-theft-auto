// ---------- fade / menus ----------
function startFade(text,mid,hold){fade={t:0,hold:hold===undefined?1:hold,text:text||'',mid,done:false};}
function openMenu(m){menu=Object.assign({sel:0,items:[]},m);sfx('phone');}
function closeMenu(){menu=null;}
// refreshMenu(own): rebuild a live menu. own=true = the player's own action just ran (labels may legitimately change, e.g. ENGINE LV1 > LV2): keep the row index.
// Otherwise (the world changed the list: job failed, car wrecked...) the highlight follows the ACTION it was on (matched by label); if that action is gone the
// highlight goes to the last (exit) row and menu.fresh is set, so a confirm that was already in flight is ignored once and a fresh choice is needed.
// ONE car-validity rule for the garage prompt, opening the menu, menu actions and the hand-in (before the fade and in its callback): not wrecked, HP>0, not burning, still on the map
function carUsable(c,o){return !!c&&!c.wreck&&c.hp>0&&(o&&o.type==='garage'||!(c.fire>0))&&cars.includes(c);}   // (a plain garage may still repair + extinguish a burning car that has HP)
function menuCarOk(m){const c=m&&m.car;return !(c&&m.garage)||carUsable(c,m.garage);}
function refreshMenu(own){if(!menu||!menu.reopen)return;const m0=menu,s=m0.sel,it0=m0.items[s],key=it0&&it0.label,fr=m0.fresh,f=m0.reopen;
  if(!own&&!menuCarOk(m0)){menu=null;msg('THE CAR IS WRECKED','#f88',2.5);return;}   // a hand-in / garage menu for a car that just got destroyed closes
  f();if(!menu)return;const n=menu.items.length;
  if(own){menu.sel=Math.min(s,n-1);if(fr)menu.fresh=fr;return;}
  const k=menu.items.findIndex(i=>i.label===key);if(k>=0){menu.sel=k;if(fr)menu.fresh=fr;}else{menu.sel=n-1;menu.fresh=1;}}
function menuKey(code){const m=menu,n=m.items.length;
  if(code==='ArrowUp'||code==='KeyW'){m.sel=(m.sel-1+n)%n;m.fresh=0;}else if(code==='ArrowDown'||code==='KeyS'){m.sel=(m.sel+1)%n;m.fresh=0;}
  else if(code==='Enter'||code==='KeyE'||code==='Space'){activateMenuItem(m.sel);}
  else if(code==='Escape'||code==='Backspace'||code==='KeyQ'||code==='KeyC'){if(m.back&&code!=='KeyC')m.back();else closeMenu();}}
menuKey=hookify('menuKey',menuKey);
function activateMenuItem(i){const m=menu,it=m.items[i];if(!it)return;if(!menuCarOk(m)){menu=null;msg('THE CAR IS WRECKED','#f88',2.5);return;}if(m.fresh){m.fresh=0;msg('THE LIST CHANGED - PICK AGAIN','#fc8',1.6);return;}m.sel=i;if(it.dis){msg(it.why||'NOT AVAILABLE','#f88',1.4);sfx('hurt');return;}it.act();if(menu===m)refreshMenu(true);}
activateMenuItem=hookify('activateMenuItem',activateMenuItem);
function buy(price,fn,req){return()=>{if(req&&level()<req){msg('REQUIRES REP LEVEL '+req,'#f88');sfx('hurt');return;}if(player.money<price){msg('NOT ENOUGH CASH','#f88');sfx('hurt');return;}
  // A grant can fail after the menu was drawn (bag full, stock sold, dock full).
  // Legacy grants return undefined on success. Only an explicit false cancels.
  if(fn()===false)return;
  player.money-=price;sfx('cash');saveT=Math.min(saveT,2);};}
buy=hookify('buy',buy);
function bankTx(v){if(!mpIsLocal(player)){msg('ONLY THE HOST CAN USE THIS ACCOUNT','#fc8');return;}if(v>0){v=Math.min(v,player.money);if(v<=0){msg('NO CASH IN WALLET','#f88');return;}player.money-=v;bank+=v;banklog.unshift('DEPOSIT   +$'+v);}
  else{v=Math.min(-v,bank);if(v<=0){msg('ACCOUNT IS EMPTY','#f88');return;}bank-=v;player.money+=v;banklog.unshift('WITHDRAW  -$'+v);}
  banklog=banklog.slice(0,6);sfx('cash');saveT=Math.min(saveT,2);}
function openBank(title){const f=()=>openMenu({title,sub:'WALLET $'+player.money+'   ACCOUNT $'+bank,note:'Money in the bank is safe when you get WASTED.',reopen:f,items:[
  {label:'Deposit $100',act:()=>bankTx(100)},{label:'Deposit $500',act:()=>bankTx(500)},{label:'Deposit ALL cash',act:()=>bankTx(player.money)},
  {label:'Withdraw $100',act:()=>bankTx(-100)},{label:'Withdraw $500',act:()=>bankTx(-500)},{label:'Withdraw $2000',act:()=>bankTx(-2000)},{label:'Done',act:closeMenu}]});f();}
const SHIRTS=[['Crimson','#c82828'],['Royal Blue','#2850c8'],['Lime','#58c030'],['Hot Pink','#ff40b0'],['Black','#202020'],['White','#e8e8e8'],['Gold','#e2c22a'],['Purple','#7a30c0']];
const PANTSC=[['Denim','#2a3a6a'],['Black','#181818'],['Khaki','#9a8a5a'],['White','#d8d8d8'],['Brown','#3a2a1a']];
const HATS=[['Red cap','#c02020'],['Black cap','#151515'],['Blue cap','#2040c0'],['Cowboy','#8a5a2a']];
function shopItems(o){const t=o.type,it=[],p=player;
  const food=(n,pr,hp,fx,note)=>it.push({label:n,price:pr,note,act:buy(pr,()=>{heal(hp);if(fx)fx();msg(n.toUpperCase()+(hp?' +'+hp+' HP':''),'#8f8',1.4);})});
  if(t==='grocery'){food('Candy bar',5,10);food('Burger',15,25);food('Family meal',35,60);food('Energy drink',25,10,()=>buffs.stam=Math.max(buffs.stam,60),'Unlimited sprint 60s');
    food('First-aid kit',90,0,()=>{p.hp=Math.max(p.hp,hpMax());},'Full heal');}
  else if(t==='gas'){food('Hot dog',10,20);food('Coffee',8,5,()=>buffs.stam=Math.max(buffs.stam,40),'Unlimited sprint 40s');food('Energy drink',25,10,()=>buffs.stam=Math.max(buffs.stam,60),'Unlimited sprint 60s');
    it.push({label:'Scratch ticket',price:10,note:'Feeling lucky?',act:buy(10,()=>{const r=R();if(r<.01){addMoney(2000);msg('JACKPOT!!! +$2000','#ff0',3);}else if(r<.1){addMoney(100);msg('WINNER +$100','#7f7');}else msg('NO LUCK','#aaa',1);})});}
  else if(t==='clothing'){for(const s of SHIRTS)it.push({label:'Shirt: '+s[0],price:40,swatch:s[1],act:buy(40,()=>{p.shirt=s[1];msg('LOOKING SHARP','#c8f');})});
    for(const s of PANTSC)it.push({label:'Pants: '+s[0],price:30,swatch:s[1],act:buy(30,()=>{p.pants=s[1];})});
    for(const s of HATS)it.push({label:'Hat: '+s[0],price:25,swatch:s[1],act:buy(25,()=>{p.hat=s[1];})});it.push({label:'Take hat off',price:0,act:()=>{p.hat=null;}});}
  else if(t==='gun'){const L=level();
    const wpn=(i,n,pr,ammo,apr,req)=>{const own=p.ammo[i]>0||(WEAPONS[i].melee&&p.ammo[i]===Infinity);
      if(WEAPONS[i].melee){it.push({label:n,price:pr,req,dis:own||L<req,why:own?'ALREADY OWNED':'REQUIRES REP LEVEL '+req,right:own?'OWNED':null,act:buy(pr,()=>{p.ammo[i]=Infinity;msg(n+' ACQUIRED','#ff8');},req)});return;}
      if(p.ammo[i]>0||p.owned&&p.owned[i])it.push({label:n+' ammo x'+ammo,price:apr,req,dis:L<req,why:'REQUIRES REP LEVEL '+req,act:buy(apr,()=>{p.ammo[i]+=ammo;},req)});
      else it.push({label:'Buy '+n+' (+'+ammo+')',price:pr,req,dis:L<req,why:'REQUIRES REP LEVEL '+req,act:buy(pr,()=>{p.ammo[i]+=ammo;p.owned=p.owned||[];p.owned[i]=true;msg(n+' ACQUIRED','#ff8');},req)});};
    wpn(1,'Baseball bat',60,0,0,1);wpn(2,'Combat knife',80,0,0,1);wpn(3,'Pistol',200,36,40,1);wpn(4,'S-Uzi',600,90,80,2);wpn(5,'Shotgun',850,16,60,3);wpn(6,'Assault rifle',1600,90,140,5);
    it.push({label:'Body armor (50)',price:250,req:2,dis:L<2,why:'REQUIRES REP LEVEL 2',act:buy(250,()=>{p.armor=Math.max(p.armor,50);msg('ARMOR ON','#8cf');},2)});
    it.push({label:'Heavy armor (100)',price:500,req:4,dis:L<4,why:'REQUIRES REP LEVEL 4',act:buy(500,()=>{p.armor=100;msg('HEAVY ARMOR ON','#8cf');},4)});}
  it.push({label:'Leave counter',act:closeMenu});return it;}
// (openShop lives in a later module; the old copy here was never used)
