function roomPrompts(r){
  const vis=r.spots.filter(s=>!s.cond||s.cond());
  for(const s of vis){
    if(s.act===exitInterior)continue;
    const alt=s.key==='R',shared=vis.some(p=>p!==s&&p.x===s.x&&p.y===s.y);
    const x=s.x+(shared?(alt?7:-7):0),y=s.y,near=Math.hypot(s.x-player.x,s.y-player.y)<=s.r;
    const color=alt?'#ff7467':'#ffd363';
    g.save();g.translate(x,y);
    if(near||r.type!=='house'&&r.type!=='apt'){
      g.fillStyle='#101726cf';g.fillRect(-5.5,-5.5,11,11);
      g.strokeStyle=color;g.lineWidth=.8;g.strokeRect(-5,-5,10,10);
      const label=TOUCHUI?(alt?'!':'+'):KL(alt?'rob':'interact').split('/')[0].trim();
      g.fillStyle=color;g.font='bold 8px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(label,0,.8,8.5);
    }else{
      g.rotate(PI/4);g.fillStyle='#0d1629c4';g.fillRect(-2.6,-2.6,5.2,5.2);
      g.fillStyle=color;g.fillRect(-1.8,-1.8,3.6,3.6);
    }
    g.restore();
  }
}
function playerHalo(p,rad,color){
  g.save();g.translate(p.x,p.y);g.rotate(p.a);
  const arcs=()=>{
    g.beginPath();for(let i=0;i<4;i++){
      const a=i*PI/2;g.moveTo(Math.cos(a+.22)*rad,Math.sin(a+.22)*rad);g.arc(0,0,rad,a+.22,a+1.35);
    }g.stroke();
  };
  g.strokeStyle='#0a132995';g.lineWidth=2.3;arcs();g.lineWidth=1;g.strokeStyle=color;arcs();
  g.beginPath();g.moveTo(rad+5,0);g.lineTo(rad+1,-2.2);g.lineTo(rad+1,2.2);g.closePath();g.fillStyle=color;g.fill();g.lineWidth=.7;g.strokeStyle='#101726';g.stroke();g.restore();
}

function drawInterior(){
  const r=interior;g.setTransform(1,0,0,1,0,0);
  g.fillStyle='#0b111d';g.fillRect(0,0,LW,LH);
  const padTop=TOUCHUI&&H>W?0:Math.min(LH*.105,66*U/PIX);
  const sc=Math.min(LW/(r.w+30),(LH-padTop-4)/(r.h+52));
  const ox=(LW-r.w*sc)/2,oy=(LH+padTop-r.h*sc)/2+10*sc;
  r._sc=sc;r._ox=ox;r._oy=oy;g.setTransform(sc,0,0,sc,ox,oy);
  g.drawImage(roomArt(r),-16,-36,r.w+32,r.h+54);
  for(const q of r.props)video.fixture(q);
  video.endBase();g.setTransform(sc,0,0,sc,ox,oy);
  roomPrompts(r);
  for(const n of r.npcs){if(n.role==='dancer'&&!n.dead)clubShow.draw(n,r.type==='strip');else drawPed(n);}
  playerHalo(player,11,player.mpCol||'#ffda60');drawPed(player);
  g.strokeStyle='#fff6b0';g.lineWidth=1.2;g.beginPath();for(const t of r.tracers){g.moveTo(t.x1,t.y1);g.lineTo(t.x2,t.y2);}g.stroke();
  for(const f of r.fx){if(f.c==='#b01010'&&typeof V9!=='undefined'&&!V9.gore)continue;g.globalAlpha=clamp(f.t*2,0,1);g.fillStyle=f.c;g.fillRect(f.x-1.5,f.y-1.5,3,3);}g.globalAlpha=1;
  if(typeof drawRoomV9==='function')try{drawRoomV9(r);}catch(e){}
  if(r.type==='strip'){g.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const a=gtime*.8+i*2.1,x=200+Math.cos(a)*120,y=130+Math.sin(a*1.3)*80;const gr=g.createRadialGradient(x,y,0,x,y,60);
    gr.addColorStop(0,['rgba(255,60,200,.22)','rgba(60,200,255,.2)','rgba(255,220,60,.15)'][i]);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-60,y-60,120,120);}g.globalCompositeOperation='source-over';}
  g.setTransform(1,0,0,1,0,0);if(player.hurtT>0){g.fillStyle='rgba(255,0,0,'+player.hurtT*.6+')';g.fillRect(0,0,LW,LH);}
  video.present();}
