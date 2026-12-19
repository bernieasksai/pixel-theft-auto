function saveGame(){try{const o=player.outfit;localStorage.setItem(SAVE_KEY,JSON.stringify({v:3,money:player.money,bank,xp,skillPts,stats,career,ammo:player.ammo.map(a=>a===Infinity?-1:a),owned:player.owned||[],armor:Math.round(player.armor),
  outfit:{shirt:o.top.c,pants:o.pants.c,hat:o.hat?o.hat.c:null},outfit3:o,banklog,wardrobe:[...wardrobe],inv:player.inv,stash:{cash:stash.cash,items:stash.items,ammo:stash.ammo.map(a=>a===Infinity?-1:a)},
  garages,tools,apts:pois.filter(q=>q.type==='apt'&&q.owned).map(q=>q.name)}));}catch(e){}}
saveGame=hookify('saveGame',saveGame);
function loadGame(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!s)return false;player.money=s.money|0;bank=s.bank|0;xp=s.xp|0;skillPts=s.skillPts|0;Object.assign(stats,s.stats||{});Object.assign(career,s.career||{});
  if(s.ammo&&s.ammo.length===7)player.ammo=s.ammo.map(a=>a<0?Infinity:a);player.owned=s.owned||[];player.armor=s.armor||0;banklog=s.banklog||[];
  if(s.outfit3&&s.outfit3.top)player.outfit=s.outfit3;else if(s.outfit){const o=DEFAULT_OUTFIT();if(s.outfit.shirt)o.top.c=s.outfit.shirt;if(s.outfit.pants)o.pants.c=s.outfit.pants;if(s.outfit.hat)o.hat={t:'cap',c:s.outfit.hat};player.outfit=o;}
  wardrobe=new Set(s.wardrobe||[]);addOutfitToWardrobe();player.inv=Array.isArray(s.inv)?s.inv:[];
  if(s.stash)stash={cash:s.stash.cash|0,items:s.stash.items||[],ammo:Array.from({length:Math.max(WEAPONS.length,(s.stash.ammo||[]).length)},(_,i)=>{const a=(s.stash.ammo||[])[i];return a==null?0:a<0?Infinity:a;})};
  garages=s.garages||{};tools=Object.assign({lockpick:false,bag:false},s.tools||{});if(s.apts)for(const o of pois)if(o.type==='apt'&&s.apts.includes(o.name))o.owned=true;
  return true;}catch(e){return false;}}
loadGame=hookify('loadGame',loadGame);
player.outfit=DEFAULT_OUTFIT();player.inv=[];addOutfitToWardrobe();
Object.defineProperties(window.__game.dbg,Object.getOwnPropertyDescriptors({get inv(){return player.inv;},get stash(){return stash;},get garages(){return garages;},get tools(){return tools;},get wardrobe(){return wardrobe;},
  openPawn,openStash,openClothing,addLoot,storeCar,takeCar,startPick,kickDoor,intimidate,wear,buyApt,
  enterRoom:o=>{interior=buildRoom(o);interior.ret={x:o.spot.x,y:o.spot.y};player.x=interior.door.x;player.y=interior.door.y-22;player.a=-PI/2;return interior;},
  setHires:v=>{HIRES=v;resize();},clearHeat:()=>{heat=0;stars=0;},get HIRES(){return HIRES;},get LW(){return LW;}}));
