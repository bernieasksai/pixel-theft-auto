// v9r (Phase 0 stage 4): seeded gameplay random numbers.
// All gameplay randomness (R, rr, ri, pick) comes from one seeded generator (simR, see assemble.py). Drawing, sound and
// screen-resize code run inside a "visual only" scope, where the same helpers draw from fxR instead, so how often or what
// the screen draws can never change how the game plays. Same seed + same inputs = same game. The state rides in the save.
const fxScope9=f=>(o=>function(){_rngFx++;try{return o.apply(this,arguments);}finally{_rngFx--;}})(f);
hookWrap('render','v9r.fxScope9',fxScope9);hookWrap('updateAudio','v9r.fxScope9',fxScope9);sfx=hookify('sfx',sfx);
hookWrap('sfx','v9r.fxScope9',fxScope9);resize=hookify('resize',resize);
hookWrap('resize','v9r.fxScope9',fxScope9);
if(typeof tokChime==='function')tokChime=hookify('tokChime',tokChime);
if(typeof tokChime==='function')hookWrap('tokChime','v9r.fxScope9',fxScope9);
hookWrap('loadGame','v9r.loadGame',(o=>function(s){
  const loaded=o.call(this,s);
  if(loaded&&s.rng&&Number.isFinite(s.rng.s)){
    _simS=s.rng.s>>>0;
    if(Number.isFinite(s.rng.seed))_simSeed=s.rng.seed>>>0;
  }
  return loaded;
}));
window.PTA=window.PTA||{};
PTA.rng={state:()=>_simS>>>0,seed:n=>{_simS=_simSeed=(n>>>0);_simN=0;return _simS;},set:s=>{_simS=s>>>0;},calls:()=>_simN,startSeed:()=>_simSeed,fxDepth:()=>_rngFx};
// a new game restarts the gameplay sequence from this session's seed (random per page load, or ?seed=N), so one seed = one game
hookWrap('startGame','v9r.startGame',(o=>function(fresh){if(fresh){_simS=_simSeed>>>0;_simN=0;gtime=0;}return o.apply(this,arguments);}));   // game clock restarts too, so title-screen time can't leak in
// the test/debug hook __game.startGame used to point at the very first startGame (before ~9 later modules wrapped it),
// so harness games skipped those start-up steps; point it at the real one players get
try{Object.defineProperty(window.__game,'startGame',{get(){return startGame;},configurable:true});}catch(e){}
