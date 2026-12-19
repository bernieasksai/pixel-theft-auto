// ---------- boot ----------
focus.x=500;for(let i=0;i<40;i++)spawnPed(0,600);for(let i=0;i<14;i++)spawnTraffic(0,700,R()<.1);
window.__game={gfx:video,get state(){return state;},player,get cars(){return cars;},get peds(){return peds;},startGame,get fps(){return fps;},get stars(){return stars;},addHeat:v=>addHeat(v),
  get pois(){return pois;},get atms(){return atms;},get interior(){return interior;},get menu(){return menu;},get phone(){return phone;},get mission(){return mission;},get offers(){return offers;},
  get bank(){return bank;},get xp(){return xp;},get stats(){return stats;},get buffs(){return buffs;},get prompts(){return prompts;},get hookSpots(){return hookSpots;},press:c=>onPress(c),
  dbg:{explode:c=>explode(c),damageCar,killPed,busted:()=>busted(),wasted:()=>wasted(),get heat(){return heat;},gainXP,addMoney,openPhone,phoneKey,menuKey,startMission,saveGame:()=>saveGame(),loadGame:()=>loadGame(),refreshMenu,
    tp:(x,y)=>{const t=player.inCar||player;t.x=x;t.y=y;if(player.inCar){t.vx=0;t.vy=0;}focus.x=x;focus.y=y;cam.x=x;cam.y=y;},
    enterPOI:o=>{interior=buildRoom(o);interior.ret={x:o.spot.x,y:o.spot.y};player.x=interior.door.x;player.y=interior.door.y-22;},
    exitPOI:()=>{if(interior){if(interior.rob)finishRobbery(interior,true);player.x=interior.ret.x;player.y=interior.ret.y;interior=null;}},
    openShop,openGarage,openBank,hireHooker,mugPed,meleeAttack,startRobbery:()=>startRobbery(interior),computePrompts,
    carAt:(type,x,y)=>{const c=makeCar(type||'sedan',x,y,0);cars.push(c);return c;},
    enterCar:c=>{player.inCar=c;c.driver='player';player.active=true;}},
  stepFrames:(n,dt)=>{for(let i=0;i<n;i++)update(dt||1/60);render();}};
try{if(window.PTA&&PTA.hooks)window.__game.hooks=PTA.hooks;}catch(e){}
requestAnimationFrame(video.testing?video.drivingTrial:frame);

// local keyboard co-op (a P2 keyboard player is present): the arrow keys belong to P2, so P1's menu hints say WASD
function coopKb(){try{return !!(MP.on&&players.length>1&&!players.some(o=>o&&o.mpPeer));}catch(e){return false;}}
