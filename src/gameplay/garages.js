// ---------- garages ----------
const CAR_VALUE={sedan:450,sport:1000,van:550,taxi:500,police:1300};
function applyUpgrades(c){const b=CAR_TYPES[c.type],u=c.up,old=c.maxHp;c.max=b.max*(1+.1*u.eng);c.acc=b.acc*(1+.16*u.eng);c.brake=540*(1+.35*u.brk);c.maxHp=b.hp*(1+.4*u.arm);c.hp=Math.min(c.maxHp,c.hp+Math.max(0,c.maxHp-old));c.keep=true;}
function carPrice(c){const u=c.up;return Math.round(CAR_VALUE[c.type]*(.3+.7*c.hp/c.maxHp)*(c.flat?.85:1)+(u.eng*300+u.brk*150+u.arm*350+u.tire*200+u.nitro*400+u.bpt*250+u.ram*300)*.4);}
function upgItem(c,name,key,max,prices,reqs,desc){const lv=c.up[key];if(lv>=max)return{label:name+' (MAXED)',dis:true,why:'ALREADY MAXED',right:'MAX'};
  const req=reqs[lv]||1;return{label:name+(max>1?' LV'+(lv+1):''),price:prices[lv],req,note:desc,dis:level()<req,why:'REQUIRES REP LEVEL '+req,act:buy(prices[lv],()=>{c.up[key]++;applyUpgrades(c);msg(name+' INSTALLED','#8cf');},req)};}
function openGarage(o){const c=player.inCar;if(!c)return;if(!carUsable(c,o)){msg('THE CAR IS WRECKED - GET OUT','#f88',2.5);try{exitCar();}catch(e){}return;}   // a wrecked / burning car never opens the bay menu: E simply lets the driver out
  const f=()=>{const it=[],pct=Math.round(100*c.hp/c.maxHp);
  if(o.type==='garage'){const cost=Math.ceil((1-c.hp/c.maxHp)*260)+(c.flat?60:0)+(c.fire>0?100:0);
    it.push({label:'Repair'+(c.flat?' + new tire':'')+(c.fire>0?' + extinguish':''),price:cost>0?cost+20:0,dis:cost<=0,why:'CAR IS IN PERFECT SHAPE',act:buy(cost+20,()=>{c.hp=c.maxHp;c.flat=false;c.fire=0;msg('GOOD AS NEW','#8f8');})});
    it.push(upgItem(c,'ENGINE','eng',3,[500,1100,2200],[1,2,4],'+10% top speed, +16% accel'));
    it.push(upgItem(c,'BRAKES','brk',2,[300,700],[1,2],'Stop on a dime'));
    it.push(upgItem(c,'ARMOR PLATING','arm',3,[600,1200,2400],[2,3,5],'+40% car health, less bullet dmg'));
    it.push(upgItem(c,'SPORT TIRES','tire',2,[400,900],[1,3],'+15% grip'));}
  else{if(deliverOk(mission,c))it.push({label:"DELIVER VINNIE'S ORDER",right:'JOB',act:()=>{closeMenu();deliverMissionCar(o);}});
    it.push({label:'Sell this car',price:null,right:'+$'+carPrice(c),note:c.stolen?'No questions asked':'',act:()=>{closeMenu();if(!carUsable(c)||player.inCar!==c){msg('THE CAR IS WRECKED','#f88',2.5);return;}sellCar(o);}});
    it.push({label:'Respray (clears wanted level)',price:250,act:()=>{if(!carUsable(c)){closeMenu();msg('THE CAR IS WRECKED','#f88',2.5);return;}if(player.money<250){msg('NOT ENOUGH CASH','#f88');return;}player.money-=250;closeMenu();respray(c);}});
    it.push(upgItem(c,'NITRO ('+KL('sprint')+')','nitro',1,[900],[2],'Hold '+KL('sprint')+' to boost; refills over time'));
    it.push(upgItem(c,'BULLETPROOF TIRES','bpt',1,[600],[2],'Tires can not be shot out'));
    it.push(upgItem(c,'RAM PLATE','ram',1,[700],[3],'You take 70% less crash damage, they take more'));}
  it.push({label:'Drive out',act:closeMenu});
  openMenu({title:o.name,sub:CAR_TYPES[c.type].name+'   CONDITION '+pct+'%   WALLET $'+player.money,items:it,reopen:f,garage:o,car:c});};
  c.vx=c.vy=0;f();}
function exitCarAt(o){const c=player.inCar;player.inCar=null;c.driver=null;player.x=o.spot.x+o.n[0]*14+o.n[1]*20;player.y=o.spot.y+o.n[1]*14+o.n[0]*20;}
function sellCar(o){const c=player.inCar;if(!c)return;if(!carUsable(c)){msg('THE CAR IS WRECKED','#f88',2.5);return;}const v=carPrice(c);startFade('CHOPPING...',()=>{if(!carUsable(c)||player.inCar!==c){msg('SALE CANCELLED - THE CAR IS WRECKED','#f88',2.5);return;}exitCarAt(o);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);addMoney(v);gainXP(15);msg('SOLD FOR $'+v,'#7f7',2.5);saveT=1;},1);}
function respray(c){startFade('RESPRAYING...',()=>{const col=pick(CAR_COLORS);c.color=col;c.roof=shade(col,1.15);c.dark=shade(col,.7);heat=0;stars=0;lastSeen=99;
  for(const k of cars)if(k.ai&&k.ai.mode==='chase')k.ai.mode='idle';for(const q of peds)if(q.cop)q.state='wander';msg('NEW PAINT - THE COPS LOST YOU','#8f8',2.5);},1.1);}
