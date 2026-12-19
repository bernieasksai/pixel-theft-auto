// ---- drawing: other players on foot, plus big readable name + stars labels ----
hookWrap('drawWorldOverlays','v9mp.drawWorldOverlays',(o=>function(){const r=o.apply(this,arguments);if(!MP.on||players.length<2||interior)return r;
  for(const q of mpOthers()){if(!q.active||q.inCar||plInsideOf(q))continue;try{drawPed(q);if(q.swim){swimArt.mark(q,q.mpCol||'#4fb4ff');continue;}g.strokeStyle=q.mpCol||'#4fb4ff';g.lineWidth=1.5;g.beginPath();g.arc(q.x,q.y,11,0,TAU);g.stroke();}catch(e){}}return r;}));
function mpLabel(q,txt,col){const b=plBody(q),s=w2s(b.x,b.y-(q.inCar?22:q.swim?24:14)),f=Math.round(20*U);
  ctx.font='bold '+f+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.lineJoin='round';ctx.lineWidth=Math.max(3,f*.22);ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(txt,s[0],s[1]);ctx.fillStyle=col;ctx.fillText(txt,s[0],s[1]);}
function mpStarTxt(n){return n>0?'\u2605'.repeat(n):'no stars';}
// HUD: a name + stars label over every player, and a P2 status line under the stars (top right)
hookWrap('drawHUD','v9mp.drawHUD',(o=>function(){const r=o.apply(this,arguments);if(!MP.on||players.length<2||state==='title'||interior)return r;
  ctx.save();try{for(const q of players){const dead=q.mpG?q.mpG.state==='dead':state==='dead';if(!q.active&&!dead)continue;if(plInsideOf(q)||(!q.mpG&&interior))continue;
      mpLabel(q,(q.mpName||'P?')+' '+(dead?(q.mpG?q.mpG.deadMsg:deadMsg):mpStarTxt(plStars(q))),q.mpCol||'#fff');}
    const q=mpOthers()[0];if(q){const G=q.mpG||{},f=Math.round(22*U),x=W-14*U,y=46*U;
      const t='P2  '+mpStarTxt(G.stars|0)+'   $'+(q.money|0)+'   HP '+Math.max(0,Math.round(q.hp||0))+(G.state==='dead'?'   '+G.deadMsg:'')+(G.interior?'   INSIDE':'')+(MP.view?'   [VIEWING P2]':'');
      ctx.font='bold '+f+'px sans-serif';ctx.textAlign='right';ctx.textBaseline='top';ctx.lineJoin='round';ctx.lineWidth=Math.max(3,f*.22);ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(t,x,y);ctx.fillStyle=q.mpCol||'#4fb4ff';ctx.fillText(t,x,y);}
  }catch(e){MP.err=String(e);}ctx.restore();return r;}));
// debug spectate: Backslash renders the frame as P2 sees it (its camera / interior / HUD)
hookWrap('render','v9mp.render',(o=>function(){if(!MP.on||!MP.view||players.length<2||MP.act||state==='title')return o.apply(this,arguments);
  const q=mpOthers()[0],A=arguments;return mpRun(q,()=>{if(!interior){const b=plBody(player);cam.x=b.x;cam.y=b.y;}return o.apply(this,A);});}));
// ---- lobby stub (title screen, desktop): L opens it. Co-op vs PvP, friendly fire, start with a local P2.
//   The ?p2=1 / &pvp=1 flags still work and skip it.
const MPL={open:false,sel:0,mode:'coop',ff:false};
function mpLobbyItems(){return[
  {t:'MODE:  '+(MPL.mode==='pvp'?'PVP (players can hurt each other)':'CO-OP (team up)'),a:()=>{MPL.mode=MPL.mode==='pvp'?'coop':'pvp';MPL.ff=MPL.mode==='pvp';}},
  {t:'FRIENDLY FIRE:  '+(MPL.ff?'ON':'OFF'),a:()=>{MPL.ff=!MPL.ff;}},
  {t:'START WITH A 2ND PLAYER ON THIS KEYBOARD',a:()=>{MPL.open=false;MP.on=true;MP.mode=MPL.mode;MP.ff=MPL.ff;startGame(false);}},
  {t:'BACK',a:()=>{MPL.open=false;}}];}
hookWrap('onPress','v9mp.onPress',(o=>function(code){if(state!=='title')return o.apply(this,arguments);
  if(!MPL.open){if(code==='KeyL'&&!MP.on&&!TOUCHUI){MPL.open=true;MPL.sel=0;return;}return o.apply(this,arguments);}
  const it=mpLobbyItems();if(code==='ArrowUp'||code==='KeyW')MPL.sel=(MPL.sel+it.length-1)%it.length;else if(code==='ArrowDown'||code==='KeyS')MPL.sel=(MPL.sel+1)%it.length;
  else if(code==='Enter'||code==='Space'||code==='ArrowLeft'||code==='ArrowRight'||code==='KeyA'||code==='KeyD')it[MPL.sel].a();else if(code==='Escape'||code==='Backspace')MPL.open=false;}));
function mpDrawLobby(){const u=U,it=mpLobbyItems();ctx.save();ctx.fillStyle='rgba(0,0,12,.86)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const big=Math.round(34*u),mid=Math.round(24*u),sm=Math.round(19*u);let y=H*.16;
  ctx.font='bold '+big+'px sans-serif';ctx.fillStyle='#ffe040';ctx.fillText('MULTIPLAYER LOBBY (LOCAL TEST)',W/2,y);y+=big*1.6;
  it.forEach((m,i)=>{const on=i===MPL.sel;ctx.font='bold '+mid+'px sans-serif';const w=ctx.measureText(m.t).width+40*u;
    if(on){ctx.fillStyle='rgba(255,224,64,.22)';ctx.fillRect(W/2-w/2,y-mid*.85,w,mid*1.7);ctx.strokeStyle='#ffe040';ctx.lineWidth=3*u;ctx.strokeRect(W/2-w/2,y-mid*.85,w,mid*1.7);}
    ctx.fillStyle=on?'#fff':'#c8d0e0';ctx.fillText(m.t,W/2,y);y+=mid*2.1;});
  y+=mid*.4;ctx.font='bold '+sm+'px sans-serif';ctx.fillStyle='#8fd0ff';
  for(const l of['UP / DOWN pick    ENTER change or start    ESC back','P1: WASD + mouse as usual','P2: ARROWS move   . fire   / enter, exit, use   \' rob   , weapon   RIGHT SHIFT sprint','\\ shows the screen as P2 sees it'])
    {ctx.fillText(l,W/2,y);y+=sm*1.7;}
  ctx.restore();}
hookWrap('render','v9mp.lobby',(o=>function(){const r=o.apply(this,arguments);if(state!=='title'||TOUCHUI)return r;
  try{if(MPL.open)mpDrawLobby();}catch(e){MP.err=String(e);}return r;}));
