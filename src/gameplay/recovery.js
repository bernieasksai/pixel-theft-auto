// v9q (Phase 0b stage 5): small fixes.
// ---- Gore Off: no blood particles either (the pools are skipped at the source in killPed / goreSplat)
addP=hookify('addP',addP);
hookWrap('addP','v9q.addP',(o=>function(x,y,vx,vy,life,size,col){if(typeof V9!=='undefined'&&!V9.gore&&(col==='#b01010'||col==='#a01010'))return;return o.apply(this,arguments);}));
// ---- bag items on BUSTED / WASTED, same rules as weapons:
//   WASTED keeps every spare weapon and your fish (stolen goods are still dropped, as before).
//   BUSTED keeps spare melee weapons (bat, knife, swords, crowbar...) and legal fish; spare guns, chainsaws and hammers are
//   confiscated like the real ones (unless your cop friends let you keep your guns), stolen goods and mystery packages too.
const bagLegal9=x=>x.k==='fish'&&x.sp!=='package';   // same rule v5f already used for fish
const bagSpare9=x=>x.k==='gun'&&WEAPONS[x.wi];
const bagStolen9=x=>!bagLegal9(x)&&!bagSpare9(x);
hookWrap('wasted','v9q.wasted',(o=>function(){if(state!=='play')return o.apply(this,arguments);const inv=player.inv.slice(),keep=inv.filter(x=>!bagStolen9(x));
  player.inv=inv.filter(bagStolen9);const r=o.apply(this,arguments);
  if(state!=='play'){player.inv=keep.concat(player.inv);if(keep.length)msg('YOUR BAG IS SAFE ('+keep.length+' ITEM'+(keep.length>1?'S':'')+')','#9cf',3);try{saveGame();}catch(e){}}else player.inv=inv;return r;}));
hookWrap('busted','v9q.busted',(o=>function(){if(state!=='play')return o.apply(this,arguments);const inv=player.inv.slice(),tier=(typeof gwTier==='function'?gwTier():0);
  const keep=inv.filter(x=>bagLegal9(x)||bagSpare9(x)&&(WEAPONS[x.wi].melee||tier>=3)),gone=inv.filter(x=>bagSpare9(x)&&!keep.includes(x));
  player.inv=inv.filter(bagStolen9);const r=o.apply(this,arguments);
  if(state!=='play'){player.inv=keep.concat(player.inv);if(gone.length)msg('SPARE WEAPONS CONFISCATED ('+gone.length+')','#f88',3.5);try{saveGame();}catch(e){}}else player.inv=inv;return r;}));
window.PTA=window.PTA||{};PTA.p0b={bagLegal:bagLegal9,bagSpare:bagSpare9,bagStolen:bagStolen9};
// ---- the old phone BAG app is gone; anything that still asks for it opens the INVENTORY instead
openPhone=hookify('openPhone',openPhone);
hookWrap('openPhone','v9q.openPhone',(o=>function(app){if(app==='bag'&&typeof openInv8==='function'){openInv8();return;}return o.apply(this,arguments);}));
// INVENTORY now does what BAG did: cook + eat or drop each fish, and shows what's in the stash
rows8=hookify('rows8',rows8);
hookWrap('rows8','v9q.rows8',(o=>function(){const R_=o.apply(this,arguments),p=player,tab=TABS8[INV8.tab][0];
  if(tab==='fish'){for(const x of p.inv.filter(x=>x.k==='fish')){const f=FISH6_BY[x.sp]||FISH6[0],acts=[];
      if(!f.junk&&!f.pkg)acts.push({l:'COOK + EAT',fn:()=>v6Eat(x)});acts.push({l:'DROP',fn:()=>{const i=p.inv.indexOf(x);if(i>=0)p.inv.splice(i,1);msg('DROPPED '+x.name.toUpperCase(),'#ccc',1.2);}});
      R_.push({ic:['fish','fish'],name:x.name,sub:f.pkg?'Sell at the bait shop, no questions asked':f.junk?'~$'+x.val+' recycled':'~$'+x.val+'   or cook + eat it for health',right:f.pkg?'HOT':f.junk?'JUNK':'FISH',rcol:f.pkg?'#f66':'#7df',acts,info:'Sell fish at seafood places or the bait shop.'});}}
  else if(tab==='items')R_.splice(1,0,{ic:['cash'],name:'Stash:  $'+stash.cash+',  '+stash.items.length+' item'+(stash.items.length===1?'':'s'),sub:'At your safehouse. Safe when you get WASTED or BUSTED.',right:'',acts:[],info:'Stash goods, cash and weapons at your safehouse.'});
  return R_;}));
