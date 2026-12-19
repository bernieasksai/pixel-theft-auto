// ======================================================================
//  v4n: phone-hub minimap + notification ticker + Messages app
//  Every msg()/money/XP notice goes through one queue (notify). The minimap is drawn as a small phone screen with a
//  status bar (clock, signal, unread badge) and a scrolling ticker strip under the map. Tap/click it to open the phone.
// ======================================================================
var NOTE=null;
function noteImpUnread(){const N=noteInit();let n=0;for(const h of N.hist)if(h.imp&&!h.read)n++;return n;}
function noteInit(){if(!NOTE)NOTE={q:[],cur:null,hist:[],unread:0,beat:null,lastT:0,lastStars:0,seq:0};return NOTE;}
const NCAT={cops:{c:'#ff5a5a',g:'\u2605',n:'COPS'},job:{c:'#ffb020',g:'!',n:'JOB'},money:{c:'#66ff66',g:'$',n:'MONEY'},item:{c:'#ffe060',g:'+',n:'ITEM'},
  rep:{c:'#d890ff',g:'\u25b2',n:'REP'},sys:{c:'#8cd0ff',g:'\u2699',n:'SYSTEM'},warn:{c:'#ffa070',g:'!',n:'NOTICE'},news:{c:'#d8d8d8',g:'\u2709',n:'NEWS'},info:{c:'#ffffff',g:'i',n:'INFO'}};
const TICK_STEPS=[.5,.75,1,1.25,1.5,2];
var TICK_SPEED=(()=>{try{const v=+localStorage.getItem('pta_ticker');return TICK_STEPS.includes(v)?v:1;}catch(e){return 1;}})();
function rtNow(){return performance.now()/1000;}
function noteCat(t,col){t=String(t).toUpperCase();
  if(/WANTED|COP|911|POLICE|ALARM|CAMERA|RED LIGHT|SAW YOU|CALLED|CONFISCATED|BAIL|LOST TRACK|LOST YOU|NEIGHBO|WITNESS|HEARD/.test(t))return'cops';
  if(/^JOB|PACKAGE|FINISH YOUR CURRENT JOB/.test(t))return'job';
  if(/REP LEVEL|SKILL|XP\b/.test(t))return'rep';
  if(/^"|\.\.\.POLICE|LOCAL MAN|\.\.\./.test(t)&&/^"/.test(t))return'news';
  if(/SAVED|SOUND|DISPLAY|CONTROLS|KEY |TOUCH|GPS|WELCOME/.test(t))return'sys';
  if(/\$/.test(t)||/SOLD|LOOTED|WINNER|JACKPOT/.test(t))return'money';
  if(/AMMO|HEALTH|ACQUIRED|ARMOR|INSTALLED|^\+ |FOUND|STASHED|DROPPED|SAFE|LOOK|PAINT|GOOD AS NEW|STORED|OUT FRONT|BOUGHT/.test(t))return'item';
  if(col==='#f88'||col==='#fa0'||/NOT |NO |TOO |REQUIRES|NEED/.test(t))return'warn';
  return'info';}
function notePri(t,cat){t=String(t).toUpperCase();
  if(/WANTED LEVEL|CAUGHT ON CAMERA|COPS ARE (ON THEIR WAY|COMING)|JOB FAILED|ALARM (IS RINGING|ARMED)|BURGLAR ALARM|SILENT ALARM|CALLING 911|SAW YOU|CALLED (THE COPS|IT IN)|RED LIGHT IN FRONT|PULLED A SHOTGUN|HAVE A GUN/.test(t))return 2;
  return 1;}
