// ======================================================================
//  v3h/v3s: display & accessibility prefs (sizes, HUD opacity) + HUD layout
// ======================================================================
const SIZE_STEPS=[.75,.85,1,1.1,1.25,1.4,1.5],ALPHA_STEPS=[.25,.35,.45,.55,.65,.75,.9];
const DISP_DEF={hud:1,phone:1,touch:1,text:1,hudA:.45};
function dispPrefs(){let o={};try{o=JSON.parse(localStorage.getItem('pta_display')||'{}')||{};}catch(e){}
  const n=(v,d,a,b)=>(typeof v==='number'&&isFinite(v))?clamp(v,a,b):d;return{hud:n(o.hud,1,.75,1.5),phone:n(o.phone,1,.75,1.5),touch:n(o.touch,1,.75,1.5),text:n(o.text,1,.75,1.5),hudA:n(o.hudA,.45,.25,.9)};}
var DISP=dispPrefs();
function saveDisp(){try{localStorage.setItem('pta_display',JSON.stringify(DISP));}catch(e){}}
function stepPref(k,dir){const L=k==='hudA'?ALPHA_STEPS:SIZE_STEPS;let i=L.findIndex(v=>Math.abs(v-DISP[k])<.001);if(i<0)i=L.reduce((b,v,j)=>Math.abs(v-DISP[k])<Math.abs(L[b]-DISP[k])?j:b,0);
  i=clamp(i+dir,0,L.length-1);DISP[k]=L[i];saveDisp();}
const TXS=()=>DISP.text;
function pct(v){return Math.round(v*100)+'%';}
function displayView(v){v.title='DISPLAY';v.lines.push(TOUCHUI?'Tap \u2212 / + to adjust. Changes show live.':'\u25c0 \u25b6 or click \u2212 / + to adjust. Changes show live.');
  const row=(label,k,sub)=>v.items.push({label,sub,adj:d=>stepPref(k,d),right:pct(DISP[k]),act:()=>{const L=k==='hudA'?ALPHA_STEPS:SIZE_STEPS;if(Math.abs(DISP[k]-L[L.length-1])<.001){DISP[k]=L[0];saveDisp();}else stepPref(k,1);}});
  row('HUD size','hud');row('HUD opacity','hudA');row('Phone size','phone');row('Touch buttons','touch');row('Text size','text');
  v.items.push({label:'View zoom',adj:d=>{TS.pref.zoom=clamp((TS.pref.zoom|0)+d,-5,5);saveTouchPrefs();},right:pct(Math.pow(1.1,TS.pref.zoom|0)),act:()=>{TS.pref.zoom=(TS.pref.zoom|0)>=5?-5:(TS.pref.zoom|0)+1;saveTouchPrefs();}});
  v.items.push({label:'Reset to defaults',act:()=>{Object.assign(DISP,DISP_DEF);saveDisp();TS.pref.zoom=0;saveTouchPrefs();msg('DISPLAY RESET','#8cf',1.2);}});
  v.items.push({label:'\u2039 Back to System',act:()=>{phone.app='system';phone.sel=0;}});
  v.foot.push('Saved on this device.');}
