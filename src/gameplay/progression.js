// ---------- rep / stats / buffs ----------
const xpFor=l=>50*(l-1)*l;
function levelOf(x){let l=1;while(l<20&&x>=xpFor(l+1))l++;return l;}
const level=()=>levelOf(xp);
function gainXP(v){if(v<=0)return;const l0=level();xp+=Math.round(v);floaters.push({text:'+'+Math.round(v)+' XP',until:gtime+1.6});const l1=level();
  if(l1>l0){skillPts+=l1-l0;msg('REP LEVEL '+l1+'!  +'+(l1-l0)+' SKILL POINT (PHONE > REP)','#e070ff',3.5);sfx('level');}}
function hpMax(){return 100+15*stats.hp;}
function hpCap(){return hpMax()+(buffs.regen>0?50:0);}
function heal(v){const p=player;if(p.hp<hpMax())p.hp=Math.min(hpMax(),p.hp+v);}
function stamMax(){return 100+25*stats.stam;}
const dmgMul=()=>buffs.dmg>0?1.5:1;
function updateBuffs(dt){const p=player;p.maxHp=hpMax();for(const k in buffs)buffs[k]=Math.max(0,buffs[k]-dt);
  if(buffs.regen>0)p.hp=Math.min(hpCap(),p.hp+4*dt);else if(p.hp>hpMax())p.hp=Math.max(hpMax(),p.hp-3*dt);}
function hurtPlayer(d){if(state!=='play'||d<=0)return;const p=player;if(p.armor>0){const a=Math.min(p.armor,d*.75);p.armor-=a;d-=a;}p.hp-=d;p.hurtT=Math.max(p.hurtT,.25);}
// (addMoney lives in a later module; the old copy here was never used)