const BEAT_RE=/^(JOB COMPLETE|JOB FAILED|REP LEVEL \d|JACKPOT|YOU BOUGHT)/;
function noteFmt(it){if(it.sum!=null)return(it.key==='xp'?'+'+it.sum+' XP':'+$'+it.sum)+(it.n>1?'  (x'+it.n+')':'');return it.text0+(it.n>1?'  x'+it.n:'');}
function notify(text,cat,pri,opt){const N=noteInit();opt=opt||{};text=String(text);const now=rtNow();cat=cat||noteCat(text,opt.col);if(pri==null)pri=notePri(text,cat);
  const key=opt.key||text;
  // a message that already carries the amount ("ROBBERY COMPLETE +$500") swallows the bare money notice posted just before it
  if(opt.sum==null){const m=/\$(\d+)/.exec(text);if(m){const v=+m[1];const j=N.hist.findIndex(h=>h.key==='money'&&h.n===1&&h.sum===v&&now-h.t0<1.5);
      if(j>=0){const h=N.hist[j];N.hist.splice(j,1);const qi=N.q.indexOf(h);if(qi>=0)N.q.splice(qi,1);if(N.cur===h)N.cur.done=true;}}}
  else{const v=opt.sum;if(N.hist.some(h=>h.key!=='money'&&h.key!=='xp'&&now-h.t0<1.5&&h.text0.includes('$'+v)))return null;}
  // coalesce repeats (same text, or money/XP within a short window) instead of spamming
  let it=N.q.find(i=>i.key===key)||(N.cur&&!N.cur.done&&N.cur.key===key?N.cur:null);
  if(!it){const h=N.hist[0];if(h&&h.key===key&&now-h.t0<(opt.sum!=null?4:8))it=h;}
  if(it&&now-it.t0<(opt.sum!=null?4:8)){it.n++;if(opt.sum!=null)it.sum+=opt.sum;it.text=noteFmt(it);it.t0=now;it.date=dnDate();
    if(N.cur!==it&&!N.q.includes(it)){it.done=false;it.ph=null;N.q.push(it);}if(it.pri>=1)N.unread++;return it;}
  it={id:++N.seq,key,text0:text,cat,pri,n:1,sum:opt.sum!=null?opt.sum:null,t0:now,date:dnDate()};it.text=noteFmt(it);
  N.hist.unshift(it);if(N.hist.length>50)N.hist.length=50;if(pri>=1)N.unread++;
  if(pri>=2){let i=0;while(i<N.q.length&&N.q[i].pri>=2)i++;N.q.splice(i,0,it);}else N.q.push(it);
  while(N.q.length>8){const j=N.q.findIndex(x=>x.pri<1);N.q.splice(j>=0?j:N.q.length-1,1);}
  if(BEAT_RE.test(text.toUpperCase()))N.beat={text,col:opt.col||NCAT[cat].c,t:2.8,T:2.8};
  return it;}
// every old floating message now goes through the queue
function msg(text,col,dur){try{notify(text,null,null,{col});}catch(e){}}
// money / XP floaters -> coalesced ticker items (low priority, never counted as unread)
function addMoney(v){player.money=Math.max(0,Math.round(player.money+v));if(v>0)notify('+$'+Math.round(v),'money',0,{key:'money',sum:Math.round(v)});}
gainXP=hookify('gainXP',gainXP);
hookWrap('gainXP','v4n.gainXP',(o=>function(v){const f0=floaters.length;o(v);if(floaters.length>f0)floaters.length=f0;if(v>0)notify('+'+Math.round(v)+' XP','rep',0,{key:'xp',sum:Math.round(v)});}));

