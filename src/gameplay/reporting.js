// ======================================================================
//  v9cr (p0k): crime reporting odds.  All numbers live in CR9.
//  1) Petty crimes (CR9.petty: mugging, parked-car theft, house break-in;
//     the mug victim's own later report too) sometimes never get called in:
//     the chance is CR9.unrep.lo at rep level 1 and tapers to CR9.unrep.hi
//     at rep level CR9.unrep.hiLv (~30% around level 4).  Never for murder,
//     assault, carjacking, cop assault / cop-car theft, or anything a cop sees
//     or hears (those go straight to addHeat in stResolve and never reach
//     stCall).  Cue: "NOBODY CALLED IT IN".
//  2) While the witness is on the phone, every second the crook spends far
//     away or out of the witness's sight, and the furthest distance reached,
//     build a fizzle chance rolled when the call would go through.  For a
//     short window right after a call gets through (CR9.fz.postT, shorter
//     than the fastest 5-7 s cop ETA) the same roll at CR9.fz.postK weight can
//     still drop it if no cop has eyes on the crook.  Cue: "THE TRAIL WENT COLD".
//  Per-player: each call keeps the eid of the player who did it; distances use
//  that player's body.  All rolls use the seeded R().
// ======================================================================
const CR9={petty:{mug:1,theft:1,breakin:1},victimToo:true,
  unrep:{lo:.40,hi:.15,loLv:1,hiLv:10},
  fz:{d0:240,dSpan:520,dW:.55,awayW:.09,max:.8,postT:3,postK:.6,copSee:380},
  stats:{petty:0,unrep:0,fizzle:0,fizzlePost:0,through:0},log:[]};
function cr9Unrep(lv){const U=CR9.unrep,k=clamp(((lv==null?level():lv)-U.loLv)/Math.max(1,U.hiLv-U.loLv),0,1);return U.lo+(U.hi-U.lo)*k;}
function cr9Fizzle(dmax,away,k){const F=CR9.fz;return clamp((F.dW*Math.max(0,(dmax-F.d0)/F.dSpan)+F.awayW*away)*(k==null?1:k),0,F.max);}
function cr9Body(pid){let p=null;try{if(pid!=null&&typeof players!=='undefined')p=players.find(q=>q&&q.eid===pid)||null;}catch(e){}p=p||player;return(typeof plBody==='function'?plBody(p):null)||p.inCar||p;}
function cr9CopSees(b){for(const q of peds)if(q.cop&&!q.dead&&!q.ko&&Math.hypot(q.x-b.x,q.y-b.y)<CR9.fz.copSee&&los(q.x,q.y,b.x,b.y))return true;
  for(const c of cars)if(c.driver==='cop'&&!c.wreck&&Math.hypot(c.x-b.x,c.y-b.y)<CR9.fz.copSee&&los(c.x,c.y,b.x,b.y))return true;return false;}
function cr9Track(c,dt){const q=c.q,b=cr9Body(c.pid);const d=Math.hypot(q.x-b.x,q.y-b.y);const seen=d<ST_CFG.sight*1.15&&los(q.x,q.y,b.x,b.y);
  c.cr9d=Math.max(c.cr9d||0,d);if(d>CR9.fz.d0||!seen)c.cr9a=(c.cr9a||0)+dt;}
let CR9pend=null,CR9post=[];
stCall=hookify('stCall',stCall);
hookWrap('stCall','v9cr.stCall',(o=>function(q,kind,heat,victim){if(!q||q.dead||ST.calls.some(c=>c.q===q))return o.apply(this,arguments);
  if(CR9.petty[kind]&&(!victim||CR9.victimToo)){CR9.stats.petty++;const p=cr9Unrep();
    if(R()<p){CR9.stats.unrep++;CR9.log.push(['unrep',kind,+p.toFixed(2),+gtime.toFixed(1)]);if(CR9.log.length>30)CR9.log.shift();
      if(!q.cop&&!q.hostile){q.state='flee';q.fx=player.x;q.fy=player.y;q.t=Math.max(q.t||0,3);}
      CR9pend=['NOBODY CALLED IT IN','#5dff7a',victim?'THE VICTIM LET IT GO':'THE WITNESS LOOKED THE OTHER WAY'];stPop.apply(null,CR9pend.concat([3]));return;}}
  const r=o.apply(this,arguments);const c=ST.calls.find(z=>z.q===q);if(c){c.pid=player.eid;c.cr9d=0;c.cr9a=0;}return r;}));
// stResolve pops WITNESSED! after stCall; keep the unreported cue on top
stResolve=hookify('stResolve',stResolve);
hookWrap('stResolve','v9cr.stResolve',(o=>function(){CR9pend=null;const r=o.apply(this,arguments);if(CR9pend){stPop.apply(null,CR9pend.concat([3]));CR9pend=null;}return r;}));
stTickCalls=hookify('stTickCalls',stTickCalls);
hookWrap('stTickCalls','v9cr.stTickCalls',(o=>function(dt){
  for(let i=ST.calls.length-1;i>=0;i--){const c=ST.calls[i],q=c.q;if(q.dead||q.down>0||q.ko)continue;cr9Track(c,dt);
    if(c.t-dt<=0){const p=cr9Fizzle(c.cr9d,c.cr9a);if(p>0&&R()<p){ST.calls.splice(i,1);CR9.stats.fizzle++;CR9.log.push(['fizzle',c.kind,+p.toFixed(2),+gtime.toFixed(1)]);
        stPop('THE TRAIL WENT COLD','#5dff7a','THE CALL FIZZLED - YOU GOT AWAY',3);continue;}}}
  const before=ST.calls.slice(),s0=Math.max(stars,calcStars());const r=o.apply(this,arguments);
  // A batch can contain several calls. Each may undo only the heat its
  // own report actually added, including any cap or warning applied to it.
  for(const c of before)if(c.appliedHeat!=null){
    CR9.stats.through++;
    if(s0<1&&c.appliedHeat>0)CR9post.push({c,t:0,dh:c.appliedHeat,pid:c.pid});
  }
  for(let i=CR9post.length-1;i>=0;i--){const P=CR9post[i],c=P.c;P.t+=dt;if(!c.q.dead)cr9Track(c,dt);if(P.t<CR9.fz.postT)continue;CR9post.splice(i,1);
    if(state!=='play'||calcStars()<1||cr9CopSees(cr9Body(P.pid)))continue;const p=cr9Fizzle(c.cr9d,c.cr9a,CR9.fz.postK);
    if(p>0&&R()<p){CR9.stats.fizzlePost++;CR9.log.push(['fizzlePost',c.kind,+p.toFixed(2),+gtime.toFixed(1)]);
      heat=Math.max(0,heat-P.dh);
      stars=calcStars();
      if(stars>0){
        stPop('ONE CALL DROPPED','#ffd23a','YOU ARE STILL WANTED',3);
      }else{
        cpEndPJ();
        AL.gate=null;
        W9.st.phase='none';
        W9.st.unit=null;
        W9.st.t=0;
        stPop('THE TRAIL WENT COLD','#5dff7a','DISPATCH LOST YOU - CALL DROPPED',3);
      }}}
  return r;}));
hookWrap('startGame','v9cr.startGame',(o=>function(){CR9post=[];CR9pend=null;for(const k in CR9.stats)CR9.stats[k]=0;CR9.log.length=0;return o.apply(this,arguments);}));
