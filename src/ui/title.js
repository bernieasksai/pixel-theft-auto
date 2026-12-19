// The title scene, the pointer and the touch API all use the same rectangles.
const titleScreen=(()=>{
  const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let art=null,guide=false,selected='',lastX=0,lastY=0;
  const body='Arial, Helvetica, sans-serif',bold='"Arial Black",Arial,Helvetica,sans-serif';
  const amber='#ffca45',mint='#5ef2ec',navy='#091029',cream='#fffaec';
  function clear(){
    art=null;guide=false;selected='';cv.style.cursor='';
  }
  function text(str,x,y,max,px,col,align='left',font=bold,style='900'){
    ctx.fillStyle=col;ctx.font=style+' '+Math.round(px)+'px '+font;
    ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillText(str,x,y,max);
  }
  function fill(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function helpRect(){
    const w=Math.min(W*.94,H*1.53,Math.max(760*DPRS,W*.56));
    const h=Math.min(H*.91,Math.max(w*.72,H*.67));
    return [(W-w)/2,(H-h)/2,w,h];
  }
  function buttons(){
    const list=[],{port,logoX,lw,cw,cx}=titleFormat(),touch=TOUCHUI,sv=hasSave();
    function add(id,label,hot,x,y,w,h,act){
      list.push(tbtn(id,x+w/2,y+h/2,0,label,{hot,rect:[x,y,w,h],act}));
    }
    if(guide){
      const [x,y,w,h]=helpRect(),z=Math.min(h*.12,w*.16);
      add('back','BACK','ESC',x+w-z,y,z,z,()=>{guide=false;selected='';});
      return list;
    }
    const local=!touch&&!MP.on,split=touch&&sv&&H/DPRS<510;
    const count=4+(local?1:0)+(sv&&!split?1:0);
    const w=port?Math.min(W*.845,H*.56):Math.min(W*.346,H*.64);
    const x=port?(W-w)/2:Math.min(logoX+lw*.117,cx-cw/2-w-W*.017);
    const top=H*(port?.6:touch?.447:.477),end=H*(port?.922:touch?.933:.894);
    const gap=Math.max(2,Math.round((end-top)*.023)),step=(end-top-gap*(count-1))/(count+.19);
    let y=top;
    const row=(id,label,hot,act)=>{
      const h=step*(list.length===0?1.19:1);
      add(id,label,hot,x,y,w,h,act);y+=h+gap;
    };
    if(split){
      const h=step*1.19,b=(w-gap)/2;
      add('cont','CONTINUE','',x,y,b,h,()=>startGame(false));
      add('new','NEW GAME','',x+b+gap,y,b,h,()=>startGame(true));y+=h+gap;
    }else{
      row(sv?'cont':'new',sv?'CONTINUE':'START GAME','ENTER',()=>startGame(!sv));
      if(sv)row('new','NEW GAME','N',()=>startGame(true));
    }
    row('mphost','HOST GAME','H',()=>mpsShow('host'));
    row('mpjoin','JOIN GAME','J',()=>{MPS.typed='';mpsShow('join');});
    if(local)row('local','LOCAL CO-OP','L',()=>onPress('KeyL'));
    row('help','CONTROLS','C',()=>{guide=true;selected='';});
    if(touch){
      const side=Math.min(48*DPRS,W*.122,H*.126),pad=Math.min(10*DPRS,W*.024);
      add('fs','FULLSCREEN','',W-pad-side,pad,side,side,toggleFS);
    }
    return list;
  }
  const hit=(list,x,y)=>list.find(({rect:[l,t,w,h]})=>x>=l&&x<=l+w&&y>=t&&y<=t+h);
  function click(x,y,list=buttons()){
    if(MPL.open||MPS.ui)return;
    const b=hit(list,x,y);selected='';
    if(b)b.act();else if(guide)guide=false;else startGame(false);
  }
  function key(code){
    if(MPS.ui)return true;
    if(guide){
      if(['Escape','KeyC','Backspace','Space','Enter','NumpadEnter'].includes(code))guide=false;
      return true;
    }
    if(code==='KeyC'){guide=true;selected='';return true;}
    const up=code==='ArrowUp'||code==='ArrowLeft';
    if(up||code==='ArrowDown'||code==='ArrowRight'){
      const b=buttons().filter(q=>q.id!=='fs'),i=Math.max(0,b.findIndex(q=>q.id===selected));
      selected=b[(i+(up?-1:1)+b.length)%b.length].id;
      return true;
    }
    if(code==='Escape'){selected='';return true;}
    if((selected||code==='NumpadEnter')&&['Enter','NumpadEnter','Space'].includes(code)){
      const list=buttons(),q=list.find(b=>b.id===selected)||list[0];selected='';q.act();return true;
    }
    return false;
  }
  // Hand-drawn menu glyphs use the same twelve-unit grid on both input paths.
  const icons={
    play:['000100000000','000111000000','000111110000','000111111100','000111111110','000111111100','000111110000','000111000000','000100000000'],
    new:['000001100000','000001100000','000001100000','011111111110','011111111110','000001100000','000001100000','000001100000'],
    mphost:['001000000100','010010010010','100100001001','100101101001','100101101001','010010010010','001001100100','000011110000','000110011000','001111111100'],
    mpjoin:['000001111110','000001000110','000100000110','000110000110','111111100110','111111100110','000110000110','000100000110','000001000110','000001111110'],
    local:['001110001100','011111011110','011111011110','001110001100','000000000000','001110001110','011111000111','111111101111','111111101111'],
    help:['000110011000','001111111100','011111111110','011011110110','110001101111','111011110111','111111111111','111000000111','110000000011'],
    fs:['111100001111','100000000001','100000000001','100000000001','000000000000','000000000000','000000000000','000000000000','100000000001','100000000001','100000000001','111100001111'],
    back:['11000000011','01100000110','00110001100','00011011000','00001110000','00011011000','00110001100','01100000110','11000000011']
  };
  function icon(id,x,y,size,c){
    const data=icons[id],n=size/12;
    for(let j=0;j<data.length;j++){
      const l=y+(j-data.length/2)*n;
      for(let i=0;i<data[j].length;i++)if(data[j][i]==='1'){
        const z=x+(i-data[j].length/2)*n;
        ctx.fillStyle=c;ctx.fillRect(Math.round(z),Math.round(l),Math.ceil(n),Math.ceil(n));
      }
    }
  }
  function ribbon(x,y,w,h,col){
    const dx=h*.164;
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x+dx,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-dx,y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.fill();
  }
  function option(b,active,primary,time){
    const [x,y,w,h]=b.rect,dx=h*.164;
    if(b.id==='fs'||b.id==='back'){
      fill(x+1,y+1,w-2,h-2,active?'#296575':'#081329b0');
      icon(b.id,x+w/2,y+h/2,h*.49,cream);return;
    }
    const fg=active?navy:cream,accent=active?navy:mint;
    const s=Math.min(h*.445,w*.075);
    const tone=ctx.createLinearGradient(x,y,x+(active?0:w),y+h);
    tone.addColorStop(0,active?'#ffe26a':'#101d38f7');
    tone.addColorStop(1,active?'#ffac22':'#0b1128ed');
    ribbon(x,y+Math.max(2,h*.067),w,h,active?'#b42e32':'#05091de0');
    ribbon(x,y,w,h,tone);
    ribbon(x+dx,y,w-dx,Math.max(1,h*.035),active?'#fff7be':'#4a5d7c');
    ribbon(x,y,h*.23,h,active?'#fff5b3':'#40d5d8');
    const split=TOUCHUI&&!b.hot;
    const z=Math.min(h*.451,w*.081),inset=Math.min(h,w*.154);
    if(!split){
      icon(primary?'play':b.id,x+inset*.657,y+h*.49,z,accent);
      if(!active)fill(x+inset*1.136,y+h*.235,1,h*.53,'#2d4261');
    }
    const labelX=split?x+w/2:x+inset*1.387;
    const keyWidth=TOUCHUI?0:(b.hot.length>1?Math.min(h*1.6,w*.23):h*.68);
    const pad=Math.min(h*.4,w*.05);
    const width=split?w*.81:x+w-labelX-keyWidth-pad*2;
    const streaks=!split&&width>4.35*h;
    text(b.label,labelX,y+h*.52,width-(streaks?h*.81:0),split?Math.min(h*.335,w*.13):s,fg,split?'center':'left',bold,'italic 900');
    if(!TOUCHUI){
      const kx=x+w-keyWidth-pad,kh=h*.54,ky=y+(h-kh)/2;
      fill(kx,ky,keyWidth,kh,active?'#17162a':'#293655');
      fill(kx,ky+kh-1,keyWidth,1,active?'#5e3925':'#506183');
      text(b.hot,kx+keyWidth/2,y+h*.52,keyWidth*.83,Math.min(h*.33,keyWidth*.47),active?'#ffdc68':'#bef3fb','center',FONT,'bold');
    }
    if(active&&streaks){
      const left=x+w-keyWidth-pad*2.11,sw=h*.135;
      ctx.save();ctx.globalAlpha=.48+.13*Math.sin(time*3.5);
      for(let j=0;j<3;j++)ribbon(left-(3-j)*sw*1.48,y+h*.227,sw*1.56,h*.55,'#e57720');
      ctx.restore();
    }
  }
  function help(){
    const [x,y,w,h]=helpRect(),lines=TOUCHUI?TOUCH_TITLE:titleKeyLines(),row=h*.785/lines.length;
    fill(0,0,W,H,'#03081cc4');fill(x,y,w,h,'#0b1127fa');
    fill(x,y,w,h*.008,mint);
    text(TOUCHUI?'TOUCH CONTROLS':'KEYBOARD  /  MOUSE',x+.05*w,y+.093*h,w*.8,Math.min(h*.06,w*.062),cream,'left',bold,'italic 900');
    lines.forEach(([key,desc],i)=>{
      const y0=y+h*.166+i*row,sz=Math.min(row*.48,w*(TOUCHUI?.04:.0315));
      if(i%2===0)fill(x+w*.025,y0,w*.95,row,'#1a2541');
      text(key,x+w*.05,y0+row*.51,w*.33,sz,amber,'left',FONT,'bold');
      text(desc,x+w*.409,y0+row*.51,w*.55,sz,cream,'left',body,'bold');
    });
  }
  function draw(){
    const layout=titleFormat(),list=buttons();
    if(!art||art.w!==W||art.h!==H){
      art=cityCover(layout);art.w=W;art.h=H;
      titleLogo(art.canvas.getContext('2d'),layout);
    }
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(art.canvas,0,0,W,H);
    const t=motion?.matches?0:titleT;
    titleLights(art,layout,t);
    if(mouse.x!==lastX||mouse.y!==lastY){lastX=mouse.x;lastY=mouse.y;selected='';}
    const hot=!TOUCHUI&&!MPL.open&&!MPS.ui&&hit(list,mouse.x,mouse.y);
    const cursor=hot?'pointer':'default';if(cv.style.cursor!==cursor)cv.style.cursor=cursor;
    if(guide)help();
    const sel=selected||(hot&&hot.id)||list[0].id;
    list.forEach((b,i)=>option(b,b.id===sel,i===0,t));
    if(!guide){
      const {port}=layout,px=Math.min(Math.max(11*DPRS,Math.min(W/86,H/51)),W*.033,H*.035);
      if(!TOUCHUI&&!port){
        const x=list[0].rect[0];
        text('Bank your cash at ATMs. Progress saves automatically.',x,H*.957,W*.47,px,'#b3bfd6','left',body,'bold');
      }
      text('v'+GAME_VERSION+'   /   BUILD '+BUILD_ID,port?W/2:W-.031*W,H*(port?.963:.966),port?W*.78:W*.35,
        px*.925,'#b2c3d9',port?'center':'right',FONT,'bold');
    }
    if(TOUCHUI)TS.btns=list;
    ctx.restore();
  }
  return {draw,clear,click,key,buttons};
})();
function drawTitle(){titleScreen.draw();}

function render(){uiRects=[];
  video.renderScene();
  if(state==='title')drawTitle();
  else{drawHUD();drawHUD3();if(phone.open)drawPhone();if(menu)drawMenu();if(state==='pause')bigText('PAUSED','#fff',TOUCHUI?'Tap anywhere to resume':'Press P to resume');}
  if(fade)drawFade();}
render=hookify('render',render);
cv.addEventListener('mousedown',e=>{if(!(menu||phone.open))return;if(typeof isSimPaused==='function'&&isSimPaused())return;mouse.down=false;for(const r of uiRects)if(mouse.x>=r.x&&mouse.x<=r.x+r.w&&mouse.y>=r.y&&mouse.y<=r.y+r.h){r.fn();sfx('phone');return;}});
addEventListener('wheel',e=>{if(menu)menuKey(e.deltaY>0?'ArrowDown':'ArrowUp');else if(phone.open&&phone.app!=='home')phoneKey(e.deltaY>0?'ArrowDown':'ArrowUp');},{passive:true});
