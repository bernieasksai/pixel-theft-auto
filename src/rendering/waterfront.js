// ---------------------------------------------------------------- drawing
function drawBoat5(c){motorDraw(c);}
function drawSea5(tx0,tx1,ty0,ty1){if(!FOAM5)return;const tt=gtime;
  g.fillStyle='#174f8c';if(vx1>WORLD)g.fillRect(WORLD,vy0-40,vx1-WORLD+40,vy1-vy0+80);if(vy1>WORLD)g.fillRect(vx0-40,WORLD,vx1-vx0+80,vy1-WORLD+40);
  g.fillStyle='rgba(210,240,255,.2)';
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const k=ty*N+tx;if(map[k]!==SEA)continue;const h=hash2(tx,ty),o=(tt*9+h*32)%32;
    g.fillRect(tx*T+o*.8,ty*T+((h*977)%1)*26+3,7,1);g.fillRect(tx*T+((o+15)%32)*.8,ty*T+((h*331)%1)*26+3,5,1);}
  // shore foam
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const k=ty*N+tx,f=FOAM5[k];if(!f||tx===M5.ocean&&ty>=M5.isl.y0&&ty<=M5.isl.y1)continue;const ph=tt*1.7+(tx+ty)*.8,e=2+2*Math.sin(ph),a=.32+.22*Math.sin(ph*1.3);
    g.fillStyle='rgba(255,255,255,'+a.toFixed(2)+')';const x=tx*T,y=ty*T;
    if(f&1)g.fillRect(x+T-e-3,y,3,T);if(f&2)g.fillRect(x,y+T-e-3,T,3);if(f&4)g.fillRect(x+e,y,3,T);if(f&8)g.fillRect(x,y+e,T,3);}
  // swash: foamy water washing up the beach (sea tiles whose land neighbour is sand)
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const k=ty*N+tx,f=FOAM5[k];if(!f)continue;
    for(let d=0;d<4;d++){if(!(f&(1<<d))||tx===M5.ocean&&d===2)continue;const nx=tx+DX[d],ny=ty+DY[d];if(map[ny*N+nx]!==SAND)continue;
      const x=tx*T,y=ty*T,ax=DX[d],ay=DY[d],P=[];for(let q=0;q<=8;q++){const u=q*T/8,gpos=(ax?y:x)+u,w=.5+.5*Math.sin(tt*.8+gpos*.045+Math.sin(gpos*.011)*2),rch=4+15*w;
        P.push([u,rch]);}const pt=(u,h)=>ax?[ax>0?x+T+h:x-h,y+u]:[x+u,ay>0?y+T+h:y-h];
      g.fillStyle='rgba(235,248,255,.42)';g.beginPath();let a=pt(0,-6);g.moveTo(a[0],a[1]);for(const [u,h] of P){a=pt(u,h);g.lineTo(a[0],a[1]);}a=pt(T,-6);g.lineTo(a[0],a[1]);g.closePath();g.fill();
      g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.6;g.beginPath();a=pt(0,P[0][1]);g.moveTo(a[0],a[1]);for(const [u,h] of P){a=pt(u,h);g.lineTo(a[0],a[1]);}g.stroke();}}
  swimArt.breaker(ty0,ty1,tt);
  // wakes
  g.lineWidth=1.4;for(const w of wakes5){if(!inView(w.x,w.y,40))continue;const k=w.t/1.8,al=(1-k)*.55*(.4+.6*w.s),sp=w.w*(1+k*2.4),ca=Math.cos(w.a),sa=Math.sin(w.a);
    g.strokeStyle='rgba(235,250,255,'+al.toFixed(2)+')';g.beginPath();g.moveTo(w.x-sa*sp-ca*k*6,w.y+ca*sp-sa*k*6);g.lineTo(w.x+sa*sp-ca*k*6,w.y-ca*sp-sa*k*6);g.stroke();
    if(k<.35){g.fillStyle='rgba(255,255,255,'+(al*.6).toFixed(2)+')';g.fillRect(w.x-1.5,w.y-1.5,3,3);}}
  swimArt.bathers();
  // boats, then any bridge deck above them
  const under=[];for(const c of cars){if(!c.boat||!inView(c.x,c.y,50))continue;drawBoat5(c);
    const r=c.L/2+2,a0=Math.floor((c.x-r)/T),a1=Math.floor((c.x+r)/T),b0=Math.floor((c.y-r)/T),b1=Math.floor((c.y+r)/T);
    for(let y=b0;y<=b1;y++)for(let x=a0;x<=a1;x++)if(x>=0&&y>=0&&x<N&&y<N&&BRIDGE5[y*N+x])under.push(x,y);}
  for(let i=0;i<under.length;i+=2){const x=under[i],y=under[i+1],cx=Math.floor(x/CH),cy=Math.floor(y/CH),ch=getChunk(cx,cy);g.drawImage(ch,(x-cx*CH)*T,(y-cy*CH)*T,T,T,x*T,y*T,T,T);}}
