const beaconGlows=new Map();
function motorGlow(col,x,y,r){
  let halo=beaconGlows.get(col);
  if(!halo){
    halo=document.createElement('canvas');halo.width=halo.height=56;
    const p=halo.getContext('2d'),glow=p.createRadialGradient(28,28,0,28,28,28);
    glow.addColorStop(0,col+'aa');glow.addColorStop(.35,col+'52');glow.addColorStop(1,col+'00');
    p.fillStyle=glow;p.fillRect(0,0,56,56);beaconGlows.set(col,halo);
  }
  g.drawImage(halo,x-r,y-r,r*2,r*2);
}
function motorBar(x,on,kind){
  const f=Math.floor(gtime*(kind==='tow'?6:8))%2;
  const amber=kind==='tow',med=kind==='ambulance';
  g.fillStyle='#0a172b';g.fillRect(x-2.5,-6,5,12);
  g.fillStyle='#a7bfd4';g.fillRect(x-1.5,-5,3,10);
  for(let i=0;i<2;i++){
    const y=i?1:-5.5,hot=on&&i!==f;
    const col=amber?'#ffae19':!i?'#ff264e':med?'#b7e5ff':'#278aff';
    g.fillStyle=hot?col:amber?'#aa5218':!i?'#9a1430':med?'#6695aa':'#1c449d';
    g.fillRect(x-1.75,y,3.5,4.5);g.fillStyle=hot?'#fffaff':col;g.fillRect(x-.75,y+.5,1.5,3);
    if(hot){
      motorGlow(col,x,y+2,14);
      g.fillStyle='#ffffff';g.fillRect(x-.75,y+1,1.5,2);g.fillRect(x-2.5,y+1.5,5,.5);
    }
  }
}
function motorDraw(c){
  const L=c.L,H=c.W,hl=L/2,hw=H/2,t=c.type,s=motorSprite(c),boat=c.boat;
  g.save();
  if(boat&&c.wreck)g.globalAlpha*=Math.max(.4,1-(c.sinkT||0)/6);
  const bob=boat&&!c.driver&&!c.wreck?Math.sin(gtime*2+c.bob)*.18:0;
  // The sun stays fixed as the chassis rotates.
  g.translate(c.x,c.y+bob);g.save();g.translate(1.8,boat?1.3:2.3);g.rotate(c.a);
  g.fillStyle=boat?'rgba(2,30,57,.5)':'rgba(6,11,25,.52)';
  if(boat){g.beginPath();g.moveTo(hl,0);g.quadraticCurveTo(hl*.48,-hw,-2,-hw);g.lineTo(-hl,-hw+1);g.lineTo(-hl,hw-1);g.lineTo(-2,hw);g.quadraticCurveTo(hl*.48,hw,hl,0);}
  else rrect(-hl-.5,-hw-.3,L+1,H+.6,3);
  g.fill();
  g.restore();g.rotate(c.a);
  if(!boat){g.fillStyle='rgba(4,8,17,.5)';rrect(-hl-.6,-hw-.7,L+1.2,H+1.4,3);g.fill();}
  g.imageSmoothingEnabled=S<1.7;
  g.drawImage(s,-hl-2.5,-hw-2.5,L+5,H+5);
  if(c.wreck){g.restore();return;}
  if(boat){
    if(t==='fishing'){
      g.strokeStyle='#c4dee1';g.lineWidth=.8;g.beginPath();
      for(const side of [-1,1]){g.moveTo(-hl+6,side*3);g.lineTo(-hl-6,(hw+4)*side);}
      g.stroke();
    }else if(t==='policeboat')motorBar(-9,c.siren,t);
    if(c.driver&&t!=='fishing'){
      const ski=t==='jetski',y=ski?0:-hw*.35;
      if(ski){g.fillStyle=c.driver==='player'?player.shirt||'#e2c22a':'#3050c0';g.fillRect(-3,-3.5,4,7);g.fillRect(1,-3,2,1);g.fillRect(1,2,2,1);}
      g.fillStyle='#301c25';g.fillRect(-3,y-2,4,4);g.fillStyle='#976247';g.fillRect(-2,y-1.5,2,1);
    }
    g.restore();return;
  }
  if(t==='police')motorBar(-1,(c.ai&&c.ai.mode==='chase')||(c.driver==='player'&&stars>0),t);
  else if(t==='ambulance')motorBar(hl-12,(c.ai&&c.ai.job&&c.ai.mode==='respond')||c===player.inCar,t);
  else if(t==='tow'){
    const ai=c.ai,work=ai&&ai.mode==='towhook',ext=c.tow?3.5:work?2+Math.sin(gtime*2.4)*1.5:0;
    motorBar(hl-13,!!(c.tow||work||(ai&&ai.pull)||(c===player.inCar&&W4.hookCand)),t);
    g.fillStyle='#101728';g.fillRect(-hl-ext-2,-1.5,ext+3,3);g.fillRect(-hl-ext-3,-hw+3,3,H-6);
    g.fillStyle='#738594';g.fillRect(-hl-ext-2,-hw+4,1,H-8);
  }
  if(c.braking){
    for(const y of [-hw+2.25,hw-5]){
      motorGlow('#ff264e',-hl,y+1.5,6);
      g.fillStyle='#ff2843';g.fillRect(-hl,y,2,3);g.fillStyle='#ffd3b0';g.fillRect(-hl+.5,y+.5,1,2);
    }
  }
  const dmg=1-c.hp/c.maxHp;
  if(dmg>.3){
    g.fillStyle='rgba(20,10,12,'+(dmg*.45)+')';rrect(-hl,-hw,L,H,3);g.fill();
    g.fillStyle='#382736';g.fillRect(hl-4,hw-5,3,1.5);g.fillRect(hl-6,hw-6,3,1);
    g.fillStyle='#aa9893';g.fillRect(hl-5,hw-5.5,2,.5);
    if(dmg>.58){
      g.fillStyle='#1d1d2a';g.fillRect(hl-3,-hw+2,2,3);g.fillRect(hl-5.5,-hw+3,3,1.5);g.fillRect(hl-7,-hw+5,3,1);
      g.fillStyle='#90766e';g.fillRect(hl-5,-hw+4,2,.5);g.fillRect(hl-8,-hw+5.5,2,.5);
    }
  }
  g.restore();
}
function drawCar(c){motorDraw(c);}
