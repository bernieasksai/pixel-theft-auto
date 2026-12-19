// ---------- phone ----------
const APPS=[{id:'gps',name:'GPS',col:'#2f8cff',g:'\u27a4'},{id:'missions',name:'JOBS',col:'#ff9a20',g:'!'},{id:'bank',name:'BANK',col:'#27b85a',g:'$'},
  {id:'stats',name:'REP',col:'#b050ff',g:'\u2605'},{id:'contacts',name:'CONTACTS',col:'#ff5070',g:'\u260e'},{id:'system',name:'SYSTEM',col:'#8a8a8a',g:'\u2699'}];
const GPS_DEST=[['gun','Gun Shop'],['grocery','Grocery'],['gas','Gas Station'],['clothing','Clothing Store'],['strip','Strip Club'],['redlight','Red-Light District'],['garage','Garage (repair)'],['chop','Chop Shop'],['bank','Bank'],['atm','ATM']];
function phoneView(){const a=phone.app,v={title:(APPS.find(x=>x.id===a)||{}).name||'',lines:[],items:[],foot:[]};
  if(a==='gps'){v.items.push({label:'Clear route',act:()=>{gps=null;msg('GPS CLEARED','#9cf',1);}});
    for(const [t,l] of GPS_DEST){let q=null;if(t==='atm')q=nearestATM(focus.x,focus.y);else if(t==='redlight')q={x:redZone.cx,y:redZone.cy};else{const o=nearestPOI(t,focus.x,focus.y);q=o&&o.spot;}
      v.items.push({label:l,right:q?Math.round(Math.hypot(q.x-focus.x,q.y-focus.y)/8)+'m':'-',act:()=>{gps={type:t,label:l};phone.open=false;msg('GPS: '+l.toUpperCase(),'#9cf',1.5);}});}
    if(mission)v.foot.push('Active job overrides the GPS route.');}
  else if(a==='missions'){if(mission){v.lines.push(mission.title.toUpperCase(),'From: '+mission.contact,'','> '+mission.obj);if(mission.timer>0)v.lines.push('Time left: '+Math.ceil(mission.timer)+'s');
      v.items.push({label:'Abandon job',act:()=>{failMission('ABANDONED');}});}
    else{const o=offers[phone.sel];if(o)v.lines.push(o.desc);for(const o of offers)v.items.push({label:o.title,right:'$'+o.reward,sub:o.contact,act:()=>startMission(o)});v.foot.push('ENTER: accept job');}}
  else if(a==='bank'){v.lines.push('WALLET:  $'+player.money,'ACCOUNT: $'+bank,'','Recent:');for(const l of banklog.slice(0,5))v.lines.push('  '+l);if(!banklog.length)v.lines.push('  (no transactions)');
    v.items.push({label:'Find nearest ATM',act:()=>{gps={type:'atm',label:'ATM'};phone.open=false;}});v.foot.push('Deposit/withdraw at an ATM or bank.','Wallet cash is lost when WASTED.');}
  else if(a==='stats'){const L=level(),x0=xpFor(L),x1=xpFor(L+1);v.lines.push('REP LEVEL '+L+'   XP '+(xp-x0)+'/'+(x1-x0),'SKILL POINTS: '+skillPts);v.xpbar=(xp-x0)/(x1-x0);
    for(const s of STAT_DEF){const lv=stats[s.k];v.items.push({label:s.name,right:'\u25a0'.repeat(lv)+'\u25a1'.repeat(5-lv),sub:s.desc,act:()=>{if(skillPts<=0){msg('NO SKILL POINTS - EARN REP','#f88',1.4);return;}if(lv>=5){msg('MAXED','#f88',1);return;}stats[s.k]++;skillPts--;if(s.k==='hp')player.hp+=15;sfx('level');saveT=1;}});}
    v.foot.push('Kills '+career.kills+'  Cops '+career.cops+'  Cars '+career.cars,'Robberies '+career.robs+'  Muggings '+career.mugs+'  Jobs '+career.missions,'Unlocks: LV2 uzi, armor, nitro','LV3 shotgun, ram  LV4 heavy armor','LV5 rifle');}
  else if(a==='contacts'){const c=CONTACTS[phone.sel];if(c)v.lines.push(c.bio);for(const c of CONTACTS)v.items.push({label:c.name,right:'',sub:c.role,act:()=>{phone.app='missions';phone.sel=CONTACTS.indexOf(c);}});}
  else if(a==='display')displayView(v);
  else if(a==='system'){video.settings(v);v.items.push({label:'Save game',act:()=>{saveGame();msg('GAME SAVED','#8f8',1.5);}},{label:muted?'Sound: OFF':'Sound: ON',act:()=>{muted=!muted;}},
    {label:'Delete save + new game',act:()=>{try{localStorage.removeItem(SAVE_KEY);}catch(e){}startGame(true);}},{label:'Pixels: '+(HIRES?'HI-RES':'RETRO'),act:()=>{HIRES=!HIRES;try{localStorage.setItem('pta_lores',HIRES?'0':'1');}catch(e){}resize();}},{label:'Display & text size  \u203a',right:'',act:()=>{phone.app='display';phone.sel=0;}},...touchSysItems(),{label:'Close phone',act:()=>{phone.open=false;}});v.foot.push('Autosaves every 30s and after big events.');}
  return v;}
phoneView=hookify('phoneView',phoneView);
function phoneKey(code){const up=code==='ArrowUp'||code==='KeyW',dn=code==='ArrowDown'||code==='KeyS',lf=code==='ArrowLeft'||code==='KeyA',rt=code==='ArrowRight'||code==='KeyD',ok=code==='Enter'||code==='KeyE'||code==='Space',back=code==='Escape'||code==='Backspace';
  if(code==='KeyC'||code==='KeyI'){phone.open=false;return;}
  if(phone.app==='home'){const na=APPS.length;if(lf)phone.sel=(phone.sel+na-1)%na;if(rt)phone.sel=(phone.sel+1)%na;const pc=phone.cols||2;if(up)phone.sel=(phone.sel+na-pc)%na;if(dn)phone.sel=(phone.sel+pc)%na;
    if(ok){phone.app=APPS[phone.sel].id;phone.sel=0;sfx('phone');}if(back)phone.open=false;return;}
  const v=phoneView(),n=v.items.length;if((lf||rt)&&v.items[phone.sel]&&v.items[phone.sel].adj){v.items[phone.sel].adj(rt?1:-1);sfx('phone');return;}if(back&&phone.app==='display'){phone.app='system';phone.sel=0;return;}if(up&&n)phone.sel=(phone.sel-1+n)%n;if(dn&&n)phone.sel=(phone.sel+1)%n;
  if(ok&&v.items[phone.sel]){v.items[phone.sel].act();sfx('phone');}
  if(back){phone.sel=APPS.findIndex(x=>x.id===phone.app);phone.app='home';}}
phoneKey=hookify('phoneKey',phoneKey);
function openPhone(app){phone.open=true;phone.app=app||'home';phone.sel=0;sfx('phone');}