// ---------- layout: the phone frame around the minimap ----------
function hubLayout(L){const u=U,D=DPRS,T_=TOUCHUI,port=L.port,hs=DISP.hud;
  const tf=Math.round(Math.max(T_?13*D:13,(T_?16*D*clamp(Math.min(W,H)/D/390,.95,1.25):19*u)*TXS()*clamp(hs,.85,1.5)));
  const th=Math.round(tf*1.55),sb=Math.round(Math.max(tf*.8,12*(T_?D:u))),bz=Math.round(Math.max(3,5*(T_?D:u)*clamp(hs,.85,1.5))),gap=Math.round(2*(T_?D:u));
  let fw,mw,mh,x,y;
  if(port){const g8=8*D,sz=Math.max(30*D,Math.min(L.rowS,(Math.max(L.bw,W*.58)-g8*3)/4)),rowEnd=L.bx+4*sz+3*g8;// keep clear of the phone/bag/pause/fs row
    fw=Math.round(Math.min(W-Math.max(L.right+10*D,rowEnd+8*D)-6*D,175*D*clamp(hs,.75,1.5)));mw=fw-2*bz;mh=Math.round(Math.min(mw*.62,H*.13));x=W-6*D-fw;y=Math.round(8*D);}
  else if(T_){mw=Math.round(Math.min(200*u*hs,W*.3));mh=Math.round(Math.min(118*u*hs,H*.24));{const stH=.82*Math.min(34*u*clamp(hs,.85,1.3),(mw+2*bz)/6)+6*D,room=Math.min(H*.46,hubBtnTop()-6*D)-8*D-(2*bz+sb+gap+th)-stH;mh=Math.round(Math.max(H*.1,Math.min(mh,room)));}fw=mw+2*bz;x=Math.round(W-fw-8*D);y=Math.round(8*D);}
  else{mw=Math.round(Math.min(262*u*hs,W*.34));mh=Math.round(Math.min(158*u*hs,H*.3));fw=mw+2*bz;x=Math.round(W-fw-12*u);y=0;}
  // Fold the map to a location strip indoors. Preserve the ticker, phone hit box and time.
  if(interior){
    mh=Math.round(Math.max(tf*1.35,Math.min(mh,24*u)));
    if(!T_){fw=Math.min(fw,Math.round(Math.max(158*u,(W-1.4*H)/2-10*u)));mw=fw-2*bz;x=W-fw-10*u;}
  }
  const fh=bz+sb+mh+gap+th+bz;if(!T_)y=Math.round(H-fh-12*u);
  L.hub={x,y,w:fw,h:fh,bz,sb,th,tf,gap,tk:{x:x+bz,y:y+bz+sb+mh+gap,w:mw,h:th}};L.mm={x:x+bz,y:y+bz+sb,s:Math.min(mw,mh),w:mw,h:mh};
  let fb=y+fh;const bagH=(player&&player.inv&&player.inv.length?L.f(12)+6*u:0);
  if(T_){// v4st: on touch the phone sits at the top edge and the wanted stars hang directly under it, spanning its width
    const sds=clamp(hs,.85,1.3),avl=port?1e9:(hubBtnTop()-6*D-fb-9*D)/.82,step=port?fw/6.3:Math.max(16*D,Math.min(34*u*sds,fw/6,avl)),r=step*.41,sx0=x+(fw-6*step)/2+step/2;
    L.st={step,r,y:fb+6*D+r,back:[x,fb+3*D,fw,2*r+6*D]};L.st.x=i=>sx0+i*step;fb=L.st.y+r+3*D;
    if(port){const fm=L.mon.f;L.mon={x:W-8*D,y:fb+4*D,f:fm,align:'right'};L.bank={x:W-8*D,y:L.mon.y+fm+1*D,f:Math.max(L.bank.f,fm*.55)};fb=L.bank.y+L.bank.f;}
    else{if(L.zB){L.zB[1]=Math.min(L.zB[1],x-8*D);const need=2*L.rowS+24*D;L.rowBelow=(L.zA[1]-L.zA[0]<need)||(L.zB[1]-L.zB[0]<need);
      L.bagY=L.rowBelow?L.bottom+8*D+L.rowS+6*D:L.bottom+6*u;L.carY=L.bagY+bagH;}}
    L.colBottom=fb;}
  if(T_&&!interior)L.buffY=fb+10*u;
  if(port){L.missY=Math.max(L.bagY+bagH,fb+6*u)+4*u;L.carY=L.missY+(mission?24*u*TXS():0);}
  return L;}
