// ---------- utils ----------
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let _fxS=0x2545F491;const fxR=()=>{_fxS^=_fxS<<13;_fxS^=_fxS>>>17;_fxS^=_fxS<<5;return (_fxS>>>0)/4294967296;};
let _simS=(()=>{if(video.testing)return 2781;try{const m=/[?&]seed=(\d+)/.exec(location.search);if(m)return (+m[1])>>>0;}catch(e){}return (Math.random()*4294967296)>>>0;})(),_simSeed=_simS,_simN=0,_rngFx=0;
const _simNext=()=>{_simN++;let t=(_simS=(_simS+0x6D2B79F5)>>>0);t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
const simR=()=>_rngFx>0?fxR():_simNext();
const R=simR, rr=(a,b)=>a+R()*(b-a), ri=(a,b)=>Math.floor(a+R()*(b-a+1)), pick=a=>a[Math.floor(R()*a.length)];
const angDiff=(a,b)=>{let d=(a-b)%TAU; if(d>PI)d-=TAU; if(d<-PI)d+=TAU; return d;};
const DX=[1,0,-1,0], DY=[0,1,0,-1];
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash2(x,y){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
function hexRGB(h){h=h.replace('#','');return[parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)];}
function shade(h,f){return 'rgb('+hexRGB(h).map(v=>clamp(Math.round(v*f),0,255)).join(',')+')';}
function segCircle(x0,y0,x1,y1,cx,cy,r){const dx=x1-x0,dy=y1-y0,l2=dx*dx+dy*dy||1;let t=((cx-x0)*dx+(cy-y0)*dy)/l2;t=clamp(t,0,1);const px=x0+dx*t-cx,py=y0+dy*t-cy;return px*px+py*py<r*r;}
