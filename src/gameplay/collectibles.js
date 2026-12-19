// ======================================================================
//  v6t: HIDDEN TOKENS - 56 spinning gold tokens tucked all over Miami
//  (alleys, tucked corners, parks, dock ends, beside the causeways,
//  the beach, open water by boat, a few short swims). GTA2-style
//  milestone rewards every 5 tokens + a 56/56 finale, per-district
//  completion bonuses, PHONE > TOKENS app. Saved in career.tok.
// ======================================================================
const TOK8_TOTAL=56;
const TOK8_PLAN=[
  ['DOWNTOWN',['nook','corner','roof','court','nook','arcade']],
  ['OLD TOWN',['nook','corner','park','nook','arcade']],
  ['INDUSTRIAL',['lot','nook','corner','court','nook']],
  ['RIVERSIDE',['park','nook','river','arcade','court']],
  ['PIXEL COUNTY',['field','field','field','corner','park','field']],
  ['BAYSIDE',['nook','arcade','park','shore']],
  ['MARINA',['dock','dock','nook']],
  ['SOUTH BEACH',['nook','corner','shore','causeway']],
  ['OCEAN DRIVE',['dock','beach','nook']],
  ['SOUTH BEACH SANDS',['beach','beach','swim','beach']],
  ['PORT OF MIAMI',['lot','nook','corner','dock','court']],
  ['BISCAYNE BAY',['causeway','causeway','boat','dock']],
  ['ATLANTIC OCEAN',['boat','swim']]];
const TOK8_HINT={roof:'garage roof',nook:'nooks in walls',arcade:'passages',court:'behind fake walls',alley:'alleys',corner:'corners',park:'parks',lot:'lots',field:'fields',river:'riverbank',shore:'waterfront',dock:'dock ends',beach:'the beach',causeway:'causeway',swim:'swim out',boat:'open water'};
const TOK8_WATER={causeway:1,swim:1,boat:1};const TOK8_SECRET={nook:1,arcade:1,court:1,roof:1};const TOK8_VER=3;
const TOK8_MS=[
  {n:5,name:'$1,000 cash',sub:'Paid on the spot',sub2:'',fn:()=>addMoney(1000)},
  {n:10,name:'Weapon stash at home',sub:'Uzi, shotgun, health',sub2:'At YOUR PLACE, refills every 10 min',fn:()=>{TKR().stashCd=0;}},
  {n:15,name:'+15 max health',sub:'Permanent',sub2:'Stacks with your skill points',fn:()=>{player.hp=hpMax();}},
  {n:20,name:'Cops + gangs warm up',sub:'+10 cop goodwill',sub2:'+10 respect with every gang',fn:()=>{gwAdd(10,'TOKEN REWARD');for(const g of GANGS7)gAdd(g.id,10,'TOKEN REWARD',true);}},
  {n:25,name:'Respawn with armor',sub:'50 armor every life',sub2:'Plus full armor right now',fn:()=>{player.armor=100;}},
  {n:30,name:'Golden sports car',sub:'Outside YOUR PLACE',sub2:'Fully upgraded; returns if wrecked',fn:()=>{}},
  {n:35,name:'Bigger stash + lungs',sub:'Rifle + armor in stash',sub2:'Hold your breath twice as long',fn:()=>{TKR().stashCd=0;}},
  {n:40,name:'Golden speedboat',sub:'At the Marina docks',sub2:'Returns to the Marina if lost',fn:()=>{}},
  {n:45,name:'$10,000 cash',sub:'Paid on the spot',sub2:'',fn:()=>addMoney(10000)},
  {n:50,name:'Stars fade faster',sub:'Wanted cools 25% faster',sub2:'Permanent',fn:()=>{}},
  {n:56,name:'TOKEN MASTER',sub:'$50,000 + fireworks',sub2:'Plus +25 health, armor, goodwill',fn:()=>tokFinale()}];