hudLayout=hookify('hudLayout',hudLayout);
hookWrap('hudLayout','v4n.hudLayout',(o=>function(){return hubLayout(o());}));
// prompts and the centre beat stay clear of the phone hub
freeBand=hookify('freeBand',freeBand);
hookWrap('freeBand','v4n.freeBand',(o=>function(y0,y1){const b=o(y0,y1),h=hudLayout().hub;if(h&&!(h.y>y1||h.y+h.h<y0)){if(h.x+h.w/2>W/2)b[1]=Math.min(b[1],h.x-4*DPRS);else b[0]=Math.max(b[0],h.x+h.w+4*DPRS);}return[b[0],Math.max(b[0]+10,b[1])];}));

// ---------- drawing ----------
function drawHubBack(HL){const h=HL.hub;if(!h)return;ctx.save();
  ctx.fillStyle='#0b1121';uiRRect(ctx,h.x,h.y,h.w,h.h,Math.max(5,h.bz*1.4));ctx.fill();ctx.strokeStyle='#52677e';ctx.lineWidth=Math.max(1.5,h.bz*.45);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.12)';ctx.lineWidth=1;uiRRect(ctx,h.x+h.bz*.5,h.y+h.bz*.5,h.w-h.bz,h.h-h.bz,Math.max(4,h.bz*1.6));ctx.stroke();ctx.restore();}
