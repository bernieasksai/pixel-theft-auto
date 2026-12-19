// ======================================================================
//  v9i: IMPORTANT phone messages
//  A few critical texts (stuff fenced / sold off, wallet lost when WASTED, BUSTED losses, car impounded) are flagged
//  important: gold text + red "!" badge, pinned to the top of MSGS while unread or while the thing they're about is
//  still going on (buy-back pending), red "!" badge on the phone hub, the MSGS app icon and the touch phone button,
//  gold-and-red ticker. Read state is saved with the game.
// ======================================================================
const IMP9_RE=/FENCED YOUR STUFF AT|TOO LATE TO BUY BACK|FROM YOUR WALLET|^BUSTED: |TOWED TO THE IMPOUND LOT/;
const V9I={stats:{flagged:0,read:0},view:null};
function imp9Active(h){if(!h||!h.imp)return false;if(h.ref==='bb9')return !!(typeof BB9!=='undefined'&&BB9&&BB9.items&&BB9.items.length);return false;}
function imp9Pinned(h){return !!(h&&h.imp&&(!h.read||imp9Active(h)));}
function imp9Mark(h,read){if(!h||!h.imp||h.read===read)return;h.read=read;if(read)V9I.stats.read++;imp9Store();}
// keep the saved copy of the important messages (and their read state) up to date without a full save
function imp9Pack(){
  const N=noteInit(),now=rtNow();
  return N.hist.filter(h=>h.imp).slice(0,20).map(h=>({
    text0:h.text0,text:h.text,cat:h.cat,n:h.n,read:!!h.read,ref:h.ref||null,
    ago:Math.max(0,now-h.t0),day:h.date.day,minute:h.date.getHours()*60+h.date.getMinutes()
  }));
}
function imp9Date(m){
  if(Number.isInteger(m.minute)&&m.minute>=0&&m.minute<1440)return dnDate(m.minute,m.day);
  // Older releases saved epoch milliseconds, or null if the clock had no numeric value.
  if(Number.isFinite(m.date)){
    const date=new Date(m.date);
    if(Number.isFinite(date.getTime()))return dnDate(date.getHours()*60+date.getMinutes());
  }
  return dnDate();
}
function imp9Store(){return svWrite(true);}
function imp9Restore(list){const N=noteInit(),now=rtNow();N.hist=N.hist.filter(h=>!h.imp);if(!Array.isArray(list))return;
  for(const m of list){if(!m||typeof m.text0!=='string')continue;const it={id:++N.seq,key:m.text0,text0:m.text0,text:m.text||m.text0,cat:NCAT[m.cat]?m.cat:'info',pri:2,n:m.n||1,sum:null,t0:now-(+m.ago||0),date:imp9Date(m),imp:true,read:!!m.read,ref:m.ref||null,done:true};N.hist.push(it);}
  N.hist.sort((a,b)=>b.t0-a.t0);if(N.hist.length>50)N.hist.length=50;}
notify=hookify('notify',notify);
hookWrap('notify','v9i.notify',(o=>function(text,cat,pri,opt){opt=opt||{};const imp=!!opt.imp||IMP9_RE.test(String(text).toUpperCase());if(imp&&(pri==null||pri<2))pri=2;
  const it=o.call(this,text,cat,pri,opt);if(it&&imp){it.imp=true;it.read=false;if(opt.ref)it.ref=opt.ref;it.pri=2;V9I.stats.flagged++;
    const N=noteInit(),qi=N.q.indexOf(it);if(qi>0){N.q.splice(qi,1);let i=0;while(i<N.q.length&&N.q[i].imp)i++;N.q.splice(i,0,it);}}
  return it;}));
// the MSGS list: pinned important messages first (frozen while the app stays open so rows don't jump), full text of the highlighted one underneath
function imp9Order(){const N=noteInit();let V=V9I.view;if(!V||!phone.open||phone.app!=='msgs')V=null;
  if(!V)V=V9I.view={pin:N.hist.filter(imp9Pinned)};V.pin=V.pin.filter(h=>N.hist.includes(h));for(const h of N.hist)if(!V.pin.includes(h)&&imp9Pinned(h)&&!h.read)V.pin.unshift(h);
  return V.pin.concat(N.hist.filter(h=>!V.pin.includes(h)));}
