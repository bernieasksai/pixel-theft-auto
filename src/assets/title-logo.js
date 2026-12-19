// Custom cut-corner display lettering. Draw from paths at the size of the
// title canvas, including the smaller counters and the inlaid speed stripes.
function titleLogo(a,{logoX,logoY,lw}){
  const type={
    P:[73,'M0 100V0H61L73 12V56L62 67H25V100ZM25 21V46H46L49 43V24L46 21Z'],
    I:[27,'M0 0H27V100H0Z'],
    X:[78,'M0 0H28L39 28L51 0H78L54 49L78 100H50L38 71L26 100H0L24 49Z'],
    E:[65,'M0 0H65V22H25V39H59V59H25V78H65V100H0Z'],
    L:[62,'M0 0H25V77H62V100H0Z'],
    T:[72,'M0 0H72V23H49V100H23V23H0Z'],
    H:[76,'M0 0H26V37H50V0H76V100H50V61H26V100H0Z'],
    F:[66,'M0 0H66V23H26V41H60V63H26V100H0Z'],
    A:[86,'M0 100L5 15L21 0H66L81 15L86 100H58L57 76H29L28 100ZM31 54H55L53 26L49 22H37L33 26Z'],
    U:[84,'M0 0H27V73L31 77H53L57 73V0H84V85L69 100H15L0 85Z'],
    O:[88,'M0 16L16 0H72L88 16V84L72 100H16L0 84ZM28 27V73L32 77H56L60 73V27L56 23H32Z']
  };
  a.save();a.translate(logoX+lw*.5,logoY+lw*.187);a.scale(lw/690,lw/690);
  a.transform(1,-.032,-.19,1,0,0);a.lineJoin='round';
  const ink='#060a20';
  function word(str,y,w,h,upper){
    const track=upper?7:6,path=new Path2D();
    let n=-track;
    for(const ch of str)n+=(type[ch]?.[0]||20)+track;
    let x=-w*.5;
    for(const ch of str){
      if(type[ch])path.addPath(new Path2D(type[ch][1]),new DOMMatrix([w/n,0,0,h/100,x,y]));
      x+=((type[ch]?.[0]||20)+track)*w/n;
    }
    const layer=(dy,line,col)=>{
      a.save();a.translate(0,dy);a.lineWidth=line;a.strokeStyle=col;a.stroke(path);
      a.fillStyle=col;a.fill(path,'evenodd');a.restore();
    };
    layer(12,17,ink);layer(5,17,ink);layer(0,15,ink);
    layer(9,6,upper?'#902145':'#123569');
    layer(6,5,upper?'#ff4e36':'#0b9fbf');
    layer(0,6,ink);
    const colors=upper?[[0,'#fffde9'],[.19,'#fff39c'],[.49,'#ffda49'],[.51,'#ffbd23'],[.82,'#ff9423'],[1,'#ffcd50']]:
      [[0,'#ffffff'],[.23,'#ecfcff'],[.47,'#aeebff'],[.495,'#95c7ef'],[.5,'#238cc1'],[.54,'#56d5f3'],[.8,'#bcffff'],[1,'#66e7ee']];
    const fill=a.createLinearGradient(0,y,0,y+h);colors.forEach(([k,c])=>fill.addColorStop(k,c));
    a.fillStyle=fill;a.fill(path,'evenodd');a.save();a.clip(path,'evenodd');
    for(const [xx,b] of [[-284,52],[-226,13],[-129,19],[-46,48],[12,7],[124,30],[170,10],[234,54]]){
      a.fillStyle=upper?'#fff8c638':'#ffffff47';
      a.beginPath();a.moveTo(xx,y);a.lineTo(xx+b,y);a.lineTo(xx+b-74,y+h);a.lineTo(xx-74,y+h);a.fill();
    }
    a.lineWidth=6;a.strokeStyle=upper?'#f0691e':'#299ac8';
    a.save();a.translate(-1,-2);a.stroke(path);a.restore();
    a.translate(1,2);a.lineWidth=4;a.strokeStyle=upper?'#fffce1':'#fff';a.stroke(path);
    a.restore();
  }
  for(const side of [-1,1]){
    a.save();a.scale(side,1);
    for(let i=0;i<3;i++){
      const y=11+i*29,x=218,b=102-i*16;
      a.fillStyle=ink;a.fillRect(x-5,y-6,b+11,32);
      a.fillStyle=['#ff455d','#ffb82b','#32dedb'][i];a.fillRect(x,y,b,18);
      a.fillStyle='#ffffffad';a.fillRect(x,y,b,2);
      a.fillStyle='#350f3b80';a.fillRect(x,y+15,b,3);
    }
    a.restore();
  }
  word('PIXEL THEFT',-111,622,86,true);word('AUTO',-11,422,119,false);
  a.restore();
}

// Only the small light accents need updating between frames.
function titleLights(art,layout,t){
  const {u,ripples,lights,beacons}=art,{cw,base,port}=layout;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<beacons.length;i++){
    const [x,y]=beacons[i];
    ctx.globalAlpha=.3+.7*Math.pow((1+Math.cos(t*3+i*2))*.5,4);
    ctx.fillStyle='#ff3735';ctx.fillRect(x-u,y-2*u,3*u,3*u);
  }
  for(const [x,y,col,len] of ripples){
    if(y>base-cw*.29&&x>layout.cx-cw*.5&&x<layout.cx+cw*.5)continue;
    if(!port&&x<W*.432)continue;
    ctx.globalAlpha=Math.max(0,Math.sin(x+t*1.8+Math.cos(y*.07+t)))*.48;
    ctx.fillStyle=col;ctx.fillRect(x,y,len,u);
  }
  const flare=dnGlowSpr('#ff2841');
  ctx.globalAlpha=.33+.11*Math.sin(t*1.65);
  for(const [x,y] of lights)ctx.drawImage(flare,x-cw*.091,y-cw*.037,cw*.182,cw*.074);
  ctx.restore();
}