// A small reusable pixel sprite set. The shadow comes from the actual silhouette.
const streetCrowns=[];
function streetCrown(key,palm){
  if(streetCrowns[key])return streetCrowns[key];
  const rnd=mulberry32(key*1307+391),side=40,leaf=new Uint8Array(side*side);
  const palette=palm?['','#102e31','#155044','#187056','#309356','#66bb51','#afd758','#e4ea7c','#7c4725','#dc923a']:
    key%3===0?['','#102f34','#145141','#236b4b','#348a53','#57a74d','#90c959','#d0e777']:
    key%3===1?['','#182f30','#1d533d','#34703d','#539342','#7eac41','#a7c947','#e5e579']:
    ['','#0e3137','#105247','#186953','#268959','#45aa66','#7aca65','#bee97a'];
  const put=(x,y,c)=>{x=Math.round(x)+20;y=Math.round(y)+20;if(x>=0&&x<side&&y>=0&&y<side)leaf[y*side+x]=c;};
  if(!palm){
    // Ring of low boughs, three raised branches and a sunlit crown
    const bough=(x,y,r,shade)=>{
      for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
        const d=Math.sqrt(u*u+v*v);
        if(d>r-.7+rnd()*1.45)continue;
        const light=1.8-(u+v)*.23-d*.36+rnd()*.8;
        put(x+u,y+v,clamp(shade+Math.floor(light),2,6));
      }
      for(let i=0;i<8;i++){
        const u=x+(rnd()-.65)*r*1.25,v=y+(rnd()-.65)*r*1.25;
        const col=clamp(shade+(u+v<x+y?1:0)+(rnd()<.25?1:0),2,7);
        put(u,v,col);put(u+1,v,col);put(u+1,v-1,col);if(rnd()>.5)put(u+2,v-1,col);
      }
    };
    const phase=rnd()*.9;
    for(let i=0;i<8;i++){
      const a=i*TAU/8+phase,x=Math.cos(a)*9,y=Math.sin(a)*9;
      bough(x,y,5+(rnd()*2|0),x+y<0?4:3);
    }
    bough(4,4,6,4);bough(-5,3,5,4);bough(5,-5,6,4);bough(-2,-3,6,5);
  }else{
    // Each curved frond has a darker underside, broken fringe and pale midrib
    for(let i=0;i<8;i++){
      const a=i*TAU/8+key*.34+rnd()*.31,len=12+rnd()*6,ca=Math.cos(a),sa=Math.sin(a);
      const light=ca+sa<0?1:0,curve=rnd()*9-2;
      for(let j=1;j<=len;j+=.4){
        const v=j/len,bend=curve*v*(1-v),w=Math.sin(v*PI)*2.8+.4;
        const x=ca*j-sa*bend,y=sa*j+ca*bend;
        for(let k=-w;k<=w;k+=.45){
          if(Math.abs(k)>1.15&&(j-Math.abs(k)+5)%3.9<1.4)continue;
          put(x-sa*k,y+ca*k,Math.abs(k)<.45?5+light:k<0?4+light:2+light);
        }
      }
    }
    for(let i=0;i<3;i++){
      const x=Math.cos(i*2.1)*1.7,y=Math.sin(i*2.1)*1.7;
      put(x,y,9);put(x+1,y,8);put(x,y+1,8);put(x+1,y+1,8);
    }
  }
  const sprite=document.createElement('canvas');sprite.width=side;sprite.height=2*side;
  const q=sprite.getContext('2d');
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=y*side+x,c=leaf[i];
    if(!c&&!leaf[i-1]&&!leaf[i+1]&&!leaf[i+side]&&!leaf[i-side])continue;
    q.fillStyle=palette[c||1];q.fillRect(x,y,1,1);
    q.fillStyle='#0a1b2e60';q.fillRect(x,y+side,1,1);
  }
  return streetCrowns[key]=sprite;
}
function drawStreetTrees(){
  const list=[];
  for(const t of trees){
    if(!inView(t.x,t.y,45))continue;
    const {x,y,palm}=t,key=(palm?9:0)+(hash2(x,y)*9|0);
    const img=streetCrown(key,palm),r=palm?21:Math.round(t.r*1.5);

    const h=palm?.075:.055;
    const dx=(x-camX)*h,dy=(y-camY)*h;
    // Fade the projected crown when it would obscure the player.
    const me=player.inCar||player;
    const alpha=player.active?clamp(.18+.1*(Math.hypot(x+dx-me.x,y+dy-me.y)-r+2),.18,1):1;
    g.globalAlpha=alpha;
    g.drawImage(img,0,40,40,40,x+6-r,y+7-r,r*2,r*2);
    g.fillStyle='#10172888';g.fillRect(x-3,y-1,7,3);g.fillRect(x-2,y-2,5,1);g.fillRect(x-2,y+2,5,1);
    list.push({t,img,r,alpha});
    g.strokeStyle='#2d2b32';g.lineWidth=palm?3:4;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);g.stroke();
    g.strokeStyle=palm?'#c89856':'#8a6749';g.lineWidth=1.5;g.beginPath();g.moveTo(x-.6,y-.6);g.lineTo(x+dx-.6,y+dy-.6);g.stroke();
  }
  setWorld(.055);
  for(const {t,img,r,alpha} of list){
    g.globalAlpha=alpha;
    if(t.palm){
      setWorld(.075);g.save();g.translate(t.x,t.y);g.rotate(Math.sin(gtime*1.2+t.x*.013)*.05);
      g.drawImage(img,0,0,40,40,-r,-r,2*r,2*r);g.restore();setWorld(.055);
    }else g.drawImage(img,0,0,40,40,t.x-r,t.y-r,r*2,r*2);
  }
  g.globalAlpha=1;
}
hookWrap('drawCar','v5m.drawCar',(o=>function(c){if(c.boat)return;if(c.sink>0){if(c.sink>3.8)return;g.save();g.globalAlpha=clamp(1-c.sink/4,0.15,1);o(c);g.restore();
    g.save();g.translate(c.x,c.y);g.rotate(c.a);g.fillStyle='rgba(30,90,160,'+Math.min(.7,c.sink/3).toFixed(2)+')';g.fillRect(-c.L/2-1,-c.W/2-1,c.L+2,c.W+2);g.restore();return;}return o(c);}));
