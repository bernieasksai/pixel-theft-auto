// ---------- phone UI ----------
function phoneGeom(){const ps=DISP.phone;let u=Math.min(U*ps,(H-30*U)/560,(W-30*U)/300),pw=300*u,ph=Math.min(H-40*U,560*u),px=Math.max(10*U,Math.min(W-pw-200*U,W*.6,W-pw-10*U)),py=(H-ph)/2,big=false;
  if(TOUCHUI){big=true;
    if(H>W){pw=Math.min(W*.97,W*.9*Math.min(1,ps)+W*.07*Math.max(0,ps-1)/.5);u=(W*.9/300)*ps;ph=Math.min(H*.92,640*(W*.9/300)*Math.max(ps,.85));px=(W-pw)/2;py=(H-ph)/2;}
    else{ph=H*Math.min(.97,.94*Math.min(1,ps)+.03*Math.max(0,ps-1)/.5);u=Math.min(H*.94/380,(W*.66)/420)*ps;pw=Math.min(W*.92,430*u);px=(W-pw)/2;py=(H-ph)/2;}}
  return{u,pw,ph,px,py,big};}
function drawPhone(){const G=phoneGeom(),u=G.u,pw=G.pw,ph=G.ph,px=G.px,py=G.py,D=DPRS;ctx.save();ctx.textBaseline='top';ctx.lineJoin='round';
  ctx.fillStyle=G.big?'rgba(0,0,0,.6)':'rgba(0,0,0,.35)';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#111';uiRRect(ctx,px,py,pw,ph,28*u);ctx.fill();ctx.strokeStyle='#555';ctx.lineWidth=3*u;ctx.stroke();
  const top=G.big?30*u:40*u,bot=G.big?26*u:40*u;
  const sx=px+14*u,sy=py+top,sw=pw-28*u,sh=ph-top-bot;const gr=ctx.createLinearGradient(0,sy,0,sy+sh);gr.addColorStop(0,'#1b2a4a');gr.addColorStop(1,'#0b0f1e');ctx.fillStyle=gr;ctx.fillRect(sx,sy,sw,sh);
  ctx.fillStyle='#000';uiRRect(ctx,px+pw/2-40*u,py+(top-14*u)/2,80*u,14*u,7*u);ctx.fill();ctx.fillStyle='#333';uiRRect(ctx,px+pw/2-30*u,py+ph-bot/2-4*u,60*u,8*u,4*u);ctx.fill();
  const d=dnDate();ctx.font='bold '+Math.round(12*u)+'px '+FONT;ctx.textAlign='left';ctx.fillStyle='#fff';ctx.fillText(String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),sx+8*u,sy+6*u);
  ctx.textAlign='right';ctx.fillText(state==='play'?'\u23f8 PAUSED   PTA-NET \u25ae\u25ae\u25ae':'PTA-NET \u25ae\u25ae\u25ae',sx+sw-8*u,sy+6*u);
  const minT=G.big?44*D:0,hdrH=Math.max(32*u,minT);
  if(phone.app==='home'){ctx.textAlign='center';ctx.font='bold '+Math.round(20*u)+'px '+FONT;outline('PTA PHONE',px+pw/2,sy+30*u,'#ffd23a',3*u);
    const cols=clamp(Math.floor(sw/(95*u)),2,4),rows=Math.ceil(APPS.length/cols);phone.cols=cols;const cw=sw/cols,gy=sy+72*u,foot=G.big?8*u:28*u,chh=Math.max(minT,Math.min(84*u,(sy+sh-foot-gy)/rows));
    const ic=Math.min(52*u,chh-26*u);
    APPS.forEach((a,i)=>{const cx=sx+(i%cols)*cw+cw/2,cy=gy+Math.floor(i/cols)*chh,sel=i===phone.sel;
      if(sel){ctx.fillStyle='rgba(255,255,255,.15)';uiRRect(ctx,cx-cw/2+6*u,cy-4*u,cw-12*u,chh-4*u,12*u);ctx.fill();}
      ctx.fillStyle=a.col;uiRRect(ctx,cx-ic/2,cy,ic,ic,12*u);ctx.fill();ctx.font='bold '+Math.round(ic*.54)+'px '+FONT;ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(a.g,cx,cy+ic*.52);{const bd=a.badge&&a.badge();if(bd){const br=Math.max(10*u,ic*.24),bx=cx+ic/2-br*.35,by=cy+br*.35;ctx.fillStyle='#e02828';ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffd23a';ctx.lineWidth=2*u;ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold '+Math.round(br*1.25)+'px '+FONT;ctx.fillText(bd,bx,by+1);}}ctx.textBaseline='top';
      ctx.font='bold '+Math.round(12*u)+'px '+FONT;outline(a.name,cx,cy+ic+5*u,sel?'#ffd23a':'#fff',2*u);
      uiRects.push({tag:'app:'+a.id,x:cx-cw/2,y:cy-4*u,w:cw,h:chh,fn:()=>{phone.sel=i;phoneKey('Enter');}});});
    if(!G.big){ctx.font=Math.round(11*u)+'px '+FONT;ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillText((coopKb()?'WASD':'ARROWS')+' select  '+KL('interact')+' open  '+KL('phone')+' close',px+pw/2,sy+sh-20*u);}}
  else{const v=phoneView(),a=APPS.find(x=>x.id===(v.appId||phone.app))||APPS.find(x=>x.id==='system');const hy=sy+22*u;ctx.fillStyle=a.col;ctx.fillRect(sx,hy,sw,hdrH);ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='bold '+Math.round(17*u)+'px '+FONT;outline('\u2039 '+v.title,sx+10*u,hy+hdrH/2,'#fff',3*u);
    if(G.big){ctx.textAlign='right';ctx.font='bold '+Math.round(11*u)+'px '+FONT;outline('BACK',sx+sw-62*u,hy+hdrH/2,'#fff',2*u);}ctx.textBaseline='top';
    uiRects.push({tag:'back',x:sx,y:hy,w:G.big?sw-56*u:sw,h:hdrH,fn:()=>phoneKey('Backspace')});
    let y=hy+hdrH+8*u;ctx.textAlign='left';ctx.font=Math.round(12*u)+'px '+FONT;for(const l of v.lines)for(const wl of wrapText(l,sw-20*u)){ctx.fillStyle='#dde';ctx.fillText(wl,sx+10*u,y);y+=15*u;}
    if(v.xpbar!==undefined){bar(sx+10*u,y+2*u,sw-20*u,10*u,v.xpbar,'#b050ff','#1a0a2a');y+=18*u;}
    y+=4*u;const rowH=v.cards?Math.max(minT,58*u):Math.max(minT,(v.items.some(i=>i.sub)?36:26)*u*(G.big?1.15:1)),rp=v.cards?0:(rowH-(v.items.some(i=>i.sub)?36:26)*u)/2,footH=v.foot.length*14*u+10*u,maxRows=Math.max(1,Math.floor((sy+sh-footH-y)/rowH)),off=clamp(phone.sel-maxRows+1,0,Math.max(0,v.items.length-maxRows));
    v.items.slice(off,off+maxRows).forEach((it,j)=>{const i=j+off,sel=i===phone.sel,ry=y+j*rowH;
      if(v.cards){const ch=rowH-5*u,k=rowH/(60*u);ctx.fillStyle=sel?'rgba(255,210,58,.2)':'rgba(255,255,255,.07)';uiRRect(ctx,sx+5*u,ry,sw-10*u,ch,8*u);ctx.fill();ctx.strokeStyle=sel?'#ffd23a':it.col||'rgba(255,255,255,.22)';ctx.lineWidth=(sel?2.5:1.5)*u;ctx.stroke();
        ctx.textAlign='left';ctx.textBaseline='top';ctx.font='bold '+Math.round(15*u)+'px '+FONT;ctx.fillStyle=it.dis?'#99a':'#fff';const pw2=it.pips?it.pips[1]*14*u+10*u:0;ctx.fillText(clipText(it.label,sw-30*u-pw2),sx+13*u,ry+6*u*k);
        if(it.pips){const [a2,b2]=it.pips;for(let q=0;q<b2;q++){ctx.fillStyle=q<a2?'#40e070':'rgba(255,255,255,.2)';ctx.fillRect(sx+sw-14*u-(b2-q)*14*u,ry+8*u*k,11*u,11*u);}}
        let rw=0;if(it.right){ctx.textAlign='right';ctx.font='bold '+Math.round(13*u)+'px '+FONT;ctx.fillStyle=it.rcol||'#8f8';ctx.fillText(it.right,sx+sw-14*u,ry+25*u*k);rw=ctx.measureText(it.right).width+12*u;}
        ctx.textAlign='left';if(it.sub){ctx.font='bold '+Math.round(11*u)+'px '+FONT;ctx.fillStyle='#bde';ctx.fillText(clipText(it.sub,sw-28*u-rw),sx+13*u,ry+26*u*k);}
        if(it.bar){const bx=sx+13*u,bw=sw-26*u,by=ry+41*u*k,bh=9*u;ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(bx,by,bw,bh);ctx.fillStyle=it.bar.c||'#4a8cff';
          if(it.bar.mid){const c0=bx+bw/2,c1=bx+bw*clamp(it.bar.v,0,1);ctx.fillRect(Math.min(c0,c1),by,Math.abs(c1-c0),bh);ctx.fillStyle='#fff';ctx.fillRect(c0-1*u,by-2*u,2*u,bh+4*u);}
          else ctx.fillRect(bx,by,bw*clamp(it.bar.v,0,1),bh);ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=1*u;ctx.strokeRect(bx,by,bw,bh);}
        else if(it.sub2){ctx.font=Math.round(10*u)+'px '+FONT;ctx.fillStyle='#9ab';ctx.fillText(clipText(it.sub2,sw-26*u),sx+13*u,ry+41*u*k);}
        uiRects.push({tag:'row:'+i,x:sx,y:ry,w:sw,h:rowH,fn:()=>{phone.sel=i;phoneKey('Enter');}});return;}
      if(G.big){ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(sx+4*u,ry,sw-8*u,rowH-3*u);}
      const ix=it.imp?22*u:0;if(it.imp){ctx.fillStyle='rgba(255,160,0,.18)';ctx.fillRect(sx+4*u,ry,sw-8*u,rowH-3*u);ctx.fillStyle='#ffb020';ctx.fillRect(sx+sw-7*u,ry,3*u,rowH-3*u);}
      if(sel){ctx.fillStyle='rgba(255,210,58,.22)';ctx.fillRect(sx+4*u,ry,sw-8*u,rowH-3*u);ctx.fillStyle='#ffd23a';ctx.fillRect(sx+4*u,ry,3*u,rowH-3*u);}
      if(it.imp){const br=8.5*u,bx=sx+12*u+br,by=ry+rp+(it.sub?17:12)*u;ctx.fillStyle=it.unread?'#ff2a2a':'#b01c1c';ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffd23a';ctx.lineWidth=1.5*u;ctx.stroke();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(13*u)+'px '+FONT;ctx.fillText('!',bx,by+1);ctx.textBaseline='top';}
      const adjW=it.adj?Math.max(minT||30*u,30*u)*2+64*u:0;ctx.textAlign='left';ctx.font='bold '+Math.round((it.imp?14:13)*u)+'px '+FONT;ctx.fillStyle=it.imp?(sel?'#ffe27a':'#ffc83a'):sel?'#fff':'#ccd';ctx.fillText(clipText(it.label,sw-24*u-ix-(it.right&&!it.adj?ctx.measureText(it.right).width+14*u:0)-adjW),sx+12*u+ix,ry+5*u+rp);
      if(it.sub){ctx.font=(it.imp?'bold ':'')+Math.round(10*u)+'px '+FONT;ctx.fillStyle=it.imp?'#e8b860':'#99a';ctx.fillText(clipText(it.sub,sw-24*u-ix),sx+12*u+ix,ry+20*u+rp);}
      if(it.adj){const bs=Math.min(rowH-6*u,Math.max(minT||28*u,28*u)),bxp=sx+sw-8*u-bs,bxm=bxp-bs-56*u,byy=ry+(rowH-3*u-bs)/2;ctx.textBaseline='middle';
        for(const [bx2,g2,dd] of [[bxm,'\u2212',-1],[bxp,'+',1]]){ctx.fillStyle='rgba(255,255,255,.14)';uiRRect(ctx,bx2,byy,bs,bs,8*u);ctx.fill();ctx.strokeStyle='#ffd23a';ctx.lineWidth=1.5*u;ctx.stroke();ctx.textAlign='center';ctx.font='bold '+Math.round(bs*.6)+'px '+FONT;ctx.fillStyle='#fff';ctx.fillText(g2,bx2+bs/2,byy+bs/2+1);
          uiRects.push({tag:'adj:'+i+(dd>0?'+':'-'),x:bx2-3*u,y:ry,w:bs+6*u,h:rowH,fn:()=>{phone.sel=i;it.adj(dd);}});}
        ctx.textAlign='center';ctx.font='bold '+Math.round(13*u)+'px '+FONT;ctx.fillStyle='#8f8';ctx.fillText(it.right||'',bxm+bs+28*u,byy+bs/2+1);ctx.textBaseline='top';}
      else if(it.right){ctx.textAlign='right';ctx.font='bold '+Math.round(12*u)+'px '+FONT;ctx.fillStyle=it.rcol||'#8f8';ctx.fillText(it.right,sx+sw-10*u,ry+5*u+rp);}
      uiRects.push({tag:'row:'+i,x:sx,y:ry,w:sw,h:rowH,fn:()=>{phone.sel=i;phoneKey('Enter');}});});
    if(v.items.length>maxRows){ctx.textAlign='right';ctx.font='bold '+Math.round(11*u)+'px '+FONT;ctx.fillStyle='#ffd23a';ctx.fillText((off>0?'\u25b2 ':'')+(off+maxRows<v.items.length?'\u25bc':'')+(G.big?' drag':''),sx+sw-10*u,y+maxRows*rowH);}
    ctx.textAlign='left';v.foot.forEach((l,i)=>{const hi=i<(v.footHi|0);ctx.font=(hi?'bold '+Math.round(12*u):Math.round(10*u))+'px '+FONT;ctx.fillStyle=hi?'#ffd23a':'rgba(255,255,255,.55)';ctx.fillText(l,sx+10*u,sy+sh-footH+4*u+i*14*u);});}
  // close button (top-right corner of the phone)
  {const r=G.big?Math.max(26*D,18*u):15*u,cx=px+pw-r*.55,cy=py+r*.55;ctx.fillStyle='#c02828';ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,3*u);ctx.stroke();
    ctx.lineWidth=Math.max(2.5,3.5*(G.big?D:u));ctx.lineCap='round';const k=r*.42;ctx.beginPath();ctx.moveTo(cx-k,cy-k);ctx.lineTo(cx+k,cy+k);ctx.moveTo(cx+k,cy-k);ctx.lineTo(cx-k,cy+k);ctx.stroke();ctx.lineCap='butt';
    uiRects.unshift({tag:'close',x:cx-r-4*D,y:cy-r-4*D,w:2*r+8*D,h:2*r+8*D,fn:()=>{phone.open=false;}});}
  ctx.restore();}
