// All transports use NetEndpoint. A reliable send requests ordered delivery.
// Unreliable state may be skipped or reordered. Acknowledgments, rather than
// the return from send(), tell the host what a guest has actually applied.
const NETQ=(()=>{try{return new URLSearchParams(location.search);}catch(e){return null;}})();
// Bump NET.ver whenever a packet layout changes. Both sides check the
// protocol and exact build before accepting gameplay. Keep test_contracts
// and test_snapshot in sync with the writer and reader.
// Protocol 7 separates fire from handbrake. Snapshots add deck height, ramps,
// vehicle motion, boat details and weather. Check the whole frame and the
// reconstructed entities before accepting a new baseline.
const NET={ver:7,shell:false,role:NETQ&&NETQ.get('mp2host')==='1'?'host':NETQ&&NETQ.get('mp2client')==='1'?'client':null,headless:!!(NETQ&&NETQ.get('nohost')==='1'),err:''};NET.shell=!!NET.role;// shell = the ?mp2=1 debug frames; phase 3 sets NET.role at runtime (v9rtc)
// A successful send means the transport accepted the message. Acknowledgments
// are separate, and a simulated packet can still be lost in transit.
const NET_BUSY=Symbol('channel busy'),NET_QUEUED=Symbol('queued for reliable delivery');
class NetEndpoint{
  constructor(name){
    this.name=name||'ep';this.open=false;this.closed=false;this._m=[];this._o=[];this._c=[];
    this.stats={tx:0,rx:0,txN:0,rxN:0,attempt:0,attemptN:0,failed:0,failedN:0,
      skipped:0,skippedN:0,queued:0,queuedN:0,buffered:0,peakBuffered:0,busyMs:0};
  }
  onmessage(f){this._m.push(f);}
  onopen(f){this._o.push(f);if(this.open)f();}
  onclose(f){this._c.push(f);}
  _emitOpen(){
    if(this.closed||this.open)return;
    this.open=true;
    for(const f of this._o)f();
  }
  _emitClose(){
    if(this.closed)return;
    this.closed=true;this.open=false;
    this._m.length=this._o.length=0;
    for(const f of this._c.splice(0))f();
  }
  _recv(buf,meta){
    if(this.closed)return;
    this.stats.rx+=buf.byteLength;this.stats.rxN++;
    for(const f of this._m)f(buf,meta||{});
  }
  send(buf,o){
    const s=this.stats,n=buf.byteLength,reliable=!!o?.reliable;
    s.attempt+=n;s.attemptN++;
    let result=false;
    if(this.open)try{result=this._send(buf,reliable);}catch(e){result=false;}
    if(result===NET_BUSY){
      s.skipped+=n;s.skippedN++;
      this.busyAt??=performance.now();
      s.busyMs=performance.now()-this.busyAt;
      return false;
    }
    if(result===false){s.failed+=n;s.failedN++;return false;}
    if(!reliable){this.busyAt=null;s.busyMs=0;}
    if(result===NET_QUEUED){s.queued+=n;s.queuedN++;}
    else{s.tx+=n;s.txN++;}
    return true;
  }
  _send(){return false;}
  close(){this._emitClose();}
}
// in-page link with latency / jitter / loss knobs (both ends in one realm; used by tests and as the reference transport)
NET.fakeLink=function(o){o=Object.assign({lat:40,jit:10,loss:0},o||{});const a=new NetEndpoint('fakeA'),b=new NetEndpoint('fakeB');const relT=new Map();
  const wire=(from,to)=>{from._send=(buf,rel)=>{if(!rel&&o.loss>0&&Math.random()*100<o.loss){from.stats.drop=(from.stats.drop|0)+1;return;}
    let t=performance.now()+Math.max(0,o.lat+(Math.random()*2-1)*o.jit);if(rel){t=Math.max(t,relT.get(from)||0);relT.set(from,t);}
    const copy=buf.slice(0);setTimeout(()=>{if(to.open)to._recv(copy,{reliable:rel});},Math.max(0,t-performance.now()));};
    from.close=()=>{from._emitClose();to._emitClose();};};
  wire(a,b);wire(b,a);a.knobs=b.knobs=o;setTimeout(()=>{a._emitOpen();b._emitOpen();},0);return[a,b];};
// link to the debug shell (parent page): the shell relays to the other frame and applies its latency/jitter/loss knobs
NET.parentLink=function(peer){const e=new NetEndpoint('parent:'+peer);e.peer=peer;e._send=(buf,rel)=>parent.postMessage({net:1,peer,rel,data:buf},'*');
  const receive=m=>{const d=m.data;if(m.source!==parent||!d||!d.net||d.peer!==peer)return;e._recv(d.data,{reliable:!!d.rel});};
  addEventListener('message',receive);
  e.onclose(()=>removeEventListener('message',receive));
  setTimeout(()=>e._emitOpen(),0);return e;};