function drawHubFront(HL){const h=HL.hub;if(!h)return;const N=noteInit(),u=U;ctx.save();ctx.textBaseline='middle';
  // status bar: clock, signal, unread badge
  const sx=h.x+h.bz,sy=h.y+h.bz,sw=h.w-2*h.bz,sh=h.sb,fs=Math.round(sh*.78);ctx.fillStyle='#000';ctx.fillRect(sx,sy,sw,sh);
  const d=dnDate();ctx.font='bold '+fs+'px '+FONT;ctx.textAlign='left';ctx.fillStyle='#fff';const clk=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');ctx.fillText(clk,sx+sh*.3,sy+sh/2+1);let clkEnd=sx+sh*.3+ctx.measureText(clk).width+sh*.3;if(typeof wxTag==='function'){const wt=wxTag();if(wt){ctx.fillStyle=wt[1];ctx.fillText(wt[0],clkEnd-sh*.1,sy+sh/2+1);clkEnd+=ctx.measureText(wt[0]).width+sh*.2;ctx.fillStyle='#fff';}}
  let rx=sx+sw-sh*.3;const bw=Math.max(2,sh*.16);for(let i=3;i>=0;i--){const bh=sh*(.3+.15*i);ctx.fillStyle=i<3||stars===0?'#e8e8e8':'#777';ctx.fillRect(rx-bw,sy+sh*.85-bh,bw,bh);rx-=bw*1.6;}
  rx-=sh*.25;ctx.textAlign='right';ctx.fillStyle='#bbb';ctx.font='bold '+Math.round(fs*.85)+'px '+FONT;{const pw=ctx.measureText('PTA').width,bt=N.unread>0?ctx.measureText('\u2709 '+Math.min(99,N.unread)).width+sh:0;if(rx-pw-sh*.5-bt>clkEnd){ctx.fillText('PTA',rx,sy+sh/2+1);rx-=pw+sh*.5;}}
  const imp9=noteImpUnread();if(N.unread>0||imp9>0){const t=String(Math.min(99,Math.max(N.unread,imp9))),r=sh*.48;ctx.font='bold '+fs+'px '+FONT;let lab=(imp9?'! ':'\u2709 ')+t,tw=Math.max(r*2,ctx.measureText(lab).width+r);if(rx-tw<clkEnd){lab=imp9?'!':t;tw=Math.max(r*2,ctx.measureText(lab).width+r);}
    ctx.fillStyle=imp9&&Math.floor(rtNow()*2.5)%2?'#ff3030':'#e02828';uiRRect(ctx,rx-tw,sy+sh/2-r,tw,r*2,r);ctx.fill();if(imp9){ctx.strokeStyle='#ffd23a';ctx.lineWidth=Math.max(1.5,sh*.1);ctx.stroke();}ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(lab,rx-tw/2,sy+sh/2+1);}
  // ticker
  const k=h.tk;ctx.save();ctx.beginPath();ctx.rect(k.x,k.y,k.w,k.h);ctx.clip();
  const c=N.cur,urg=c&&c.pri>=2&&c.ph!=='out'&&(rtNow()-(c.shown||0))<1.6,imp=c&&c.imp;
  ctx.fillStyle=imp?(urg&&Math.floor(rtNow()*6)%2?'rgba(190,20,20,.97)':'rgba(70,42,0,.97)'):urg?(Math.floor(rtNow()*6)%2?'rgba(200,24,24,.95)':'rgba(90,8,8,.95)'):'rgba(0,0,0,'+Math.max(.7,DISP.hudA+.25)+')';ctx.fillRect(k.x,k.y,k.w,k.h);
  if(imp){ctx.strokeStyle='#ffd23a';ctx.lineWidth=Math.max(2,h.tf*.14);ctx.strokeRect(k.x+1,k.y+1,k.w-2,k.h-2);}
  ctx.font='bold '+h.tf+'px '+FONT;ctx.textAlign='left';
  if(c){const C=NCAT[c.cat]||NCAT.info,isz=h.tf*1.1,x0=k.x+(c.x||0)+4*DPRS,cy=k.y+k.h/2;
    ctx.fillStyle=imp?'#e02828':C.c;uiRRect(ctx,x0,cy-isz/2,isz,isz,isz*.25);ctx.fill();if(imp){ctx.strokeStyle='#ffd23a';ctx.lineWidth=Math.max(1.5,h.tf*.1);ctx.stroke();}ctx.fillStyle=imp?'#fff':'#000';ctx.textAlign='center';ctx.font='bold '+Math.round(h.tf*.85)+'px '+FONT;ctx.fillText(imp?'!':C.g,x0+isz/2,cy+1);
    ctx.textAlign='left';ctx.font='bold '+h.tf+'px '+FONT;outline(c.text,x0+isz+h.tf*.4,cy+1,imp?'#ffd23a':urg?'#fff':C.c,Math.max(2,h.tf/6));}
  else{ctx.fillStyle='rgba(255,255,255,.45)';ctx.font='bold '+Math.round(h.tf*.85)+'px '+FONT;
    const idle=interior?interior.poi.name:(district>=0&&DISTRICTS[district]?DISTRICTS[district].name:'PTA-NET');const iu=noteImpUnread();if(iu){ctx.fillStyle='#ffd23a';ctx.fillText('! '+iu+' IMPORTANT \u2014 OPEN MSGS',k.x+6*DPRS,k.y+k.h/2+1);}else ctx.fillText('\u2709 '+idle+(N.unread?'  \u2022  '+N.unread+' NEW':''),k.x+6*DPRS,k.y+k.h/2+1);}
  ctx.restore();
  // map frame line + tap hint area
  ctx.strokeStyle='rgba(77,217,204,.75)';ctx.lineWidth=Math.max(1,1.5*u);ctx.strokeRect(HL.mm.x,HL.mm.y,HL.mm.w,HL.mm.h);
  ctx.restore();}
function drawHubInterior(HL){const m=HL.mm;ctx.save();const gr=ctx.createLinearGradient(0,m.y,0,m.y+m.h);gr.addColorStop(0,'#1b2a4a');gr.addColorStop(1,'#0b0f1e');ctx.fillStyle=gr;ctx.fillRect(m.x,m.y,m.w,m.h);
  ctx.textAlign='center';ctx.textBaseline='middle';const t=interior.poi.name;ctx.font='bold '+Math.round(Math.min(m.h*.72,Math.max(11*DPRS,16*U*TXS())))+'px '+FONT;fitText(t,m.w*.9);outline(t,m.x+m.w/2,m.y+m.h/2,POI_DEF[interior.poi.type].col,3*U);ctx.restore();}
