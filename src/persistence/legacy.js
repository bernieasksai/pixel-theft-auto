// The outer loader parses and validates the slot once. Each legacy consumer gets
// the same flat snapshot, even when browser storage is read-only.
function saveGame(){return svWrite();}
saveGame=hookify('saveGame',saveGame);
function loadGame(s){
  player.money=s.money;
  bank=s.bank??0;
  xp=s.xp??0;
  skillPts=s.skillPts??0;
  Object.assign(stats,s.stats||{});
  Object.assign(career,s.career||{});
  if(s.ammo)player.ammo=s.ammo.map(a=>a<0?Infinity:a);
  player.owned=s.owned||[];
  // Older saves omitted ownership for the starter pistol and pistol pickups.
  // Infer it only when ammunition proves the player still had the weapon.
  if(player.ammo[3]>0)player.owned[3]=true;
  player.armor=s.armor||0;
  banklog=s.banklog||[];
  if(s.outfit3)player.outfit=s.outfit3;
  else if(s.outfit){
    const o=DEFAULT_OUTFIT();
    if(s.outfit.shirt)o.top.c=s.outfit.shirt;
    if(s.outfit.pants)o.pants.c=s.outfit.pants;
    if(s.outfit.hat)o.hat={t:'cap',c:s.outfit.hat};
    player.outfit=o;
  }
  wardrobe=new Set(s.wardrobe||[]);
  addOutfitToWardrobe();
  player.inv=s.inv||[];
  if(s.stash){
    const ammo=s.stash.ammo||[];
    stash={
      cash:s.stash.cash??0,items:s.stash.items||[],
      ammo:Array.from({length:Math.max(WEAPONS.length,ammo.length)},
        (_,i)=>ammo[i]<0?Infinity:(ammo[i]??0))
    };
  }
  garages=s.garages||{};
  tools=Object.assign({lockpick:false,bag:false},s.tools||{});
  if(s.apts)for(const o of pois)if(o.type==='apt'&&s.apts.includes(o.name))o.owned=true;
  return true;
}
loadGame=hookify('loadGame',loadGame);
player.outfit=DEFAULT_OUTFIT();player.inv=[];addOutfitToWardrobe();
Object.defineProperties(window.__game.dbg,Object.getOwnPropertyDescriptors({get inv(){return player.inv;},get stash(){return stash;},get garages(){return garages;},get tools(){return tools;},get wardrobe(){return wardrobe;},
  openPawn,openStash,openClothing,addLoot,storeCar,takeCar,startPick,kickDoor,intimidate,wear,buyApt,
  enterRoom:o=>{interior=buildRoom(o);interior.ret={x:o.spot.x,y:o.spot.y};player.x=interior.door.x;player.y=interior.door.y-22;player.a=-PI/2;return interior;},
  setHires:v=>{HIRES=v;resize();},clearHeat:()=>{heat=0;stars=0;},get HIRES(){return HIRES;},get LW(){return LW;}}));
