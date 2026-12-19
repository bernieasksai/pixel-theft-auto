// Both stages face the door. The duo stand on the lit disc, the revue uses staggered rows.
// Two palette picks per performer preserve the seeded room's original random sequence.
const clubShow=(()=>{
  const W=56,H=64,frames=48,atlases=new WeakMap();
  const costumes=[
    ['#ff216f','#ff349b'],['#00cfea','#10eed5'],['#ffae12','#ffcf26'],
    ['#be58ff','#9c64ff'],['#50ee80','#9ffa48']
  ];
  const hairColors=[
    ['#ffca55','#f3dc99'],['#372544','#202744'],['#742c40','#62334d'],
    ['#ff5332','#de362a'],['#c0d1fe','#ea89ce']
  ];
  function cast(r){
    const q=r.props.find(p=>p.kind==='stage'),duo=r.type==='strip';
    for(let i=0;i<(duo?2:5);i++){
      const x=q.x+q.w/2+(duo?(i-.5)*32:(i<3?i-1:i-3.5)*30);
      const y=q.y+(duo?q.h/2-2:i<3?16:47);
      const n=npc(x,y,'dancer');
      n.slot=i;n.col=pick(costumes[i]);n.hair=pick(hairColors[i]);
      n.walk=(duo?[0,21]:[0,6,12,21,27])[i]/12;
      r.npcs.push(n);
    }
  }
  // Eight counts, sampled on the half-beat. Angles describe the upper arm and
  // forearm separately so a hand can rest at the hip, frame the head, or reach up.
  const poses=[[58,128],[54,118],[32,69],[-6,-46],[-43,-67],[-67,-89],[-43,-132],[-28,-109],
    [-18,-65],[24,-26],[46,66],[62,128],[49,119],[30,70],[52,88],[67,123]];
  const ink='#160f27',gold='#ffd462',white='#fff6d7',lip='#bc224d';
  function pose(ctx,n,f){
    const i=n.slot,S=pedDye(n.skin),C=pedDye(n.col),A=pedDye(n.hair);
    const t=f/6,swing=Math.sin(t*PI),dip=Math.round(1+Math.cos(t*TAU));
    const hip=Math.round(2.7*swing),chest=-Math.round(1.25*swing);
    const head=chest+Math.round(Math.sin(t*PI-.7)),drift=Math.round(2.2*Math.cos(t*PI-.4));
    const F=(c,x,y,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
    const band=(c,x,y,a,h=1)=>F(c,x-a,y,a*2,h);
    const rows=(c,x,y,widths)=>{for(const a of widths)band(c,x,y++,a);};
    // Integer strokes, including the taper at a wrist or ankle.
    function line(c,x,y,u,v,w,z=w){
      const steps=Math.max(1,Math.abs(u-x),Math.abs(v-y));
      for(let j=0;j<=steps;j++){
        const a=j/steps,b=Math.round(w+(z-w)*a),d=Math.floor(b/2);
        const px=x+(u-x)*a-d,py=y+(v-y)*a-d;
        if(b>=4){F(c,px+1,py,b-2,b);F(c,px,py+1,b,b-2);}
        else F(c,px,py,b,b);
      }
    }
    function limb(x,y,j,k,u,v,w,m,z){
      // Stroke both sides of the joint before filling it to avoid a seam at the bend.
      const path=(c,offset,d)=>{
        line(c,x+offset,y,j+offset,k,w+d,m+d);line(c,j+offset,k,u+offset,v,m+d,z+d);
      };
      path(ink,0,2);path(S[1],0,0);path(S[2],0,-1);
      line(S[3],x-1,y,j-1,k,1);line(S[3],j-1,k,u-1,v,1);
      F(S[2],j-1,k-1,2,2);
    }
    ctx.save();ctx.translate((f%8)*W+W/2,Math.floor(f/8)*H);
    // A planted foot takes the dancer's weight as the other heel lifts.
    for(const side of [-1,1]){
      const step=Math.max(0,side*Math.sin(t*PI-.5));
      const foot=side*(4+Math.round(4*step)),heel=55-Math.round(4*step);
      const knee=side*(3+Math.round(2*step+.7*dip))+Math.round(hip*.5);
      const ky=45+dip-Math.round(3*step);
      limb(hip+side*4,35+dip,knee,ky,foot,heel,6,4,3);
      F(S[2],knee-1,ky-1,2,3);F(S[3],knee-1,ky-1,2);
      band(ink,foot,heel-2,3,5);band(C[2],foot,heel-2,2);F(gold,foot+side,heel-2);
      band(S[2],foot,heel-1,2,2);
      band(ink,foot+side,heel+1,3,4);band(C[1],foot+side,heel+1,2,3);
      band(C[2],foot+side,heel+1,2,2);F(white,foot+side-2,heel+1,2);
    }
    ctx.translate(0,dip);
    // Hair behind the shoulders follows the previous beat.
    if(i===1||i===4){
      const side=i===1?1:-1,tail=head+side*9+drift;
      line(ink,head+side*3,5,tail,10,6,7);line(A[1],head+side*3,5,tail,10,4,5);
      line(ink,tail,11,tail+drift,21,7,3);line(A[1],tail,11,tail+drift,21,5,1);
      line(A[3],tail-1,9,tail+drift-1,18,2,1);band(C[2],head+side*5,4,2,3);
    }else{
      const len=i===2?13:i===3?21:24;
      for(let j=0;j<len;j++){
        const wave=Math.sin(j*.63+i+drift*.3);
        const x=head+Math.round(drift*j/len+wave),w=4+Math.round((i===3?4:3)*Math.sin(PI*j/len)+wave);
        for(const side of [-1,1]){
          const u=x+w*side;
          F(ink,u-4,j+6,9);F(A[1],u-3,j+6,7);
          F(A[2],u-3,j+6,4);F(A[3],u-2,j+6,1);F(A[2],u+2,j+6);
          if(j<2||j===8)F(A[4],u-2,j+6,2);
        }
      }
    }
    for(const side of [-1,1]){
      const p=(f/3+(side===1?7:0))%poses.length,j=Math.floor(p),a=poses[j],b=poses[(j+1)%poses.length];
      const angle=k=>(a[k]+(b[k]-a[k])*(p-j))*PI/180;
      const x=chest+side*7,y=18;
      const ex=x+side*Math.round(8*Math.cos(angle(0))),ey=y+Math.round(8*Math.sin(angle(0)));
      const hx=ex+side*Math.round(7*Math.cos(angle(1))),hy=ey+Math.round(7*Math.sin(angle(1)));
      limb(x,y,ex,ey,hx,hy,4,3,2);
      band(ink,hx,hy-2,2,5);F(S[2],hx-1,hy-1,3,3);
      F(S[3],hx-1,hy-1,2);F(S[1],hx+1,hy);
      const bx=Math.round(.72*hx+.28*ex),by=Math.round(.72*hy+.28*ey);
      band(C[0],bx,by,2,2);band(gold,bx,by,2);F(white,bx-1,by);
    }
    // Counter-rotate the ribcage and hips. Keep the midriff clear between the two pieces.
    for(let j=0;j<12;j++){
      const x=chest+Math.round((hip-chest)*j/10),w=[7,6,5,5,5,5,6,7,8,8,8,7][j];
      band(ink,x,24+j,w+1);band(S[1],x,24+j,w);band(S[2],x-1,24+j,w-1);
      F(S[3],x-w+1,24+j,2);F(S[3],x+w-2,24+j);
      if(j===6)F(S[1],x,30);
    }
    // A matching high hip cut, gold chain and bright straps.
    rows(C[0],hip,32,[8,8,7,6,5,4,3,2]);
    rows(C[2],hip,33,[7,6,5,4,3,2]);
    band(C[3],hip,33,6);band(C[1],hip,34,3);
    for(const s of [-1,1]){
      F(gold,hip+(s<0?-8:6),32,2,2);F(white,hip+(s<0?-8:6),32);
      F(C[3],hip+s*4,35,2);
    }
    F(gold,hip-1,34,2,2);
    rows(ink,chest,13,[4,4,6,8,9,9,9,8,8,8]);
    rows(S[1],chest,13,[3,3,5,7,8,8,8,7,7,7]);
    rows(S[2],chest,15,[3,6,7,7,7,6,6,6]);
    band(ink,chest,15,3);F(gold,chest-1,16,2);F(white,chest,16);
    for(const s of [-1,1]){
      const x=chest+s*5;
      F(C[0],x-1,16,2,6);F(C[3],x-1,16,1,5);
      F(S[3],chest+s*3-1,18,2);
    }
    // Mirrored nine-pixel bikini panels with a curved seam, piping and clasp.
    const panel=['...000...','..03330..','.0343320.','034433220','033322220','032222210','022222110','.0111110.','..00000..'];
    for(let y=0;y<panel.length;y++)for(let x=0;x<9;x++){
      const c=panel[y][x];if(c==='.')continue;
      F(C[c],chest+x-9,19+y);F(C[c],chest+8-x,19+y);
    }
    F(ink,chest-1,24,2,3);F(gold,chest-1,24,2,2);F(white,chest-1,24);
    for(const side of [-1,1])F(ink,chest+(side<0?-7:2),27,5);
    // Eyes, lipstick, earrings and fringe. The head leads the shoulder turn by one pixel.
    const face=head+Math.round(.8*swing);
    rows(ink,head,3,[4,6,7,7,7,7,7,7,7,6,5,4,3]);
    rows(A[2],head,4,[4,6,6,6,6,6,6,6,5,4]);
    rows(S[1],face,6,[3,4,5,5,5,5,4,3,2]);
    rows(S[2],face,6,[2,3,4,4,4,4,3,2,2]);
    F(S[3],face-2,7,3,2);F(S[3],face-1,11,1,2);
    for(const s of [-1,1]){
      const x=face+s*3;
      F(A[0],x-1,8,3);F(ink,x-1,10,3);F(ink,x,11);F(white,x-s,11);
      F(gold,head+s*6-1,12,2,3);F(white,head+s*6-1,12);
    }
    F(lip,face-1,13,3);F('#ff7390',face,13);
    // A loose curl brushes the shoulder in front of the long back layer.
    if(i===0||i===3){
      for(let j=0;j<12;j++){
        const x=head-6-Math.round(Math.sin(j*.5+.2*drift)+(j>6?j/4:0));
        F(A[0],x-2,j+8,4);F(A[2],x-2,j+8,3);F(A[3],x-1,j+8);
      }
      F(A[4],head-8,11,2);F(gold,head-6,12,1,3);
    }
    const fringe=i===2?[5,5,4,4,4,4,4,4,4,4,5,5]:[8,6,5,4,3,2,2,3,3,4,5,7];
    for(let k=0;k<12;k++){
      const x=head+k-6,j=fringe[k],top=k===0||k===11?6:k===1||k===10?5:4;
      F(A[1],x,top,1,j+5-top);F(A[2],x,top,1,j+4-top);F(A[3],x,top+1);
    }
    F(A[4],head-4,6,3);F(A[4],head-5,7,1,2);F(A[3],head+2,5,2);
    ctx.restore();
  }
  function draw(n,duo){
    const f=Math.floor(n.walk*12)%frames,size=duo ? .69 : .57;
    let a=atlases.get(n);
    if(!a){
      const img=document.createElement('canvas');img.width=W*8;img.height=H*6;
      a={img,ctx:img.getContext('2d'),ready:new Uint8Array(frames)};atlases.set(n,a);
    }
    if(!a.ready[f]){pose(a.ctx,n,f);a.ready[f]=1;}
    g.save();g.imageSmoothingEnabled=false;
    g.translate(n.x,n.y);g.scale(size,size);
    g.fillStyle='#1b072a99';g.beginPath();g.ellipse(1,25,14,4,0,0,TAU);g.fill();
    g.drawImage(a.img,(f%8)*W,Math.floor(f/8)*H,W,H,-W/2,-31,W,H);g.restore();
  }
  return {cast,draw};
})();
