// v9net (p2a / MP phase 2): transport interface, packed snapshots with acked deltas + interest management,
// host-authoritative sim with networked remote players, and a naive snapshot-rendering client.
//   Roles come from the URL (set by the ?mp2=1 debug shell, see v9shell): mp2host=1 / mp2client=1, nohost=1 = host without a
//   player of its own. With no role (normal play) nothing in here runs: every hook falls straight through.
// ---------------------------------------------------------------- transport interface
// Every transport (this in-page fake link and the parent-frame link now; WebRTC/PeerJS in phase 3; a Node WebSocket in phase 6)
// is an Endpoint: send(bytes,{reliable}) / onmessage(fn(bytes,{reliable})) / onopen(fn) / onclose(fn) / close() / stats.
// reliable = ordered and never dropped; unreliable = may be dropped or reordered (latest wins).
const NETQ=(()=>{try{return new URLSearchParams(location.search);}catch(e){return null;}})();
// NET.ver IS THE WIRE PROTOCOL VERSION. Bump it on ANY change to what goes over the wire: input packet (netClientSend / netHostRecv),
// snapshot (netSelf, netPlayers, netHostSnap, netSpawn / netUpd and their readers), welcome / hello / reject. Hosts reject a different
// version at hello, guests double-check it in welcome. gta2test/netlayout.js hashes those functions and fails when the layout changed
// without a bump (update gta2test/net_layout.json together with NET.ver).
// v6 adds the swim bits to both player records and a breath byte to the swimming guest's record.
const NET={ver:6,shell:false,role:NETQ&&NETQ.get('mp2host')==='1'?'host':NETQ&&NETQ.get('mp2client')==='1'?'client':null,headless:!!(NETQ&&NETQ.get('nohost')==='1'),err:''};NET.shell=!!NET.role;// shell = the ?mp2=1 debug frames; phase 3 sets NET.role at runtime (v9rtc)
class NetEndpoint{constructor(name){this.name=name||'ep';this.open=false;this._m=[];this._o=[];this._c=[];this.stats={tx:0,rx:0,txN:0,rxN:0};}
  onmessage(f){this._m.push(f);}onopen(f){this._o.push(f);if(this.open)f();}onclose(f){this._c.push(f);}
  _emitOpen(){this.open=true;for(const f of this._o)f();}_emitClose(){this.open=false;for(const f of this._c)f();}
  _recv(buf,meta){this.stats.rx+=buf.byteLength;this.stats.rxN++;for(const f of this._m)f(buf,meta||{});}
  send(buf,o){this.stats.tx+=buf.byteLength;this.stats.txN++;this._send(buf,!!(o&&o.reliable));}
  _send(){}close(){this._emitClose();}}
// in-page link with latency / jitter / loss knobs (both ends in one realm; used by tests and as the reference transport)
NET.fakeLink=function(o){o=Object.assign({lat:40,jit:10,loss:0},o||{});const a=new NetEndpoint('fakeA'),b=new NetEndpoint('fakeB');const relT=new Map();
  const wire=(from,to)=>{from._send=(buf,rel)=>{if(!rel&&o.loss>0&&Math.random()*100<o.loss){from.stats.drop=(from.stats.drop|0)+1;return;}
    let t=performance.now()+Math.max(0,o.lat+(Math.random()*2-1)*o.jit);if(rel){t=Math.max(t,relT.get(from)||0);relT.set(from,t);}
    const copy=buf.slice(0);setTimeout(()=>{if(to.open)to._recv(copy,{reliable:rel});},Math.max(0,t-performance.now()));};
    from.close=()=>{from._emitClose();to._emitClose();};};
  wire(a,b);wire(b,a);a.knobs=b.knobs=o;setTimeout(()=>{a._emitOpen();b._emitOpen();},0);return[a,b];};
// link to the debug shell (parent page): the shell relays to the other frame and applies its latency/jitter/loss knobs
NET.parentLink=function(peer){const e=new NetEndpoint('parent:'+peer);e.peer=peer;e._send=(buf,rel)=>{try{parent.postMessage({net:1,peer,rel,data:buf},'*');}catch(x){}};
  addEventListener('message',m=>{const d=m.data;if(m.source!==parent||!d||!d.net||d.peer!==peer)return;e._recv(d.data,{reliable:!!d.rel});});setTimeout(()=>e._emitOpen(),0);return e;};