const TK8={list:null,byKey:{},dist:[],banner:null,fx:[],stats:{picked:0,ms:0,dc:0,stash:0,car:0,boat:0},near:1e9,nearK:null,tickT:0,stash:null};
if(typeof NCAT!=='undefined')NCAT.tok={c:'#ffd23a',g:'\u25c6',n:'TOKEN'};
function TKR(){let R=career.tok;if(!R||typeof R!=='object')R=career.tok={got:{},ms:{},dc:{},stashCd:0};R.got=R.got||{};R.ms=R.ms||{};R.dc=R.dc||{};if(typeof R.stashCd!=='number')R.stashCd=0;if(R.v!==TOK8_VER&&TK8.list)tokMigrate(R);return R;}
// v6n moved ~20 tokens into nooks: collected keys that no longer exist map onto the nearest uncollected token in the same district (count is kept)
function tokMigrate(R){R.v=TOK8_VER;const names=DISTRICTS.map(d=>d.name);for(const key of Object.keys(R.got)){if(TK8.byKey[key])continue;delete R.got[key];const [tx,ty]=key.split(',').map(Number);if(!isFinite(tx)||!isFinite(ty))continue;
  const x=tx*T+T/2,y=ty*T+T/2,dn=names[distAt5(x,y)];let b=null,bd=1e18;for(const pass of[0,1]){for(const k of TK8.list){if(R.got[k.key]||(pass===0&&k.dn!==dn))continue;const d=(k.x-x)**2+(k.y-y)**2;if(d<bd){bd=d;b=k;}}if(b)break;}if(b)R.got[b.key]=1;}TK8.stats.migrated=(TK8.stats.migrated||0)+1;}