// HUD geometry shared by the HUD, the bag line, the car panel and the touch buttons
function hudLayout(){const D=DPRS,u=U,T_=TOUCHUI,port=T_&&H>W,ds=DISP.hud;
  let hu=T_?D*clamp(Math.min(W,H)/D/390*.95,.9,1.25)*ds:u*1.12*ds;
  if(interior&&!port)hu*=T_?.77:.84;
  const maxW=port?W*.6:T_?W*.34:W*.32;hu=Math.min(hu,maxW/212,(H*(port?.3:.56))/165);
  const minF=T_?Math.max(9*D,12*D*Math.min(1,ds)):Math.max(9,11*u*Math.min(1,ds));const f=n=>Math.max(minF,n*hu);
  const bx=T_?8*D:12*u,by=T_?8*D:12*u,bw=212*hu,pad=8*hu;
  const bh=102*hu,bottom=by+bh,right=bx+bw;
  const L={hu,f,minF,bx,by,bw,bh,bottom,right,pad,port};
  const sds=clamp(ds,.85,1.3);
  if(port){const xr=right+10*D,wr=W-xr-6*D,step=Math.min(34*u*sds,wr/6),r=step*.41;L.st={step,r,y:8*D+r,right:W-6*D-step/2+ (step/2) -step*0};
    L.st.x=i=>W-6*D-(5-i)*step-step/2;
    const fm=Math.min(36*u*sds,wr/4.9);L.mon={x:W-8*D,y:L.st.y+r+4*D,f:fm,align:'right'};L.bank={x:W-8*D,y:L.mon.y+fm+1*D,f:Math.max(minF*.9,13*u)};
    const ms=Math.min(130*u,wr*.95,H*.16);L.mm={x:W-6*D-ms,y:L.bank.y+L.bank.f+6*D,s:ms};}
  else{const step=34*u*sds,r=14*u*sds;L.st={step,r,y:18*u+r};L.st.x=i=>W-(6-i)*step-4*u;
    const fm=36*u*sds,hw=fm*2.45;let mx=W/2;if(right+10*u>mx-hw)mx=right+10*u+hw;L.mon={x:mx,y:12*u,f:fm,align:'center'};L.bank={x:mx,y:12*u+fm+4*u,f:Math.max(minF*.9,13*u*Math.max(1,sds*.9))};
    const ms=T_?130*u:170*u;L.mm=T_?{x:W-ms-14*u,y:L.st.y+r+8*u,s:ms}:{x:W-ms-14*u,y:H-ms-14*u,s:ms};}
  L.buffY=T_&&!interior?L.mm.y+L.mm.s+10*u:L.st.y+L.st.r+12*u;
  const tb=40*D*clamp(DISP.touch,.75,1.5);L.rowY=bottom+8*D;L.rowS=tb;
  if(T_&&!port){const hw=L.mon.f*2.45;L.zA=[right+8*D,L.mon.x-hw-6*D];L.zB=[L.mon.x+hw+6*D,L.st.x(0)-L.st.r-8*D];const need=2*tb+24*D;L.rowBelow=(L.zA[1]-L.zA[0]<need)||(L.zB[1]-L.zB[0]<need);}
  L.bagY=(port||L.rowBelow)?bottom+8*D+tb+6*D:bottom+6*u;const bagH=(player&&player.inv&&player.inv.length?f(12)+6*u:0);
  if(port){L.missY=Math.max(L.bagY+bagH,L.mm.y+L.mm.s+6*u)+4*u;L.carY=L.missY+(mission?24*u*TXS():0);}
  else{L.missY=Math.max(H*.12+10*u,L.bank.y+L.bank.f+10*u);L.carY=L.bagY+bagH;}
  return L;}
