// ---------------------------------------------------------------- inventory screen
const INV8={open:false,tab:0,sel:0,scroll:0,rects:[],rowsCache:null,drag:null,from:null,flash:0};
const TABS8=[['weapons','WEAPONS','GUNS'],['att','ATTACHMENTS','MODS'],['tools','TOOLS','TOOLS'],['cloth','CLOTHING','CLOTHES'],['fish','FISHING','FISHING'],['items','ITEMS / LOOT','LOOT']];
function openInv8(tab){if(state!=='play'&&state!=='pause')return;if(menu)closeMenu();phone.open=false;attTidy8();invInvalidate8();INV8.open=true;INV8.from=state;if(tab!=null){INV8.tab=tab;INV8.sel=0;INV8.scroll=0;}V8.stats.opens++;sfx('phone');}
function closeInv8(){invInvalidate8();INV8.drag=null;INV8.open=false;sfx('phone');mouse.down=false;saveT=Math.min(saveT,2);}
const wName8=i=>WEAPONS[i].name;
function clothName8(k,t){const c=CLOTH_CATS.find(c=>c.k===k);const s=c&&c.styles.find(s=>s.t===t);return s?s.name:(t||'none');}
function wardSlot8(k){const r=[];for(const w of wardrobe){const [kk,t,c]=w.split(':');if(kk===k&&t&&t!=='null')r.push({t,c});}return r;}
function gps8(type,label){gps={type,label};closeInv8();msg('GPS: '+label.toUpperCase(),'#9cf',1.5);}
function rows8(){const p=player,tab=TABS8[INV8.tab][0],R_=[];
  if(tab==='weapons'){for(let i=0;i<WEAPONS.length;i++){if(!own8(i))continue;const w=WEAPONS[i],eq=p.wp===i,at=attList8(i),acts=[];
      if(!eq)acts.push({l:'EQUIP',fn:()=>{p.wp=i;msg(w.name,'#ff8',1);sfx('pick');}});
      if(!w.melee)for(const d of ATT8){if(!d.fits.includes(i))continue;if(attHas8(i,d.id))acts.push({l:'REMOVE '+d.short,fn:()=>detach8(i,d.id)});else if(attFree8(d.id)>0)acts.push({l:'ATTACH '+d.short,fn:()=>attach8(i,d.id)});}
      R_.push({ic:['gun',i],name:w.name,sub:w.melee?'Melee'+(i===0?'':w.crow?'  -  pries car + house locks faster':w.sword?'  -  kept if busted':'  -  always with you'):i===11?'HAMMERS x'+Math.floor(p.ammo[i])+'   -  throw, then pick them back up':i===9?'FUEL '+Math.floor(p.ammo[i])+'   -  taken if busted':'AMMO '+Math.floor(p.ammo[i])+(i===9||i===11?'':at.length?'   +  '+at.map(d=>d.name).join(', '):'   -  no attachments'),
        right:eq?'EQUIPPED':'',rcol:'#40e070',acts,info:w.melee?'Melee weapon.':'Damage '+w.dmg+(w.pellets>1?' x'+w.pellets:'')+'   Fire rate '+(1/w.rate).toFixed(1)+'/s'+(at.length?'   Mods: '+at.map(d=>d.desc.split(':')[0]).join(' / '):'   Buy attachments at gun shops')});}
    for(const wi of[3,4,5,6,7,8,9,10]){const n=spares8(wi).length;if(!n)continue;const S=SPARE8[wi];
      R_.push({ic:['gun',wi,1],name:'SPARE '+wName8(wi)+'  x'+n,sub:'Sell: $'+S.shop+' each at gun shops, pawn shops pay too  -  '+S.w+' kg',right:'SELL',rcol:'#ffd23a',
        acts:[(wi===9||wi===8)?{l:'GPS HARDWARE',fn:()=>gps8('hardware','Hardware store')}:{l:'GPS GUN SHOP',fn:()=>gps8('gun','Gun Shop')},{l:'GPS PAWN SHOP',fn:()=>gps8('pawn','Pawn Shop')},{l:'DROP ONE',fn:()=>{const it=spares8(wi)[0];if(it){p.inv.splice(p.inv.indexOf(it),1);msg('DROPPED A SPARE '+wName8(wi),'#ccc',1.2);}}}],
        info:'Picked up a '+wName8(wi)+' you already had: you kept the ammo AND the gun. Max '+SPARE8_CAP+' per type, '+SPARE8_TOT+' total.'});}}
  else if(tab==='att'){for(const d of ATT8){const n=I8().own[d.id]|0,fr=attFree8(d.id),on=Object.keys(I8().att).filter(k=>attHas8(+k,d.id)).map(k=>wName8(+k));const acts=[];
      for(const wi of d.fits){if(!own8(wi))continue;if(attHas8(wi,d.id))acts.push({l:'OFF '+wName8(wi),fn:()=>detach8(wi,d.id)});else if(fr>0)acts.push({l:'ON '+wName8(wi),fn:()=>attach8(wi,d.id)});}
      R_.push({ic:['att',d.id],name:d.name+(n?'  x'+n:''),dim:!n,sub:n?(on.length?'On: '+on.join(', '):'Not fitted')+(fr?'   ('+fr+' spare)':''):'Not owned  -  $'+d.price+' at gun shops'+(d.req>1?' (rep LV '+d.req+')':''),
        right:n?(on.length?'FITTED':'IN BAG'):'',rcol:on.length?'#40e070':'#ccc',acts:n?acts:[{l:'GPS GUN SHOP',fn:()=>gps8('gun','Gun Shop')}],info:d.desc+'.  Fits: '+d.fits.map(wName8).join(', ')});}}
  else if(tab==='tools'){const T_=[['slimjim','Slim Jim','Quiet car lock picks','pawn'],['lockpick','Lockpick set','Cars + houses, 2x faster','pawn'],['bypass','Electronic bypass','Near-silent entry, kills house alarms','pawn'],
      ['cutter','Glass cutter','Cut glass instead of kicking doors','pawn'],['bag','Duffel bag','+6 kg carrying capacity','pawn']];
    for(const [k,n,d,shop] of T_){const has=!!tools[k];R_.push({ic:['tool',k],name:n,dim:!has,sub:has?d:'Not owned  -  '+(k==='bypass'?'pawn shops':'pawn + hardware stores'),right:has?'OWNED':'',rcol:'#40e070',acts:has?[]:[{l:'GPS PAWN SHOP',fn:()=>gps8('pawn','Pawn Shop')}].concat(k==='bypass'?[]:[{l:'GPS HARDWARE',fn:()=>gps8('hardware','Hardware store')}]),info:d});}
    R_.push({ic:['tool','armor'],name:'Body armor',sub:p.armor>0?'Armor '+Math.round(p.armor)+' / 100':'None  -  gun shops sell armor',right:p.armor>0?Math.round(p.armor)+'':'',rcol:'#8cf',dim:!(p.armor>0),acts:[],info:'Soaks up damage before your health.'});
    R_.push({ic:['tool','phone'],name:'Phone',sub:'GPS, bank, jobs, fishing log  ('+KL('phone')+')',right:'',acts:[{l:'OPEN PHONE',fn:()=>{closeInv8();openPhone('home');}}],info:'Your phone.'});}
  else if(tab==='cloth'){for(const c of CLOTH_CATS){const k=c.k,cur=p.outfit[k],own=wardSlot8(k),acts=[];
      if(k!=='hair'&&own.length>(cur?1:0)){acts.push({l:'NEXT \u25b6',fn:()=>{const L_=wardSlot8(k);let ix=cur?L_.findIndex(x=>x.t===cur.t&&x.c===cur.c):-1;const n=L_[(ix+1)%L_.length];if(n)wear(k,n.t,n.c);}});}
      if((k==='hat'||k==='glasses')&&cur)acts.push({l:'TAKE OFF',fn:()=>wear(k,null,null)});
      acts.push({l:'WARDROBE',fn:()=>{closeInv8();openClothing({name:'WARDROBE',type:'clothing'},true);}});
      R_.push({ic:['cloth',k,cur&&cur.c],name:c.name.replace(' (HAIR)','')+':  '+(cur?clothName8(k,cur.t):'none'),sub:k==='hair'?'Change at a salon (clothing store)':'You own '+own.length+' '+c.name.toLowerCase(),right:cur?'WEARING':'',rcol:'#c8f',acts,info:'A new look in a store sheds a wanted star.'});}}
  else if(tab==='fish'){const L=FL(),s=I8();
    for(const sl of FG8_SLOTS){const f=FG8_BY[s.eq[sl]],ow=FG8.filter(x=>x.slot===sl&&gearOwn8(x.id)),acts=[];if(ow.length>1)acts.push({l:'NEXT \u25b6',fn:()=>{const ix=ow.indexOf(f);gearEquip8(ow[(ix+1)%ow.length].id);}});
      acts.push({l:'GPS TACKLE SHOP',fn:()=>gps8('tackle','Bait & Tackle shop')});
      R_.push({ic:['fish',sl,f&&f.tier],name:({rod:'ROD',reel:'REEL',line:'LINE',cooler:'COOLER'})[sl]+':  '+(f?f.name:'-'),sub:(f?f.desc:'')+(sl==='cooler'?'   ('+cool6()+' slots)':'')+'   -  own '+ow.length+'/'+FG8.filter(x=>x.slot===sl).length,right:f&&f.tier?'TIER '+f.tier:'BASIC',rcol:f&&f.tier?'#7df':'#999',acts,info:'Better gear at Bait & Tackle shops on the coast.'});}
    R_.push({ic:['fish','box'],name:'Tackle box',dim:!s.gear.box,sub:s.gear.box?FG8_BY.box.desc:'Not owned  -  $'+FG8_BY.box.price+' at Bait & Tackle',right:s.gear.box?'OWNED':'',rcol:'#7df',acts:[{l:'GPS TACKLE SHOP',fn:()=>gps8('tackle','Bait & Tackle shop')}],info:FG8_BY.box.desc});
    R_.push({ic:['fish','bait'],name:'Bait:  '+L.bait.shrimp+' shrimp,  '+L.bait.lure+' lures',sub:'Shrimp = faster bites.  Lures = bigger fish, less junk',right:'',acts:[],info:'Buy bait at any Bait & Tackle.'});
    const fish=p.inv.filter(x=>x.k==='fish');R_.push({ic:['fish','fish'],name:'Catch in cooler:  '+fish.length+' / '+cool6(),sub:fish.length?fish.slice(0,4).map(x=>x.name).join(', ')+(fish.length>4?' ...':'')+'   ~$'+fish.reduce((a,x)=>a+(x.val|0),0):'Nothing yet - go fishing!',right:'',acts:[{l:'FISHING LOG',fn:()=>{closeInv8();openPhone('fish');}}],info:'Sell fish at seafood restaurants or Bait & Tackle shops.'});
    R_.push({ic:['fish','lvl'],name:'Angler level '+L.lvl,sub:'Perk points: '+L.pp+'   (Phone > Fishing > Perks)',right:'',acts:[],info:'Gear stacks on top of your perks.'});}
  else{R_.push({ic:['cash'],name:'Cash $'+p.money+'   Bank $'+bank,sub:'Bag '+carryW().toFixed(1)+' / '+carryCap()+' kg',right:'',acts:[],info:'Wallet cash is lost when WASTED. Bank it at ATMs.'});
    const items=p.inv.filter(x=>x.k!=='fish'&&x.k!=='gun');
    for(const x of items)R_.push({item:x,ic:['loot',x.name],name:x.name,sub:x.w+' kg   worth ~$'+x.val+(x.hotT>0?'   HOT (stolen - pawn pays less)':''),right:x.hotT>0?'HOT':'',rcol:'#f66',
      acts:[{l:'GPS PAWN SHOP',fn:()=>gps8('pawn','Pawn Shop')},{l:'DROP',fn:()=>{const i=p.inv.indexOf(x);if(i>=0)p.inv.splice(i,1);msg('DROPPED '+x.name.toUpperCase(),'#ccc',1.2);}}],info:'Sell stolen goods at pawn shops. Stash them at your safehouse.'});
    if(!items.length)R_.push({ic:['loot','none'],name:'(no loot)',sub:'Steal from houses, cars and shops',dim:true,acts:[],info:''});}
  return R_;}