function tokPretty(n){return String(n).toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()).replace(/ Of /g,' of ');}
// ---------------------------------------------------------------- placement (deterministic, built once from the map)
function tokBuild(){if(TK8.list)return TK8.list;const rnd=mulberry32(5656),NN=N*N,INF=1e9,BR=i=>!!(BRIDGE5&&BRIDGE5[i]);
  const bfs=seed=>{const d=new Int32Array(NN).fill(INF),q=new Int32Array(NN);let h=0,t=0;for(let i=0;i<NN;i++)if(seed(i)){d[i]=0;q[t++]=i;}
    while(h<t){const i=q[h++],x=i%N,nd=d[i]+1;if(x>0&&d[i-1]>nd){d[i-1]=nd;q[t++]=i-1;}if(x<N-1&&d[i+1]>nd){d[i+1]=nd;q[t++]=i+1;}if(i>=N&&d[i-N]>nd){d[i-N]=nd;q[t++]=i-N;}if(i<NN-N&&d[i+N]>nd){d[i+N]=nd;q[t++]=i+N;}}return d;};
  const LANDOK=new Set([SIDE,GRASS,LOT,ALLEY,SAND,DOCK,FIELD,DIRT]),WALK=new Set([ROAD,SIDE,GRASS,LOT,ALLEY,SAND,DOCK,FIELD,DIRT]);
  const dRoad=bfs(i=>map[i]===ROAD),dLand=bfs(i=>map[i]!==SEA),dWalk=bfs(i=>WALK.has(map[i])&&!BR(i)),dSea=bfs(i=>map[i]===SEA);
  const at=(x,y)=>(x<0||y<0||x>=N||y>=N)?BLD:map[y*N+x];const n4=(x,y,f)=>(f(at(x-1,y))?1:0)+(f(at(x+1,y))?1:0)+(f(at(x,y-1))?1:0)+(f(at(x,y+1))?1:0);
  const brN=(x,y)=>{for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+a,yy=y+b;if(xx>=0&&yy>=0&&xx<N&&yy<N&&BR(yy*N+xx))return true;}return false;};
  const sx=5*P-1,sy=4*P+6,bad=[];for(const o of pois){if(o.spot)bad.push(o.spot);if(o.door)bad.push(o.door);}if(typeof atms!=='undefined')for(const a of atms)bad.push(a);
  const names=DISTRICTS.map(d=>d.name),cand={};for(const k in TOK8_HINT)cand[k]=[];
  for(let ty=2;ty<N-2;ty++)for(let tx=2;tx<N-2;tx++){const i=ty*N+tx,t=map[i];if(BR(i)||(typeof NK8!=='undefined'&&NK8.cellSet.has(i))||(typeof GAR!=='undefined'&&garAt(tx*T+16,ty*T+16,40)))continue;const x=tx*T+T/2,y=ty*T+T/2;
    if((tx-sx)**2+(ty-sy)**2<49)continue;let ks=[];
    if(t===SEA){if(brN(tx,ty))ks.push('causeway');else{if(dWalk[i]>=2&&dWalk[i]<=4)ks.push('swim');if(dLand[i]>=7)ks.push('boat');}}
    else if(LANDOK.has(t)){let ok=true;for(const b of bad)if(Math.abs(b.x-x)<56&&Math.abs(b.y-y)<56){ok=false;break;}
      if(ok)for(const tr of trees)if(Math.abs(tr.x-x)<tr.r+10&&Math.abs(tr.y-y)<tr.r+10){ok=false;break;}if(!ok)continue;
      const isB=v=>v===BLD;const cornerB=(isB(at(tx-1,ty))||isB(at(tx+1,ty)))&&(isB(at(tx,ty-1))||isB(at(tx,ty+1)));
      if(t===ALLEY&&n4(tx,ty,isB)>=2&&dRoad[i]>=2)ks.push('alley');
      {let n8=0;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)if((a||c)&&isB(at(tx+a,ty+c)))n8++;if((t===GRASS||t===LOT||t===ALLEY||t===SIDE)&&dRoad[i]>=2&&(cornerB||n8>=5))ks.push('corner');}
      if(t===GRASS&&dRoad[i]>=3&&n4(tx,ty,v=>v===GRASS)===4)ks.push('park');
      if(t===LOT&&n4(tx,ty,isB)>=1&&dRoad[i]>=2)ks.push('lot');
      if((t===FIELD||t===DIRT)&&dRoad[i]>=4)ks.push('field');
      if((t===GRASS||t===SIDE||t===ALLEY)&&n4(tx,ty,v=>v===WATER)>=1)ks.push('river');
      if(t!==DOCK&&t!==SAND&&n4(tx,ty,v=>v===SEA)>=1)ks.push('shore');
      if(t===DOCK&&n4(tx,ty,v=>v===SEA)>=2&&n4(tx,ty,v=>v===DOCK)<=1)ks.push('dock');
      if(t===SAND&&dSea[i]>=1&&dSea[i]<=3)ks.push('beach');}
    if(!ks.length)continue;const dn=names[distAt5(x,y)];for(const k of ks)cand[k].push({i,tx,ty,x,y,dn,k});}
  if(typeof GAR!=='undefined')for(const G of GAR.list)cand.roof.push({i:G.tok.ty*N+G.tok.tx,tx:G.tok.tx,ty:G.tok.ty,x:G.tok.x,y:G.tok.y,dn:G.dn,k:'roof',lvl:G.tok.lvl,roofed:false});
  if(typeof NK8!=='undefined')for(const sp of NK8.spots){if(map[sp.ty*N+sp.tx]!==ALLEY)continue;cand[sp.k].push({i:sp.ty*N+sp.tx,tx:sp.tx,ty:sp.ty,x:sp.tx*T+T/2,y:sp.ty*T+T/2,dn:sp.dn,k:sp.k,roofed:sp.roofed});}
  const picked=[],far=(c,m)=>{for(const p of picked)if((p.tx-c.tx)**2+(p.ty-c.ty)**2<m*m)return false;return true;};
  const ORDER=['corner','alley','park','lot','shore','beach','dock','field','river','swim','boat','causeway'];
  for(const [dn,kinds] of TOK8_PLAN)for(const k of kinds){let c=null;
    for(const m of(k==='roof'?[0]:[10,7,4])){let L=cand[k].filter(q=>q.dn===dn&&far(q,m)&&!picked.includes(q));if(!L.length&&TOK8_SECRET[k])for(const k2 of['nook','arcade','court','roof']){L=cand[k2].filter(q=>q.dn===dn&&far(q,m)&&!picked.includes(q));if(L.length)break;}
      if(!L.length)for(const k2 of ORDER){L=cand[k2].filter(q=>q.dn===dn&&far(q,m));if(L.length)break;}
      if(L.length){c=L[Math.floor(rnd()*L.length)];break;}}
    if(c)picked.push(c);}
  TK8.list=picked.map((c,j)=>({id:j,key:c.tx+','+c.ty,x:c.x,y:c.y,tx:c.tx,ty:c.ty,dn:c.dn,kind:c.k,water:!!TOK8_WATER[c.k],secret:!!TOK8_SECRET[c.k],roofed:!!c.roofed,lvl:c.lvl|0,ph:rnd()*6.28}));
  TK8.cand={};for(const k in cand)TK8.cand[k]=cand[k].length;TK8.byKey={};for(const k of TK8.list)TK8.byKey[k.key]=k;
  TK8.dist=TOK8_PLAN.map(([dn])=>({dn,toks:TK8.list.filter(k=>k.dn===dn)})).filter(d=>d.toks.length);return TK8.list;}
