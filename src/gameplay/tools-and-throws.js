// v9c: crowbar (melee + pries car/house locks faster, a bit louder) and throwable hammers (spin in flight, knock down, land as pickups).
WEAPONS.push({name:'CROWBAR',melee:true,rate:.42,dmg:30,range:16,kd:.55,ko:true,spread:0,pellets:1,spd:0,snd:'swing',crow:1},
  {name:'HAMMER',melee:false,rate:.45,dmg:45,spread:0,pellets:1,spd:0,snd:'swing',thrown:1});
const WI_CROW=10,WI_HAM=11;
const V9C={ham:[],pk:[],stats:{thrown:0,hits:0,kills:0,grabbed:0,pries:0}};
const hasCrow9=()=>player.ammo[WI_CROW]>0;
// crowbar pry: car + house locks ~45% faster (unless you already have the electronic bypass), a bit noisier
stStartTask=hookify('stStartTask',stStartTask);
hookWrap('stStartTask','v9c.stStartTask',(o=>function(kind,tg){const r=o.apply(this,arguments);const k=ST.task;if(k&&kind==='car'&&hasCrow9()&&!tools.bypass&&!k.crow){k.crow=true;k.dur*=.55;V9C.stats.pries++;msg('PRYING THE DOOR WITH THE CROWBAR...','#ff8',1.4);}return r;}));
hookWrap('startPick','v9c.startPick',(o=>function(h){const r=o.apply(this,arguments);const k=player.pick;if(k&&k.o===h&&hasCrow9()&&!tools.bypass&&!k.crow){k.crow=true;k.dur*=.55;V9C.stats.pries++;msg('PRYING THE LOCK WITH THE CROWBAR...','#ff8',1.4);}return r;}));
hookWrap('updatePick','v9c.updatePick',(o=>function(dt){const k=player.pick;if(k&&k.crow&&state==='play'&&!interior)try{stMakeNoise(.12);}catch(e){}return o.apply(this,arguments);}));
function throwHammer9(a){const p=player;if(p.shootT>0||!(p.ammo[WI_HAM]>0))return;p.ammo[WI_HAM]--;p.shootT=WEAPONS[WI_HAM].rate;p.swingT=.18;
  V9C.ham.push({byUid:MP.on?mpUidOf(p):0,x:p.x+Math.cos(a)*8,y:p.y+Math.sin(a)*8,vx:Math.cos(a)*330,vy:Math.sin(a)*330,t:0,spin:0,lvl:p.lvl|0});V9C.stats.thrown++;sfx('swing',p.x,p.y);try{stMakeNoise(.1);}catch(e){}
  if(p.ammo[WI_HAM]<=0){msg('OUT OF HAMMERS - PICK THEM BACK UP','#fa0',1.4);}}
function landHam9(h){V9C.pk.push({x:h.x,y:h.y,a:h.spin,t:0,lvl:h.lvl});while(V9C.pk.length>30)V9C.pk.shift();}
// hammer vs car (p0b): any car on the hammer's level, including parked and wrecked ones
function hamCar9(x,y,h){for(const c of cars){if((c.lvl|0)!==(h.lvl|0)||c===player.inCar)continue;if(Math.abs(c.x-x)>40||Math.abs(c.y-y)>40)continue;if(pointInCar(c,x,y,2))return c;}return null;}
function hamHitCar9(h,c){if(!c.wreck)damageCar(c,6,true);const sp=Math.hypot(h.vx,h.vy)||1;h.x-=h.vx/sp*3;h.y-=h.vy/sp*3;h.vx*=-.2;h.vy*=-.2;
  for(let k=0;k<5;k++)addP(h.x,h.y,rr(-50,50),rr(-50,50),.2,1.5,'#ffe080',true);sfx('punch',h.x,h.y);V9C.stats.carHits=(V9C.stats.carHits||0)+1;
  if(!c.wreck&&c.driver&&c.driver!=='player'){if(c.driver==='cop')addHeat(10);else if(c.ai)c.ai.panic=5;}}   // same as a bullet hitting a car
