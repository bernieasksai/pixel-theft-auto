// ---------- parking-lot security cameras ----------
const CAM={fov:PI/2,range:290,sweep:70*PI/180,period:7,catchChance:.8,repair:150,share:.8};
const cams=[];
function genCams(){const rnd=mulberry32(4242),seen={},blocks=[];
  for(const s of lotSlots){const bx=Math.floor(s.x/T/P),by=Math.floor(s.y/T/P),k=bx+','+by;if(seen[k])continue;seen[k]=1;blocks.push([bx,by,rnd()]);}
  blocks.sort((a,b)=>a[2]-b[2]);
  for(const [bx,by] of blocks.slice(0,Math.round(blocks.length*CAM.share))){const ox=(bx*P+3)*T,oy=(by*P+3)*T,L=8*T,cr=Math.floor(rnd()*4),cx=cr&1,cy=cr>>1;
    const x=ox+(cx?L-5:5),y=oy+(cy?L-5:5),base=Math.atan2(oy+L/2-y,ox+L/2-x);
    cams.push({x,y,base,a:base,ph:rnd()*TAU,spd:TAU/(CAM.period*(.85+rnd()*.3)),lot:{x0:ox,y0:oy,x1:ox+L,y1:oy+L},dead:0,sees:false,seeT:0,beepT:0,poly:null,override:null});}}
genCams();
function camSees(c,x,y){if(c.dead>0)return false;const dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy);if(d>CAM.range)return false;
  if(d>6&&Math.abs(angDiff(Math.atan2(dy,dx),c.a))>CAM.fov/2)return false;return los(c.x,c.y,x,y);}
function inLot(c,x,y){const l=c.lot;return x>=l.x0&&x<=l.x1&&y>=l.y0&&y<=l.y1;}
function updateCams(dt){const tg=player.inCar||player;
  for(const c of cams){if(c.dead>0){c.dead-=dt;c.sees=false;continue;}
    c.ph+=c.spd*dt;c.a=c.override!==null?c.override:c.base+Math.sin(c.ph)*CAM.sweep;
    const near=Math.abs(c.x-focus.x)<700&&Math.abs(c.y-focus.y)<500;if(!near){c.sees=false;continue;}
    const s=player.active&&!interior&&camSees(c,tg.x,tg.y);if(s&&!c.sees&&c.beepT<=0&&!player.inCar){sfx('cam',c.x,c.y);c.beepT=2.5;}c.sees=s;c.beepT-=dt;
    for(const b of bullets){if(b.owner!=='player')continue;if(segCircle(b.x-b.vx/50,b.y-b.vy/50,b.x,b.y,c.x,c.y,7)){c.dead=CAM.repair;b.life=0;sfx('crash',c.x,c.y);
      for(let i=0;i<10;i++)addP(c.x,c.y,rr(-80,80),rr(-80,80),.4,2,pick(['#ffe060','#fff','#f80']),true);addHeat(5);msg('CAMERA DISABLED','#9cf',1.5);break;}}}}
// called from tryEnter before the player takes the car
function cameraCheck(car){if(car.driver||car.everPlayer)return;const tx=Math.floor(car.x/T),ty=Math.floor(car.y/T);if(tileAt(tx,ty)!==LOT)return;
  let spot=null;for(const c of cams)if(inLot(c,car.x,car.y)&&(camSees(c,player.x,player.y)||camSees(c,car.x,car.y))){spot=c;break;}if(!spot)return;
  if(R()<CAM.catchChance){const want=Math.min(6,Math.max(2,stars+1));heat=Math.max(heat+60,STAR[want]+25);lastSeen=0;policeT=Math.min(policeT,1.5);
    msg('CAUGHT ON CAMERA!','#ff4040',2.5);sfx('alarm');spot.flash=1.2;}
  else msg('THE CAMERA FEED GLITCHED... LUCKY','#ccc',1.6);}
function camCone(c){const n=18,pts=[[c.x,c.y]];for(let i=0;i<=n;i++){const a=c.a-CAM.fov/2+CAM.fov*i/n,cs=Math.cos(a),sn=Math.sin(a);let d=8;
    for(;d<CAM.range;d+=8){if(tileAt(Math.floor((c.x+cs*d)/T),Math.floor((c.y+sn*d)/T))===BLD)break;}pts.push([c.x+cs*Math.min(d,CAM.range),c.y+sn*Math.min(d,CAM.range)]);}return pts;}
function drawCamCones(){for(const c of cams){if(c.dead>0)continue;if(c.x+CAM.range<vx0||c.x-CAM.range>vx1||c.y+CAM.range<vy0||c.y-CAM.range>vy1)continue;
    const pts=camCone(c),red=c.sees||c.flash>0,fl=red&&Math.floor(gtime*8)%2;const gr=g.createRadialGradient(c.x,c.y,4,c.x,c.y,CAM.range);
    gr.addColorStop(0,red?'rgba(255,40,40,'+(fl?.42:.32)+')':'rgba(255,245,170,.32)');gr.addColorStop(1,red?'rgba(255,40,40,.08)':'rgba(255,245,170,.07)');
    g.fillStyle=gr;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts)g.lineTo(p[0],p[1]);g.closePath();g.fill();
    g.strokeStyle=red?'rgba(255,60,60,.7)':'rgba(255,245,170,.45)';g.lineWidth=1;g.beginPath();g.moveTo(c.x,c.y);g.lineTo(pts[1][0],pts[1][1]);g.moveTo(c.x,c.y);g.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);g.stroke();
    }}
function drawCamHeads(){for(const c of cams){if(!inView(c.x,c.y,30))continue;setWorld(0);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(c.x+2,c.y+2,3,0,TAU);g.fill();
    g.fillStyle='#555';g.beginPath();g.arc(c.x,c.y,2.5,0,TAU);g.fill();
    setWorld(.12);g.save();g.translate(c.x,c.y);g.scale(1.5,1.5);g.fillStyle='#777';g.fillRect(-1.5,-1.5,3,3);g.rotate(c.a);
    if(c.dead>0){g.fillStyle='#333';g.fillRect(-3,-3,9,6);}
    else{g.fillStyle='#ddd';g.fillRect(-3,-3,10,6);g.fillStyle='#999';g.fillRect(-3,-3,10,1.5);g.fillStyle='#111';g.fillRect(6,-2,2,4);
      g.fillStyle=(c.sees||Math.floor(gtime*2+c.ph)%2)?'#ff2020':'#601010';g.fillRect(-1,-1,2,2);}
    g.restore();}setWorld(0);}
Object.assign(window.__game.dbg,{cams,CAM,cameraCheck,camSees,tryEnter,setHeat:v=>{heat=v;},
  parkCarIn:(c,x,y)=>{const car=makeCar('sedan',x,y,PI/2);cars.push(car);return car;}});