// ticker motion (real time, frozen while the phone/pause is up)
function tickNotes(){const N=noteInit(),now=rtNow(),dt=Math.min(.1,Math.max(0,now-(N.lastT||now)));N.lastT=now;
  if(N.beat){N.beat.t-=dt;if(N.beat.t<=0)N.beat=null;}
  if(state==='play'){if(stars>N.lastStars&&!N.hist.some(h=>/WANTED LEVEL/.test(h.text0)&&now-h.t0<1))notify('WANTED LEVEL '+stars+' '+'\u2605'.repeat(stars),'cops',2);
    else if(stars===0&&N.lastStars>0)notify('THE COPS LOST YOU','cops',1);N.lastStars=stars;}
  if(phone.open||menu||state==='pause'||state==='title')return;
  const L=hudLayout(),h=L.hub;if(!h)return;const k=h.tk;
  if(N.cur&&N.cur.done)N.cur=null;
  if(N.cur&&N.cur.pri<2&&N.q.length&&N.q[0].pri>=2){const c=N.cur;c.ph=null;N.cur=null;N.q.splice(1,0,c);}// urgent items cut in
  if(!N.cur&&N.q.length){N.cur=N.q.shift();N.cur.ph='in';N.cur.x=k.w;N.cur.hold=0;N.cur.shown=now;if(N.cur.pri>=2){N.cur.x=0;N.cur.ph='hold';}}
  const c=N.cur;if(!c)return;ctx.font='bold '+h.tf+'px '+FONT;const tw=ctx.measureText(c.text).width+h.tf*1.6+8*DPRS;
  const sp=h.tf*4.2*TICK_SPEED*(1+.45*Math.min(N.q.length,5));// px/s, scales with text size so reading speed stays the same
  if(c.ph==='in'){c.x-=sp*1.6*dt;if(c.x<=0){c.x=0;c.ph='hold';c.hold=0;}}
  else if(c.ph==='hold'){c.hold+=dt;const need=(c.imp?2.6:c.pri>=2?1.6:tw<=k.w?1.8:1.0)/(1+.5*Math.min(N.q.length,4));if(c.hold>=need)c.ph='out';}
  else{if(tw<=k.w){c.x-=sp*2.2*dt;}else c.x-=sp*dt;if(c.x+tw<0){c.done=true;N.cur=null;}}}
function drawNoteBeat(){const N=noteInit(),b=N.beat;if(!b||state!=='play')return;const u=U;ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  const a=Math.min(1,b.t*1.5,(b.T-b.t)*5),s=1+Math.max(0,(b.T-b.t)<.25?(.25-(b.T-b.t))*1.2:0);ctx.globalAlpha=a;const f=Math.round(34*u*TXS());ctx.font='bold '+f+'px '+FONT;
  const bd=freeBand(H*.3-f,H*.3+f);fitText(b.text,Math.min(W*.92,bd[1]-bd[0]-8*u));ctx.translate((bd[0]+bd[1])/2,H*.3);ctx.scale(s,s);outline(b.text,0,0,b.col,6*u);ctx.restore();}

// ---------- input: tap / click the hub opens the phone ----------
function hubHit(x,y){if(state!=='play'||phone.open||menu)return false;const h=hudLayout().hub;return h&&x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h;}
function openHub(){openPhone(noteInit().unread>0?'msgs':'home');}
addEventListener('mousedown',e=>{if(e.button!==0)return;const [x,y]=tpos(e);if(hubHit(x,y)){e.stopPropagation();e.preventDefault();openHub();}},true);
document.addEventListener('touchstart',e=>{for(const t of e.changedTouches){const [x,y]=tpos(t);if(hubHit(x,y)&&!hitBtn(x,y)){e.stopPropagation();e.preventDefault();TS.lastTouch=performance.now();openHub();return;}}},{capture:true,passive:false});