// The status portrait uses the same dye and accessory layers as the fitting room.
function drawStatusBox(L){
  const p=player,u=L.hu,x=L.bx,y=L.by,w=L.bw,h=L.bh,face=52*u;
  const {ink,mint,white,gold}=cityArt;
  const rect=(c,a,b,d,e)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x+a*u),Math.round(y+b*u),Math.round(d*u),Math.max(1,Math.round(e*u)));};
  const text=(s,a,b,fs,width,c,align='left')=>{
    ctx.fillStyle=c;ctx.font='bold '+Math.round(L.f(fs))+'px '+FONT;ctx.textAlign=align;
    ctx.fillText(s,Math.round(x+a*u),Math.round(y+b*u),width*u);
  };
  const meter=(a,b,d,e,v,col)=>{
    rect('#263449',a,b,d,e);
    if(v>0){
      const span=d*clamp(v,0,1);rect(col,a,b,span,e);
      rect('#fff9de50',a,b,span,1);rect('#0e182839',a,b+e-1,span,1);
    }
    for(let i=1;i<5;i++)rect('#10172688',a+i*d/5,b,.8,e);
  };
  ctx.save();ctx.textBaseline='middle';
  ctx.fillStyle='rgba(9,15,30,'+Math.min(1,DISP.hudA+.35)+')';ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='#657893';ctx.lineWidth=Math.max(1,u);ctx.strokeRect(x,y,w,h);
  rect(p.mpCol||mint,0,0,2,102);
  ctx.save();ctx.beginPath();ctx.rect(x+7*u,y+6*u,face,face);ctx.clip();
  rect('#343056',7,6,52,52);rect('#af575d',7,29,52,29);rect('#fa945e',7,38,52,20);
  for(let i=0;i<4;i++)rect('#363259',7,41+4*i,52,1);
  drawBigPlayer(x+33*u,y+6*u+42*face/36,face/36,{outfit:p.outfit});
  ctx.restore();
  const wp=WEAPONS[p.wp],Lv=level(),xa=xpFor(Lv),xb=xpFor(Lv+1);
  if(p.swim&&!p.inCar&&!interior){
    const air=clamp(p.breath??1,0,1),lit=air>.30?'#66edff':air>.12?'#ffc35e':'#ff6868';
    text('SWIM',66,15,16,57,white);text('AIR '+Math.ceil(100*air)+'%',205,15,13,80,lit,'right');
    meter(66,27,139,9,air,lit);
    rect('#144678',7,49,52,9);rect('#42c8d7',7,49,52,3);
    for(let i=0;i<4;i++)rect('#c8f9ff',8+i*13,49+Math.round(Math.sin(gtime*4+i)),8,2);
  }else{
    text(wp.name,66,15,16,138,white);
    text(wp.melee?'MELEE':(wp.saw?'FUEL ':wp.thrown?'HAMMERS ':'AMMO ')+Math.floor(p.ammo[p.wp]),66,32,12,92,mint);
    text((p.wp+1)+'/'+WEAPONS.length,205,32,11,43,'#abbacd','right');
  }
  text('REP '+Lv,66,48,11,45,gold);text((xp-xa)+'/'+(xb-xa)+' XP',205,48,10,91,'#d6e3f2','right');
  meter(66,56,139,3,(xp-xa)/(xb-xa),'#bf95ff');
  const hp=hpMax();text('HP '+Math.ceil(Math.max(0,p.hp)),8,71,11,46,white);
  meter(56,67,149,8,p.hp/hp,p.hp>hp*.35?'#ff6468':(Math.floor(gtime*5)%2?'#ff927c':'#af3343'));
  text('AR '+Math.round(p.armor||0),8,89,11,46,'#b1d6ff');meter(56,85,57,7,(p.armor||0)/100,'#66b2ff');
  text('STA',121,89,11,22,'#b3edd8');meter(148,85,57,7,buffs.stam>0?1:p.stam/stamMax(),buffs.stam>0?'#75d8ff':mint);
  if(skillPts>0){rect('#ffc955',7,46,52,13);text('+'+skillPts+' SP',33,52.5,10,47,ink,'center');}
  ctx.restore();
}

// shrink the current font until the text fits (keeps big text sizes from overflowing)
function fitText(t,maxW){const m=/(\d+)px/.exec(ctx.font);if(!m)return;let s=+m[1];const w=ctx.measureText(t).width;if(w>maxW&&w>0){s=Math.max(6,Math.floor(s*maxW/w));ctx.font=ctx.font.replace(/\d+px/,s+'px');}}
function clipText(t,maxW){if(ctx.measureText(t).width<=maxW)return t;let s=t;while(s.length>1&&ctx.measureText(s+'\u2026').width>maxW)s=s.slice(0,-1);return s+'\u2026';}

// car panel: under the status column when it fits, otherwise bottom-centre between the stick and the buttons
function carPanelPos(L,ph){const u=U;if(!TOUCHUI)return{x:12*u,y:H-ph-14*u};const y=L.carY;
  if(y+ph<=H*.62||(L.port&&y+ph<=H*.7))return{x:12*u,y};return{x:W/2-115*u,y:H-ph-10*DPRS};}
// free horizontal band [l,r] at a given screen height, avoiding the status box and touch buttons (for prompts/messages)
function freeBand(y0,y1){let l=0,r=W;const ob=[];const L=hudLayout();ob.push([L.bx,L.by,L.bw,L.bh]);
  if(TOUCHUI&&!menu&&!phone.open)for(const b of TS.btns)ob.push(b.rect?b.rect:[b.x-b.r,b.y-b.r,2*b.r,2*b.r]);
  for(const [x,y,w,h] of ob){if(y>y1||y+h<y0)continue;if(x+w/2<W/2)l=Math.max(l,x+w+4*DPRS);else r=Math.min(r,x-4*DPRS);}
  return[l,Math.max(l+10,r)];}
