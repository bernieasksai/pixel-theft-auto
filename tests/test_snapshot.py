"""Protocol 7 gameplay state. Simulated hosts and clients cannot use the network."""

from browser import BrowserCase
from test_connections import SNAPSHOTS


class SnapshotTests(BrowserCase):
    def test_all_vehicle_types_on_each_deck(self):
        result = self.open_game().evaluate("""() => {
            const checked = [], failures = [];
            for (const type of Object.keys(CAR_TYPES)) {
                const boat = ['speedboat', 'fishing', 'policeboat', 'jetski'].includes(type);
                const c = (boat ? makeBoat : makeCar)(type, 50, 50, 0);
                for (const lvl of [0, 1, 2]) {
                    Object.assign(c, {lvl, _gz:GAR.H[lvl], vx:-37.3, vy:571.7, th:-1});
                    const w = new NW(), e = {};
                    netSpawn(1,c,w); netUpd(1,c,w);
                    const r = new NR(w.out());
                    netReadSpawn(1,r,e); netReadUpd(1,r,e);
                    checked.push([type,lvl]);
                    if (r.n !== w.n || e.type !== type || !!e.boat !== boat ||
                        e.lvl !== lvl || e.gz !== GAR.H[lvl] || e.vx !== -37 || e.vy !== 572 ||
                        e.th !== -1 || (boat && e.trim !== c.trim)) failures.push([type,lvl]);
                }
            }
            return [checked.length, failures];
        }""")
        self.assertGreaterEqual(result[0], 33)
        self.assertEqual(result[1], [])

    def test_roof_ramps_boat_and_storm_reach_the_guest(self):
        host, guest = self.open_game(), self.open_game()
        frames, guest_id = host.evaluate("""() => {
            startGame(true);
            const ep = new NetEndpoint(), frames = [];
            ep._emitOpen();
            ep._send = bytes => { frames.push(mpsB64(bytes)); };
            const P = netHostAddPeer('guest',ep), q = P.q = netNewRemote(P);
            const garage = GAR.list[0], x = garage.cx, y = garage.cy;
            const car = makeCar('sport',x,y,0), boat = makeBoat('speedboat',x+30,y,0);
            const ped = makePed(x-30,y,false);
            cars = [car,boat]; peds = [ped]; bullets = []; pickups = [];
            Object.assign(player, {x,y,lvl:1,_gz:.13});
            Object.assign(ped, {lvl:2,_gz:.26});
            Object.assign(q, {x,y,inCar:car});
            Object.assign(car, {driver:'player',lvl:2,_gz:.26,vx:200,vy:-41,th:1});
            Object.assign(boat, {driver:'boatai',trim:'#123456'});
            Object.assign(WX,{st:'storm',left:30,cloud:1,rain:.75,wet:.8,pud:.3,light:1,
                            flash:.8,flashT:.17,bolt:{x:.5,y:.25,d:.4,seed:4096}});
            const emit = tick => {NETH.tick=tick; netHostSnap(P); P.ack=tick;};
            emit(3);
            for (const ramp of garage.ramps) {
                Object.assign(car,{x:(ramp.x0+ramp.x1)/2, y:(ramp.y0+ramp.y1)/2, lvl:ramp.lo});
                garRampTick(car);
                q.x=car.x; q.y=car.y;
                emit(NETH.tick+3);
            }
            Object.assign(car,{lvl:0,_rmp:null,_gz:.18,_fly:{t:.5,T:1}});
            Object.assign(WX,{st:'clear',cloud:0,rain:0,wet:0,pud:0,light:0,flash:0});
            emit(12);
            Object.assign(car,{lvl:0,_gz:0,_fly:null,th:0,vx:0,vy:0});
            emit(15);
            // Conversion can happen under an existing ID, without any movement.
            car.type='tow';car.color='#abc123';emit(18);
            return [frames,q.eid];
        }""")
        result = guest.evaluate("""([frames,eid]) => {
            startGame(true); NET.role='client';
            const ep=new NetEndpoint(); ep._emitOpen();
            netClientStart(ep); NETC.eid=eid; NETC.welcomed=true; WX.fx=1;
            const states = [];
            for (const frame of frames) {
                netClientRecv(mpsUnB64(frame));
                __game.tick(1,true);
                const c=player.inCar;
                states.push([c?.lvl,c?._gz,c?._rmp?.lo??null,c?._fly?.t??null,
                             player.lvl,player._gz,c?.vx,c?.vy,c?.th,c?.type,c?.color,
                             WX.st,WX.rain,WX.wet,WX.bolt?.seed??null,WX.fx]);
            }
            const boat=cars.find(c=>c.type==='speedboat'), other=[...NETC.others.values()][0];
            return [states, [!!boat.boat,boat.driver,boat.trim,Number.isFinite(boat.bob)],
                    [other.lvl,other._gz,peds[0].lvl,peds[0]._gz],
                    [NETC.hashOk,NETC.stats.err,NETC.desync,NET.err]];
        }""", [frames, guest_id])
        states, boat, levels, health = result
        self.assertEqual(health, [6, 0, 0, ""])
        self.assertEqual(boat, [True, "boatai", "#123456", True])
        self.assertEqual(levels, [1, .13, 2, .26])
        self.assertEqual(states[0][:10], [2, .26, None, None, 2, .26, 200, -41, 1, "sport"])
        self.assertEqual(states[0][11], "storm")
        self.assertAlmostEqual(states[0][12], .75, delta=.002)
        self.assertAlmostEqual(states[0][13], .8, delta=.002)
        self.assertEqual(states[0][14:], [4096, 1])
        for i, lo in enumerate([0, 1], start=1):
            self.assertEqual(states[i][2], lo)
            self.assertAlmostEqual(states[i][1], .13 * (lo + .5), delta=.0011)
            self.assertEqual(states[i][1], states[i][5])
        self.assertAlmostEqual(states[3][3], .5, delta=.002)
        self.assertEqual(states[3][11:], ["clear", 0, 0, None, 1])
        self.assertEqual(states[4][:9], [0, 0, None, None, 0, 0, 0, 0, 0])
        self.assertEqual(states[5][9:11], ["tow", "#abc123"])

    def test_weather_header_is_covered_by_the_snapshot_check(self):
        result = self.open_game().evaluate("() => {" + SNAPSHOTS + """
            deliver(snapshot(3, 0, 'first'));
            const changed = snapshot(6, 3, 'different');
            new Uint8Array(changed)[13] ^= 1; // Weather kind, after the day/night clock.
            const rejected = deliver(changed);
            return [rejected, NETC.desync, deliver(snapshot(9, 0, 'restored'))];
        }""")
        self.assertEqual(result, [[3, 1, 0, "first", 1], 1, [9, 0, 9, "restored", 2]])
