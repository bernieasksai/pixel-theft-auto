// v9b: WASTED no longer destroys your stolen goods. Someone fences them at the pawn shop nearest to where you died;
// you get a text, the shop gets a big YOUR STUFF section (buy back at ~50% of value, one by one or all), the shop is
// marked on the minimap + in GPS, and after ~3 in-game days whatever is left sells off. Saved with the game.
// BUSTED is unchanged (the police keep the loot).
const BB9_DAYS=3,BB9_RATE=.5;
let BB9=null;   // {shop:poi, items:[{x:item, until:gameMinute}]}
const bbNow9=()=>(DN.day|0)*1440+DN.min;
const bbPrice9=x=>Math.max(5,Math.round((x.val|0)*BB9_RATE));
function bbLeft9(m){const d=Math.max(0,m-bbNow9()),dd=Math.floor(d/1440),hh=Math.floor(d%1440/60),mm=Math.floor(d%60);return dd?dd+'d '+hh+'h':hh?hh+'h '+mm+'m':mm+'m';}
function bbNearestPawn9(x,y){let b=null,bd=1e18;for(const o of pois){if(o.type!=='pawn')continue;const d=Math.hypot(o.spot.x-x,o.spot.y-y);if(d<bd){bd=d;b=o;}}return b;}
function bbFence9(items,x,y){if(!items.length)return null;const shop=BB9&&BB9.items.length?BB9.shop:bbNearestPawn9(x,y);if(!shop)return null;
  if(!BB9||BB9.shop!==shop)BB9={shop,items:[]};const until=bbNow9()+BB9_DAYS*1440;for(const it of items)BB9.items.push({x:it,until});
  const n=items.length,tot=items.reduce((a,it)=>a+bbPrice9(it),0);
  notify('SOMEONE FENCED YOUR STUFF AT '+shop.name.toUpperCase()+' \u2014 '+n+' ITEM'+(n>1?'S':'')+'. BUY '+(n>1?'THEM':'IT')+' BACK FOR $'+tot+' WITHIN '+BB9_DAYS+' DAYS','item',2,{col:'#ffd23a',imp:true,ref:'bb9'});
  try{const N=noteInit(),dr=h=>h&&h.text0==='YOU DROPPED YOUR STOLEN GOODS';N.hist=N.hist.filter(h=>!dr(h));N.q=N.q.filter(h=>!dr(h));if(dr(N.cur))N.cur.done=true;}catch(e){}   // it wasn't dropped, it was fenced
  V9B.stats.fenced+=n;return shop;}
const V9B={stats:{fenced:0,bought:0,sold:0}};
hookWrap('wasted','v9b.wasted',(o=>function(){if(state!=='play')return o.apply(this,arguments);
  const stolen=player.inv.filter(x=>bagStolen9(x)),at=interior&&interior.ret?{x:interior.ret.x,y:interior.ret.y}:player.inCar?{x:player.inCar.x,y:player.inCar.y}:{x:player.x,y:player.y};
  const r=o.apply(this,arguments);
  if(state!=='play'&&stolen.length){const gone=stolen.filter(x=>!player.inv.includes(x));try{bbFence9(gone,at.x,at.y);}catch(e){if(!V9.err)V9.err='bb:'+e;}}
  return r;}));
function bbDone9(){
  if(!BB9.items.length){
    if(gps?.type==='bb9')gps=null;
    BB9=null;
  }
  saveT=Math.min(saveT,2);
}
function bbExpire9(){
  if(!BB9)return;
  const now=bbNow9();
  if(!BB9.items.some(e=>e.until<=now))return;
  const shop=BB9.shop,sold=BB9.items.filter(e=>e.until<=now);
  BB9.items=BB9.items.filter(e=>e.until>now);
  V9B.stats.sold+=sold.length;
  bbDone9();
  if(menu?.buybackShop===shop){
    refreshMenu(false);
    // Two listings may have the same label. Require a fresh confirmation.
    if(menu)menu.fresh=1;
  }
  notify(shop.name.toUpperCase()+' SOLD '+(sold.length>1?sold.length+' OF YOUR ITEMS':'YOUR '+sold[0].x.name.toUpperCase())+' — TOO LATE TO BUY BACK','item',2,{col:'#f98',imp:true});
}
hookWrap('update','v9b.buyback',(o=>function(dt){
  const r=o.apply(this,arguments);
  if(BB9&&state==='play')bbExpire9();
  return r;
}));
// Treat Buy All as one purchase of the exact listings and total shown.
function bbBuy9(view,list){
  if(menu!==view||!BB9||view.buybackShop!==BB9.shop)return false;
  bbExpire9();
  if(menu!==view||!BB9||list.some(e=>!BB9.items.includes(e)))return false;
  const cost=list.reduce((sum,e)=>sum+bbPrice9(e.x),0);
  if(player.money<cost){msg('NOT ENOUGH CASH ($'+cost+')','#f88');sfx('hurt');return false;}
  const weight=list.reduce((sum,e)=>sum+e.x.w,0);
  if(carryW()+weight>carryCap()){msg('TOO HEAVY - SELL OR STASH SOMETHING FIRST','#f88');sfx('hurt');return false;}
  player.money-=cost;
  for(const e of list)player.inv.push(e.x);
  BB9.items=BB9.items.filter(e=>!list.includes(e));
  V9B.stats.bought+=list.length;
  bbDone9();
  sfx('cash');
  const name=list.length===1?list[0].x.name.toUpperCase():'STUFF';
  msg('GOT YOUR '+name+' BACK  -$'+cost,'#8f8',1.6);
  return true;
}
function bbDecorate9(sh){if(!menu||!BB9||BB9.shop!==sh||!BB9.items.length)return;const L=BB9.items.slice(),tot=L.reduce((a,e)=>a+bbPrice9(e.x),0),soon=Math.min(...L.map(e=>e.until));
  const view=menu;view.buybackShop=sh;view.buybackCount=L.length;
  const add=[{label:'\u2605 YOUR STUFF ('+L.length+')  \u2014  SELLS OFF IN '+bbLeft9(soon),big:true,hl:'#ffd23a',band:'rgba(255,210,58,.16)',dis:true,why:'SOMEONE FENCED IT HERE AFTER YOU GOT WASTED'}];
  for(const e of L)add.push({label:'Buy back: '+e.x.name,big:true,hl:'#ffe9a0',price:bbPrice9(e.x),right:'$'+bbPrice9(e.x)+'  ('+bbLeft9(e.until)+')',act:()=>bbBuy9(view,[e])});
  if(L.length>1)add.push({label:'Buy back ALL your stuff',big:true,hl:'#ffd23a',price:tot,right:'$'+tot,act:()=>bbBuy9(view,L)});
  add.push({label:'\u2014 SHOP \u2014',dis:true,why:'SELL LOOT OR BUY TOOLS BELOW'});
  menu.items=add.concat(menu.items);menu.sel=1;menu.sub=(menu.sub||'')+'   YOUR STUFF: '+L.length;
  const f0=menu.reopen;if(f0)menu.reopen=()=>{f0();bbDecorate9(sh);};}