hookWrap('phoneView','v9i.phoneView',(o=>function(){if(!phone||phone.app!=='msgs'){V9I.view=null;return o.apply(this,arguments);}
  const v=o.apply(this,arguments);try{const N=noteInit(),L=imp9Order(),pinN=V9I.view.pin.length;
    v.items=L.map((h,i)=>{const C=NCAT[h.cat]||NCAT.info,d=h.date,tm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
      return {label:h.imp?h.text:C.g+'  '+h.text,imp:!!h.imp,unread:!!(h.imp&&!h.read),right:h.imp&&!h.read?'NEW':'',rcol:'#ff6060',msg9:h,
        sub:i<pinN?'\u25b2 PINNED  \u2022 '+tm+'  \u2022 '+noteAgo(h.t0):(h.imp?'IMPORTANT  ':'')+tm+'  '+C.n+'  \u2022 '+noteAgo(h.t0),act:()=>imp9Mark(h,true)};});
    if(L.length)v.items.push({label:'Clear all messages',act:()=>{N.hist=N.hist.filter(imp9Active);N.q.length=0;N.cur=null;phone.sel=0;V9I.view=null;imp9Store();}});
    const sel=v.items[phone.sel|0],h=sel&&sel.msg9;
    if(h){if(phone.open)imp9Mark(h,true);if(h.text&&h.text.length>26){const w=h.text.split(' '),out=[];let c='';for(const x of w){if((c+' '+x).trim().length>30){out.push(c.trim());c=x;}else c+=' '+x;}if(c.trim())out.push(c.trim());const ln=out.slice(0,5);v.foot=ln.concat(v.foot||[]);if(h.imp)v.footHi=ln.length;}}
  }catch(e){if(!V9.err)V9.err='imp9:'+e;}return v;}));
// MSGS app icon: red "!" badge while an important message is unread
{const a=APPS.find(x=>x.id==='msgs');if(a)a.badge=()=>{const n=noteImpUnread();return n?(n>1?'!'+Math.min(9,n):'!'):'';};}
// touch phone button: same badge
drawTouch=hookify('drawTouch',drawTouch);
hookWrap('drawTouch','v9i.drawTouch',(o=>function(){const r=o.apply(this,arguments);try{const n=noteImpUnread();if(n&&TS&&TS.btns){const b=TS.btns.find(x=>x.id==='phone');if(b){const D=DPRS,br=Math.max(9*D,(b.rect?Math.min(b.rect[2],b.rect[3]):b.r*2)*.22),bx=b.rect?b.rect[0]+b.rect[2]-br*.4:b.x+b.r*.75,by=b.rect?b.rect[1]+br*.4:b.y-b.r*.75;
    ctx.save();ctx.fillStyle=Math.floor(rtNow()*2.5)%2?'#ff3030':'#e02828';ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffd23a';ctx.lineWidth=2*D;ctx.stroke();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(br*1.3)+'px '+FONT;ctx.fillText('!',bx,by+1);ctx.restore();}}}catch(e){}return r;}));
// tapping the hub with an important message waiting goes straight to MSGS
openHub=hookify('openHub',openHub);
hookWrap('openHub','v9i.openHub',(o=>function(){if(noteImpUnread()>0){openPhone('msgs');return;}return o.apply(this,arguments);}));
// save / load / new game
hookWrap('loadGame','v9i.loadGame',(o=>function(s){
  const loaded=o.call(this,s);
  imp9Restore(loaded?s.msg9:null);
  V9I.view=null;
  return loaded;
}));
hookWrap('startGame','v9i.startGame',(o=>function(fresh){if(fresh){try{const N=noteInit();N.hist=N.hist.filter(h=>!h.imp);}catch(e){}}return o.apply(this,arguments);}));
window.PTA=window.PTA||{};PTA.imp={RE:IMP9_RE,unread:noteImpUnread,pinned:imp9Pinned,active:imp9Active,order:imp9Order,mark:imp9Mark,pack:imp9Pack,restore:imp9Restore,V9I};
