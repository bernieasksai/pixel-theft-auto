// ---------- audio ----------
let AC=null,master=null,sfxBus=null,musicBus=null,noiseBuf=null,engOsc=null,engGain=null,sirOsc=null,sirGain=null,muted=false;
function audioOut(){return sfxBus||master;}
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.35;master.connect(AC.destination);
  sfxBus=AC.createGain();sfxBus.gain.value=1;sfxBus.connect(master);
  musicBus=AC.createGain();musicBus.gain.value=1;musicBus.connect(master);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  engOsc=AC.createOscillator();engOsc.type='sawtooth';const ef=AC.createBiquadFilter();ef.type='lowpass';ef.frequency.value=380;engGain=AC.createGain();engGain.gain.value=0;
  engOsc.connect(ef);ef.connect(engGain);engGain.connect(sfxBus);engOsc.start();
  sirOsc=AC.createOscillator();sirOsc.type='square';sirGain=AC.createGain();sirGain.gain.value=0;sirOsc.connect(sirGain);sirGain.connect(sfxBus);sirOsc.start();
}catch(e){AC=null;}}
function sNoise(dur,freq,vol,type){if(!AC||muted||(typeof isSimPaused==='function'&&isSimPaused())||vol<.01)return;const t=AC.currentTime,s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;
  const gn=AC.createGain();gn.gain.setValueAtTime(vol,t);gn.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(gn);gn.connect(audioOut());s.start(t,Math.random()*.5);s.stop(t+dur+.05);if(typeof noteSfxOsc==='function')noteSfxOsc(s,gn,t+dur+.05);}
function sTone(f0,f1,dur,vol,type){if(!AC||muted||(typeof isSimPaused==='function'&&isSimPaused())||vol<.01)return;const t=AC.currentTime,o=AC.createOscillator();o.type=type||'square';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  const gn=AC.createGain();gn.gain.setValueAtTime(vol,t);gn.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(gn);gn.connect(audioOut());o.start(t);o.stop(t+dur+.05);if(typeof noteSfxOsc==='function')noteSfxOsc(o,gn,t+dur+.05);}
function sfx(k,x,y){if(!AC)return;const at=x===undefined?1:clamp(1-Math.hypot(x-focus.x,y-focus.y)/750,0,1);if(at<=0)return;
  switch(k){case'shot':sNoise(.12,2600,.45*at,'bandpass');sTone(200,60,.07,.25*at);break;
    case'smg':sNoise(.07,3000,.3*at,'bandpass');break;
    case'shotgun':sNoise(.28,1400,.7*at);sTone(120,40,.12,.3*at);break;
    case'boom':sNoise(1.3,520,1*at);sTone(90,28,.7,.6*at,'sine');break;
    case'crash':sNoise(.22,900,.5*at);break;
    case'splat':sNoise(.16,320,.6*at);break;
    case'pick':sTone(600,1300,.14,.2,'square');break;
    case'door':sTone(220,140,.07,.18);break;
    case'skid':sNoise(.12,2800,.07*at,'highpass');break;
    case'swing':sNoise(.08,1800,.12,'bandpass');break;
    case'punch':sNoise(.09,500,.45*at);sTone(140,60,.06,.25*at);break;
    case'cash':sTone(1200,1800,.06,.15,'square');setTimeout(()=>sTone(1600,2400,.08,.12,'square'),70);break;
    case'level':[523,659,784,1046].forEach((f,i)=>setTimeout(()=>sTone(f,f,.14,.16,'square'),i*90));break;
    case'alarm':for(let i=0;i<4;i++)setTimeout(()=>sTone(900,600,.18,.12,'sawtooth'),i*220);break;
    case'phone':sTone(880,1320,.05,.1,'sine');break;
    case'cam':sTone(1400,1400,.06,.12*at,'square');setTimeout(()=>sTone(1800,1800,.06,.12*at,'square'),90);break;
    case'rifle':sNoise(.25,2000,.6*at,'bandpass');sTone(160,40,.12,.35*at);break;
    case'hurt':sTone(300,120,.15,.2,'sawtooth');break;}}
