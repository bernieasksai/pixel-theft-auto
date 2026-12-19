"""Compatibility checks captured on main at deb9016 before source extraction."""

from pathlib import Path

from browser import BrowserCase


class ContractTests(BrowserCase):
    def test_hook_order(self):
        # Compare per target so an accidental move names the affected callback chain.
        fixture = Path(__file__).with_name("fixtures") / "hook-order.txt"
        expected = {}
        for line in fixture.read_text(encoding="utf-8").splitlines():
            target, *hooks = line.split()
            expected[target] = hooks
        actual = self.open_game().evaluate("PTA.hooks.dump()")
        self.assertEqual(actual.keys(), expected.keys())
        for target, hooks in actual.items():
            with self.subTest(target=target):
                self.assertEqual([h["kind"] + ":" + h["id"] for h in hooks], expected[target])

    def test_fixed_step_and_catch_up_limit(self):
        page = self.open_game()
        page.keyboard.press("Enter")
        for rate in (30, 60, 120):
            with self.subTest(hz=rate):
                self.assertEqual(page.evaluate("hz => __game.pump(1, hz)", rate), 60)
        self.assertEqual(page.evaluate("__game.pump(1, 1)"), 5)

    def test_peer_library_loads_only_when_requested(self):
        page = self.open_game()
        self.assertEqual(page.evaluate("typeof window.Peer"), "undefined")
        same = page.evaluate("""async () => {
            await mpsLoadPeer();
            const first = window.Peer;
            await mpsLoadPeer();
            return typeof first === "function" && first === window.Peer;
        }""")
        self.assertTrue(same)

    def test_protocol_7_entity_records(self):
        # Pair known bytes with decoding checks. A matching change to both sides
        # must not silently make the next build incompatible with earlier clients.
        page = self.open_game()
        self.assertEqual(page.evaluate("NET.ver"), 7)
        samples = [
            (1, dict(type="sport", color="#7192fc", x=49, y=70.25, a=3.141592653589793,
                     driver="player", hp=70, maxHp=100, braking=True,
                     vx=200, vy=-37, th=1, lvl=2),
             "01 71 92 fc c4 00 19 01 00 80 b3 dc 02 c8 d8 7e",
             dict(type="sport", drv=3, braking=True, vx=200, vy=-37, th=1, lvl=2, gz=.26)),
            (2, dict(kind="civilian", x=17.25, y=20, a=0, swim=True, walk=0.75, skin="#473123",
                     shirt="#23ff70", pants="#010203", hair="#121109"),
             "08 63 69 76 69 6c 69 61 6e 47 31 23 23 ff 70 01 02 03 12 11 09 45 00 50 00 00 10 06",
             dict(kindS="civilian", swim=True, walk=0.75)),
            (3, dict(x=41, y=42, vx=-96, vy=20), "a4 00 a8 00 d0 ff 0a 00", dict(vx=-96, vy=20)),
            (4, dict(type="cash", x=49, y=100), "04 63 61 73 68 c4 00 90 01", dict(type="cash")),
        ]
        for kind, record, wire, decoded in samples:
            with self.subTest(kind=kind):
                packed, used, result = page.evaluate("""([kind, entity]) => {
                    const w = new NW(8);
                    netSpawn(kind, entity, w);
                    netUpd(kind, entity, w);
                    const buffer = w.out(), r = new NR(buffer), out = {};
                    netReadSpawn(kind, r, out);
                    netReadUpd(kind, r, out);
                    return [Array.from(new Uint8Array(buffer)), r.n, out];
                }""", [kind, record])
                self.assertEqual(bytes(packed), bytes.fromhex(wire))
                self.assertEqual(used, len(packed))
                for key, value in dict(decoded, x=record["x"], y=record["y"]).items():
                    self.assertEqual(result[key], value)
