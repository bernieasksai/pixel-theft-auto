"""Network regressions using in-memory messages, fake tracks and offline channels."""

from browser import BrowserCase


# Expose pending permission requests and only the 20-second LAN deadline. No real
# media, browser permission prompts, ICE servers or room servers participate.
MIC = """
    MPS.lan = true;
    const requests = [], timers = [], stopped = [], schedule = window.setTimeout;
    window.setTimeout = (f, ms, ...args) => {
        if (ms !== 20000) return schedule(f, ms, ...args);
        timers.push(f);
        return -1;
    };
    Object.defineProperty(navigator, 'mediaDevices', {value: {
        getUserMedia: () => new Promise((resolve, reject) => requests.push({resolve, reject})),
    }});
    const grant = n => requests[n].resolve({
        getTracks: () => [0, 1].map(i => ({stop: () => stopped.push(n * 2 + i)}))
    });
"""

# Use an actual encoder and decoder with a loopback transport. The host and client
# remain separate state machines. Observe the exact acknowledgment in each input.
SNAPSHOTS = """
    startGame(true);
    const host = new NetEndpoint(), guest = new NetEndpoint();
    host._emitOpen(); guest._emitOpen();
    const P = netHostAddPeer('tester', host);
    P.q = netNewRemote(P);
    let frame, ack;
    host._send = data => { frame = data; };
    guest._send = data => {
        const r = new NR(data);
        r.u8(); r.u16(); ack = r.u32();
    };
    NETC.ep = guest; NETC.welcomed = true;
    const snapshot = (tick, base, label) => {
        NETH.tick = tick; P.ack = base;
        P.q.mpG.prompts = {E: {label}};
        netHostSnap(P);
        return frame;
    };
    const deliver = bytes => {
        netClientRecv(bytes);
        netClientSend();
        return [NETC.last, NETC.bad, ack, prompts.E?.label, NETC.states.size];
    };
"""

CHANNELS = """
    const fast = {readyState: 'open', bufferedAmount: 0, sent: [],
                  send(bytes) {this.sent.push(bytes);}, close() {this.readyState = 'closed';}};
    const reliable = {...fast, sent: []};
    const conn = {
        open: true, peer: 'fake', bufferSize: 0, dataChannel: reliable,
        peerConnection: {createDataChannel: () => fast},
        on() {}, send: bytes => reliable.send(bytes), close() {this.open = false;}
    };
    const ep = mpsConnEndpoint(conn);
"""


