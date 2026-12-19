// This guard runs before any startup hook, including the one that disconnects
// guests. Cancellation must leave the active game and the current slot alone.
hookWrap('startGame','save.session',o=>function(fresh){
  let text,readable=true;
  try{text=localStorage.getItem(SAVE_KEY);}catch(e){readable=false;SV.stats.err++;}
  if(fresh&&!artTour&&!video.testing&&(state!=='title'||text!=null)&&
     !window.confirm('Start a new game? Your current progress will be replaced when the new game saves.'))return false;

  // Enter, a direct start and the title button use the same seed and reset
  // path for an empty slot. An inaccessible slot only allows unsaved play.
  SV.starting=true;
  SV.blocked=!readable;
  SV.text=text;
  SV.lastRaw=null;
  SV.loaded=false;
  // No slot is removed up front. Even a startup failure after state becomes
  // "play" must not let a later autosave write a half-initialized profile.
  let result;
  try{result=o.call(this,!!fresh||text==null);}
  catch(e){SV.blocked=true;throw e;}
  finally{SV.starting=false;}
  if(SV.blocked)msg('SAVE UNAVAILABLE - SAVING DISABLED. RELOAD TO TRY AGAIN.','#f88',8);
  else if(SV.loaded&&SV.lastRaw.v!==SV.v&&svCanSave()&&!saveGame())
    msg('SAVE UPGRADE FAILED - OLD SAVE KEPT','#f88',5);
  return result;
});

// Register once outside every penalty, inventory restoration and buyback hook.
// Remote actors have their own death path and never checkpoint the host slot.
function svAfterPenalty(o){
  return function(){
    const playing=state==='play';
    const result=o.apply(this,arguments);
    if(playing&&state==='dead'&&svCanSave()&&!saveGame())msg('SAVE FAILED - CHECK STORAGE','#f88',4);
    return result;
  };
}
hookWrap('wasted','save.wasted',svAfterPenalty);
hookWrap('busted','save.busted',svAfterPenalty);
