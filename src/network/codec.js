// ---------------------------------------------------------------- byte packing
class NW{constructor(n){this.b=new Uint8Array(n||256);this.n=0;}
  _g(k){if(this.n+k>this.b.length){const nb=new Uint8Array(Math.max(this.b.length*2,this.n+k+64));nb.set(this.b);this.b=nb;}}
  u8(v){this._g(1);this.b[this.n++]=v&255;}u16(v){this._g(2);v&=65535;this.b[this.n++]=v&255;this.b[this.n++]=v>>>8;}
  i16(v){v=Math.max(-32768,Math.min(32767,Math.round(v)));this.u16(v<0?v+65536:v);}u32(v){v=v>>>0;this.u16(v&65535);this.u16(v>>>16);}
  vu(v){v=Math.max(0,Math.floor(v));while(v>=128){this.u8((v&127)|128);v=Math.floor(v/128);}this.u8(v);}
  str(s){const e=new TextEncoder().encode(String(s).slice(0,120));this.vu(e.length);this._g(e.length);this.b.set(e,this.n);this.n+=e.length;}
  raw(u){this._g(u.length);this.b.set(u,this.n);this.n+=u.length;}rgb(c){const v=netRGB(c);this.u8(v>>16);this.u8(v>>8);this.u8(v);}
  out(){return this.b.slice(0,this.n).buffer;}key(){let s='';for(let i=0;i<this.n;i++)s+=String.fromCharCode(this.b[i]);return s;}}
class NR{constructor(buf){this.b=new Uint8Array(buf);this.n=0;}u8(){return this.b[this.n++];}u16(){const v=this.b[this.n]|(this.b[this.n+1]<<8);this.n+=2;return v;}
  i16(){const v=this.u16();return v>=32768?v-65536:v;}u32(){return this.u16()+this.u16()*65536;}
  vu(){let v=0,m=1,c;do{c=this.u8();v+=(c&127)*m;m*=128;}while(c&128);return v;}
  str(){const l=this.vu();const s=new TextDecoder().decode(this.b.subarray(this.n,this.n+l));this.n+=l;return s;}
  rgb(){const r=this.u8(),g=this.u8(),b=this.u8();return'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');}
  sub(n0){let s='';for(let i=n0;i<this.n;i++)s+=String.fromCharCode(this.b[i]);return s;}}
