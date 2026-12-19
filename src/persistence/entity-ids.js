// persist allocator + player eid (v9sv pack already ran if we wrap after it)
if(typeof svPack==='function')svPack=hookify('svPack',svPack);
if(typeof svPack==='function')hookWrap('svPack','v9id.svPack',(o=>function(){const s=o.apply(this,arguments);try{if(s&&s.world)s.world.eid={next:EID.next};if(s&&s.profile)s.profile.eid=player.eid;}catch(e){}return s;}));
if(typeof loadGame==='function')hookWrap('loadGame','v9id.loadGame',(o=>function(){const r=o.apply(this,arguments);try{const raw=(typeof SV!=='undefined'&&SV.lastRaw)||null;
  const w=raw&&(raw.world||raw),p=raw&&(raw.profile||raw);
  if(w&&w.eid&&w.eid.next)EID.next=Math.max(EID.next,w.eid.next|0);
  if(p&&p.eid){player.eid=p.eid;EID.map.set(player.eid,player);if(player.eid>=EID.next)EID.next=player.eid+1;}
  plInit(false);}catch(e){EID.err=String(e);}return r;}));