// Flight and expiry belong to the world clock. Damage is credited to the
// thrower, regardless of which player's window drives the outdoor world.
function tickHam9(dt){
  for(let i=V9C.ham.length-1;i>=0;i--){
    const h=V9C.ham[i],owner=h.byUid?mpByUid(h.byUid):player;
    let landed=true;
    if(owner===player)landed=stepHam9(h,dt);
    else if(owner){MP.nestOk=true;landed=mpRun(owner,()=>stepHam9(h,dt));}
    if(landed){V9C.ham.splice(i,1);landHam9(h);}
  }
  for(let i=V9C.pk.length-1;i>=0;i--)if((V9C.pk[i].t+=dt)>90)V9C.pk.splice(i,1);
}
function stepHam9(h,dt){
    const p=player;
    h.t+=dt;h.spin+=dt*22;const nx=h.x+h.vx*dt,ny=h.y+h.vy*dt;let done=false;
    if(tileAt(Math.floor(nx/T),Math.floor(ny/T))===BLD){h.vx*=-.2;h.vy*=-.2;done=true;}else{const c=hamCar9(nx,ny,h);if(c){hamHitCar9(h,c);done=true;}else{h.x=nx;h.y=ny;}}
    if(!done)for(const q of peds){if(q.dead||(q.lvl|0)!==h.lvl)continue;if(Math.hypot(q.x-h.x,q.y-h.y)<9){const dm=WEAPONS[WI_HAM].dmg*dmgMul();q.hp-=dm;q.down=Math.max(q.down||0,1.6);q.x+=h.vx*.02;q.y+=h.vy*.02;
      for(let k=0;k<4;k++)addP(q.x,q.y,rr(-40,40),rr(-40,40),.25,2,'#a01010');sfx('punch',q.x,q.y);V9C.stats.hits++;try{goreSplat(q.x,q.y,.8);}catch(e){}
      r7PlayerHit(q,dm);
      if(q.hp<=0){killPed(q,true);V9C.stats.kills++;}try{sevMelee(q);}catch(e){}if(!q.dead&&!q.cop&&!q.hostile){if(q.brave||q.kind==='thug'){q.hostile=true;q.hostT=10;}else{q.state='flee';q.fx=p.x;q.fy=p.y;q.t=5;}}
      h.x=q.x+rr(-6,6);h.y=q.y+rr(-6,6);done=true;break;}}
    return done||h.t>.75;
}
function collectHam9(){
  const p=player;
  if(!p.active||p.inCar||interior)return;
  for(let i=V9C.pk.length-1;i>=0;i--){const k=V9C.pk[i];
    if((p.lvl|0)===(k.lvl|0)&&k.t>.3&&Math.hypot(p.x-k.x,p.y-k.y)<12){V9C.pk.splice(i,1);p.ammo[WI_HAM]=(p.ammo[WI_HAM]|0)+1;V9C.stats.grabbed++;msg('HAMMER +1  ('+p.ammo[WI_HAM]+')','#ff8',1);sfx('pickup');}}}
hookWrap('shootPlayer','v9c.shootPlayer',(o=>function(x,y,a,car){const p=player;if(p.wp===WI_HAM){if(!car)throwHammer9(a);return;}return o.apply(this,arguments);}));
hookWrap('updatePlayer','v9c.updatePlayer',(o=>function(dt){const r=o.apply(this,arguments);collectHam9();return r;}));
function drawHam9(x,y,a,al,fly){const c=Pj(x,y,.02),s=S*1.7;if(fly){g.save();g.globalAlpha=.35;g.strokeStyle="#fff";g.lineWidth=1;g.beginPath();g.arc(c[0],c[1],6*s,a-1.2,a-.2);g.stroke();g.restore();}g.save();g.globalAlpha=al;g.translate(c[0],c[1]);g.rotate(a);g.fillStyle='#8a5a2a';g.fillRect(-1*s,-3.5*s,2*s,7*s);g.fillStyle='#b8bcc4';g.fillRect(-3*s,-4.5*s,6*s,2.4*s);g.fillStyle='#e8ecf0';g.fillRect(-3*s,-4.5*s,6*s,.8*s);g.restore();}
drawV9=hookify('drawV9',drawV9);
hookWrap('drawV9','v9c.drawV9',(o=>function(){o.apply(this,arguments);if(state==='title'||interior)return;try{for(const k of V9C.pk)drawHam9(k.x,k.y,k.a,k.t>80?Math.max(0,(90-k.t)/10):1);for(const h of V9C.ham)drawHam9(h.x,h.y,h.spin,1,true);}catch(e){if(!V9.err)V9.err='hamdraw:'+e;}}));
// buying: crowbar + hammers at hardware stores (pawn shops also stock a crowbar)
function giveCrow9(){const p=player;if(p.ammo[WI_CROW]>0)return addSpare8(WI_CROW,'shop');p.ammo[WI_CROW]=Infinity;msg('CROWBAR ACQUIRED - PRIES CAR + HOUSE LOCKS FASTER','#ff8',2.2);}
const CROW9_ITEMS=()=>{const p=player;return [{label:p.ammo[WI_CROW]>0?'Spare crowbar':'Crowbar',price:90,note:'Melee weapon. Carry it to pry car doors + house locks ~45% faster (a bit louder)',act:buy(90,giveCrow9)},
  {label:'Hammers x5',price:45,note:'Throwable: aim + fire. Spins, knocks people down. Pick them back up. Have '+(p.ammo[WI_HAM]|0),act:buy(45,()=>{p.ammo[WI_HAM]=(p.ammo[WI_HAM]|0)+5;if(p.wp===0)p.wp=WI_HAM;msg('HAMMERS x5  ('+p.ammo[WI_HAM]+')','#ff8',1.4);})},
  {label:'Hammers x12',price:95,note:'Bulk box of throwing hammers',act:buy(95,()=>{p.ammo[WI_HAM]=(p.ammo[WI_HAM]|0)+12;msg('HAMMERS x12  ('+p.ammo[WI_HAM]+')','#ff8',1.4);})}];};
hwItems9=hookify('hwItems9',hwItems9);
hookWrap('hwItems9','v9c.hwItems9',(o=>function(q){const it=o.apply(this,arguments);const i=it.findIndex(x=>/^Slim Jim/.test(x.label));it.splice(i<0?3:i,0,...CROW9_ITEMS());return it;}));
SW9_STOCK.push({id:'crow9',name:'Used crowbar',price:70,tier:'BREAK-IN',note:'Melee. Pries car + house locks faster',fn:giveCrow9});
PTA.crow={V9C,throwHammer:throwHammer9,WI:{crow:WI_CROW,ham:WI_HAM}};