// ---------- Messages app ----------
APPS.push({id:'msgs',col:'#ffc400',g:'\u2709',get name(){const n=NOTE?NOTE.unread:0;return n?'MSGS '+Math.min(99,n):'MSGS';}});
function noteAgo(t){const s=Math.max(0,Math.round(rtNow()-t));return s<60?s+'s ago':s<3600?Math.floor(s/60)+'m ago':Math.floor(s/3600)+'h ago';}
hookWrap('phoneView','v4n.phoneView',(o=>function(){if(phone.app!=='msgs')return o();const N=noteInit();N.unread=0;const v={title:'MESSAGES',lines:[],items:[],foot:[]};
  if(!N.hist.length)v.lines.push('No messages yet.','Job texts, cop alerts, cash and','pickups show up here.');
  for(const h of N.hist){const C=NCAT[h.cat]||NCAT.info,d=h.date;v.items.push({label:C.g+'  '+h.text,right:'',sub:String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+'  '+C.n+'  \u2022 '+noteAgo(h.t0),act:()=>{}});}
  if(N.hist.length)v.items.push({label:'Clear all messages',act:()=>{N.hist.length=0;N.q.length=0;N.cur=null;phone.sel=0;}});
  v.foot.push('Newest first. Last 50 kept.');return v;}));
// ticker speed in Display settings
displayView=hookify('displayView',displayView);
hookWrap('displayView','v4n.displayView',(o=>function(v){o(v);const i=v.items.findIndex(x=>x.label==='View zoom');
  v.items.splice(i<0?v.items.length-2:i+1,0,{label:'Ticker speed',adj:d=>{let j=TICK_STEPS.indexOf(TICK_SPEED);j=clamp((j<0?2:j)+d,0,TICK_STEPS.length-1);TICK_SPEED=TICK_STEPS[j];try{localStorage.setItem('pta_ticker',String(TICK_SPEED));}catch(e){}},
    right:pct(TICK_SPEED),act:()=>{let j=TICK_STEPS.indexOf(TICK_SPEED);j=(j+1)%TICK_STEPS.length;TICK_SPEED=TICK_STEPS[j];try{localStorage.setItem('pta_ticker',String(TICK_SPEED));}catch(e){}}});}));
window.__game.notes={get N(){return noteInit();},notify:(t,c,p)=>notify(t,c,p),hub:()=>hudLayout().hub,get speed(){return TICK_SPEED;}};
function rotateBannerY(){const L=hudLayout(),D=DPRS,y=H*.36;if(!TOUCHUI||!L.colBottom)return y;const w=Math.min(W*.9,300*D),h=L.hub;
  if(h&&h.x<W/2+w/2&&L.colBottom>y-20*D-6*D)return L.colBottom+26*D;return y;}
function districtY(){const L=hudLayout(),h=L.hub,f=28*U,bot=Math.max(h?h.y+h.h:0,L.colBottom||0);let y=H*.2;if(h&&h.y<y+f&&bot>y-f&&h.x<W*.7)y=bot+f;
  if(TOUCHUI&&H>W*1.05&&TS.portraitT&&gtime-TS.portraitT<7){const by=rotateBannerY(),D=DPRS;if(Math.abs(y-by)<20*D+f)y=by+20*D+f;}return y;}
// touch: dark backing strip under the stars so empty stars stay visible over the road
function drawStarBack(HL){const b=HL.st&&HL.st.back;if(!b)return;ctx.save();ctx.fillStyle='rgba(0,0,0,'+Math.max(.55,DISP.hudA+.15)+')';uiRRect(ctx,b[0],b[1],b[2],b[3],b[3]/2);ctx.fill();
  ctx.strokeStyle='rgba(255,210,58,.5)';ctx.lineWidth=Math.max(1,1.2*DPRS);ctx.stroke();ctx.restore();}
// top edge of the right-hand touch buttons (previous frame's layout), so the phone + stars column stops above them
function hubBtnTop(){let t=H;if(TS&&TS.btns)for(const b of TS.btns){if(b.rect)continue;if(b.x+b.r>W*.6&&b.y>H*.3)t=Math.min(t,b.y-b.r);}return t;}
