// ======================================================================
//  v9t (p0c stage 7): steady game clock helpers + test hooks
//  The loop in frame() runs update() in fixed SIM_STEP (1/60 s) ticks. A few chances that are rolled every tick
//  go through ch60(p,dt): exactly p at a 1/60 tick (so balance is unchanged), scaled correctly for any other dt.
//  k60(k,dt) is the same for per-tick slow-downs (x*=k).
// ======================================================================
function ch60(p,dt){if(dt==null)dt=TICKDT;if(dt===SIM_STEP)return p;p=p<0?0:p>1?1:p;return 1-Math.pow(1-p,dt*60);}
function k60(k,dt){if(dt==null)dt=TICKDT;if(dt===SIM_STEP)return k;return Math.pow(k,dt*60);}
hookWrap('update','v9t.tickdt',(o=>function(dt){TICKDT=dt;return o.apply(this,arguments);}));
// test hooks: hold the live clock, step exact ticks, or feed synthetic display frames at any fps
Object.assign(window.__game,{
  tick:(n,draw)=>{n=n|0;for(let i=0;i<n;i++){update(SIM_STEP);simTicks++;}if(draw)render();return simTicks;},
  hold:on=>{simHold=!!on;simAcc=0;return simHold;},
  pump:(sec,fps,draw)=>{const was=simHold;simHold=false;let n=0;const f=Math.round(sec*fps);for(let i=0;i<f;i++){n+=simAdvance(1/fps);if(draw)render();}simHold=was;return n;},
  clock:{get acc(){return simAcc;},SIM_STEP,SIM_MAXSTEPS,advance:raw=>simAdvance(raw)}});
Object.defineProperties(window.__game,{held:{get(){return simHold;},configurable:true},ticks:{get(){return simTicks;},configurable:true},step:{get(){return SIM_STEP;},configurable:true}});
// ?hold=1: the live clock starts held, so a test decides every tick itself (no real-time ticks during page load / waits)
try{if(/[?&]hold=1\b/.test(location.search))simHold=true;}catch(e){}