// ---- drawing
function sc8(){const D=DPRS,ts=clamp(TXS?TXS():1,.85,1.4);if(TOUCHUI)return D*clamp(Math.min(W,H)/D/620,1,1.35)*ts;return Math.max(1,U)*ts;}
function icon8(ic,x,y,s){const c=ctx;c.save();c.translate(x+s/2,y+s/2);const k=s/40;c.scale(k,k);c.lineJoin='round';c.lineCap='round';
  const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};const t=ic[0];
  if(t==='gun'){const i=ic[1];c.rotate(-.12);
    if(i===0){c.fillStyle='#e0b090';c.beginPath();c.arc(0,2,11,0,TAU);c.fill();R(-11,-9,22,7,'#d09a78');}
    else if(i===1){c.rotate(-.6);R(-16,-2.5,32,5,'#b07a40');R(-18,-3.5,8,7,'#7a4a20');}
    else if(i===2){c.rotate(-.6);R(-2,-3,18,6,'#d8d8e0');R(-14,-3.5,12,7,'#4a3020');}
    else if(i===7){c.rotate(-.7);R(-6,-2,26,4,'#e8eef8');R(-8,-4,3,8,'#c8a040');R(-18,-2.5,10,5,'#2a2a3a');}
    else if(i===8){c.rotate(-.7);c.fillStyle='#c8ccd4';c.beginPath();c.moveTo(-4,-3);c.lineTo(16,-5);c.lineTo(18,1);c.lineTo(-4,3);c.fill();R(-16,-2.5,12,5,'#5a3a1a');}
    else if(i===10){c.rotate(-.7);R(-16,-2,30,4,'#c03020');c.fillStyle='#c03020';c.beginPath();c.arc(14,-5,4,Math.PI*.5,Math.PI*1.6,true);c.fill();R(-18,-1,4,5,'#c03020');}
    else if(i===11){c.rotate(-.5);R(-2,-4,4,22,'#8a5a2a');R(-9,-12,18,8,'#b8bcc4');R(-9,-12,18,2,'#eef');}
    else if(i===9){R(-16,-7,16,13,'#e0a020');R(-14,-10,10,4,'#333');R(0,-3,18,6,'#bbb');R(0,-1,18,2,'#666');}
    else if(i===3){R(-12,-6,22,7,'#a8acb8');R(-12,1,7,11,'#8a8e9a');R(8,-5,3,2,'#c8ccd8');}
    else if(i===4){R(-14,-5,26,8,'#9a9eaa');R(-4,3,5,13,'#7a7e8a');R(-14,3,5,7,'#8a8e9a');}
    else if(i===5){R(-18,-4,34,5,'#a0a4b0');R(-18,1,12,7,'#6a4a2a');R(2,1,8,3,'#5a3a1a');}
    else{R(-19,-4,38,5,'#9a9eaa');R(-19,1,12,7,'#8a7a5a');R(-2,1,4,9,'#8a8e9a');R(-6,-9,12,4,'#c8ccd8');}
    if(ic[2]){c.rotate(.12);c.fillStyle='#ffd23a';c.font='bold 13px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('$',13,12);}
    if(i>=3&&!ic[2]){const at=attList8(i);for(const d of at){if(d.id==='laser'){c.fillStyle='#f33';c.fillRect(-2,-9,9,3);}else if(d.id==='sup'){c.fillStyle='#777';c.fillRect(i===6?19:i===4?12:10,-5.5,10,5);}else if(d.id==='scope'){c.fillStyle='#4a6a8a';c.fillRect(-6,-13,14,4);}else{c.fillStyle='#c90';c.fillRect(16,-4.5,4,6);}}}}
  else if(t==='att'){const id=ic[1];
    if(id==='sup'){R(-16,-5,32,10,'#6a6a70');R(-16,-5,32,3,'#9a9aa0');R(12,-5,4,10,'#444');}
    else if(id==='scope'){R(-14,-5,28,10,'#3a5a7a');c.fillStyle='#8cf';c.beginPath();c.arc(14,0,6,0,TAU);c.fill();R(-4,5,8,5,'#222');}
    else if(id==='laser'){R(-12,-5,16,10,'#333');c.strokeStyle='#f33';c.lineWidth=2;c.beginPath();c.moveTo(4,0);c.lineTo(18,0);c.stroke();c.fillStyle='#f66';c.beginPath();c.arc(18,0,3,0,TAU);c.fill();}
    else{R(-8,-7,16,14,id==='cfull'?'#c90':'#a64');c.fillStyle='#222';c.beginPath();c.arc(0,0,id==='cfull'?2.5:5,0,TAU);c.fill();}}
  else if(t==='tool'){const k=ic[1];c.strokeStyle='#ddd';c.fillStyle='#ddd';c.lineWidth=3;
    if(k==='bag'){R(-14,-6,28,16,'#6a5030');R(-6,-11,12,5,'#4a3020');}
    else if(k==='armor'){c.fillStyle='#4a6a9a';c.beginPath();c.moveTo(-12,-12);c.lineTo(12,-12);c.lineTo(14,6);c.lineTo(0,14);c.lineTo(-14,6);c.closePath();c.fill();}
    else if(k==='phone'){R(-8,-14,16,28,'#222');R(-6,-11,12,19,'#3a8ad0');}
    else if(k==='cutter'){c.beginPath();c.moveTo(-12,10);c.lineTo(10,-12);c.stroke();c.fillStyle='#8cf';c.beginPath();c.arc(10,-12,4,0,TAU);c.fill();}
    else if(k==='bypass'){R(-12,-8,24,16,'#2a2a2a');R(-8,-4,8,8,'#3c3');R(4,-4,4,4,'#f33');}
    else{c.beginPath();c.moveTo(-14,8);c.lineTo(10,-8);c.lineTo(14,-4);c.stroke();R(-16,6,8,6,'#a64');}}
  else if(t==='cloth'){const col=ic[2]||'#555';c.fillStyle=col;const k=ic[1];
    if(k==='top'){c.beginPath();c.moveTo(-14,-10);c.lineTo(-6,-14);c.lineTo(6,-14);c.lineTo(14,-10);c.lineTo(10,-4);c.lineTo(8,14);c.lineTo(-8,14);c.lineTo(-10,-4);c.closePath();c.fill();}
    else if(k==='pants'){c.fillRect(-10,-14,20,8);c.fillRect(-10,-6,8,20);c.fillRect(2,-6,8,20);}
    else if(k==='shoes'){c.fillRect(-14,2,14,8);c.fillRect(2,2,14,8);c.fillRect(-12,-4,8,8);c.fillRect(4,-4,8,8);}
    else if(k==='hat'){c.beginPath();c.arc(0,4,12,PI,0);c.fill();c.fillRect(-18,3,30,4);}
    else if(k==='glasses'){c.fillRect(-15,-4,12,8);c.fillRect(3,-4,12,8);c.fillRect(-3,-3,6,2);}
    else{c.beginPath();c.arc(0,2,12,PI*1.05,-.05);c.fill();c.fillRect(-12,0,5,10);c.fillRect(7,0,5,10);}
    c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.5;c.strokeRect(-17,-17,34,34);}
  else if(t==='fish'){const k=ic[1],tier=ic[2]|0,tc=['#8a6a3a','#e0c040','#3090e0','#e03050'][tier]||'#8a6a3a';
    if(k==='rod'){c.strokeStyle=tc;c.lineWidth=3;c.beginPath();c.moveTo(-16,14);c.lineTo(16,-14);c.stroke();c.strokeStyle='#ddd';c.lineWidth=1;c.beginPath();c.moveTo(16,-14);c.lineTo(16,10);c.stroke();R(-12,6,6,6,'#333');}
    else if(k==='reel'){c.fillStyle=tc;c.beginPath();c.arc(0,0,12,0,TAU);c.fill();c.fillStyle='#222';c.beginPath();c.arc(0,0,4,0,TAU);c.fill();R(8,-2,10,4,'#aaa');}
    else if(k==='line'){c.strokeStyle=tc;c.lineWidth=2;for(let r=4;r<14;r+=3){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();}}
    else if(k==='cooler'){R(-15,-8,30,20,tier?'#2a8ae0':'#d03030');R(-15,-12,30,5,'#eee');R(-5,-15,10,4,'#ccc');}
    else if(k==='box'){R(-15,-8,30,18,'#2a8a5a');R(-15,-8,30,5,'#3aa070');R(-3,-12,6,5,'#ddd');}
    else if(k==='bait'){c.fillStyle='#f8a080';c.beginPath();c.ellipse(-4,0,10,5,.3,0,TAU);c.fill();c.fillStyle='#ffd23a';c.beginPath();c.arc(10,-4,4,0,TAU);c.fill();}
    else if(k==='lvl'){c.fillStyle='#ffd23a';c.font='bold 22px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('\u2605',0,1);}
    else{c.fillStyle='#60b0d0';c.beginPath();c.ellipse(-2,0,12,7,0,0,TAU);c.fill();c.beginPath();c.moveTo(8,0);c.lineTo(17,-8);c.lineTo(17,8);c.closePath();c.fill();R(-9,-2,3,3,'#000');}}
  else if(t==='cash'){R(-16,-9,32,18,'#2a8a3a');c.fillStyle='#bfb';c.font='bold 16px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('$',0,1);}
  else{R(-12,-10,24,20,'#9a7a4a');R(-12,-10,24,5,'#b89a6a');R(-2,-10,4,20,'#6a4a2a');}
  c.restore();}
function btn8(x,y,w,h,l,col,fn,s,hot){const c=ctx;c.fillStyle=hot?'rgba(255,210,58,.28)':'rgba(255,255,255,.1)';uiRRect(c,x,y,w,h,8*s);c.fill();c.strokeStyle=col||'#888';c.lineWidth=2*s;c.stroke();
  c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.round(15*s)+'px '+FONT;fitText(l,w-10*s);c.fillStyle='#fff';c.fillText(l,x+w/2,y+h/2+1);INV8.rects.push({x,y,w,h,fn});}
function drawInv8(){const s=sc8(),c=ctx,P=TOUCHUI?10*DPRS:14*s,x0=P,y0=P,w=W-2*P,h=H-2*P,acc='#ffd23a';INV8.rects=[];
  c.save();c.textBaseline='top';c.lineJoin='round';c.fillStyle='rgba(0,0,0,.6)';c.fillRect(0,0,W,H);
  c.fillStyle='rgba(12,14,22,.96)';uiRRect(c,x0,y0,w,h,14*s);c.fill();c.strokeStyle=acc;c.lineWidth=3*s;c.stroke();
  // header
  const hh=52*s;c.textAlign='left';c.font='bold '+Math.round(28*s)+'px '+FONT;outline('INVENTORY',x0+16*s,y0+12*s,acc,4*s);
  const cb=44*s;btn8(x0+w-cb-10*s,y0+6*s,cb,cb,'\u2715','#f88',closeInv8,s);
  c.textAlign='right';c.textBaseline='top';c.font='bold '+Math.round(15*s)+'px '+FONT;const hdr='$'+player.money+'    BAG '+carryW().toFixed(1)+'/'+carryCap()+' kg';
  const hx=x0+w-cb-22*s;fitText(hdr,w*.45);outline(hdr,hx,y0+18*s,'#ddd',3*s);
  // tabs
  const ty=y0+hh+6*s,th=48*s,tw=(w-20*s)/TABS8.length,shortL=tw<150*s;
  TABS8.forEach((t,i)=>{const tx=x0+10*s+i*tw,on=i===INV8.tab;c.fillStyle=on?'rgba(255,210,58,.22)':'rgba(255,255,255,.06)';uiRRect(c,tx+2*s,ty,tw-4*s,th,8*s);c.fill();
    if(on){c.strokeStyle=acc;c.lineWidth=2.5*s;c.stroke();}c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.round(16*s)+'px '+FONT;const l=shortL?t[2]:t[1];fitText(l,tw-12*s);
    c.fillStyle=on?acc:'#bbb';c.fillText(l,tx+tw/2,ty+th/2+1);INV8.rects.push({x:tx,y:ty,w:tw,h:th,fn:()=>invTab8(i)});});
  // action panel at the bottom
  const rows=rows8();INV8.rowsCache=rows;INV8.waitDraw=false;if(INV8.sel>=rows.length)INV8.sel=Math.max(0,rows.length-1);const cur=rows[INV8.sel];
  const bh=TOUCHUI?52*s:44*s,foot=TOUCHUI?0:22*s,ph=bh+62*s+foot,py=y0+h-ph-8*s;
  c.fillStyle='rgba(255,255,255,.05)';c.fillRect(x0+10*s,py,w-20*s,ph);c.fillStyle=acc;c.fillRect(x0+10*s,py,w-20*s,2*s);
  if(cur){c.textAlign='left';c.textBaseline='top';c.font='bold '+Math.round(17*s)+'px '+FONT;let nm=cur.name;fitText(nm,w-40*s);c.fillStyle='#fff';c.fillText(nm,x0+20*s,py+8*s);
    c.font=Math.round(14*s)+'px '+FONT;fitText(cur.info||cur.sub||'',w-40*s);c.fillStyle='#bcd';c.fillText(cur.info||cur.sub||'',x0+20*s,py+33*s);
    const acts=(cur.acts||[]).slice(0,4);let bx=x0+20*s;const bw=Math.min(240*s,(w-40*s-(acts.length-1)*10*s)/Math.max(1,acts.length));
    acts.forEach((a,k)=>{btn8(bx,py+58*s,bw,bh,(TOUCHUI?'':(k+1)+'  ')+a.l,'#8cf',()=>invAct8(k),s,k===0);bx+=bw+10*s;});
    if(!acts.length){c.font=Math.round(13*s)+'px '+FONT;c.fillStyle='#888';c.textAlign='left';c.textBaseline='middle';c.fillText('Nothing to do with this one.',x0+20*s,py+58*s+bh/2);}}
  if(foot){c.textAlign='left';c.textBaseline='top';c.font=Math.round(12*s)+'px '+FONT;c.fillStyle='rgba(255,255,255,.55)';const ft=(coopKb()?'A/D tabs    W/S select    ':'\u2190/\u2192 tabs    \u2191/\u2193 select    ')+'ENTER / 1-4: actions    '+KL('bag')+' / ESC: close    mouse: click, wheel scrolls';fitText(ft,w-40*s);c.fillText(ft,x0+20*s,py+ph-18*s);}
  // list
  const ly=ty+th+10*s,lh=py-ly-8*s,rh=(TOUCHUI?62:54)*s,vis=Math.max(1,Math.floor(lh/rh));
  INV8.scroll=clamp(INV8.scroll,Math.max(0,INV8.sel-vis+1),Math.min(INV8.sel,Math.max(0,rows.length-vis)));INV8.scroll=clamp(INV8.scroll,0,Math.max(0,rows.length-vis));
  INV8.list={x:x0+10*s,y:ly,w:w-20*s,h:lh,rh,vis,n:rows.length};
  for(let j=0;j<vis;j++){const i=j+INV8.scroll,r=rows[i];if(!r)break;const ry=ly+j*rh,sel=i===INV8.sel,rx=x0+10*s,rw=w-20*s;
    c.fillStyle=sel?'rgba(255,255,255,.14)':j%2?'rgba(255,255,255,.03)':'rgba(255,255,255,.0)';c.fillRect(rx,ry,rw,rh-4*s);if(sel){c.fillStyle=acc;c.fillRect(rx,ry,5*s,rh-4*s);}
    const isz=rh-14*s;c.fillStyle='rgba(0,0,0,.35)';uiRRect(c,rx+12*s,ry+5*s,isz,isz,6*s);c.fill();c.globalAlpha=r.dim?.4:1;icon8(r.ic,rx+12*s,ry+5*s,isz);
    const sb=rows.length>vis?60*s:0,tx=rx+22*s+isz,rw2=r.right?120*s:0;c.textAlign='left';c.textBaseline='top';c.font='bold '+Math.round(18*s)+'px '+FONT;let t1=r.name;fitText(t1,rw-(tx-rx)-rw2-14*s-sb);c.fillStyle=r.dim?'#999':sel?'#fff':'#e6e6e6';c.fillText(t1,tx,ry+6*s);
    c.font=Math.round(14*s)+'px '+FONT;fitText(r.sub||'',rw-(tx-rx)-rw2-14*s-sb);c.fillStyle=r.dim?'#777':'#aab';c.fillText(r.sub||'',tx,ry+(TOUCHUI?32:30)*s);c.globalAlpha=1;
    if(r.right){c.textAlign='right';c.font='bold '+Math.round(15*s)+'px '+FONT;fitText(r.right,rw2);c.fillStyle=r.rcol||'#ccc';c.fillText(r.right,rx+rw-14*s-sb,ry+(rh-4*s)/2-8*s);}
    INV8.rects.push({x:rx,y:ry,w:rw,h:rh-4*s,fn:()=>{if(INV8.sel===i&&!TOUCHUI)invAct8(0);else invSelect8(i);},row:1});}
  if(rows.length>vis){c.textAlign='right';c.textBaseline='top';c.font='bold '+Math.round(14*s)+'px '+FONT;c.fillStyle='#ffd23a';
    if(INV8.scroll>0)btn8(x0+w-64*s,ly,48*s,36*s,'\u25b2','#ffd23a',()=>invSelect8(Math.max(0,INV8.sel-vis)),s);
    if(INV8.scroll+vis<rows.length)btn8(x0+w-64*s,ly+lh-40*s,48*s,36*s,'\u25bc','#ffd23a',()=>invSelect8(Math.min(rows.length-1,INV8.sel+vis)),s);}
  c.restore();}
function drawGearChip8(){if(!F6||interior||state!=='play')return;const s=Math.min(sc8(),1.3),on=gearOn8().filter(f=>f.tier>0);if(!on.length)return;
  const t=on.filter(f=>f.slot!=='cooler').map(f=>f.name.toUpperCase()).join('  \u2022  ');ctx.save();ctx.font='bold '+Math.round(13*s)+'px '+FONT;const tw=Math.min(W*.8,ctx.measureText(t).width+28*s),h=28*s,x=W/2-tw/2,y=H-(TOUCHUI?235:140)*s;
  ctx.fillStyle='rgba(0,20,30,.78)';uiRRect(ctx,x,y,tw,h,h/2);ctx.fill();ctx.strokeStyle=rodCol8();ctx.lineWidth=2*s;ctx.stroke();ctx.textAlign='center';ctx.textBaseline='middle';fitText(t,tw-20*s);ctx.fillStyle='#bff';ctx.fillText(t,W/2,y+h/2+1);ctx.restore();}
function drawPauseInv8(){if(state!=='pause'||INV8.open)return;const s=sc8(),bw=260*s,bh=56*s,x=W/2-bw/2,y=TOUCHUI?Math.min(H-bh-14*s,H*.84):H*.66;ctx.save();INV8.rects=[];btn8(x,y,bw,bh,TOUCHUI?'INVENTORY':'INVENTORY  ['+KL('bag')+']','#ffd23a',()=>openInv8(),s,true);INV8.pauseBtn={x,y,w:bw,h:bh};ctx.restore();}
// ---- input
function invInvalidate8(){
  INV8.rects=[];
  INV8.rowsCache=null;
  INV8.waitDraw=false;
}
function invSelect8(i){
  invInvalidate8();
  INV8.sel=i;
}
function invTab8(i){
  INV8.tab=i;
  INV8.scroll=0;
  invSelect8(0);
}
function invAct8(k){
  if(!INV8.open||INV8.waitDraw||isSimPaused())return;
  // Resolve actions against live rows. The last draw is only a guard against
  // a removed item or a shifted action, never the source of a callback.
  const i=INV8.sel,row=rows8()[i],act=row?.acts?.[k],shown=INV8.rowsCache?.[i];
  if(!act)return;
  if(shown&&(shown.item!==row.item||shown.name!==row.name||shown.acts?.[k]?.l!==act.l))return;
  invInvalidate8();
  INV8.waitDraw=true;
  act.fn();
  INV8.flash=.25;
}
function invKey8(code){
  if(code==='Escape'||code==='KeyI'||code==='Backspace'||code==='KeyP'||code==='KeyC'){closeInv8();return;}
  if(code==='ArrowLeft'||code==='KeyA'||code==='KeyQ'){invTab8((INV8.tab+TABS8.length-1)%TABS8.length);sfx('phone');return;}
  if(code==='ArrowRight'||code==='KeyD'||code==='Tab'){invTab8((INV8.tab+1)%TABS8.length);sfx('phone');return;}
  if(code==='ArrowUp'||code==='KeyW'){const n=rows8().length;if(n)invSelect8((INV8.sel+n-1)%n);return;}
  if(code==='ArrowDown'||code==='KeyS'){const n=rows8().length;if(n)invSelect8((INV8.sel+1)%n);return;}
  const m=/^Digit([1-6])$/.exec(code);
  if(m)invAct8(+m[1]-1);
  else if(code==='Enter'||code==='Space'||code==='KeyE'||code==='NumpadEnter')invAct8(0);
}
hookWrap('onPress','v8i.onPress',(o=>function(code){if(INV8.open){try{invKey8(code);}catch(e){V8.err='key:'+e;console.error(e);}return;}
  if(code==='KeyI'&&(state==='play'||state==='pause')&&!menu&&!phone.open&&!fade){openInv8();return;}
  return o.apply(this,arguments);}));
hookWrap('update','v8i.invOpen',(o=>function(dt){if(INV8.open&&state==='play'&&!MP.act){return;}return o.apply(this,arguments);}));
hookWrap('render','v8i.render',(o=>function(){o.apply(this,arguments);
  try{if(state!=='title'){if(INV8.open)drawInv8();else{drawPauseInv8();drawGearChip8();}}}catch(e){if(!V8.err){V8.err='draw:'+e;console.error(e);}}}));
function hit8(x,y){for(let i=INV8.rects.length-1;i>=0;i--){const r=INV8.rects[i];if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)return r;}return null;}
function tap8(x,y){if(!INV8.open){if(state==='pause'&&INV8.pauseBtn){const b=INV8.pauseBtn;if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){openInv8();return true;}}return false;}
  const r=hit8(x,y);if(r){r.fn();sfx('phone');}return true;}