function tokHas(k){return !!TKR().got[k.key];}
function tokCount(){const R=TKR();let n=0;for(const k of tokBuild())if(R.got[k.key])n++;return n;}
function tokDist(dn){const d=TK8.dist.find(q=>q.dn===dn);if(!d)return{got:0,tot:0,toks:[]};return{got:d.toks.filter(tokHas).length,tot:d.toks.length,toks:d.toks};}
function tokNextMs(n){return TOK8_MS.find(m=>m.n>(n==null?tokCount():n))||null;}
// ---------------------------------------------------------------- pickup, banner, chime, milestones
function tokChime(big){try{const N0=big?[523,659,784,1047,1319]:[784,988,1175,1568];N0.forEach((f,i)=>setTimeout(()=>{sTone(f,f*1.01,.22,.16,'triangle');sTone(f*2,f*2,.12,.05,'square');},i*70));}catch(e){}}
function tokTake(k){const R=TKR();if(R.got[k.key])return false;R.got[k.key]=1;TK8.stats.picked++;const n=tokCount(),D=tokDist(k.dn);
  TK8.banner={t:3.4,T:3.4,n,dn:k.dn,dg:D.got,dt:D.tot,extra:[]};tokChime(false);TK8.fx.push({x:k.x,y:k.y,t:0,k:'burst'});
  notify('HIDDEN TOKEN '+n+'/'+TOK8_TOTAL+'  \u2014  '+k.dn+' '+D.got+'/'+D.tot,'tok',2,{col:'#ffd23a'});
  if(D.got===D.tot&&!R.dc[k.dn]){R.dc[k.dn]=1;TK8.stats.dc++;const b=250*D.tot;addMoney(b);TK8.banner.extra.push(['DISTRICT COMPLETE  +$'+b.toLocaleString('en-US'),'#8f8']);
    notify('ALL TOKENS IN '+k.dn+' FOUND  \u2014  BONUS $'+b.toLocaleString('en-US'),'tok',2,{col:'#8f8'});}
  for(const m of TOK8_MS)if(n>=m.n&&!R.ms[m.n]){R.ms[m.n]=1;TK8.stats.ms++;try{m.fn();}catch(e){}TK8.banner.extra.push(['UNLOCKED: '+m.name,'#ffd23a']);
    notify('TOKEN REWARD ('+m.n+'): '+m.name.toUpperCase()+(m.sub?'  \u2014  '+m.sub:''),'tok',2,{col:'#ffd23a'});if(m.n<TOK8_TOTAL)setTimeout(()=>tokChime(true),420);}
  if(TK8.banner.extra.length)TK8.banner.t=TK8.banner.T=4.6;saveT=Math.min(saveT,1);return true;}
function tokFinale(){addMoney(50000);player.armor=100;player.hp=hpMax();gwAdd(25,'TOKEN MASTER');for(const g of GANGS7)gAdd(g.id,25,'TOKEN MASTER',true);
  TK8.fx.push({k:'fireworks',t:0,x:player.x,y:player.y});tokChime(true);setTimeout(()=>tokChime(true),500);msg('TOKEN MASTER! ALL '+TOK8_TOTAL+' HIDDEN TOKENS FOUND','#ffd23a',5);}
// ---------------------------------------------------------------- perks
hpMax=hookify('hpMax',hpMax);
hookWrap('hpMax','v6t.hpMax',(o=>function(){const R=career&&career.tok;let b=0;if(R&&R.ms){if(R.ms[15])b+=15;if(R.ms[56])b+=25;}return o()+b;}));
function respawnArmor(){
  const perks=TKR().ms;
  return perks[56]?100:perks[25]?Math.max(player.armor||0,50):player.armor;
}
hookWrap('respawn','v6t.respawn',(o=>function(){const r=o.apply(this,arguments);player.armor=respawnArmor();return r;}));
function tokHome(){try{return nearestPOI('home',player.x,player.y);}catch(e){return null;}}
function tokStashPos(){const h=tokHome();if(!h)return null;if(TK8.stash&&TK8.stash.h===h)return TK8.stash;const s=h.spot;let b=null,bd=1e9;
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const tx=Math.floor(s.x/T)+dx,ty=Math.floor(s.y/T)+dy,t=tileAt(tx,ty);if(t!==SIDE&&t!==GRASS&&t!==LOT&&t!==ALLEY)continue;
    const x=tx*T+T/2,y=ty*T+T/2,d=Math.hypot(x-s.x,y-s.y);if(d<40)continue;if(o_poiNear(x,y,h))continue;if(d<bd){bd=d;b={x,y};}}
  TK8.stash=b?{h,x:b.x,y:b.y}:null;return TK8.stash;}
