// v9shell (p2a): ?mp2=1 debug shell. Runs before the game script: it turns the page into two side-by-side frames
// (HOST view left, CLIENT view right) and is the fake network between them, with latency / jitter / loss knobs.
// The game script sees window.__PTA_SHELL and stops at its first line. Any other URL: this does nothing.
(function(){var q;try{q=new URLSearchParams(location.search);}catch(e){return;}if(q.get('mp2')!=='1'||window.top!==window)return;window.__PTA_SHELL=1;
var seed=q.get('seed')||String((Math.random()*4294967296)>>>0),nohost=q.get('nohost')==='1';
var K={lat:+(q.get('lat')||40),jit:+(q.get('jit')||10),loss:+(q.get('loss')||0)};var LATS=[0,40,100,200],JITS=[0,10,30],LOSS=[0,2,5];
var S={h2c:{b:0,n:0,drop:0,win:[]},c2h:{b:0,n:0,drop:0,win:[]}},relT={h:0,c:0},fh,fc;
var P2K={ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1,Period:1,Slash:1,Quote:1,Comma:1,ShiftRight:1};
function kb(d){var n=0;for(var i=0;i<d.win.length;i++)n+=d.win[i][1];return n/2/1024;}
function relay(from,d){var to=from==='h'?fc:fh;if(!to||!to.contentWindow)return;
  if(d.kbd){to.contentWindow.postMessage(d,'*');return;}if(!d.net)return;var st=from==='h'?S.h2c:S.c2h,now=performance.now();st.b+=d.data.byteLength;st.n++;st.win.push([now,d.data.byteLength]);
  while(st.win.length&&now-st.win[0][0]>2000)st.win.shift();
  if(!d.rel&&K.loss>0&&Math.random()*100<K.loss){st.drop++;return;}
  var t=now+Math.max(0,K.lat+(Math.random()*2-1)*K.jit);if(d.rel){t=Math.max(t,relT[from]);relT[from]=t;}
  setTimeout(function(){try{to.contentWindow.postMessage(d,'*');}catch(e){}},Math.max(0,t-now));}
window.__mp2={K:K,S:S,seed:seed};
function bar(){var b=document.getElementById('mp2bar');if(!b)return;
  b.querySelector('#st').textContent='lag '+K.lat+' ms \u00b1'+K.jit+'   loss '+K.loss+'%   host\u2192client '+kb(S.h2c).toFixed(1)+' KB/s   client\u2192host '+kb(S.c2h).toFixed(1)+' KB/s   dropped '+S.h2c.drop;}
function btn(id,label,fn){var e=document.createElement('button');e.id=id;e.textContent=label;e.onclick=function(){fn();bar();e.blur();};return e;}
function build(){document.title='PTA - MP debug (host + client)';var base=location.href.split('?')[0];document.body.innerHTML='';
  var st=document.createElement('style');st.textContent='html,body{margin:0;height:100%;background:#000;overflow:hidden;font:bold 20px sans-serif;color:#fff}'+
   '#mp2bar{position:fixed;left:0;right:0;top:0;height:56px;display:flex;align-items:center;gap:12px;padding:0 12px;background:#111;border-bottom:3px solid #333;white-space:nowrap}'+
   '#mp2bar button{font:bold 18px sans-serif;padding:6px 12px;background:#24324a;color:#fff;border:2px solid #4fb4ff;border-radius:6px}'+
   'iframe{position:fixed;top:59px;width:50%;height:calc(100% - 59px);border:0}#fh{left:0;border-right:3px solid #ffe040}#fc{right:0}';document.head.appendChild(st);
  var b=document.createElement('div');b.id='mp2bar';var t=document.createElement('span');t.id='st';
  b.appendChild(btn('bl','Lag',function(){K.lat=LATS[(LATS.indexOf(K.lat)+1)%LATS.length];}));b.appendChild(btn('bj','Jitter',function(){K.jit=JITS[(JITS.indexOf(K.jit)+1)%JITS.length];}));
  b.appendChild(btn('bx','Loss',function(){K.loss=LOSS[(LOSS.indexOf(K.loss)+1)%LOSS.length];}));b.appendChild(t);document.body.appendChild(b);
  fh=document.createElement('iframe');fh.id='fh';fh.src=base+'?mp2host=1&seed='+seed+(nohost?'&nohost=1':'');fc=document.createElement('iframe');fc.id='fc';fc.src=base+'?mp2client=1&seed='+seed;
  document.body.appendChild(fh);document.body.appendChild(fc);bar();setInterval(bar,500);}
addEventListener('message',function(e){var from=fh&&e.source===fh.contentWindow?'h':fc&&e.source===fc.contentWindow?'c':null;if(from)relay(from,e.data);});
for(var ty of ['keydown','keyup'])(function(type){addEventListener(type,function(e){if(!fh)return;var to=P2K[e.code]?fc:fh;e.preventDefault();to.contentWindow.postMessage({kbd:1,type:type,code:e.code},'*');});})(ty);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();})();