addEventListener('mousedown',e=>{if(e.button!==0)return;const [x,y]=tpos(e);if(tap8(x,y)){e.stopPropagation();e.preventDefault();}},true);
addEventListener('touchstart',e=>{if(!INV8.open&&state!=='pause')return;let used=false;for(const t of e.changedTouches){const [x,y]=tpos(t);
    if(INV8.open){INV8.drag={id:t.identifier,y,y0:y,sc:INV8.scroll,moved:false,x};used=true;}else if(tap8(x,y))used=true;}
  if(used){e.stopPropagation();e.preventDefault();TS.lastTouch=performance.now();}},{capture:true,passive:false});
addEventListener('touchmove',e=>{if(!INV8.open)return;const d=INV8.drag;e.stopPropagation();e.preventDefault();if(!d||!INV8.list)return;
  for(const t of e.changedTouches)if(t.identifier===d.id){const [,y]=tpos(t);const dy=y-d.y0;if(Math.abs(dy)>12*DPRS)d.moved=true;if(d.moved){const ns=clamp(Math.round(d.sc-dy/INV8.list.rh),0,Math.max(0,INV8.list.n-INV8.list.vis));
      if(ns!==INV8.scroll){INV8.scroll=ns;invSelect8(clamp(INV8.sel,ns,ns+INV8.list.vis-1));}}}},{capture:true,passive:false});
