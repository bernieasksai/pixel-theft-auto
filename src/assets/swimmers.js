// Character art for water and sand. One grid unit is half a world pixel.
// A private atlas keeps stroke frames, dye colours and wakes out of the save.
const swimArt=(()=>{
  const ink='#10172c',ivory='#fff5da',sun='#ffce65',surf='#eaffff';
  const W=64,H=80,tiles=new WeakMap(),trails=new WeakMap(),towels=new WeakMap();
  function brushes(c){
    const box=(s,x,y,w=1,h=1)=>{c.fillStyle=s;c.fillRect(Math.round(x),Math.round(y),w,h);};
    const band=(s,x,y,r,h=1)=>box(s,x-r,y,r*2,h);
    const rows=(s,x,y,rs)=>{for(const r of rs)band(s,x,y++,r);};
    function stroke(s,x,y,u,v,w,h=w){
      const count=Math.max(1,Math.abs(u-x),Math.abs(v-y));
      for(let j=0;j<=count;j++){
        const k=j/count,d=Math.round(w+(h-w)*k),a=x+(u-x)*k-(d>>1),b=y+(v-y)*k-(d>>1);
        if(d>3){box(s,a+1,b,d-2,d);box(s,a,b+1,d,d-2);}else box(s,a,b,d,d);
      }
    }
    function limb(S,x,y,j,k,u,v,w,m,z){
      function path(col,d){stroke(col,x,y,j,k,w+d,m+d);stroke(col,j,k,u,v,m+d,z+d);}
      path(ink,2);path(S[1],0);path(S[2],-1);
      stroke(S[3],x-1,y-1,j-1,k-1,1);stroke(S[3],j-1,k-1,u-1,v,1);
      box(S[2],j-1,k-1,2,2);
    }
    return {box,band,rows,limb};
  }
  // Reach, catch, pull, exit, bent-elbow recovery. Each key is elbow x/y and palm x/y.
  const crawl=[[10,-19,7,-30],[12,-18,10,-29],[15,-15,13,-24],[17,-9,12,-13],
    [16,-3,11,4],[14,1,10,12],[14,2,12,13],[19,-1,19,9],
    [21,-8,23,0],[19,-14,22,-11],[16,-17,16,-22],[12,-19,9,-28]];
  function strokeFrame(c,p,o,f){
    const {box,band,limb}=brushes(c),S=pedDye(p.skin),C=pedDye(o.top.c),B=pedDye(o.pants.c);
    const rest=f>=24,t=(rest?(f-24)/16:f/24)*TAU,roll=rest?0:Math.round(2*Math.sin(t));
    const bob=rest?Math.round(1.3*Math.sin(t)):0;
    c.translate(0,bob);
    // Foreshortened legs and tinted, submerged parts of the stroke.
    for(const s of [-1,1]){
      const kick=Math.sin(3*t)*s,heel=rest?15+Math.round(2*kick):27+Math.round(kick*3);
      c.globalAlpha=rest ? .22 : .49+.18*kick;
      const k=s*(rest?8:5)+Math.round(kick),toe=s*(rest?6:4)+Math.round(2*Math.cos(3*t));
      limb(S,s*4,rest?5:9,k,rest?11:19,toe,heel,7,5,3);
      box(S[2],toe-1,heel,3,3);box(S[3],toe-1,heel+2,2);
      if(!rest&&kick>.2){
        c.globalAlpha=.8;box(surf,toe-3,heel+1,4);box('#8ee0ef',toe+1,heel+3,3);box(surf,toe,heel+5,2,2);
      }
    }
    c.globalAlpha=1;
    // Swim shorts pick up the equipped top and trouser colours, including the waistband.
    const waist=rest?3:6;
    c.globalAlpha=rest ? .4 : .9;
    band(ink,0,waist-1,10,7);
    for(const s of [-1,1]){
      const x=s*5;
      band(ink,x,waist+1,5,7);band(C[1],x,waist,4,7);band(C[2],x,waist+1,3,5);
      box(B[2],x+(s===1?1:-3),waist,2,7);band(ivory,x,waist+5,4);box(C[4],x-2,waist+1,2,2);
    }
    band(B[1],0,waist-1,9,2);band(ivory,0,waist,8);band(B[3],0,waist,2);
    c.globalAlpha=1;
    for(const s of [-1,1]){
      const x=s*10,y=rest?-2:-8+s*roll;
      let ex,ey,hx,hy,lift;
      if(rest){
        ex=16+Math.round(Math.cos(t)*2);ey=4+Math.round(2*Math.sin(t));
        hx=21+Math.round(3*Math.sin(t));hy=Math.round(6*Math.cos(t));lift=.82;
      }else{
        const m=(f+(s===1?12:0))%24,a=crawl[m>>1],b=crawl[((m>>1)+1)%crawl.length];
        const key=j=>(m&1)?Math.round((a[j]+b[j])*.5):a[j];
        ex=key(0);ey=key(1);hx=key(2);hy=key(3);
        lift=m>2&&m<12 ? .52 : m===2||m===12 ? .75 : 1;
      }
      ex*=s;hx*=s;c.globalAlpha=lift;
      limb(S,x,y,ex,ey,hx,hy,6,4,3);
      band(ink,hx,hy-2,2,5);box(S[2],hx-1,hy-1,3,3);box(S[3],hx-1,hy-1,2);
      if(s<0){band(B[1],hx,hy+(hy<ey?2:-2),2);box(C[3],hx-1,hy+(hy<ey?2:-2),2);}
      c.globalAlpha=1;
      if(rest||lift<1){
        box('#68d7ee',hx-3,hy+2,6);box(surf,hx-2,hy+2,3);
        if(!rest){box(surf,hx+3*s,hy-4,2,2);box('#a1fbff',ex+s*4,ey-2,3);box(surf,ex+s*5,ey-4,1,2);}
      }
    }
    const sy=rest?-4:-11;
    for(let y=sy;y<waist;y++){
      const q=(y-sy)/(waist-sy),x=Math.round(roll*(1-q));
      const w=Math.round(q<.22?8+19*q:12-(q-.22)*5.5);
      band(ink,x,y,w+1);band(S[1],x,y,w);band(S[2],x-1,y,w-1);
      box(S[3],x-w+1,y,2);box(S[1],x+1,y);box(S[3],x+w-4,y,2);
    }
    if(!rest){box(S[3],roll-8,-8,5,2);box(S[3],roll+4,-8,4);box(S[1],-6,-4,5);box(S[1],2,-4,4);}
    if(p.mpCol)for(const s of [-1,1])band(p.mpCol,s*10,sy+3,2,2);
    // Reuse the avatar's actual head layer so caps, glasses and salon choices survive a dip.
    c.save();c.translate(roll,rest?-7:-17);c.rotate(PI);
    c.drawImage(pedTile(p,o,false),32,0,32,24,-16,-16,32,24);c.restore();
    if(rest){box('#68d7ef',-12,3,23,2);box(surf,-10,3,7);box(surf,4,3,6);box(surf,-4,6,5);}
    else{box(surf,-9+roll,-19,3);box('#78e6fb',6+roll,-18,4);box(surf,6+roll,-17,3);}
  }
  // Adults reclining on towels or floating on their backs just beyond the breakers.
  function sunFrame(c,b,f){
    const {box,band,rows,limb}=brushes(c),S=pedDye(b.skin),C=pedDye(b.suit),A=pedDye(b.hair);
    const wet=f>=0,t=wet?TAU*f/16:0,woman=b.fl,tilt=wet?Math.round(Math.sin(t)):0;
    const long=woman&&b.hair!=='#111';
    if(long)for(let y=-26;y<-6;y++){
      const x=Math.round(Math.sin(y*.56+t)*1.5),w=8+Math.round(2*Math.cos((y+16)*.2));
      band(ink,x,y,w+1);band(A[1],x,y,w);box(A[2],x-w,y,3);box(A[3],x-w+1,y);box(A[2],x+w-3,y,2);
    }
    for(const s of [-1,1]){
      const lift=wet?Math.round(3*s*Math.sin(t*2)):s>0?2:0;
      const knee=s*(wet?6:4),ankle=s*(wet?6:3)+tilt;
      c.globalAlpha=wet ? .57+lift*.065 : 1;
      limb(S,s*4,5,knee,16-lift,ankle,27-lift,7,5,3);
      band(ink,ankle,27-lift,2,4);box(S[2],ankle-1,27-lift,3,3);box(S[3],ankle-1,29-lift,2);
      c.globalAlpha=wet ? .77 : 1;
      const up=!wet&&(s===1||b.fl&&b.hair==='#111');
      const ex=up?15:wet?16+Math.round(2*Math.sin(t)):12,ey=up?-18:wet?-4:0;
      const hx=up?7:wet?22+Math.round(Math.sin(t)*3):10,hy=up?-25:wet?Math.round(5*Math.cos(t)):10;
      limb(S,s*8,-11,s*ex,ey,s*hx,hy,5,4,3);
      if(wet){band(surf,s*hx,hy+2,3);box(surf,s*(hx+3),hy-1,2);}
      else if(!up)band(sun,s*hx,hy-2,2);
    }
    c.globalAlpha=1;
    for(let j=0;j<21;j++){
      const w=woman?[4,6,8,9,9,9,8,8,8,7,6,5,5,5,6,6,7,8,8,8,7][j]:Math.round(j<4?6+j*2:12-(j-4)*.22);
      band(ink,0,j-15,w+1);band(S[1],0,j-15,w);band(S[2],-1,j-15,w-1);
      box(S[3],1-w,j-15,2);box(S[3],w-3,j-15);
    }
    box(S[1],0,0,1,2);
    if(woman){
      for(const s of [-1,1]){
        box(C[1],s*5-1,-14,2,6);box(C[3],s*5-1,-14,1,5);
        const x=s*5;
        rows(ink,x,-12,[2,3,4,5,5,5,5,4,3]);rows(C[1],x,-11,[2,3,4,4,4,4,3]);
        rows(C[2],x,-11,[2,3,4,4,4,3]);box(C[3],x-2,-10,3,3);box(C[4],x-2,-10,2);
        box(C[1],x-2,-6,5);box(ink,s*7-1,3,3,2);box(sun,s*7-1,3,2);
      }
      band(sun,0,-6,1,2);rows(C[0],0,3,[7,7,6,5,4,3,2]);
      rows(C[2],0,4,[6,5,4,3,2]);band(C[4],0,4,5);band(sun,0,5,1);
    }else{
      band(S[1],0,-6,9);band(S[2],0,-6,1);band(S[3],0,-1,1,2);
      band(ink,0,3,10,8);band(C[2],0,4,9,6);band(ivory,0,4,9);
      for(const s of [-1,1]){
        const x=s*5;band(ink,x,9,5,5);band(C[1],x,9,4,4);band(C[2],x,8,4,3);
        box(C[4],x+s*2-1,5,2,6);band(ivory,x,11,4);
      }
      box(ink,-1,5,2,2);box(ivory,0,5,1,3);
    }
    const x=tilt;
    rows(ink,x,-29,[3,5,6,7,7,7,7,7,7,7,7,6,5,4,3]);
    rows(A[1],x,-28,[3,5,6,6,6,6,6,6,6,6,5,4,3]);
    rows(S[2],x,-25,[2,3,5,5,5,5,5,4,4,3,2]);
    rows(A[2],x,-28,[3,5,6,5]);box(A[3],x-4,-26,5);box(A[4],x-5,-25,2,2);
    for(const s of [-1,1]){
      const z=x+s*3;band(ink,z,-22,3,4);band('#284062',z,-21,2,2);box('#8eedf4',z-2,-21,2);
      if(woman)box(sun,x+s*6,-18,1,2);
    }
    band(ink,x,-21,6);box(S[3],x-1,-19,2,2);box(woman?'#b02350':S[0],x-1,-17,3);
    if(wet){
      box(surf,-12+tilt,-11,4);box(surf,9+tilt,-10,3);box('#8bf7ff',-7,11,10);box(surf,3,11,4);
    }
  }
  function frame(p,o,f){
    const faceUp=!o,key=faceUp?'':[
      p.skin,p.mpCol,o.hair.t,o.hair.c,o.hat?.t,o.hat?.c,o.glasses?.t,o.glasses?.c,o.top.c,o.pants.c
    ].join('|');
    let a=tiles.get(owner(p));
    if(!a||a.key!==key){
      const img=document.createElement('canvas');img.width=8*W;img.height=(faceUp?2:5)*H;
      a={img,key,ctx:img.getContext('2d'),ready:new Uint8Array(faceUp?16:40)};tiles.set(owner(p),a);
    }
    const x=(f%8)*W,y=(f>>3)*H;
    if(!a.ready[f]){
      const c=a.ctx;c.save();c.translate(x+W/2,y+H/2);
      if(faceUp)sunFrame(c,p,f);else strokeFrame(c,p,o,f);
      submerge(c,faceUp,f);
      c.restore();a.ready[f]=1;
    }
    return a.img;
  }
  function blit(g,p,o,f,scale){
    g.imageSmoothingEnabled=false;
    const img=frame(p,o,f),x=(f%8)*W,y=(f>>3)*H;
    if(g.breaker)g.drawImage(video.cell(img,x,y,W,H),-W*scale/2,-H*scale/2,W*scale,H*scale);
    else g.drawImage(img,x,y,W,H,-W*scale/2,-H*scale/2,W*scale,H*scale);
  }
  // Derive the stroke and wake from actual travel, including drift, touch and co-op.
  // Keeping old crests in world space makes a turn leave a curved trail.
  // Local co-op temporarily swaps player fields for each update and spectator view.
  // Use the owning object for visual state in both directions of that swap.
  const owner=p=>!MP.act?p:p===player?MP.act:p===MP.act?player:p;
  function track(p,dt){
    if(!p.swim||p.inCar){trails.delete(owner(p));return;}
    let v=trails.get(owner(p));
    if(!v||Math.hypot(p.x-v.x,p.y-v.y)>32){
      v={x:p.x,y:p.y,dir:p.a,cycle:0,entry:gtime,moving:0,marks:[],span:0};
      trails.set(owner(p),v);
    }
    const dx=p.x-v.x,dy=p.y-v.y,d=Math.hypot(dx,dy);
    v.x=p.x;v.y=p.y;v.moving=Math.max(0,v.moving-dt);
    if(d>dt*3){
      v.dir=Math.atan2(dy,dx);v.cycle=(v.cycle+d/46)%1;v.span+=d;v.moving=.1;
      if(v.span>=3){
        v.span%=3;v.marks.push({x:v.x,y:v.y,a:v.dir,t:gtime});
        if(v.marks.length>19)v.marks.shift();
      }
    }
    while(v.marks.length&&gtime-v.marks[0].t>.9)v.marks.shift();
  }
  function wake(g,v){
    for(const k of v.marks){
      const age=(gtime-k.t)/.9;
      if(age<.07||age>=1)continue;
      const x=Math.cos(k.a),y=Math.sin(k.a),w=6+age*12;
      g.globalAlpha=(1-age)*.78;
      for(const s of [-1,1]){
        const a=k.x-y*s*w,b=k.y+x*s*w,t=tileW(a,b);
        if(t!==WATER&&t!==SEA)continue;
        g.fillStyle='#84e5f4';g.fillRect(a-1,b-1,2.5,2);
        g.fillStyle=surf;g.fillRect(a,b,1.5,1);
        if(age<.68)g.fillRect(k.x-y*s*(2+age*4),k.y+x*s*(2+age*4),1.5,1.5);
      }
    }
    g.globalAlpha=1;
  }
  function ripple(g,t,r,f){
    g.strokeStyle='#aff7ff';g.lineWidth=.8;
    for(let k=0;k<2;k++){
      const a=(t+k*.5)%1;g.globalAlpha=f*(1-a);
      for(let j=0;j<5;j++){
        const h=1.257*j+.3+Math.sin(t*3+j)*.13;
        g.beginPath();g.arc(0,0,r+9*a,h,h+.65+.21*Math.sin(j));g.stroke();
      }
    }
    g.globalAlpha=1;
  }
  function draw(p,g){
    const v=trails.get(owner(p)),move=v&&v.moving>0,a=move?v.dir:p.a;
    const f=move?Math.floor(v.cycle*24):24+Math.floor(gtime*11)%16;
    g.save();if(v)wake(g,v);g.translate(p.x,p.y);
    if(v&&gtime-v.entry<.48){
      const k=(gtime-v.entry)/.48;
      g.strokeStyle=surf;g.globalAlpha=.85*(1-k);g.lineWidth=2-k;
      g.beginPath();g.arc(0,0,6+k*17,0,TAU);g.stroke();g.globalAlpha=1;
    }
    if(!move)ripple(g,gtime*.47,9,.78);
    g.rotate(a+PI/2);
    g.fillStyle='#06354c6b';g.beginPath();g.ellipse(1,2,6,move?14:8,0,0,TAU);g.fill();
    blit(g,p,p.outfit||DEFAULT_OUTFIT(),f,.59);
    if(move){
      // Two quick bursts of spray per arm cycle, plus the flutter kick.
      const u=(v.cycle*2)%1,side=v.cycle<.5?-1:1;
      if(u<.42)for(let i=0;i<6;i++){
        const k=u/.42,y=-16+i*1.4+k*4-Math.sin(k*PI)*3;
        g.globalAlpha=1-k;g.fillStyle=i%2?surf:'#77e8ff';g.fillRect(side*(4+(i%3)*1.4+5*k),y,1.3,1.6);
      }
      for(let j=0;j<8;j++){
        const t=(v.cycle*3+j/8)%1;
        g.globalAlpha=.81*(1-t);g.fillStyle=j%2?surf:'#89ecff';g.fillRect(Math.sin(j*14)*4,14+t*8,2,1.5);
      }
    }
    g.restore();
  }
  function mark(p,col){
    const v=trails.get(owner(p)),moving=v&&v.moving>0;
    playerHalo({x:p.x,y:p.y,a:moving?v.dir:p.a},moving?19:15,col);
  }
  // Background swimmers are visual scenery like the people on towels. The small
  // oval routes stay in the Atlantic, clear of the rental jet skis and port.
  const floats=[
    {skin:'#e6a575',hair:'#eec26c',suit:'#fa206b',fl:true},
    {skin:'#9c593e',hair:'#34243f',suit:'#25edcb',fl:true},
    {skin:'#edbc91',hair:'#ad3c1c',suit:'#8d41fd',fl:true},
    {skin:'#a76942',hair:'#251536',suit:'#ff8327',fl:false},
    {skin:'#713d2a',hair:'#211a29',suit:'#ffd454',fl:true},
    {skin:'#f6c399',hair:'#765035',suit:'#2876ff',fl:false}
  ];
  function bathers(){
    const x0=M5.ocean*T;
    if(vx1<x0||vx0>x0+180)return;
    const day=1-clamp((DN.dark-.32)*2.6,0,1);
    if(!day)return;
    for(let i=0;i<29;i++){
      const cy=(24+i*3.68)*T;if(cy<vy0-88||cy>vy1+88)continue;
      const ph=gtime*(.25+.1*hash2(i,14))+i*2.47;
      let x=x0+(i%2?110:50)+Math.sin(ph)*21,y=cy+Math.cos(ph)*39;
      if(!inView(x,y,32))continue;
      // Float away from an approaching swimmer. Dip under only on a direct crossing.
      let visible=day;
      for(const p of players){
        if(!p.active||p.inCar)continue;
        const dx=x-p.x,dy=y-p.y,dist=Math.hypot(dx,dy);
        if(dist>=44)continue;
        const push=1.18*(1-dist/44);
        x+=dx*push;y+=dy*push;visible*=clamp((dist-7)/7,0,1);
      }
      if(!visible||!openWater5(x,y,15))continue;
      for(const c of cars)if(c.boat)visible*=clamp((Math.hypot(c.x-x,c.y-y)-21)/18,0,1);
      if(!visible)continue;
      const b=floats[i%floats.length],f=Math.floor(gtime*10+i*5)%16;
      g.save();g.translate(x,y);ripple(g,gtime*.38+i*.27,10,.62*visible);
      g.globalAlpha=visible;g.rotate(.32*Math.sin(ph)+.68*Math.sin(i*33.7));
      g.fillStyle='#06385d61';g.beginPath();g.ellipse(1,1,5.5,15,0,0,TAU);g.fill();
      blit(g,b,null,f,.53);g.restore();
    }
  }
  function towel(d){
    let img=towels.get(d);
    if(!img){
      img=document.createElement('canvas');img.width=44;img.height=76;
      const c=img.getContext('2d'),{box,band}=brushes(c),P=pedDye(d.c);
      c.translate(22,38);band('#5539365c',2,-31,18,68);
      band(P[0],0,-34,18,68);band(P[2],0,-33,17,66);
      box(P[3],-17,-33,2,66);box(P[1],15,-33,2,66);
      for(const s of [-1,1]){
        band(ivory,0,s*28-2,17,3);band(P[4],0,s*24-1,17);
        band(P[1],0,s*31-1,17);for(let x=-16;x<17;x+=3)box(P[3],x,s===1?34:-36,2,2);
      }
      if(d.bath)sunFrame(c,d.bath,-1);towels.set(d,img);
    }
    const {x,y}=spot(d);g.save();g.translate(x,y);g.rotate(d.a-PI/2);
    g.imageSmoothingEnabled=false;g.drawImage(img,-10.56,-18.24,21.12,36.48);g.restore();
  }
  // Water tint is applied to the finished silhouette, never to the ground or another atlas cell.
  function submerge(c,faceUp,f){
    const rest=!faceUp&&f>=24,t=TAU*f/(faceUp||rest?16:24);
    c.save();c.globalAlpha=1;c.globalCompositeOperation='source-atop';
    const {box}=brushes(c);
    for(let y=-32;y<=34;y++){
      const edge=rest?3:faceUp?10:12;
      const depth=clamp((y-edge+1)*.09,.05,rest ? .84 : .49+.10*Math.sin(t*2));
      if(y>=edge-4)box('rgba(5,117,168,'+depth+')',-14,y,28);
      if(y>edge&&Math.sin(y*.76+t*2)>.85)box('#62eafa55',-15,y,30);
    }
    if(rest||faceUp)for(const s of [-1,1])box('#148cb85c',s<0?-29:15,-18,14,35);
    c.globalCompositeOperation='source-over';
    const crest=rest?3:faceUp?12:14;
    for(const s of [-1,1]){
      const d=2*Math.sin(t+s),x=s*(rest?9:7);
      box('#7befffab',x-4,crest+d,7);box(surf,x-2,crest+d,4);
      box('#aae6ffbb',s*11-2,-7+d,4);box(surf,s*12,-8+d,2);
      if(!rest){
        const y=24+s*4*Math.sin(2*t);
        box('#53e5faac',s*5-4,y,8,2);box(surf,s*5-3,y,4);
        box('#94f7ff',s*10,y+3,2);box(surf,s*8,y-3);
      }
    }
    c.restore();
  }
  // Static beach placements may be close together. Lay the larger art out once without
  // moving gameplay objects, the token locations or the positions in the world generator.
  const props=new WeakMap(),decor=new WeakMap();
  function layout(){
    const used=[];
    for(const d of M5.deco)if(d.k!=='towel'&&d.k!=='umb')used.push([d.x,d.y,d.k==='guard'?24:d.k==='vball'?48:12]);
    for(const k of TK8.list||[])if(k.x>=195*T)used.push([k.x,k.y,10]);
    for(const k of trees)if(k.x>=195*T)used.push([k.x,k.y,18]);
    for(const d of M5.deco){
      if(d.k!=='umb'&&d.k!=='towel')continue;
      const r=d.k==='umb'?17:19;
      let x=d.x,y=d.y;
      for(let j=0;j<100;j++){
        const a=j*2.4,w=8*Math.sqrt(j),u=d.x+Math.cos(a)*w,v=d.y+Math.sin(a)*w;
        if(u<196*T+r||u>(M5.ocean-1)*T-r||tileW(u,v)!==SAND)continue;
        if(used.some(([px,py,pr])=>Math.hypot(px-u,py-v)<r+pr+3))continue;
        x=u;y=v;break;
      }
      props.set(d,{x,y});used.push([x,y,r]);
    }
  }
  function spot(d){if(!props.has(d))layout();return props.get(d)||d;}
  function parasol(d){
    const {x,y}=spot(d);if(!inView(x,y,35))return;
    let img=decor.get(d);
    if(!img){
      img=document.createElement('canvas');img.width=img.height=60;
      const c=img.getContext('2d'),{box,band}=brushes(c),P=pedDye(d.c==='#f0f0f0'?'#f47e48':d.c),Q=pedDye('#fbf2de');
      c.translate(30,30);
      for(let a=-27;a<=27;a++)for(let b=-27;b<=27;b++){
        const r=Math.hypot(a,b),k=(Math.atan2(a,b)+PI)*4/PI,s=k%1;
        const edge=23+Math.sin(s*PI)*3;if(r>edge+1)continue;
        const pal=Math.floor(k)%2?P:Q;
        const light=clamp(Math.floor(2.7-(a+b)*.028+(s-.6)*.6),1,3);
        box(r>edge?ink:r>edge-2?pal[1]:s<.055?pal[1]:pal[light],a,b);
      }
      band(ink,0,-3,3,6);band(ivory,0,-2,2,4);box('#fff',-2,-2,2);decor.set(d,img);
    }
    g.save();g.translate(x,y);g.fillStyle='#58401e44';
    g.beginPath();g.ellipse(5,6,13,12,0,0,TAU);g.fill();
    if(Math.hypot(x-player.x,y-player.y)<20)g.globalAlpha=.36;
    g.imageSmoothingEnabled=false;g.drawImage(img,-15,-15,30,30);g.restore();
  }
  function tower(d){
    if(!inView(d.x,d.y,40))return;
    let img=decor.get(d);
    if(!img){
      img=document.createElement('canvas');img.width=84;img.height=76;
      const c=img.getContext('2d'),{box,band}=brushes(c),P=pedDye(d.c);
      c.translate(42,38);
      box(ink,-30,-19,61,43);box('#ab7352',-29,-18,59,38);
      for(let i=-17;i<19;i+=4)box('#ecbc82',-29,i,58,3);
      box(ink,-40,-6,16,18);for(let i=-39;i<-27;i+=3)box(ivory,i,-5,2,16);
      box(ink,-24,-21,45,40);box(P[0],-22,-19,41,37);box(P[2],-22,-19,41,31);
      box('#183554',-19,5,36,8);
      for(let i=-18;i<16;i+=9){box('#4f93a1',i,6,7,6);box('#b6f2e9',i,6,3,2);}
      box(ivory,-22,12,41,2);box(ink,-26,-24,49,28);box(P[2],-25,-23,47,25);
      for(let i=-24;i<21;i+=6){box(P[3],i,-22,2,23);box(P[1],i+4,-22,1,23);}
      box(ivory,-25,-22,47,3);box(ivory,-25,-2,47,3);
      box('#fff4d5',-8,-17,14,14);box('#e53445',-3,-15,4,10);box('#e53445',-6,-12,10,4);
      box(ink,24,-31,3,43);box(ivory,24,-31,1,42);
      for(let i=0;i<10;i++)box(i<3?'#ff7776':'#fa3539',26,-30+i,13-i);
      for(let i=0;i<8;i++){
        const a=PI*i/4;box(i%2?ivory:'#f04632',23+Math.cos(a)*4,13+Math.sin(a)*4,4,4);
      }
      decor.set(d,img);
    }
    g.save();g.translate(d.x,d.y);g.imageSmoothingEnabled=false;
    if(Math.hypot(d.x-player.x,d.y-player.y)<21)g.globalAlpha=.38;
    g.drawImage(img,-21,-19,42,38);g.restore();
  }
  // Continuous breaker on the ocean side. Adjacent spans sample identical endpoints.
  function breaker(y0,y1,t){
    const shore=M5.ocean*T;
    if(vx1<shore-32||vx0>shore+115)return;
    const lo=Math.max(M5.isl.y0,y0)*T,hi=(Math.min(M5.isl.y1,y1)+1)*T;
    if(hi<=lo)return;
    if(g.breaker){g.breaker(shore,lo,hi);return;}
    const reach=y=>9+7*Math.sin(t*1.38+y*.045+2*Math.sin(y*.011))+1.3*Math.sin(y*.32+t*2)+1.1*Math.cos(y*.19-t);
    g.save();
    for(let j=0;j<3;j++){
      const phase=(t*.23+j/3)%1,offset=(1-phase)*84;
      g.fillStyle=j%2?'#a5f4fa':'#88eef9';
      for(let y=lo;y<hi;y+=3){
        const x=shore+offset+5*Math.cos(y*.033+j*11)+Math.sin(y*.12+t)*2;
        const w=.48+.52*Math.cos(y*.077+j*2)+.19*Math.sin(y*.34);
        if(w<.12)continue;
        g.globalAlpha=.14*w*Math.sin(phase*PI);g.fillRect(x,y,8*w+1,3);
        g.globalAlpha=.36*w*Math.sin(phase*PI);g.fillRect(x,y,2.5,3);
      }
    }
    g.globalAlpha=1;
    for(let y=lo;y<hi;y+=2){
      const r=reach(y),x=shore-r,b=hash2(49,y>>1);
      const w=5+2*Math.sin(t*1.6+y*.16)+b*2;
      g.fillStyle='#b3eeec85';g.fillRect(x,y,r+4,2);
      g.fillStyle='#d1fefcc0';g.fillRect(x,y,w,2);
      g.fillStyle='#ffffffed';g.fillRect(x,y,b*1.8+.75,2.1);
      g.fillStyle='#eeffffa8';g.fillRect(x+w+b*4,y,1+b,1.3);
      if(b>.58)g.fillRect(x+w+9*b+4*Math.sin(y*.07+t),y,2,1.5);
    }
    g.restore();
  }
  return {track,draw,mark,bathers,towel,parasol,tower,breaker};
})();