hookWrap('openPawn','v9b.openPawn',(o=>function(sh){const r=o.apply(this,arguments);try{bbDecorate9(sh);}catch(e){if(!V9.err)V9.err='bbm:'+e;}return r;}));
// GPS + minimap
hookWrap('gpsTarget','v9b.gpsTarget',(o=>function(){if(gps&&gps.type==='bb9'&&BB9&&!(mission&&mission.target))return{x:BB9.shop.spot.x,y:BB9.shop.spot.y,label:'Your stuff: '+BB9.shop.name};return o.apply(this,arguments);}));
hookWrap('phoneView','v9b.phoneView',(o=>function(){const v=o.apply(this,arguments);if(phone.app==='gps'&&v&&v.items&&BB9){const s=BB9.shop.spot,d=Math.round(Math.hypot(s.x-focus.x,s.y-focus.y)/8);
    v.items.splice(1,0,{label:'\u2605 YOUR STUFF: '+BB9.shop.name+' ('+BB9.items.length+')',right:d+'m  '+bbLeft9(Math.min(...BB9.items.map(e=>e.until))),act:()=>{gps={type:'bb9',label:'Your stuff: '+BB9.shop.name};phone.open=false;msg('GPS: YOUR STUFF AT '+BB9.shop.name.toUpperCase(),'#9cf',1.5);}});}return v;}));
hookWrap('drawMiniFish6','v9b.drawMiniFish6',(o=>function(M,u,mx0,my0,mw,mh){o.apply(this,arguments);if(!BB9)return;try{let [x,y]=M(BB9.shop.spot.x,BB9.shop.spot.y);const edge=x<mx0||x>mx0+mw||y<my0||y>my0+mh;
    x=clamp(x,mx0+7*u,mx0+mw-7*u);y=clamp(y,my0+7*u,my0+mh-7*u);const k=.5+.5*Math.sin(rtNow()*5);ctx.strokeStyle='rgba(255,210,58,'+(.55+.45*k)+')';ctx.lineWidth=2*u;ctx.beginPath();ctx.arc(x,y,(edge?5:7+2*k)*u,0,TAU);ctx.stroke();
    ctx.fillStyle='#ffd23a';ctx.font='bold '+Math.round(9*u)+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('$',x,y+.5*u);}catch(e){}}));
// save / load
hookWrap('loadGame','v9b.loadGame',(o=>function(s){const r=o.call(this,s);BB9=null;
  const b=s.bb9;
  if(r&&b&&Array.isArray(b.items)&&b.items.length){
    let shop=null,bd=1e18;for(const q of pois){if(q.type!=='pawn')continue;const d=Math.hypot(q.spot.x-b.sx,q.spot.y-b.sy)+(q.name===b.shop?0:1e6);if(d<bd){bd=d;shop=q;}}
    if(shop)BB9={shop,items:b.items.filter(e=>e&&e.x&&Number.isFinite(e.until)).map(e=>({x:e.x,until:e.until}))};if(BB9&&!BB9.items.length)BB9=null;}return r;}));
hookWrap('startGame','v9b.startGame',(o=>function(fresh){if(fresh)BB9=null;return o.apply(this,arguments);}));
window.PTA=window.PTA||{};PTA.bb={get:()=>BB9,set:v=>{BB9=v;},fence:bbFence9,price:bbPrice9,left:bbLeft9,now:bbNow9,decorate:bbDecorate9,V9B,DAYS:BB9_DAYS,RATE:BB9_RATE};

// (MSGS full-text footer moved to v9i)