addEventListener('touchend',e=>{if(!INV8.open||!INV8.drag)return;const d=INV8.drag;for(const t of e.changedTouches)if(t.identifier===d.id){INV8.drag=null;e.stopPropagation();e.preventDefault();if(!d.moved)tap8(d.x,d.y0);}},{capture:true,passive:false});
addEventListener('wheel',e=>{if(!INV8.open)return;e.preventDefault();const rows=rows8();if(!rows.length)return;invSelect8(clamp(INV8.sel+(e.deltaY>0?1:-1),0,rows.length-1));},{passive:false});
addEventListener('keydown',e=>{if(INV8.open&&e.code==='Tab'){e.preventDefault();}},true);
// phone app shortcut
APPS.splice(Math.min(5,APPS.length),0,{id:'inv8',name:'INVENTORY',col:'#ffd23a',g:'\u25a6'});   // where the old BAG app used to sit
// save/load: state is inside career (already saved); tidy after load
hookWrap('loadGame','v8i.loadGame',(o=>function(){const r=o.apply(this,arguments);try{I8();attTidy8();}catch(e){}return r;}));
// ---- test / debug API
window.PTA=window.PTA||{};PTA.inv={V8,I8,ATT8,FG8,INV8,open:openInv8,close:closeInv8,rows:rows8,key:invKey8,tap:tap8,addSpare:addSpare8,spares:spares8,sellSpare:sellSpare8,attach:attach8,detach:detach8,attBuy:attBuy8,attFx:attFx8,
  gearBuy:gearBuy8,gearEquip:gearEquip8,gearBonus:gearBonus8,laser:()=>(laserCalc8(),Object.assign({},LZ8)),tackle:()=>V8T.placed.map(o=>({name:o.name,x:o.door.x,y:o.door.y,spot:o.spot,id:o.id})),tlog:V8T.log};