class ConnectionTests(BrowserCase):
    def test_microphone_timeout_refusal_and_success(self):
        result = self.open_game().evaluate("async () => {" + MIC + """
            const late = mpsLanPrime();
            timers[0]();
            await late;
            grant(0);
            await Promise.resolve();
            const denied = mpsLanPrime();
            requests[1].reject(new Error('refused'));
            await denied;
            const afterDenial = MPS.lanOk;
            const ok = mpsLanPrime();
            grant(2);
            await ok;
            return [stopped, afterDenial, MPS.lanOk, !!MPS.lanStream];
        }""")
        self.assertEqual(result, [[0, 1, 4, 5], False, True, False])

    def test_manual_permission_superseded_and_page_exit(self):
        result = self.open_game("&lanhold=1").evaluate("async () => {" + MIC + """
            const old = mpsLanPrime(), current = mpsLanPrime();
            grant(1);
            await current;
            const held = MPS.lanStream;
            grant(0);
            await old;
            const before = [stopped.slice(), MPS.lanStream === held];
            window.dispatchEvent(new Event('pagehide'));
            const onExit = [stopped.slice(), !!MPS.lanStream];
            const cancelled = mpsLanPrime();
            mpsLanRelease();
            grant(2);
            await cancelled;
            await Promise.resolve();
            return [before, onExit, stopped, !!MPS.lanStream];
        }""")
        self.assertEqual(result, [[[0, 1], True], [[0, 1, 2, 3], False],
                                  [0, 1, 2, 3, 4, 5], False])

    def test_invalid_snapshot_keeps_previous_frame_until_full_refresh(self):
        result = self.open_game().evaluate("() => {" + SNAPSHOTS + """
            const first = snapshot(3, 0, 'safe');
            const start = deliver(first);
            const damaged = snapshot(6, 3, 'invalid');
            const data = new Uint8Array(damaged);
            data[data.length - 1] ^= 1;
            const bad = deliver(damaged);
            const inFlight = deliver(snapshot(9, 3, 'delta'));
            const full = deliver(snapshot(12, 0, 'new'));
            const stale = deliver(first);
            const resumed = deliver(snapshot(15, 12, 'next'));
            return [start, bad, inFlight, full, stale, resumed, NETC.desync, NETC.hashOk];
        }""")
        self.assertEqual(result, [[3, 0, 3, "safe", 1], [3, 1, 0, "safe", 1],
                                  [3, 1, 0, "safe", 1], [12, 0, 12, "new", 2],
                                  [12, 0, 12, "new", 2], [15, 0, 15, "next", 3], 1, 3])

    def test_truncated_frame_and_missing_base(self):
        result = self.open_game().evaluate("() => {" + SNAPSHOTS + """
            deliver(snapshot(3, 0, 'safe'));
            const truncated = deliver(snapshot(6, 3, 'incomplete').slice(0, -1));
            const reset = deliver(snapshot(9, 0, 'whole'));
            const missing = snapshot(12, 9, 'missing');
            new DataView(missing).setUint32(5, 6, true);
            const gap = deliver(missing);
            const extra = snapshot(15, 0, 'trailing');
            const padded = new Uint8Array(extra.byteLength + 1);
            padded.set(new Uint8Array(extra));
            return [truncated, reset, gap, deliver(padded.buffer), NETC.stats.err];
        }""")
        self.assertEqual(result, [[3, 1, 0, "safe", 1], [9, 0, 9, "whole", 2],
                                  [9, 1, 0, "whole", 2], [9, 1, 0, "whole", 2], 3])

    def test_stale_welcome_and_handshake_deadline(self):
        result = self.open_game().evaluate("""() => {
            startGame(true);
            const old = new NetEndpoint(), current = new NetEndpoint();
            old._emitOpen(); current._emitOpen();
            MPS.role = 'client'; MPS.transport = 'bridge';
            mpsClientUp(old);
            const delayed = old._m[0];
            mpsClientUp(current);
            const w = new NW();
            w.u8(NM.welcome); w.u8(NET.ver); w.u8(2); w.vu(100);
            w.u32(_simSeed); w.u32(22); w.u8(0); w.str('ACDEF');
            w.str(BUILD_ID); w.str(GAME_VERSION);
            delayed(w.out());
            const before = [old.open, NETC.welcomed, MPS.state];
            NETC.helloAt = performance.now() - HB.timeout - 1;
            hbGuestCheck();
            return [before, current.open, MPS.state, MPS.reconnect.on];
        }""")
        self.assertEqual(result, [[False, False, "joining"], False, "reconnecting", True])

    def test_silent_connections_do_not_claim_seats_or_rejoin_reservations(self):
        result = self.open_game().evaluate("""() => {
            window.PTA_BRIDGE_OUT = () => {};
            PTA_MP.host({transport: 'bridge', room: 'ACDEF'});
            for (const id of ['one', 'two', 'silentA', 'silentB', 'three']) {
                PTA_BRIDGE.open(id);
                const p = NETH.peers.get(id);
                if (id.startsWith('silent')) {
                    p.t0 -= HB.timeout + 1;
                    continue;
                }
                const hello = new NW();
                hello.u8(NM.hello); hello.u8(NET.ver); hello.u16(640); hello.u16(360);
                hello.str(id); hello.str(id); hello.str(BUILD_ID); hello.str(GAME_VERSION);
                p.ep._recv(hello.out());
            }
            const slots = players.map(p => p.mpSlot);
            hbHostCheck();
            return [slots, [...NETH.peers.keys()], NETH.left.size, MPS.failedJoins, NET.err];
        }""")
        self.assertEqual(result, [[0, 1, 2, 3], ["one", "two", "three"], 0, 2, ""])

    def test_pressure_on_fast_and_fallback_channels_preserves_actions(self):
        result = self.open_game().evaluate("() => {" + CHANNELS + """
            startGame(true);
            NETC.ep = ep; NETC.welcomed = true;
            fast.bufferedAmount = 9 * 1024 * 1024;
            NETC.ec = 5;
            for (let i = 0; i < 120; i++) netClientSend();
            fast.readyState = 'closed'; reliable.bufferedAmount = fast.bufferedAmount;
            NETC.rc = 3; NETC.wc = 7;
            for (let i = 0; i < 120; i++) netClientSend();
            const skipped = [fast.sent.length, reliable.sent.length, NETC.tx.length, ep.stats.skippedN];
            ep.send(new Uint8Array([NM.event]).buffer, {reliable: true});
            reliable.bufferedAmount = 0; NETC.last = 543;
            netClientSend();
            const r = new NR(reliable.sent.at(-1));
            const input = [r.u8(), r.u16(), r.u32()];
            r.u8(); r.u16();
            return [skipped, reliable.sent.length, input, r.u8(), r.u8(), r.u8(), ep.stats.txN];
        }""")
        self.assertEqual(result, [[0, 0, 0, 240], 2, [3, 1, 543], 5, 3, 7, 2])

    def test_failed_sends_do_not_publish_history_or_inflate_traffic(self):
        result = self.open_game().evaluate("() => {" + SNAPSHOTS + CHANNELS + """
            fast.send = () => {throw new Error('channel closed');};
            for (let i = 0; i < 10; i++) ep.send(new ArrayBuffer(512));
            const stats = [ep.stats.tx, ep.stats.txN, ep.stats.failed, ep.stats.failedN];
            P.ep = ep;
            snapshot(3, 0, 'first');
            const failed = [P.hist.size, P.tx.length, NETH.stats.snaps];
            fast.send = bytes => fast.sent.push(bytes);
            snapshot(6, 0, 'second');
            fast.bufferedAmount = 9 * 1024 * 1024;
            snapshot(9, 6, 'third');
            fast.bufferedAmount = 0;
            snapshot(12, 6, 'fourth');
            const r = new NR(fast.sent.at(-1));
            return [stats, failed, [...P.hist.keys()], P.tx.length, NETH.stats.snaps,
                    [r.u8(), r.u32(), r.u32()]];
        }""")
        self.assertEqual(result, [[0, 0, 5120, 10], [0, 0, 0], [6, 12], 2, 2, [4, 12, 6]])

    def test_peer_timeout_closes_every_link_and_never_redials_after_id_lookup(self):
        # Use the embedded PeerJS implementation with fake signaling. The
        # connection list really shrinks as each duplicate closes.
        result = self.open_game().evaluate("""async () => {
            const sockets = [], deadlines = [], lookups = [], schedule = window.setTimeout;
            window.WebSocket = class {
                constructor(url) {this.id = new URL(url).searchParams.get('id'); sockets.push(this);}
                close() {this.closed = true;}
            };
            window.fetch = () => new Promise(resolve => lookups.push(resolve));
            window.setTimeout = (fn, ms, ...args) => {
                if (ms !== 12000) return schedule(fn, ms, ...args);
                deadlines.push(fn);
                return -1;
            };
            await mpsLoadPeer();
            MPS.role = 'client'; MPS.room = 'ACDEF';
            const dial = mpsDial(false);
            await Promise.resolve();
            const peer = MPS.peer, closed = [];
            for (const id of ['old', 'duplicate']) {
                peer._addConnection('same', {
                    peer:'same', connectionId:id,
                    close() {closed.push(id); peer._removeConnection(this);}
                });
            }
            deadlines.shift()();
            await dial;
            const expired = [peer.destroyed, !MPS.peer, MPS.state, closed];
            for (const resolve of lookups) resolve({status:200, text:()=>'late-id'});
            await new Promise(resolve => schedule(resolve, 0));
            const afterLate = [lookups.length, sockets.length, sockets.every(s => s.closed)];
            const next = mpsDial(false);
            await Promise.resolve();
            const retry = [MPS.peer !== peer, sockets.length, new Set(sockets.map(s=>s.id)).size];
            deadlines.shift()();
            await next;
            return [expired, afterLate, retry, sockets.every(s => s.closed)];
        }""")
        self.assertEqual(result, [[True, True, "error", ["old", "duplicate"]],
                                  [0, 1, True], [True, 2, 2], True])

    def test_manual_channels_apply_same_pressure_limit_and_close_once(self):
        result = self.open_game().evaluate("() => {" + CHANNELS + """
            const closes = [];
            window.RTCPeerConnection = class {
                createDataChannel(name) {return name === 'ptar' ? reliable : fast;}
                close() {closes.push('closed');}
            };
            const manual = mpsManualEndpoint(), buf = new ArrayBuffer(512);
            reliable.onopen();
            fast.bufferedAmount = 9 * 1024 * 1024;
            manual.send(buf);
            fast.readyState = 'closed';
            reliable.bufferedAmount = fast.bufferedAmount;
            manual.send(buf);
            manual.send(buf, {reliable:true});
            reliable.bufferedAmount = 0;
            manual.send(buf);
            manual.close(); manual.close();
            return [fast.sent.length, reliable.sent.length, manual.stats.skippedN,
                    manual.stats.txN, closes];
        }""")
        self.assertEqual(result, [0, 2, 2, 2, ["closed"]])

    def test_queued_reliable_traffic_and_closed_links_have_separate_counters(self):
        result = self.open_game().evaluate("() => {" + CHANNELS + """
            fast.readyState = 'closed';
            conn.send = () => {conn.bufferSize++;};
            ep.send(new ArrayBuffer(25), {reliable:true});
            ep.send(new ArrayBuffer(14));
            ep.close();
            ep.send(new ArrayBuffer(18), {reliable:true});
            const s = ep.stats;
            return [s.tx, s.attempt, s.queued, s.skipped, s.failed];
        }""")
        self.assertEqual(result, [0, 57, 25, 14, 18])
