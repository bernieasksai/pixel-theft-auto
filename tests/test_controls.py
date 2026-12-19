"""Control ownership and the clocks shared by solo, local and connected play."""
import base64
import math

from browser import BrowserCase
from test_multiplayer import relay


class ControlTests(BrowserCase):
    def start(self, *, coop=True):
        page = self.open_game("&p2=1" if coop else "")
        page.evaluate("startGame(true); __game.tick(3)")
        return page

    def test_opposing_sticks_and_lost_remote_input(self):
        page = self.start()
        states = page.evaluate("""() => {
            const q = players[1];
            setTouchUI(true);
            TS.joy = {vx:1, vy:0, l:1};
            q.mpIn = {lf:1, t:performance.now()};
            __game.tick(1);
            const walking = [player.vx, q.vx];
            const c = q.inCar = cars.find(c => c.type === 'sport');
            c.driver = 'player';
            TS.pref.steer = 'tank';
            TS.joy = {vx:0, vy:-1, l:1};
            q.mpIn = {dn:1, t:performance.now()};
            __game.tick(1);
            const reversing = c.th;
            q.mpIn = {dn:1, fire:1, aimOk:1, aim:2, t:performance.now()-500};
            __game.tick(1);
            return [walking, reversing, c.th, c.st, c.hb, q.ammo[3], MP.err];
        }""")
        self.assertEqual(states, [[100, -100], -1, 0, 0, False, 48, ""])

    def test_guest_sideways_aim_drive_by_and_handbrake(self):
        # Use real sender and decoder via the same in-memory bridge as room tests.
        host, guest = self.open_game(), self.open_game()
        for page in (host, guest):
            page.evaluate("""window.outbox = [];
                window.PTA_BRIDGE_OUT = (peer, ch, data) => outbox.push([ch, data])""")
        host.evaluate("PTA_MP.host({transport:'bridge', room:'ACDEF'}); __game.tick(1)")
        guest.evaluate("PTA_MP.join('ACDEF', {transport:'bridge'}); outbox.length = 0")
        host.evaluate("PTA_BRIDGE.open('guest')")
        guest.evaluate("PTA_BRIDGE.open('host')")
        relay(guest, host, "guest", 1)
        relay(host, guest, "host", 3)
        relay(guest, host, "guest", 1)
        guest.evaluate("""() => {
            keys.KeyW = true;
            [mouse.x, mouse.y] = w2s(player.x-100, player.y);
            mouse.down = true; mouse.last = gtime;
        }""")
        relay(guest, host, "guest", 1)
        angle, ammo = host.evaluate("""() => {
            const q = NETH.peers.get('guest').q;
            __game.tick(1);
            return [q.a, q.ammo[3]];
        }""")
        self.assertAlmostEqual(abs(angle), math.pi, places=3)
        self.assertEqual(ammo, 47)
        host.evaluate("""() => {
            const q = NETH.peers.get('guest').q;
            const car = q.inCar = cars.find(c => c.type === 'sport');
            car.driver = 'player';
        }""")
        for fire, brake in ((True, False), (False, True), (True, True)):
            with self.subTest(fire=fire, brake=brake):
                guest.evaluate("([f,b]) => {mouse.down=f; keys.Space=b;}", [fire, brake])
                frames = relay(guest, host, "guest", 1)
                self.assertEqual(len(base64.b64decode(frames[-1][1])), 13)  # Base64 for a 13-byte input record.
                result = host.evaluate("""() => {
                    const q = NETH.peers.get('guest').q;
                    q.shootT=0;
                    const ammo = q.ammo[3];
                    __game.tick(1);
                    return [ammo-q.ammo[3], q.inCar.hb, MP.err, NET.err];
                }""")
                self.assertEqual(result, [int(fire), brake, "", ""])

    def test_guest_touch_uses_selected_steering_style(self):
        page = self.start(coop=False)
        states = page.evaluate("""() => {
            const c = player.inCar = cars.find(c => c.type === 'sport');
            c.driver = 'player'; c.a = 0;
            setTouchUI(true);
            TS.joy = {vx:1,vy:0,l:1};
            return ['tank','dir'].map(style => {
                TS.pref.steer = style;
                updatePlayer(SIM_STEP);
                const k = {};
                netTouchDir(k);
                return [c.th, Math.sign(c.st), !!k.up, !!k.rt];
            });
        }""")
        self.assertEqual(states, [[0, 1, False, True], [1, 0, True, False]])

    def test_browsing_host_freezes_only_local_controls(self):
        page = self.start()
        for key in ("i", "c", "p"):
            with self.subTest(key=key):
                page.keyboard.press(key)
                result = page.evaluate("""() => {
                    const q = players[1], c = q.inCar || cars.find(c => c.type==='sport');
                    c.driver = 'player'; q.inCar = c;
                    q.mpIn = {up:1,fire:1,aimOk:1,aim:Math.PI};
                    setTouchUI(true);
                    TS.joy = {vx:1, vy:0, l:1};
                    TS.aim = {vx:1, vy:0, l:1};
                    keys.KeyD = true;
                    const t = gtime, ammo = q.ammo[3];
                    __game.tick(60);
                    const stateNow = [gtime-t, player.vx, player.ammo[3],
                        q.inCar.th, ammo-q.ammo[3], bullets.every(b => b.life>0), MP.err];
                    keys.KeyD = false; releaseTouch();
                    return stateNow;
                }""")
                self.assertAlmostEqual(result[0], 1)
                self.assertEqual(result[1:4], [0, 48, 1])
                self.assertGreater(result[4], 0)
                self.assertEqual(result[5:], [True, ""])
                page.keyboard.press(key)
                self.assertTrue(page.evaluate("state==='play'&&!INV8.open&&!phone.open"))

    def test_personal_and_world_timers(self):
        for count, inside in ((1, False), (2, False), (4, True)):
            with self.subTest(players=count, host_inside=inside):
                page = self.start(coop=count > 1)
                result = page.evaluate("""([count,inside]) => {
                    while (players.length < count) mpAddP2();
                    if (inside) {
                        interior = buildRoom(pois.find(o => o.type==='bank'));
                        player.x = interior.door.x; player.y = interior.door.y-22;
                    }
                    const q = players[count-1], house = pois.find(o => o.type === 'house');
                    q.x = house.spot.x; q.y = house.spot.y;
                    mpRun(q, () => startPick(house));
                    q.inv.push({hotT:2});
                    stash.items.push({hotT:2});
                    V9C.pk.push({x:-100, y:-100, t:0});
                    __game.tick(30);
                    return [players.length, q.pick?.t, q.inv[0].hotT,
                        stash.items[0].hotT, V9C.pk[0].t, MP.err];
                }""", [count, inside])
                self.assertEqual(result[0], count)
                self.assertEqual(result[-1], "")
                for actual, expected in zip(result[1:-1], (.5, 1.5, 1.5, .5)):
                    self.assertAlmostEqual(actual, expected)
                if count == 2:
                    page.evaluate("__game.tick(250)")
                    self.assertEqual(page.evaluate("players[1].mpG.interior?.type"), "house")

    def test_solo_overlays_pause_world_and_action_timers(self):
        page = self.start(coop=False)
        result = page.evaluate("""() => {
            ST.noise = 1;
            const t = gtime, dark = DN.min;
            stStartTask('cut', pois.find(o => o.type==='house'));
            ST.task.seen = true;  // Keep nearby NPCs from interrupting this clock test.
            openPhone('home'); __game.tick(20); phone.open=false;
            openInv8(); __game.tick(20); closeInv8();
            openBank('ATM'); __game.tick(20); closeMenu();
            const paused = [gtime-t, DN.min-dark, ST.noise, ST.task.t];
            __game.tick(5);
            return [paused, ST.task.t];
        }""")
        self.assertEqual(result[0], [0, 0, 1, 0])
        self.assertGreater(result[1], 0)

    def test_local_sprint_and_rebind_preserve_preferences(self):
        page = self.start()
        page.keyboard.down("ShiftRight")
        page.mouse.move(40, 40)
        self.assertEqual(page.evaluate("[!!keys.ShiftLeft, !!KB.phys.ShiftRight]"), [False, True])
        page.keyboard.down("ShiftLeft")
        self.assertTrue(page.evaluate("keys.ShiftLeft"))
        page.keyboard.up("ShiftLeft")
        self.assertFalse(page.evaluate("keys.ShiftLeft"))
        page.keyboard.up("ShiftRight")
        page.evaluate("kbAssign('bag',0,'KeyB'); kbAssign('sprint',0,'KeyV')")
        page.keyboard.down("v")
        page.mouse.move(55, 65)
        self.assertTrue(page.evaluate("keys.ShiftLeft"))
        page.evaluate("dispatchEvent(new Event('blur'))")
        self.assertFalse(page.evaluate("keys.ShiftLeft"))
        saved = page.evaluate("kbLoad()")
        self.assertEqual(saved["sprint"], ["KeyV", "ShiftRight"])
        self.assertEqual(saved["up"], ["KeyW", "ArrowUp"])

    def test_all_weapon_slots_and_empty_pistol(self):
        page = self.start()
        result = page.evaluate("""() => {
            const q = players[1];
            for (const p of players) {
                p.ammo = WEAPONS.map(() => Infinity);
                p.wp = 0;
            }
            const forward = [], backward = [], guest = [];
            for (let i=0; i<WEAPONS.length; i++) {
                onPress('KeyQ'); forward.push(player.wp);
                mpRun(q, () => mpActs({wp:true})); guest.push(q.wp);
            }
            for (let i=0; i<WEAPONS.length; i++) {
                onPress('WeapPrev'); backward.push(player.wp);
            }
            player.ammo.fill(0,1); player.owned = [];
            player.ammo[WI_KATANA] = Infinity;
            return [forward, backward, guest, hasTouchGun()];
        }""")
        forward = list(range(1, 12)) + [0]
        self.assertEqual(result, [forward, list(range(11, -1, -1)), forward, True])
        page = self.start(coop=False)
        self.assertTrue(page.evaluate("""() => {
            player.ammo[3] = 1;
            shootPlayer(player.x, player.y, 0, null);
            return player.ammo[3]===0 && own8(3) &&
                shopItems({type:'gun'}).some(i=>/Pistol ammo/i.test(i.label));
        }"""))

    def test_touch_off_and_interrupted_hold(self):
        page = self.start(coop=False)
        result = page.evaluate("""() => {
            TS.pref.mode='off'; setTouchUI(false);
            onTouchStart({preventDefault(){},changedTouches:[]});
            const off = !TOUCHUI && TS.pref.mode==='off';
            TS.pref.mode='on'; setTouchUI(true);
            pressBtn({id:'gun'}, 10); TS.gunHold.t0-=500;
            document.dispatchEvent(new Event('fullscreenchange'));
            touchPre();
            const interrupted = !TS.gunHold && !TS.pick;
            pressBtn({id:'gun'}, 11);
            onTouchEnd({type:'touchcancel',preventDefault(){},
                        changedTouches:[{identifier:11,clientX:1,clientY:1}]});
            return [off, interrupted, !!TS.gunHold, !!TS.pick];
        }""")
        self.assertEqual(result, [True, True, False, False])

    def test_idle_title_and_default_start_keep_the_same_city(self):
        starts = []
        for action, wait in (("keyboard", 4), ("mouse", 150), ("touch", 600)):
            # Hold camera coverage constant. Touch and desktop defaults use different zoom.
            page = self.open_game(touch=True)
            page.evaluate("TS.pref.mode='on';setTouchUI(true)")
            idle = page.evaluate("""n => {
                const before=PTA.rng.state(), positions=cars.map(c=>[c.x,c.y]);
                __game.tick(n,true);
                return [titleT, gtime, before===PTA.rng.state(),
                        JSON.stringify(positions)===JSON.stringify(cars.map(c=>[c.x,c.y]))];
            }""", wait)
            self.assertAlmostEqual(idle[0], wait/60)
            self.assertEqual(idle[1:], [0, True, True])
            if action == "keyboard":
                page.keyboard.press("Enter")
            else:
                button = page.evaluate("__game.touch.btns.find(b => b.id==='new')")
                click = page.mouse.click if action == "mouse" else page.touchscreen.tap
                click(button["x"], button["y"])
            starts.append(page.evaluate("""() => {
                __game.tick(1);
                return [state,gtime,PTA.rng.state(),cars.map(c=>[c.eid,c.x,c.y]),
                        peds.map(p=>[p.eid,p.x,p.y]),WX.left];
            }"""))
        self.assertEqual(starts[0][0], "play")
        self.assertEqual(starts[0], starts[1])
        self.assertEqual(starts[0], starts[2])
