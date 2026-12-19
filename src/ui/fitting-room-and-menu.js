// Fitting room. The same menu items drive keys, gamepad, drag and tap.
function drawFittingRoom(m){
  const ink='#101726',ivory='#fff6df',aqua='#47e2d2',amber='#ffd15c',coral='#ff6367',muted='#a5b5cb';
  const D=DPRS,stack=W<H*.91,touch=TOUCHUI;
  const u=stack?Math.min(W/360,H/700):Math.min(W/842,H/596);
  const compact=!stack&&u<.88*D;
  const w=Math.round(Math.min(W-16*D,stack?474*u:(compact?1120:886)*u)),h=Math.round(Math.min(H-16*D,stack?836*u:576*u));
  const X=Math.round((W-w)/2),Y=Math.round((H-h)/2);
  const gap=stack?12*u:22*u,head=stack?56*u:86*u,foot=touch?Math.max(61*D,(stack?63:78)*u):(stack?63:78)*u;
  const pw=stack?w:Math.round(w*.454),ph=stack?Math.round(h*.38):h;
  const lx=(stack?0:pw)+gap,lw=w-gap-lx,ly=stack?ph:0,base=h-foot,top=ly+head+(stack?34:48)*u;
  const item=m.items[m.sel],back=m.items.length-1,atBack=m.sel===back;
  const portrait=(item&&item.outfit)||player.outfit;
  const hatOff=m.salon&&portrait.hat,look=hatOff?Object.assign({},portrait,{hat:null}):portrait;
  const title=m.title.split(' > ')[0],section=m.roomSection||'Your outfit';
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  const text=(s,x,y,z,color,align='left',max=lw,mono=false)=>{
    ctx.textAlign=align;ctx.fillStyle=color;
    ctx.font=(mono?'bold ':'900 ')+Math.round(Math.max(z*u,Math.min(z,12)*D))+'px '+(mono?FONT:'Arial, sans-serif');
    ctx.fillText(s,Math.round(x),Math.round(y+u*.8),max);
  };
  const hit=(tag,x,y,w,h,fn)=>uiRects.push({tag:'fit:'+tag,x:X+x,y:Y+y,w,h,fn:()=>{if(menu===m)fn();}});
  const path=(arr,col)=>{
    ctx.fillStyle=col;ctx.beginPath();arr.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  };
  ctx.save();ctx.textBaseline='middle';
  box(0,0,W,H,'rgba(5,9,20,.8)');ctx.translate(X,Y);
  box(-2*u,-2*u,w+4*u,h+4*u,'#45516a');box(0,0,w,h,ink);
  // Marquee: pixel sunset, silhouetted towers, scan lines and a lit plinth.
  ctx.save();ctx.beginPath();ctx.rect(0,0,pw,ph);ctx.clip();
  const cx=pw*.5,cy=ph*.49,unit=Math.max(1,Math.round(ph/126));
  const sky=ctx.createLinearGradient(0,0,0,ph);
  sky.addColorStop(0,'#17304b');sky.addColorStop(.42,'#584677');sky.addColorStop(.73,'#ec6b7b');sky.addColorStop(1,'#19122c');
  box(0,0,pw,ph,sky);
  for(let j=0;j<52;j++)box((j*47%97)/97*pw,(j*31%67)/132*ph,unit*.6,unit*.6,j%3?'#8495b5':ivory);
  const sun=ctx.createLinearGradient(0,ph*.14,0,ph*.8);sun.addColorStop(0,'#ffe282');sun.addColorStop(.62,'#ff9261');sun.addColorStop(1,'#ff5b6f');
  const r=Math.round(Math.min(pw*.427,ph*.318)/unit);
  for(let j=-r;j<r;j++){
    if(j>1&&j%5<=Math.floor(j/r*2.7))continue;
    const a=Math.round(Math.sqrt(r*r-j*j))*unit;box(cx-a,cy+j*unit,a*2,unit,sun);
  }
  for(let j=0;j<2;j++){
    const size=Math.max(1,Math.round(Math.min(unit*(j+1),pw/(j?62:96))));
    for(let k=0,x=0;x<pw;k++){
      const n=4+k*13%5,y=Math.round(ph*(.52+j*.1+((k*7+3*j)%11)*.019));
      const c=j?'#14223a':'#493666';
      box(x,y,n*size,ph-y,c);if(k%3===0){box(x+size,y-size*2,size*2,size*2,c);box(x+size,y-size*4,unit,size*2,c);box(x+size,y-size*4,unit,unit,coral);}
      for(let a=1;a<n-1;a+=2)for(let b=1;b<10;b+=2)if((a+b+k)%4===1)box(x+a*size,y+b*size,size,unit,j?(k%3?'#365675':aqua):'#b77087');
      x+=n*size;
    }
  }
  box(0,ph*.825,pw,ph*.18,'#111930');
  for(let j=0;j<6;j++)box(0,ph*(.825+.006*j*j),pw,unit*.4,'#283753');
  for(let j=-6;j<=6;j++)path([[cx+ph*.07*j,ph*.825],[cx+ph*.07*j+unit*.5,ph*.825],[cx+ph*.16*j+unit,ph],[cx+ph*.16*j,ph]],'#283753');
  const sc=Math.min(ph*.818/84,pw*.84/52),floor=cy+sc*40;
  const oval=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fill();};
  oval(cx,floor+3*sc,sc*27,sc*4,'#0b1226');oval(cx,floor+2*sc,sc*27,sc*4,aqua);
  oval(cx,floor+1.5*sc,sc*27,sc*4,'#226586');oval(cx,floor+sc,sc*27,sc*4,'#37476c');
  oval(cx,floor,sc*22,sc*2.6,'#141632');
  drawBigPlayer(cx,cy,sc,{outfit:look});
  const mark=15*u;
  for(let side of [0,1])for(let axis of [0,1]){
    box(side?pw-2*mark:mark,axis?ph-mark:mark,mark,2*u,aqua);
    box(side?pw-mark-2*u:mark,axis?ph-mark*2:mark,2*u,mark+2*u,aqua);
  }
  if(hatOff){box(cx-58*u,ph-23*u,116*u,21*u,ink);text('HAT HIDDEN',cx,ph-13*u,12,amber,'center',110*u,true);}
  ctx.restore();
  // Store masthead and balance.
  const mid=ly+head/2;
  ctx.save();ctx.translate(lx,mid);ctx.scale(u,u);
  for(let i=0;i<3;i++)path([[7+i*9,-11],[14+i*9,-11],[7+i*9,11],[i*9,11]],[coral,amber,aqua][i]);
  ctx.restore();
  text(title,lx+42*u,mid,stack?23:29,ivory,'left',lw*.6-42*u);
  text('$'+player.money.toLocaleString('en-US'),lx+lw,mid,stack?18:21,aqua,'right',lw*.38,true);
  box(lx,ly+head,lw,1.3*u,'#3a485e');
  const count=back;
  const listH=base-top;
  const minRow=touch?Math.max(40*u,41*D):(stack?40:36)*u;
  const rows=Math.min(count,Math.max(1,Math.floor(listH/minRow)));
  const row=Math.min(listH/rows,Math.max(minRow,(stack?50:64)*u)),off=clamp(m.sel-rows+1,0,count-rows);
  text(section.toUpperCase(),lx,(top+ly+head)/2,stack?13:14,amber,'left',lw*.68,true);
  text(atBack?(m.back?'BACK':'DONE'):String(m.sel+1).padStart(2,'0')+' / '+String(count).padStart(2,'0'),lx+lw,(top+ly+head)/2,13,muted,'right',lw*.3,true);
  for(let j=0;j<rows;j++){
    const i=j+off,it=m.items[i],sel=m.sel===i,Y0=top+row*j,ry=Y0+(row-3*u)/2;
    const fg=sel?ink:ivory,sw=it.swatch||it.tone,arrow=it.right&&it.right.endsWith('▶');
    const amt=it.status||(it.price?'$'+it.price:(it.right||'').replace('▶','').trim());
    box(lx,Y0,lw,row-3*u,sel?aqua:'#1c283d');
    let x=lx+14*u;
    if(sw||it.slot){
      box(x,ry-9*u,18*u,18*u,sel?ink:'#7991ac');box(x+1.5*u,ry-7.5*u,15*u,15*u,sw||ink);
      if(sw)box(x+2*u,ry-7*u,14*u,3*u,'rgba(255,255,255,.32)');
      else path([[x+3*u,ry+5*u],[x+4*u,ry+6*u],[x+15*u,ry-5*u],[x+14*u,ry-6*u]],muted);
      x+=31*u;
    }
    text(it.fittingLabel||it.label,x,ry,it.slot?15:17,fg,'left',lw*.59-(x-lx));
    text(amt,lx+lw-(arrow?36:14)*u,ry,it.slot?15:14,sel?ink:it.price>player.money?coral:it.slot?muted:it.price?amber:aqua,'right',lw*.41-(arrow?36:14)*u,!it.slot);
    if(arrow)path([[lx+lw-20*u,ry-5*u],[lx+lw-14*u,ry],[lx+lw-20*u,ry+5*u]],sel?ink:aqua);
    hit('row:'+i,lx,Y0,lw,row,()=>{if(menu.sel===i||it.slot)activateMenuItem(i);else{m.sel=i;m.fresh=0;}});
  }
  if(rows<count){
    box(lx+lw+4*u,top,3*u,listH,'#2c3d52');
    box(lx+lw+4*u,top+listH*off/count,3*u,listH*rows/count,muted);
  }
  const note=stars>0&&interior&&!interior.disguised&&!['pants','shoes'].includes(m.fittingKey)?'Change your look to lose a star':m.salon?'A new cut replaces your current one':m.home?'Choose from your collection':item.note||(item.fabric&&listH-rows*row>=64*u?'Available colors':'');
  const spare=listH-rows*row;
  if(spare>=32*u&&note)text(note,lx,top+rows*row+19*u,14,muted,'left',lw);
  if(item.fabric&&spare>=64*u){
    const size=Math.min(30*u,lw/item.fabric.length);
    item.fabric.forEach((c,i)=>{
      const x=lx+i*size,y=top+rows*row+34*u;
      box(x,y,size-4*u,size-4*u,'#7188a0');box(x+u,y+u,size-6*u,size-6*u,c[1]);
      hit('shade:'+i,x,y,size,size,()=>{activateMenuItem(m.sel);if(menu&&menu!==m)menu.sel=i;});
    });
  }
  // Compare against the equipped piece when a short list leaves room.
  if(m.fittingKey&&spare>=164*u){
    const k=m.fittingKey,cur=player.outfit[k],cat=CLOTH_CATS.find(c=>c.k===k);
    const style=cat.styles.find(s=>s.t===(cur?cur.t:null)),tone=cur&&cat.colors.find(c=>c[1]===cur.c);
    const py=base-96*u,ps=84*u,tx=lx+ps+16*u;
    box(lx,py,lw,ps,'#182336');box(lx,py,ps,ps,'#445977');
    ctx.save();ctx.beginPath();ctx.rect(lx,py,ps,ps);ctx.clip();
    const center={top:39,pants:63,shoes:77,hair:12,glasses:17,hat:10}[k];
    const scale=ps/(k==='top'||k==='shoes'?43:34);
    drawBigPlayer(lx+ps/2,py+ps/2+(42-center)*scale,scale,{outfit:m.salon?Object.assign({},player.outfit,{hat:null}):player.outfit});
    ctx.restore();
    text('CURRENTLY WEARING',tx,py+18*u,12,muted,'left',lw-114*u,true);
    text(style?style.name:cat.name,tx,py+42*u,18,ivory,'left',lw-114*u);
    if(tone){
      box(tx,py+60*u,13*u,13*u,'#8092aa');box(tx+u,py+61*u,11*u,11*u,cur.c);
      text(tone[0],tx+20*u,py+66*u,13,muted,'left',lw-136*u);
    }
  }
  const act=atBack?(m.back?'Back':'Done'):item.slot?'Browse':item.price?(item.price>player.money?'Need $'+(item.price-player.money):'Buy  $'+item.price):item.right==='WEARING'?'Wearing':item.right==='FREE'?'Remove':item.right==='OWNED'?'Wear':'Colors';
  const bh=foot-20*u,by=base+8*u,bw=lw*(touch?.28:.34),ar=rows<count?Math.min(bh,lw*.155):0;
  function button(tag,x,w,label,color,fn){
    box(x,by,w,bh,color);text(label,x+w/2,by+bh/2,stack?14:15,color==='#304159'?ivory:ink,'center',w-12*u,true);hit(tag,x,by,w,bh,fn);
  }
  button('back',lx,bw,(touch?'':'ESC  ')+(m.back?'BACK':'DONE'),atBack?amber:'#304159',()=>menuKey('Escape'));
  let bx=lx+bw+6*u;
  if(ar)for(let i=0;i<2;i++){
    button(i?'down':'up',bx,ar,i?'▼':'▲','#304159',()=>menuKey(i?'ArrowDown':'ArrowUp'));bx+=ar+6*u;
  }
  button('confirm',bx,lx+lw-bx,(touch||ar?'':'ENTER  ')+act.toUpperCase(),item.price>player.money?coral:atBack||item.right==='WEARING'?'#304159':amber,()=>menuKey('Enter'));
  ctx.restore();
}
function drawMenu(){if(menu.preview)return drawFittingRoom(menu);const m=menu,u=U,mw=Math.min(W-40*u,540*u),rowH=(TOUCHUI?38:28)*u,RP=TOUCHUI?5*u:0,n=m.items.length,vis=Math.min(n,Math.floor((H*.62)/rowH)),mh=120*u+vis*rowH+60*u,mx=(W-mw)/2,my=(H-mh)/2;
  ctx.save();ctx.textBaseline='top';ctx.lineJoin='round';ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(0,0,W,H);
  const col=m.garage?POI_DEF[m.garage.type].col:interior?POI_DEF[interior.poi.type].col:'#ffd23a';
  ctx.fillStyle='rgba(12,12,20,.94)';uiRRect(ctx,mx,my,mw,mh,12*u);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3*u;ctx.stroke();ctx.fillStyle=col;ctx.fillRect(mx,my+54*u,mw,3*u);
  ctx.textAlign='left';ctx.font='bold '+Math.round(26*u)+'px '+FONT;outline(m.title,mx+18*u,my+14*u,col,4*u);
  ctx.font='bold '+Math.round(13*u)+'px '+FONT;outline(m.sub||'',mx+18*u,my+64*u,'#ddd',2*u);
  const lw=mw,off=clamp(m.sel-vis+1,0,Math.max(0,n-vis)),y0=my+90*u;
  for(let j=0;j<vis;j++){const i=j+off,it=m.items[i],y=y0+j*rowH,sel=i===m.sel;if(sel){ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(mx+8*u,y,lw-16*u,rowH-3*u);ctx.fillStyle=col;ctx.fillRect(mx+8*u,y,4*u,rowH-3*u);}
    let tx=mx+20*u;if(it.swatch){ctx.fillStyle=it.swatch;ctx.fillRect(tx,y+5*u+RP,16*u,16*u);ctx.strokeStyle='#000';ctx.lineWidth=1.5*u;ctx.strokeRect(tx,y+5*u+RP,16*u,16*u);tx+=24*u;}
    if(it.band){ctx.fillStyle=it.band;ctx.fillRect(mx+8*u,y,lw-16*u,rowH-3*u);}
    ctx.font='bold '+Math.round((it.big?18:15)*u)+'px '+FONT;ctx.fillStyle=it.hl&&!sel?it.hl:it.dis?'#666':sel?'#fff':'#ccc';ctx.fillText(it.label,tx,y+(it.big?4:6)*u+RP);
    ctx.textAlign='right';const right=it.right||(it.price>0?'$'+it.price:it.price===0?'FREE':'');ctx.fillStyle=it.dis?'#664':(it.price>player.money?'#f77':'#8f8');ctx.fillText(right,mx+lw-20*u,y+6*u+RP);
    if(it.req&&level()<it.req){ctx.fillStyle='#c8f';ctx.font='bold '+Math.round(11*u)+'px '+FONT;ctx.fillText('LV'+it.req,mx+lw-90*u,y+8*u+RP);}ctx.textAlign='left';
    uiRects.push({x:mx,y,w:lw,h:rowH,fn:()=>{if(menu.sel===i)activateMenuItem(i);else{menu.sel=i;menu.fresh=0;}}});}
  if(n>vis){ctx.fillStyle='#888';ctx.font=Math.round(11*u)+'px '+FONT;ctx.fillText((off>0?'\u25b2 ':'')+(off+vis<n?'\u25bc more':''),mx+20*u,y0+vis*rowH);}
  const it=m.items[m.sel],note=it?(it.dis&&it.why?it.why:it.note):'';ctx.font=Math.round(13*u)+'px '+FONT;ctx.fillStyle=it&&it.dis?'#f99':'#bcd';ctx.fillText(note||m.note||'',mx+18*u,my+mh-46*u);
  ctx.fillStyle='rgba(255,255,255,.55)';ctx.font=Math.round(12*u)+'px '+FONT;ctx.fillText(TOUCHUI?'Tap to select, tap again or OK to '+(m.garage||interior?'buy':'choose')+'. Drag to scroll.':KL('up')+'/'+KL('down')+' or click: select    '+KL('interact')+'/ENTER: '+(m.garage||interior?'buy':'choose')+'    ESC: leave',mx+18*u,my+mh-24*u);
  ctx.restore();}
function drawFade(){const f=fade,a=f.t<.35?f.t/.35:f.t<.35+f.hold?1:clamp(1-(f.t-.35-f.hold)/.35,0,1);ctx.save();ctx.fillStyle='rgba(0,0,0,'+a+')';ctx.fillRect(0,0,W,H);
  if(f.text&&a>.6){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold italic '+Math.round(40*U)+'px '+FONT;ctx.lineJoin='round';outline(f.text,W/2,H/2,'#ff8ad8',6*U);}ctx.restore();}