function o_poiNear(x,y,h){for(const o of pois){if(o===h)continue;if(o.spot&&Math.abs(o.spot.x-x)<40&&Math.abs(o.spot.y-y)<40)return true;}return false;}
function tokGold(c){c.color='#d9a514';c.roof='#ffe27a';c.dark='#8a6200';c.tok8Gold=true;}
function tokCarTick(){const R=TKR();
  if(R.ms[30]&&!cars.some(c=>c.tok8Car&&!c.wreck)){const h=tokHome();if(h&&Math.hypot(h.spot.x-focus.x,h.spot.y-focus.y)<1000&&typeof W4!=='undefined'){let b=null,bd=1e9;
      for(const st of W4.stalls){if(st.kind!=='curb'||st.res)continue;const oc=st.car;if(oc&&(oc===player.inCar||!oc.rest||oc.everPlayer||nearAnyPlayer(st.x,st.y,40)))continue;
        const d=Math.hypot(st.x-h.spot.x,st.y-h.spot.y)+(oc?150:0);if(d<bd&&d<750&&(oc||!carNear(st.x,st.y,24))){bd=d;b=st;}}
      if(b){if(b.car){const oc=b.car,i=cars.indexOf(oc);if(i>=0)cars.splice(i,1);b.car=null;oc.curb=null;b.occ=false;}const c=makeCar('sport',b.x,b.y,b.a);tokGold(c);Object.assign(c.up,{eng:3,brk:2,arm:3,tire:2,bpt:1});applyUpgrades(c);c.hp=c.maxHp;c.keep=true;c.everPlayer=true;c.stolen=false;c.tok8Car=true;cars.push(c);TK8.stats.car++;}}}
  if(R.ms[40]&&!cars.some(c=>c.tok8Boat&&!c.wreck&&!c._gone)&&typeof M5!=='undefined'){const ms=M5.moor.filter(m=>m.zone==='marina'&&m.kind!=='police');
    const m=ms.find(m=>plDist(m.x,m.y)<1500&&outOfSightAll(m.x,m.y,80)&&!(m.c&&m.c===player.inCar));
    if(m){if(m.c&&cars.includes(m.c))m.c._gone=true;cars=cars.filter(c=>!c._gone||c===player.inCar);const c=makeBoat('speedboat',m.x,m.y,m.a);tokGold(c);c.everPlayer=true;c.keep=true;c.tok8Boat=true;c.moor=m;m.c=c;m.spawned=true;cars.push(c);TK8.stats.boat++;}}}
// ---------------------------------------------------------------- per-frame
function tokTick(dt){const L=tokBuild(),R=TKR(),p=player;if(TK8.banner){TK8.banner.t-=dt;if(TK8.banner.t<=0)TK8.banner=null;}
  for(let i=TK8.fx.length-1;i>=0;i--){const f=TK8.fx[i];f.t+=dt;if(f.t>(f.k==='fireworks'?7:1))TK8.fx.splice(i,1);}
  if(state!=='play'||interior)return;const tg=p.inCar||p;if(!p.active&&!p.inCar)return;const rr=p.inCar?26:18;let nd=1e9,nk=null;
  for(const k of L){if(R.got[k.key])continue;const d=Math.hypot(k.x-tg.x,k.y-tg.y);if(d<nd){nd=d;nk=k;}if(d<rr&&(tg.lvl|0)===(k.lvl|0))tokTake(k);}
  TK8.near=nd;TK8.nearK=nk;
  if(R.ms[35]&&p.swim&&!p.inCar&&p.breath!=null)p.breath=Math.min(1,p.breath+dt/56);
  if(R.ms[50]&&lastSeen>5&&heat>0)heat=Math.max(0,heat-(stars>=4?22:32)*.25*dt);
  if(R.ms[10]){if(R.stashCd>0)R.stashCd=Math.max(0,R.stashCd-dt);const s=tokStashPos();
    if(s&&R.stashCd<=0&&!p.inCar&&Math.hypot(s.x-p.x,s.y-p.y)<20){R.stashCd=600;TK8.stats.stash++;p.ammo[4]+=120;p.ammo[5]+=24;p.hp=hpMax();let t='STASH: UZI +120, SHOTGUN +24, HEALTH';
      if(R.ms[35]){p.ammo[6]+=12;p.owned=p.owned||[];p.owned[6]=true;p.armor=100;t+=', RIFLE +12, ARMOR';}msg(t,'#ffd23a',2.6);sfx('pick');saveT=Math.min(saveT,1);}}
  TK8.tickT-=dt;if(TK8.tickT<=0){TK8.tickT=1;try{tokCarTick();}catch(e){}}}
hookWrap('update','v6t.tokTick',(o=>function(dt){o(dt);try{tokTick(dt);}catch(e){if(!TK8.err){TK8.err=String(e);console.error(e);}}}));
