// URL shortcuts for reviewing the actual game scenes, with their ordinary interactions.
if(!video.testing&&state==='title'&&artTour==='headlights'){
  startGame(true);player.money=2500;PTA.time.setTime(22);
  const car=cars.find(c=>c.type==='sport'&&!c.driver&&!c.wreck);
  if(car){
    window.__game.dbg.enterCar(car);window.__game.dbg.tp(car.x,car.y);
    player.x=car.x;player.y=car.y;
  }
  computePrompts();
}else if(!video.testing&&state==='title'&&(artTour==='swim'||artTour==='beach')){
  const wet=artTour==='swim';
  startGame(true);player.money=2500;
  window.__game.dbg.tp((M5.ocean+(wet?1.9:-3.1))*T,(wet?69.5:68.3)*T);
  player.a=wet?PI/2:0;player.breath=1;player.swim=wet;
  computePrompts();
}else if(!video.testing&&artTour&&state==='title'){
  const t=artTour==='wardrobe'?'clothing':artTour==='penthouse'?'apt':artTour;
  const o=pois.find(o=>o.type===t&&(artTour!=='penthouse'||o.big));
  if(o){
    startGame(true);player.money=2500;
    if(t==='apt')o.owned=true;
    window.__game.dbg.tp(o.spot.x,o.spot.y);
    window.__game.dbg.enterRoom(o);
    if(artTour==='wardrobe'){
      player.x=175;player.y=72;openClothing(o,false);
    }
    computePrompts();
  }
}
