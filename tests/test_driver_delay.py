"""Hold both pages at 60 Hz and delay only the bridge frames, never the simulation."""

from browser import BrowserCase
from test_multiplayer import relay


class DriverDelayTests(BrowserCase):
    def bridge(self):
        page = self.open_game()
        page.evaluate("""() => {
            window.outbox = [];
            window.PTA_BRIDGE_OUT = (_, channel, data) => outbox.push([channel, data]);
        }""")
        return page

    def first_motion(self, delay, phase):
        host, guest = self.bridge(), self.bridge()
        host.evaluate("PTA_MP.host({transport:'bridge',room:'ACDEF'}); __game.tick(1)")
        guest.evaluate("PTA_MP.join('ACDEF', {transport:'bridge'}); outbox.length = 0")
        host.evaluate("PTA_BRIDGE.open('guest')")
        guest.evaluate("PTA_BRIDGE.open('host')")
        relay(guest, host, "guest", 1)
        origin = host.evaluate("""() => {
            const q = NETH.peers.get('guest').q;
            const c = cars.find(c => c.type === 'sport' && !c.driver && !c.wreck);
            q.x = c.x; q.y = c.y; q.inCar = c; c.driver = 'player';
            return c.y;
        }""")
        relay(host, guest, "host", 3 + phase)
        relay(guest, host, "guest", 1)
        self.assertEqual(guest.evaluate("player.inCar.y"), origin)
        guest.keyboard.down("w")

        # The guest samples first. With zero transit time, a return frame is
        # visible on the next guest tick because this tick already rendered.
        inputs, snapshots = {}, {}
        arrival = moved = seen = None
        for tick in range(2 * delay + 8):
            guest_y, outgoing = guest.evaluate("""frames => {
                for (const [channel,data] of frames) PTA_BRIDGE.recv('host',channel,data);
                __game.tick(1);
                return [player.inCar.y, outbox.splice(0)];
            }""", snapshots.pop(tick, []))
            inputs[tick + delay] = outgoing
            throttle, host_y, outgoing = host.evaluate("""frames => {
                for (const [channel,data] of frames) PTA_BRIDGE.recv('guest',channel,data);
                const q = NETH.peers.get('guest').q;
                __game.tick(1);
                return [!!q.mpIn.up, q.inCar.y, outbox.splice(0)];
            }""", inputs.pop(tick, []))
            snapshots[tick + max(1, delay)] = outgoing
            if throttle and arrival is None:
                arrival = tick
            if host_y < origin and moved is None:
                moved = tick
            if guest_y < origin:
                seen = tick
                break
        self.assertEqual(host.evaluate("[NET.err,MP.err]"), ["", ""])
        self.assertEqual(guest.evaluate("[NET.err,NETC.desync]"), ["", 0])
        guest.close()
        host.close()
        return [arrival, moved, seen]

    def test_guest_throttle_reaches_physics_on_the_arrival_tick(self):
        # For the stationary Sportster the first 0.1 px step rounds back to the
        # same 1/4 px cell. Tick two is visible at the next three-tick snapshot.
        for delay, expected in [(0, [2, 4, 3]), (7, [17, 16, 15])]:
            for phase, seen in enumerate(expected):
                with self.subTest(delay=delay, phase=phase):
                    result = self.first_motion(delay, phase)
                    self.assertEqual(result, [delay, delay, seen])

    def test_roof_driver_stale_and_exit_edges_are_applied_before_physics(self):
        page = self.open_game("&p2=1")
        result = page.evaluate("""() => {
            startGame(true);
            __game.tick(2);
            const g = GAR.list[0], q = players[1];
            const c = makeCar('sport', g.cx, g.cy, -Math.PI/2);
            Object.assign(c, {driver:'player', lvl:2, _gz:GAR.H[2]});
            cars.push(c);
            const m = {up:1, rt:8, press:32, ec:0, rc:0, wc:0, t:performance.now()};
            Object.assign(q, {inCar:c, x:c.x, y:c.y, lvl:c.lvl, _gz:c._gz,
                mpIn:m, mpInL:{ec:0, rc:0, wc:0}});
            player.x = focus.x = g.cx;
            player.y = focus.y = g.y1+32;
            keys.KeyS = true;
            __game.tick(1);
            const driving = [c.y < g.cy, c.th, c.st, c.hb, q.lvl, player.y > g.y1+32];

            // A stale packet cannot steer or eject. Remove inertia to make a
            // single tick of accidentally retained throttle observable.
            const y = c.y;
            c.vx = c.vy = c.av = 0;
            m.t = performance.now() - 500;
            m.ec++;
            __game.tick(1);
            const stale = [c.y === y, c.th, c.st, c.hb, q.inCar === c];

            // A fresh exit must clear previous throttle and be consumed once.
            m.t = performance.now();
            m.ec++;
            c.th = 1;
            __game.tick(2);
            const exited = [c.y === y, c.driver, q.inCar === null, c.lvl, q.lvl];
            return [driving, stale, exited, keys.KeyS, player.lvl, MP.act, MP.err];
        }""")
        self.assertEqual(result, [
            [True, 1, 1, True, 2, True],
            [True, 0, 0, False, True],
            [True, None, True, 2, 2],
            True, 0, None, "",
        ])

    def test_local_secondary_driver_has_no_extra_tick_of_input_lag(self):
        page = self.open_game("&p2=1")
        page.evaluate("""() => {
            startGame(true);
            const q = players[1], c = cars.find(c => c.type === 'sport' && !c.driver);
            c.driver = 'player';
            q.inCar = c;
            q.x = c.x;
            q.y = c.y;
            __game.tick(1);
        }""")
        page.keyboard.down("ArrowUp")
        self.assertEqual(page.evaluate("""() => {
            const c = players[1].inCar, start = c.y, localY = player.y;
            __game.tick(1);
            return [c.y < start, c.th, localY === player.y, MP.err];
        }"""), [True, 1, True, ""])
