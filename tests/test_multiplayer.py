"""Exercise local seats and the shipping client/host protocol without a broker."""

import math

from browser import BrowserCase


def relay(source, target, sender, ticks):
    """Step one page, then deliver its real bridge frames in order to the other."""
    frames = source.evaluate("n => { __game.tick(n); return outbox.splice(0); }", ticks)
    target.evaluate("""([sender, frames]) => {
        for (const [channel, data] of frames) PTA_BRIDGE.recv(sender, channel, data);
    }""", [sender, frames])
    return frames


class MultiplayerTests(BrowserCase):
    def test_local_p2_moves_without_navigating_p1_phone(self):
        page = self.open_game("&p2=1")
        page.evaluate("startGame(true); __game.tick(3)")
        page.keyboard.press("c")
        self.assertTrue(page.evaluate("phone.open"))
        selected, y = page.evaluate("[phone.sel, players[1].y]")
        page.keyboard.down("ArrowDown")
        page.evaluate("__game.tick(6)")
        page.keyboard.up("ArrowDown")
        self.assertGreater(page.evaluate("players[1].y"), y)
        self.assertEqual(page.evaluate("phone.sel"), selected)
        page.keyboard.press("s")
        self.assertNotEqual(page.evaluate("phone.sel"), selected)

    def test_local_driver_keeps_the_seat_until_exit(self):
        page = self.open_game("&p2=1")
        page.evaluate("""() => {
            startGame(true);
            const car = cars.find(c => c.type === 'sport' && !c.driver && !c.wreck);
            for (const p of players) { p.x = car.x; p.y = car.y; }
            __game.tick(2);
        }""")

        def seats_after(key):
            # P2's slash is sampled by the simulation while the key is down.
            page.keyboard.down(key)
            page.evaluate("__game.tick(1)")
            page.keyboard.up(key)
            return page.evaluate("""() => {
                __game.tick(1);
                return players.map(p => p.inCar?.type ?? null);
            }""")

        self.assertEqual(seats_after("/"), [None, "sport"])
        self.assertEqual(seats_after("e"), [None, "sport"])
        self.assertEqual(seats_after("/"), [None, None])
        self.assertEqual(seats_after("e"), ["sport", None])
        self.assertEqual(page.evaluate("MP.err"), "")

    def bridge_page(self):
        page = self.open_game()
        page.evaluate("""() => {
            window.outbox = [];
            window.PTA_BRIDGE_OUT = (peer, channel, data) => outbox.push([channel, data]);
        }""")
        return page

    def test_guest_drives_with_playing_host(self):
        self.check_drive(screen_only=False)

    def test_guest_drives_with_screen_only_host(self):
        self.check_drive(screen_only=True)

    def check_drive(self, screen_only):
        host, guest = self.bridge_page(), self.bridge_page()
        host.evaluate("""nohost => {
            PTA_MP.host({transport: 'bridge', room: 'ACDEF', nohost});
            __game.tick(1);  // Release the local seat on a screen-only host.
        }""", screen_only)
        guest.evaluate("PTA_MP.join('ACDEF', {transport: 'bridge'})")
        self.assertEqual(guest.evaluate("outbox.splice(0)"), [[-1, "ACDEF"]])
        host.evaluate("PTA_BRIDGE.open('guest')")
        guest.evaluate("PTA_BRIDGE.open('host')")
        hello = relay(guest, host, "guest", 1)

        # Set up the scene. The guest must enter and drive through keyboard input.
        actor, car, x, y = host.evaluate("""() => {
            const q = NETH.peers.get('guest').q;
            const c = cars.find(c => c.type === 'sport' && !c.driver && !c.wreck);
            q.x = c.x; q.y = c.y;
            return [q.eid, c.eid, c.x, c.y];
        }""")
        relay(host, guest, "host", 3)
        status = guest.evaluate("PTA_MP.status()")
        self.assertEqual(status["state"], "connected")
        self.assertEqual(status["hostHasPlayer"], not screen_only)
        self.assertEqual(status["me"]["slot"], 0 if screen_only else 1)
        self.assertEqual(status["me"]["eid"], actor)
        relay(guest, host, "guest", 1)
        guest.keyboard.press("e")
        relay(guest, host, "guest", 1)
        relay(host, guest, "host", 3)
        guest.keyboard.down("w")
        relay(guest, host, "guest", 1)
        self.assertEqual(guest.evaluate("player.inCar?.eid"), car)
        for _ in range(6):
            relay(host, guest, "host", 3)
            relay(guest, host, "guest", 3)
        guest.keyboard.up("w")
        relay(guest, host, "guest", 1)

        for page, driver in ((host, "NETH.peers.get('guest').q"), (guest, "player")):
            self.assertEqual(page.evaluate("[MP.err, NET.err]"), ["", ""])
            eid, end_x, end_y = page.evaluate(
                f"() => {{ const c = {driver}.inCar; return [c.eid, c.x, c.y]; }}"
            )
            self.assertEqual(eid, car)
            self.assertGreater(math.hypot(end_x - x, end_y - y), 1)
        self.assertFalse(host.evaluate("!!NETH.peers.get('guest').q.mpIn.up"))
        self.assertGreater(guest.evaluate("NETC.stats.snaps"), guest.evaluate("NETC.stats.full"))
        self.assertEqual(guest.evaluate("[NETC.stats.err, NETC.desync]"), [0, 0])
        self.assertEqual(guest.evaluate("NETC.hashOk"), guest.evaluate("NETC.stats.snaps"))
        self.assertEqual(host.evaluate("NETH.peers.get('guest').ack"), guest.evaluate("NETC.last"))

        # Reuse the same client hello on a replacement link during the reconnect window.
        restored = host.evaluate("""frames => {
            const old = NETH.peers.get('guest').q;
            const car = old.inCar;
            old.money = 329;
            PTA_BRIDGE.close('guest');
            PTA_BRIDGE.open('returning');
            for (const [channel, data] of frames) PTA_BRIDGE.recv('returning', channel, data);
            const q = NETH.peers.get('returning').q;
            return [q.mpSlot, q.money, car.driver, players.length, NETH.stats.rejoins];
        }""", hello)
        self.assertEqual(restored, [status["me"]["slot"], 329, None, 1 if screen_only else 2, 1])

    def test_full_room_with_playing_host(self):
        self.check_full_room(screen_only=False)

    def test_full_room_with_screen_only_host(self):
        self.check_full_room(screen_only=True)

    def check_full_room(self, screen_only):
        # Each guest needs its own storage and rejoin token. Route host frames by
        # destination so a snapshot can never be delivered to the wrong player.
        host = self.open_game()
        slots = range(0 if screen_only else 1, 4)
        guests = {f"guest{slot}": self.bridge_page() for slot in slots}
        host.evaluate("""nohost => {
            window.outbox = [];
            window.PTA_BRIDGE_OUT = (peer, channel, data) => outbox.push([peer, channel, data]);
            PTA_MP.host({transport: 'bridge', room: 'ACDEF', nohost});
            __game.tick(1);
        }""", screen_only)
        for peer, guest in guests.items():
            guest.evaluate("PTA_MP.join('ACDEF', {transport: 'bridge'})")
            self.assertEqual(guest.evaluate("outbox.splice(0)"), [[-1, "ACDEF"]])
            host.evaluate("id => PTA_BRIDGE.open(id)", peer)
            guest.evaluate("PTA_BRIDGE.open('host')")

        for step in range(24):
            for peer, guest in guests.items():
                if step == 3:
                    guest.keyboard.down("d")
                if step == 15:
                    guest.keyboard.up("d")
                relay(guest, host, peer, 3)
            frames = host.evaluate("() => { __game.tick(3); return outbox.splice(0); }")
            for peer, channel, data in frames:
                self.assertIn(channel, (0, 1))
                guests[peer].evaluate(
                    "([ch, data]) => PTA_BRIDGE.recv('host', ch, data)", [channel, data]
                )

        self.assertEqual(host.evaluate("[players.length, MP.err, NET.err]"), [4, "", ""])
        for slot, guest in zip(slots, guests.values()):
            with self.subTest(slot=slot):
                status = guest.evaluate("PTA_MP.status()")
                self.assertEqual(status["state"], "connected")
                self.assertEqual(status["me"]["slot"], slot)
                self.assertGreaterEqual(status["consistency"]["checked"], 20)
                self.assertEqual(status["consistency"]["mismatches"], 0)
                self.assertEqual(guest.evaluate("[MP.err, NET.err]"), ["", ""])

    def test_mixed_build_and_protocol_refused_before_seating(self):
        page = self.bridge_page()
        page.evaluate("PTA_MP.host({transport: 'bridge', room: 'ACDEF'})")
        for mismatch in ("build", "protocol"):
            with self.subTest(mismatch=mismatch):
                result = page.evaluate("""id => {
                    outbox.length = 0;  // Ignore a close event from the previous rejection.
                    PTA_BRIDGE.open(id);
                    const hello = new NW(32);
                    hello.u8(NM.hello);
                    hello.u8(id === 'protocol' ? NET.ver + 1 : NET.ver);
                    hello.u16(640); hello.u16(360);
                    hello.str('P2'); hello.str(id);
                    hello.str(id === 'build' ? 'other-build' : BUILD_ID);
                    hello.str(GAME_VERSION);
                    PTA_BRIDGE.recv(id, 1, mpsB64(hello.out()));
                    __game.tick(3);
                    const [channel, data] = outbox.shift();
                    const reply = new NR(mpsUnB64(data));
                    return [channel, reply.u8() === NM.reject, reply.u8(),
                            players.length, NETH.stats.snaps, NET.err];
                }""", mismatch)
                self.assertEqual(result, [1, True, 2, 1, 0, ""])
