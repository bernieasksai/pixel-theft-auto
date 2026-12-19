// ---------------------------------------------------------------- PeerJS: lazy, from the embedded copy (no network needed to load it)
function mpsLoadPeer(){if(window.Peer)return Promise.resolve();return new Promise((res,rej)=>{const t=document.getElementById('pta-peerjs');if(!t||!t.textContent){rej(new Error('PeerJS not embedded'));return;}
  const fin=()=>window.Peer?res():rej(new Error('PeerJS did not start'));
  try{const u=URL.createObjectURL(new Blob([t.textContent],{type:'text/javascript'})),s=document.createElement('script');s.src=u;s.onload=fin;s.onerror=()=>{try{(0,eval)(t.textContent);}catch(e){}fin();};document.head.appendChild(s);}
  catch(e){try{(0,eval)(t.textContent);}catch(x){}fin();}});}
function mpsPeerOpts(){const o={debug:0,config:MPS_ICE},b=RTCQ&&RTCQ.get('broker');if(b){const m=/^([^:\/]+)(?::(\d+))?(\/.*)?$/.exec(b);if(m){o.host=m[1];o.port=+(m[2]||443);o.secure=o.port===443;if(m[3])o.path=m[3];}}return o;}
// ---------------------------------------------------------------- endpoints
// WebRTC via a PeerJS DataConnection (reliable) + a negotiated unreliable channel on the same RTCPeerConnection
function mpsConnEndpoint(conn){const e=new NetEndpoint('rtc:'+conn.peer);let u=null;e.kind='webrtc';e.conn=conn;try{if(conn.dataChannel)MPS_DG.ch=conn.dataChannel;}catch(x){}
  const mkU=()=>{try{const pc=conn.peerConnection;u=pc.createDataChannel('ptau',{negotiated:true,id:900,ordered:false,maxRetransmits:0});u.binaryType='arraybuffer';
    u.onmessage=m=>{const b=mpsAB(m.data);if(b&&e.open)e._recv(b,{reliable:false});};}catch(x){u=null;mpsLog('no unreliable channel: '+x);}};
  e._send=(buf,rel)=>{try{if(!rel&&u&&u.readyState==='open'){u.send(buf);return;}if(conn.open)conn.send(buf);}catch(x){}};
  conn.on('data',d=>{const b=mpsAB(d);if(b&&e.open)e._recv(b,{reliable:true});});
  const down=()=>{if(e.open)e._emitClose();};conn.on('close',down);conn.on('error',down);
  e.close=()=>{try{conn.close();}catch(x){}down();};e.unrel=()=>!!(u&&u.readyState==='open');
  const go=()=>{mkU();e._emitOpen();};if(conn.open)go();else conn.on('open',go);return e;}
// copy-paste: our own RTCPeerConnection with two negotiated channels (0 reliable, 1 unreliable)
function mpsManualEndpoint(){const pc=new RTCPeerConnection(MPS_ICE),r=pc.createDataChannel('ptar',{negotiated:true,id:0,ordered:true}),u=pc.createDataChannel('ptau',{negotiated:true,id:1,ordered:false,maxRetransmits:0});
  r.binaryType=u.binaryType='arraybuffer';MPS_DG.ch=r;const e=new NetEndpoint('manual');e.kind='manual';e.pc=pc;
  e._send=(b,rel)=>{try{const c=(rel||u.readyState!=='open')?r:u;if(c.readyState==='open')c.send(b);}catch(x){}};
  r.onmessage=m=>{const b=mpsAB(m.data);if(b)e._recv(b,{reliable:true});};u.onmessage=m=>{const b=mpsAB(m.data);if(b)e._recv(b,{reliable:false});};
  r.onopen=()=>e._emitOpen();r.onclose=()=>{if(e.open)e._emitClose();};e.close=()=>{try{pc.close();}catch(x){}if(e.open)e._emitClose();};e.unrel=()=>u.readyState==='open';return e;}
function mpsGather(pc,ms){return new Promise(res=>{if(pc.iceGatheringState==='complete')return res();let srflx=false,last=performance.now(),done=false;const t0=performance.now();
  const fin=why=>{if(done)return;done=true;clearInterval(w);dgStep('address search '+why+' ('+dgSdpCount(pc.localDescription&&pc.localDescription.sdp)+' in code)');res();};
  pc.addEventListener('icecandidate',e=>{last=performance.now();if(e.candidate&&/ typ (srflx|relay) /.test(e.candidate.candidate||''))srflx=true;if(!e.candidate)fin('complete');});
  pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete')fin('complete');});
  const w=setInterval(()=>{const n=performance.now();if(srflx&&n-last>2500)fin('done (public address found)');else if(n-t0>ms)fin('stopped after '+Math.round(ms/1000)+' s');},250);});}
