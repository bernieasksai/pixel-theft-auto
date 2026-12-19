// ---- the lighting pass (called in the world render just before the vignette, transform = identity)
function dnLight(){DN.stats.frames++;const wins=DN.wins;DN.wins=[];if(!DN.on||state==='title'||interior)return;
  const d=DN.dark,w=DN.warm;if(d<.01&&w<.01)return;const t0=performance.now();
  if(w>.01){const dawn=dnIsDawn(),tc=dawn?[255,178,160]:[255,160,96],k=w*(dawn?.45:.5);g.globalCompositeOperation='multiply';
    g.fillStyle=`rgb(${Math.round(255+(tc[0]-255)*k)},${Math.round(255+(tc[1]-255)*k)},${Math.round(255+(tc[2]-255)*k)})`;g.fillRect(0,0,LW,LH);
    g.globalCompositeOperation='lighter';g.fillStyle=dawn?`rgba(255,120,150,${.05*w})`:`rgba(255,110,40,${.06*w})`;g.fillRect(0,0,LW,LH);g.globalCompositeOperation='source-over';}
  if(d<.02){DN.stats.ms=DN.stats.ms*.9+(performance.now()-t0)*.1;return;}
  // reuse last light/glow buffers when the camera, lights and flash phase have not moved enough
  let ck=((camX*8)|0)+((camY*8)|0)*1e3+((S*100)|0)+LW+LH+((d*100)|0)+DN.bright+((gtime*7)|0);
  {const tg=player.inCar||player;ck+=((tg.x*4)|0)+((tg.y*4)|0)*1e3;}
  for(const c of cars){if(c._fly)continue;const driven=!!c.driver||player.inCar===c;if(!(driven||(c.wreck&&(c.fire>0||c.smokeT>0))))continue;ck+=c.id+((c.x*2)|0)+((c.y*2)|0)+((c.a*1024)|0)+(c.braking?1:0);}
  ck+=DN.flashes.length+explosions.length+(typeof bullets!=='undefined'?bullets.length:0);
  if(DN._ck===ck&&DN.lm&&DN.gm&&!DN.debug){const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=true;
    g.drawImage(DN.lm,0,0,DN.lm.width,DN.lm.height,0,0,LW,LH);
    g.globalCompositeOperation='lighter';g.drawImage(DN.gm,0,0,DN.gm.width,DN.gm.height,0,0,LW,LH);g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=sm;
    const sc=S,AHr=DN._AHr||[];if(AHr.length){g.globalCompositeOperation='lighter';for(const l of AHr){const [,x0,y0,x1,y1,col,ca]=l;g.globalAlpha=clamp(ca,0,1);g.strokeStyle=col;g.lineWidth=Math.max(1.5,2.2*sc);g.strokeRect(x0,y0,x1-x0,y1-y0);g.globalAlpha=clamp(ca*.3,0,1);g.lineWidth=Math.max(4,9*sc);g.strokeRect(x0,y0,x1-x0,y1-y0);}g.globalAlpha=1;g.globalCompositeOperation='source-over';}
    const ms=performance.now()-t0;DN.stats.ms=DN.stats.ms*.9+ms*.1;DN.stats.last=ms;DN.stats.cached=(DN.stats.cached||0)+1;return;}
  DN._ck=ck;
  if(!DN.lm){DN.lm=document.createElement('canvas');DN.lx=DN.lm.getContext('2d');}
  const q=DN_LM_SCALE,LWq=Math.ceil(LW*q),LHq=Math.ceil(LH*q);if(DN.lm.width!==LWq||DN.lm.height!==LHq){DN.lm.width=LWq;DN.lm.height=LHq;}
  const L=DN.lx,A=d*(.97-.042*DN.bright),wk=w*(1-d*.5);
  const nc=[Math.round(8+40*wk),Math.round(14+8*wk),Math.round(40+6*wk)];
  L.globalCompositeOperation='source-over';L.setTransform(1,0,0,1,0,0);L.clearRect(0,0,LWq,LHq);L.fillStyle=`rgba(${nc[0]},${nc[1]},${nc[2]},${A.toFixed(3)})`;L.fillRect(0,0,LWq,LHq);
  const PG=[],PH=[],AG=[],AH=[];let P=PG,G2=AG;const hi=v=>{P=v?PH:PG;G2=v?AH:AG;};// P: punch (glow or cone), G2: additive; ground lists get masked by roofs
  const on=dnSmooth(.15,.45,d),sc=S,vm=200;
  const glow=(x,y,r,a,col,ca)=>{P.push([0,x,y,r,a]);if(col&&ca>0)G2.push([0,x,y,r,col,ca]);};
  // player's own soft light (keeps the hero readable)
  {const tg=player.inCar||player;if(player.active){const p=Pj(tg.x,tg.y,0);glow(p[0],p[1],70*sc,.55,null,0);}}
  // streetlights
  if(on>0){if(!DN.lamps)dnBuildLamps();const c0=Math.floor((vx0-vm)/T/12),c1=Math.floor((vx1+vm)/T/12),r0=Math.floor((vy0-vm)/T/12),r1=Math.floor((vy1+vm)/T/12);
    for(let cy=r0;cy<=r1;cy++)for(let cx=c0;cx<=c1;cx++){const arr=DN.lamps.get(cx*1000+cy);if(!arr)continue;for(const Lm of arr){if(Lm.down)continue;const x=Lm.hx,y=Lm.hy;if(x<vx0-90||x>vx1+90||y<vy0-90||y>vy1+90)continue;
      // v6l: a round warm pool sits on the ground under the lamp head; a small glow stays on the head itself
      const p=Pj(x,y,0),hp=Pj(x,y,LAMP.H),pr=100*sc;P.push([3,p[0],p[1],pr,.9*on]);G2.push([3,p[0],p[1],pr,'#ffc060',.16*on]);hi(1);G2.push([0,hp[0],hp[1],8*sc,'#fff5d0',.65*on]);hi(0);}}}
  // cars: headlights, tail lights, police bars, burning wrecks
  const fl=Math.floor(gtime*7)%2;
  for(const c of cars){if(c.x<vx0-200||c.x>vx1+200||c.y<vy0-200||c.y>vy1+200)continue;if(c._fly)continue;
    if(c.wreck){if(c.fire>0||c.smokeT>0){const p=Pj(c.x,c.y,0),f=.8+.2*Math.sin(gtime*20+c.id);glow(p[0],p[1],60*sc*f,.7,'#ff7020',.45*f);}continue;}
    const driven=!!c.driver||player.inCar===c;if(!driven)continue;
    const ca=Math.cos(c.a),sa=Math.sin(c.a),hl=c.L/2,hw=c.W/2;
    if(on>0){
      // Match the two-texels-per-unit lenses in motorSprite.frontEnd, including the recessed sport nose.
      const sport=c.type==='sport',forward=hl-(c.boat?0:sport?1.75:1.25);
      const offset=c.boat?hw*.55:hw-(sport?4:3.75);
      const [x,y]=Pj(c.x+ca*forward,c.y+sa*forward,0);
      const pair=[1,x,y,ca,sa,dnHeadlights(offset,c.boat?110:200),on];
      P.push(pair);G2.push(pair);
      for(const side of [-1,1]){
        const shift=offset*sc*side;
        G2.push([0,x-sa*shift,y+ca*shift,3.8*sc,'#fffbe8',.94*on]);
      }
      for(const s of [-1,1]){const tx=c.x-ca*hl+(-sa)*hw*.65*s,ty=c.y-sa*hl+ca*hw*.65*s,tp=Pj(tx,ty,0),br=c.braking?1:.6;G2.push([0,tp[0],tp[1],(c.braking?12:8)*sc,'#ff2020',br*on]);}}
    if(c.type==='police'&&c.driver==='cop'&&(stars>0||(c.ai&&c.ai.mode==='chase'))){const p=Pj(c.x,c.y,.06);
      glow(p[0]-(-sa)*0,p[1],95*sc,.55,fl?'#ff2a2a':'#2a5aff',.55);G2.push([0,p[0],p[1],22*sc,fl?'#ff6060':'#6a8aff',.9]);}}
  // garage lights (roof lamps + ground-floor glow)
  if(typeof GAR!=='undefined'&&on>0)for(const Gg of GAR.list){if(Gg.x1<vx0-100||Gg.x0>vx1+100||Gg.y1<vy0-100||Gg.y0>vy1+100)continue;const hR=Gg.H[2]+.04;hi(1);
    for(const [u,v] of [[.12,.12],[.88,.12],[.12,.88],[.88,.88],[.5,.5]]){const p=Pj(Gg.x0+(Gg.x1-Gg.x0)*u,Gg.y0+(Gg.y1-Gg.y0)*v,hR);glow(p[0],p[1],70*sc,.7*on,'#ffe0a0',.18*on);G2.push([0,p[0],p[1],6*sc,'#fff4d0',.9*on]);}hi(0);
    for(const [u,v] of [[.25,.5],[.75,.5],[.5,.2],[.5,.8]]){const p=Pj(Gg.x0+(Gg.x1-Gg.x0)*u,Gg.y0+(Gg.y1-Gg.y0)*v,0);glow(p[0],p[1],60*sc,.45*on,'#bfe0ff',.08*on);}}
  hi(1);// lit roof signs on shops / businesses
  if(on>0)for(const bd of buildings){if(!bd.poi||bd.poi.type==='house'||bd.x1<vx0-60||bd.x0>vx1+60||bd.y1<vy0-60||bd.y0>vy1+60)continue;const w2=Math.min(bd.x1-bd.x0-14,110),cx=(bd.x0+bd.x1)/2,cy=(bd.y0+bd.y1)/2,a=Pj(cx-w2/2,cy-12,bd.h),b=Pj(cx+w2/2,cy+12,bd.h);
    P.push([2,a[0],a[1],b[0]-a[0],b[1]-a[1],.9*on]);P.push([0,(a[0]+b[0])/2,(a[1]+b[1])/2,(b[0]-a[0])*.5,.18*on]);let pc='#ffd890';try{pc=poiCol(bd.poi)||pc;}catch(e){}if(/^#[0-9a-f]{3,6}$/i.test(pc))G2.push([0,(a[0]+b[0])/2,(a[1]+b[1])/2,(b[0]-a[0])*.7,pc,.16*on]);}
  // neon (South Beach / Ocean Drive + clubs and bars)
  if(on>0)for(const bd of buildings){if(bd.x1<vx0-60||bd.x0>vx1+60||bd.y1<vy0-60||bd.y0>vy1+60)continue;const col=dnNeonOf(bd);if(!col)continue;
    const fk=hash2(bd.seed|0,Math.floor(gtime*3))<.015?.35:1,a=Pj(bd.x0+3,bd.y0+3,bd.h),b=Pj(bd.x1-3,bd.y1-3,bd.h),ii=on*fk;
    G2.push([2,a[0],a[1],b[0],b[1],col,.95*ii]);
    const cxs=[a[0],(a[0]+b[0])/2,b[0]],cys=[a[1],(a[1]+b[1])/2,b[1]];
    for(const x of cxs)for(const y of [a[1],b[1]])glow(x,y,30*sc,.18*ii,col,.32*ii);for(const y of cys.slice(1,2))for(const x of [a[0],b[0]])glow(x,y,30*sc,.18*ii,col,.32*ii);}
  // lit windows (collected while the walls were painted this frame)
  if(on>0)for(const [x,y,sz,col,tv] of wins){const f=tv?.75+.25*Math.sin(gtime*9+x):1;G2.push([0,x,y,Math.min(sz*.9,14*sc),col,.22*on*f]);}
  hi(0);// muzzle flashes, tracers, explosions
  for(const f of DN.flashes){const p=Pj(f.x,f.y,0),k=clamp(f.t/.08,0,1);glow(p[0],p[1],70*sc,.9*k,'#ffd890',.6*k);}
  for(const b of bullets){if(b.x<vx0||b.x>vx1||b.y<vy0||b.y>vy1)continue;const p=Pj(b.x,b.y,0);G2.push([0,p[0],p[1],8*sc,'#ffe0a0',.7]);}
  for(const e of explosions){const k=e.t/.6;if(k>=1.6)continue;const p=Pj(e.x,e.y,0),kk=clamp(1-k/1.6,0,1);glow(p[0],p[1],(110+k*90)*sc,kk,'#ff8a2a',.7*kk);}
  // roofs (screen rects at roof height) mask the ground lights so a street lamp never shines through a building
  const roofs=[];for(const bd of buildings){if(bd.x1<vx0-80||bd.x0>vx1+80||bd.y1<vy0-80||bd.y0>vy1+80||!bd.h)continue;if(typeof cutRoofRects==='function'){cutRoofRects(bd,roofs);continue;}const a=Pj(bd.x0,bd.y0,bd.h),b=Pj(bd.x1,bd.y1,bd.h);roofs.push([a[0],a[1],b[0]-a[0],b[1]-a[1]]);}
  if(typeof GAR!=='undefined')for(const Gg of GAR.list){if(Gg.x1<vx0-80||Gg.x0>vx1+80||Gg.y1<vy0-80||Gg.y0>vy1+80)continue;const a=Pj(Gg.x0,Gg.y0,Gg.H[2]),b=Pj(Gg.x1,Gg.y1,Gg.H[2]);roofs.push([a[0],a[1],b[0]-a[0],b[1]-a[1]]);}
  const wg=dnGlowSpr('#ffffff'),wp=dnPoolSpr('#ffffff');
  const punch=(X,list)=>{X.globalCompositeOperation='destination-out';for(const l of list){if(l[0]===0||l[0]===3){const [,x,y,r,a]=l;if(x+r<0||y+r<0||x-r>LW||y-r>LH)continue;X.globalAlpha=clamp(a,0,1);X.drawImage(l[0]===3?wp:wg,(x-r)*q,(y-r)*q,2*r*q,2*r*q);}
    else if(l[0]===2){const [,x,y,w2,h2,a]=l;X.globalAlpha=clamp(a,0,1);X.fillStyle='#000';X.fillRect(x*q,y*q,w2*q,h2*q);}
    else dnDrawHeadlights(X,l,q,false);}
    X.globalAlpha=1;X.globalCompositeOperation='source-over';};
  const add=(X,list,k)=>{X.globalCompositeOperation='lighter';for(const l of list){if(l[0]===0||l[0]===3){const [,x,y,r,col,ca]=l;if(x+r<0||y+r<0||x-r>LW||y-r>LH)continue;X.globalAlpha=clamp(ca,0,1);X.drawImage((l[0]===3?dnPoolSpr:dnGlowSpr)(col),(x-r)*k,(y-r)*k,2*r*k,2*r*k);}
    else if(l[0]===1)dnDrawHeadlights(X,l,k,true);
    else{const [,x0,y0,x1,y1,col,ca]=l;X.globalAlpha=clamp(ca,0,1);X.strokeStyle=col;X.lineWidth=Math.max(1,2.2*sc*k);X.strokeRect(x0*k,y0*k,(x1-x0)*k,(y1-y0)*k);X.globalAlpha=clamp(ca*.3,0,1);X.lineWidth=Math.max(2,9*sc*k);X.strokeRect(x0*k,y0*k,(x1-x0)*k,(y1-y0)*k);}}
    X.globalAlpha=1;X.globalCompositeOperation='source-over';};
  punch(L,PG);
  L.fillStyle=`rgba(${nc[0]},${nc[1]},${nc[2]},${A.toFixed(3)})`;for(const [x,y,w2,h2] of roofs)L.fillRect(x*q,y*q,w2*q,h2*q);
  punch(L,PH);
  const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=true;
  const gq=DN_GM_SCALE,GWq=Math.ceil(LW*gq),GHq=Math.ceil(LH*gq);
  if(!DN.gm){DN.gm=document.createElement('canvas');DN.gx=DN.gm.getContext('2d');}if(DN.gm.width!==GWq||DN.gm.height!==GHq){DN.gm.width=GWq;DN.gm.height=GHq;}
  const X=DN.gx;X.setTransform(1,0,0,1,0,0);X.globalCompositeOperation='source-over';X.clearRect(0,0,GWq,GHq);add(X,AG,gq);
  X.globalCompositeOperation='destination-out';X.fillStyle='#000';for(const [x,y,w2,h2] of roofs)X.fillRect(x*gq,y*gq,w2*gq,h2*gq);
  const AHs=[],AHr=[];for(const l of AH)(l[0]===2?AHr:AHs).push(l);
  add(X,AHs,gq); // window / neon bloom sprites after the roof punch, one upscale
  g.drawImage(DN.lm,0,0,LWq,LHq,0,0,LW,LH);
  g.globalCompositeOperation='lighter';g.drawImage(DN.gm,0,0,GWq,GHq,0,0,LW,LH);g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=sm;
  DN._AHr=AHr;add(g,AHr,1); // sharp neon / shop-sign stroke outlines at full res (just a few rects)
  if(DN.debug)DN.dbg={PG,PH,AG,AH,roofs};
  DN.stats.roofs=roofs.length;const P_=PG.length+PH.length,G_=AG.length+AH.length;
  const ms=performance.now()-t0;DN.stats.ms=DN.stats.ms*.9+ms*.1;DN.stats.last=ms;DN.stats.n=P_+G_;}
// ---- public API for missions / future content
window.PTA=window.PTA||{};
PTA.time={DAY_REAL_MIN:DN_DAY_REAL_MIN,
  getHour:()=>Math.floor(DN.min/60)%24,getMinute:()=>Math.floor(DN.min)%60,getMinutes:()=>DN.min,getDay:()=>DN.day,getPhase:()=>DN.phase,
  isNight:()=>DN.phase==='night',isDay:()=>DN.phase==='day',darkness:()=>DN.dark,clock:()=>dnClockStr(),
  inWindow:(h0,h1)=>{const h=DN.min/60;return h0<=h1?h>=h0&&h<h1:h>=h0||h<h1;},          // e.g. inWindow(21,4) for a night job
  untilHour:h=>{const m=h*60-DN.min;return m>=0?m:m+1440;},                                // game minutes until hour h
  onPhase:cb=>{DN.cbs.push(cb);return()=>{const i=DN.cbs.indexOf(cb);if(i>=0)DN.cbs.splice(i,1);};},
  setTime:(h,m)=>dnSetMin(h*60+(m||0),true),waitUntil:h=>dnWaitUntil(h,'api'),
  requireWindow:(h0,h1,label)=>{if(PTA.time.inWindow(h0,h1))return true;msg((label||'THIS JOB')+' ONLY RUNS '+String(h0).padStart(2,'0')+':00-'+String(h1).padStart(2,'0')+':00','#ffb84a',2.6);return false;}};
