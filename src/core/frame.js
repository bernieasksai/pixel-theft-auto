// ---------- game flow ----------
const keys={},mouse={x:0,y:0,down:false,last:-99};
addEventListener('keydown',e=>kbDown(e));
addEventListener('keyup',e=>kbUp(e));
cv.addEventListener('mousemove',e=>{mouse.x=(e.clientX-CVL)*DPRS;mouse.y=(e.clientY-CVT)*DPRS;mouse.last=gtime;});
cv.addEventListener('mousedown',e=>{mouse.x=(e.clientX-CVL)*DPRS;mouse.y=(e.clientY-CVT)*DPRS;mouse.last=gtime;initAudio();if(AC&&AC.state==='suspended')AC.resume();
  if(state==='title'){if(e.button===0)titleScreen.click(mouse.x,mouse.y);return;}if(state==='over'){if(e.button===0)startGame();return;}if(e.button===0)mouse.down=true;});
addEventListener('mouseup',()=>{mouse.down=false;});
cv.addEventListener('contextmenu',e=>{e.preventDefault();if(typeof releaseAllInput==='function')releaseAllInput();});
addEventListener('blur',()=>{if(typeof releaseAllInput==='function')releaseAllInput();else{for(const k in keys)keys[k]=false;mouse.down=false;}if(state==='play'&&!(typeof bgHostLive==='function'&&bgHostLive())){if(typeof setPaused==='function')setPaused(true);else state='pause';}});   // a host with guests never auto-pauses the shared world (v9bg)

let last=performance.now(),fpsAcc=0,fpsN=0,fps=60;
// p0c stage 7: steady game clock - the simulation always advances in fixed 1/60 s ticks (accumulator), whatever the display rate
const SIM_STEP=1/60,SIM_MAXSTEPS=5;let simAcc=0,simHold=false,simTicks=0;var TICKDT=SIM_STEP;
function simAdvance(raw){raw=Math.min(.25,Math.max(0,raw));                       // clamp big gaps (tab switch, breakpoint)
  const q=SIM_STEP/2,m=Math.round(raw/q);if(m>=1&&Math.abs(raw-m*q)<.0006)raw=m*q;  // vsync jitter: 30/60/120 Hz frames count as exact 2/1/0.5 ticks
  if(simHold)return 0;simAcc+=raw;let n=0;while(simAcc>=SIM_STEP-1e-7&&n<SIM_MAXSTEPS){video.capture();update(SIM_STEP);simAcc-=SIM_STEP;n++;simTicks++;}
  if(n>=SIM_MAXSTEPS&&simAcc>SIM_STEP)simAcc=SIM_STEP;                             // too far behind: drop time instead of spiralling
  return n;}
function frame(now){const raw=Math.max(0,(now-last)/1000);last=now;fpsAcc+=Math.min(.25,raw);fpsN++;if(fpsAcc>1){fps=fpsN/fpsAcc;fpsAcc=0;fpsN=0;}
  simAdvance(raw);updateAudio();video.draw();video.sample(raw);requestAnimationFrame(frame);}