function netRGB(c){c=String(c||'');if(c[0]==='#'){if(c.length===4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const v=parseInt(c.slice(1,7),16);if(!isNaN(v))return v;}return 0x808080;}
const NQ=v=>Math.max(0,Math.min(65535,Math.round(v*4)));          // world px at 1/4 px (world is ~7,000 px)
const NA8=a=>Math.round((((a%TAU)+TAU)%TAU)/TAU*256)&255,NA16=a=>Math.round((((a%TAU)+TAU)%TAU)/TAU*65536)&65535;
const NCT=Object.keys(CAR_TYPES);
// message types
const NM={hello:1,welcome:2,input:3,snap:4,event:5,ping:6,reject:7};
const NET_REJ={1:'ROOM IS FULL (4 PLAYERS MAX)',2:'YOU AND THE HOST ARE ON DIFFERENT VERSIONS OF THE GAME. RELOAD THIS PAGE TO GET THE LATEST VERSION. IF IT HAPPENS AGAIN, ASK THE HOST TO RELOAD THEIR PAGE TOO.',3:'THE HOST REMOVED YOU FROM THE GAME',4:'YOU REJOINED FROM ANOTHER TAB',5:'THE HOST STARTED A NEW GAME. TAP TRY AGAIN TO JOIN IT.'};
// order-independent snapshot checksum (both ends compute it over the decoded entity set -> desync indicator)
function netH(id,key){let h=(2166136261^id)>>>0;for(let i=0;i<key.length;i++){h^=key.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h;}
// Protocol 7. The entity hash detects bad delta reconstruction, while these
// bytes also cover the player records, weather, prompts and spawn metadata.
function netFrameHash(bytes,n){
  let h=0;
  for(let i=0;i<n;i++)h=Math.imul(h^bytes[i],16777619);
  return h>>>0;
}

// The normal street level adds no bytes. A garage deck adds one, a ramp adds
// a height byte in .002 increments, and a roof jump also carries its phase.
function netDeckFlag(e){return e.lvl||e._rmp||e._fly||e._gz?64:0;}
function netWriteDeck(e,w){
  if(!netDeckFlag(e))return;
  const level=e.lvl|0,ramp=e._rmp?e._rmp.lo+1:0,flight=e._fly;
  const z=e._gz??GAR.H[level],custom=ramp||flight||Math.abs(z-GAR.H[level])>.001;
  w.u8(level|(ramp<<2)|(custom?16:0)|(flight?32:0));
  if(custom)w.u8(clamp(Math.round(z*500),0,255));
  if(flight)w.u8(netUnit(flight.t/flight.T));
}
function netReadDeck(o,r,flags){
  const d=flags&64?r.u8():0;
  o.lvl=d&3;o.ramp=(d>>2)&3;
  o.gz=d&16?r.u8()/500:GAR.H[o.lvl]||0;
  o.flight=d&32?r.u8()/255:null;
}
function netUnit(v){return clamp(Math.round(v*255),0,255);}
const NET_WEATHER=['clear','cloudy','shower','storm'];
function netWriteWeather(w){
  // Always send the current conditions. A lost transition repairs itself on
  // the next snapshot. Dry, clear skies cost just two bytes per guest.
  const effects=WX.cloud+WX.rain+WX.wet+WX.pud+WX.light+WX.mask>.001;
  const flash=WX.flash>0,bolt=flash&&WX.bolt&&WX.flashT<.22;
  w.u8(NET_WEATHER.indexOf(WX.st)|(effects?4:0)|(flash?8:0)|(bolt?16:0)|(WX.held?32:0));
  w.u8(clamp(Math.round(WX.left),0,255));
  if(effects){
    w.u8(netUnit(WX.cloud));w.u8(netUnit(WX.rain));w.u8(netUnit(WX.wet));
    w.u8(netUnit(WX.pud));w.u8(netUnit(WX.light));w.u8(netUnit(WX.mask));
  }
  if(flash){w.u8(netUnit(WX.flash));w.u8(netUnit(WX.flashT));}
  if(bolt){
    w.u8(netUnit(WX.bolt.x));w.u8(netUnit(WX.bolt.y));w.u8(netUnit(WX.bolt.d));w.u32(WX.bolt.seed);
  }
}
function netReadWeather(r){
  const f=r.u8(),w={st:NET_WEATHER[f&3],left:r.u8(),held:!!(f&32),
    cloud:0,rain:0,wet:0,pud:0,light:0,mask:0,flash:0,flashT:9,bolt:null};
  if(f&4){
    w.cloud=r.u8()/255;w.rain=r.u8()/255;w.wet=r.u8()/255;
    w.pud=r.u8()/255;w.light=r.u8()/255;w.mask=r.u8()/255;
  }
  if(f&8){w.flash=r.u8()/255;w.flashT=r.u8()/255;}
  if(f&16)w.bolt={x:r.u8()/255,y:r.u8()/255,d:r.u8()/255,seed:r.u32()};
  return w;
}

// ---------------------------------------------------------------- entity records
// A vehicle can be converted into a tow truck or repainted under the same
// entity ID. Refresh its spawn record in either case, even if it has not moved.
function netSpawnKey(k,e){
  if(k!==1)return String.fromCharCode(k);
  const rgb=netRGB(e.color);
  return String.fromCharCode(k,Math.max(0,NCT.indexOf(e.type)),rgb&65535,rgb>>>16);
}
function netDrv(c){
  return c.driver==='ai'||c.driver==='boatai'?1:c.driver==='cop'||c.driver==='copboat'?2:c.driver==='player'?3:0;
}
function netUpd(kind,e,w){
  if(kind===1){
    w.u16(NQ(e.x));w.u16(NQ(e.y));w.u16(NA16(e.a));
    w.u8(clamp(Math.round(e.hp/(e.maxHp||100)*255),0,255));
    // Two signed 11-bit speeds (px/s) and a throttle direction fit in
    // three bytes. A stationary, unpowered vehicle omits all three.
    const vx=clamp(Math.round(e.vx||0),-1024,1023),vy=clamp(Math.round(e.vy||0),-1024,1023);
    const throttle=e.th>0?1:e.th<0?2:0;
    const motion=(vx&2047)|((vy&2047)<<11)|(throttle<<22);
    w.u8((e.wreck?1:0)|(e.siren?2:0)|(netDrv(e)<<2)|(e.braking?16:0)|
      (e.fire>0?32:0)|netDeckFlag(e)|(motion?128:0));
    netWriteDeck(e,w);
    if(motion){w.u16(motion);w.u8(motion>>>16);}
  }
  else if(kind===2){
    w.u16(NQ(e.x));w.u16(NQ(e.y));w.u8(NA8(e.a));
    w.u8((e.dead?1:0)|(e.cop?2:0)|(e.hostile?4:0)|(e.down>0||e.ko?8:0)|
      (e.swim?16:0)|(e.gun?32:0)|netDeckFlag(e));
    netWriteDeck(e,w);w.u8(Math.floor((e.walk||0)*8)&255);
  }
  else if(kind===3){w.u16(NQ(e.x));w.u16(NQ(e.y));w.i16((e.vx||0)/2);w.i16((e.vy||0)/2);}
  else{w.u16(NQ(e.x));w.u16(NQ(e.y));}}
function netSpawn(kind,e,w){if(kind===1){w.u8(Math.max(0,NCT.indexOf(e.type)));w.rgb(e.color);if(BP5[e.type])w.rgb(e.trim||'#ef4954');}
  else if(kind===2){w.str(e.kind||'ped');w.rgb(e.skin);w.rgb(e.shirt);w.rgb(e.pants);w.rgb(e.hair);}
  else if(kind===4)w.str(e.type||'cash');}
function netReadSpawn(kind,r,o){if(kind===1){o.type=NCT[r.u8()]||'sedan';o.color=r.rgb();o.boat=!!BP5[o.type];if(o.boat)o.trim=r.rgb();}else if(kind===2){o.kindS=r.str();o.skin=r.rgb();o.shirt=r.rgb();o.pants=r.rgb();o.hair=r.rgb();}else if(kind===4)o.type=r.str();}
function netReadUpd(kind,r,o){
  if(kind===1){
    o.x=r.u16()/4;o.y=r.u16()/4;o.a=r.u16()/65536*TAU;o.hp=r.u8()/255;
    const f=r.u8();o.wreck=!!(f&1);o.siren=!!(f&2);o.drv=(f>>2)&3;o.braking=!!(f&16);o.fire=!!(f&32);
    netReadDeck(o,r,f);
    const motion=f&128?r.u16()|(r.u8()<<16):0;
    // Sign-extend each packed component, leaving the throttle bits out.
    o.vx=(motion<<21)>>21;o.vy=(motion<<10)>>21;
    o.th=motion>>22===1?1:motion>>22===2?-1:0;
  }
  else if(kind===2){
    o.x=r.u16()/4;o.y=r.u16()/4;o.a=r.u8()/256*TAU;
    const f=r.u8();o.dead=!!(f&1);o.cop=!!(f&2);o.hostile=!!(f&4);
    o.down=!!(f&8);o.swim=!!(f&16);o.gun=!!(f&32);
    netReadDeck(o,r,f);o.walk=r.u8()/8;
  }
  else if(kind===3){o.x=r.u16()/4;o.y=r.u16()/4;o.vx=r.i16()*2;o.vy=r.i16()*2;}else{o.x=r.u16()/4;o.y=r.u16()/4;}}
const NET_SLOTCOL=['#ffe040','#4fb4ff','#ff6ad0','#7dff7a'];
