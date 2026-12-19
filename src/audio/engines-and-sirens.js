// A land cop's c.siren flag is set when they are dispatched or enter a chase, but the
// older AI paths only flip mode (idle/traffic/onscene) when the chase or 911 job ends.
// Audio must follow the live state each frame, not that sticky flag.
function isSirenSource(c){if(!c||c.wreck)return false;
  if(c.driver==='copboat')return !!(c.siren&&!(c.cb&&c.cb.leave));
  if(c.type==='police'||c.driver==='cop'){const m=c.ai&&c.ai.mode;return m==='chase'||m==='respond';}
  return false;}
function syncSirenFlags(){for(const c of cars){if(c.driver==='copboat')continue;const on=isSirenSource(c);if(c.siren!==on)c.siren=on;}}
function updateAudio(){if(!AC)return;const t=AC.currentTime;const frozen=typeof isSimPaused==='function'&&isSimPaused();
  let eg=0,ef=50;
  if(!frozen&&player.inCar&&state==='play'&&!phone.open){const sp=Math.hypot(player.inCar.vx,player.inCar.vy);eg=.05;ef=40+sp*.32+(player.inCar.th>0?18:0);}
  const egV=muted||frozen?0:eg;
  try{engGain.gain.cancelScheduledValues(t);engGain.gain.value=egV;}catch(e){}engGain.gain.setTargetAtTime(egV,t+1e-3,.05);engOsc.frequency.setTargetAtTime(ef,t+1e-3,.05);
  if(!frozen)syncSirenFlags();
  let sd=1e9;if(!frozen)for(const c of cars)if(isSirenSource(c))sd=Math.min(sd,Math.hypot(c.x-focus.x,c.y-focus.y));
  const sirOn=!muted&&!frozen&&sd<=800;
  try{sirGain.gain.cancelScheduledValues(t);}catch(e){}
  if(muted||frozen){try{sirGain.gain.value=0;sirOsc.frequency.cancelScheduledValues(t);}catch(e){}sirGain.gain.setTargetAtTime(0,t+1e-3,.04);}
  else if(sirOn){const sg=.035*(1-sd/800),f=Math.sin(t*5)>0?720:960;try{sirGain.gain.value=sg;sirOsc.frequency.cancelScheduledValues(t);sirOsc.frequency.value=f;}catch(e){}sirGain.gain.setTargetAtTime(sg,t+1e-3,.08);sirOsc.frequency.setValueAtTime(f,t+1e-3);}
  else{try{sirOsc.frequency.cancelScheduledValues(t);}catch(e){}sirGain.gain.setTargetAtTime(0,t+1e-3,.25);}}
