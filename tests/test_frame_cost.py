"""Deterministic regressions for rendering work, clock isolation and sound."""

from browser import BrowserCase


class FrameCostTests(BrowserCase):
    def test_lamps_leave_tracers_in_world_space(self):
        for renderer in ("canvas", "webgl2"):
            page = self.open_game(width=960, height=600, renderer=renderer)
            page.evaluate("""() => {
                startGame(true);
                window.lines = [];
                const orig = CanvasRenderingContext2D.prototype.moveTo;
                CanvasRenderingContext2D.prototype.moveTo = function(x, y) {
                    if (x === bullets[0].x && y === bullets[0].y) {
                        const p = this.getTransform().transformPoint({x,y});
                        lines.push([p.x, p.y]);
                    }
                    orig.call(this, x, y);
                };
                bullets=[{x:cam.x+9.375, y:cam.y, vx:120, vy:0}];
            }""")
            for hour in (12, 23):
                with self.subTest(renderer=renderer, hour=hour):
                    result = page.evaluate("""hour => {
                        dnSetMin(hour*60,true);
                        lines.length=0;
                        render();
                        let count=0;
                        lampEach(30, l => count++);
                        return [count,lines,Pj(bullets[0].x,bullets[0].y,0)];
                    }""", hour)
                    count, lines, expected = result
                    self.assertGreater(count, 0)
                    self.assertTrue(lines)
                    for actual in lines:
                        for a, b in zip(actual, expected):
                            self.assertAlmostEqual(a, b, places=2)

    def test_auto_detail_recovers_and_backs_off_failed_probes(self):
        page = self.open_game()
        page.evaluate("""() => {
            startGame(true); __game.hold(false);
            window.feed = (rate, seconds) => {
                for (let i=0; i<rate*seconds; i++) video.sample(1/rate);
                return LH;
            };
        }""")
        for hz in (60, 75, 90, 120, 144):
            with self.subTest(hz=hz):
                result = page.evaluate("""hz => {
                    video.set('quality', 'auto');
                    return [LH, feed(40,5), feed(hz,18), feed(15,.5), feed(hz,4)];
                }""", hz)
                self.assertEqual(result, [720, 360, 720, 720, 720])
        self.assertEqual(page.evaluate("""() => {
            video.set('quality','auto');
            return [feed(40,5), feed(60,15), feed(40,4), feed(60,20), feed(60,35)];
        }"""), [360, 720, 360, 360, 720])

    def test_ultrawide_terrain_stays_resident(self):
        page = self.open_game(width=3840, height=1080, renderer="webgl2")
        result = page.evaluate("""() => {
            startGame(true);
            S=LW/(12.4*CHP); cam.x=12.5*CHP; cam.y=10.5*CHP;
            const passes=[];
            for (const dx of [0,0,0,0,CHP,0,0]) {
                cam.x+=dx; render();
                const span=(a,b)=>Math.floor(b/CHP)-Math.floor(a/CHP)+1;
                passes.push([span(vx0,vx1)*span(vy0,vy1),video.stats.uploads]);
            }
            return [video.stats.mode,passes];
        }""")
        mode, passes = result
        if mode != "WebGL 2":
            self.skipTest("No WebGL 2 on this device")
        self.assertTrue(all(count == 65 for count, _ in passes), passes)
        self.assertGreaterEqual(passes[0][1], 65)
        for index in (2, 3, 5, 6):
            self.assertLess(passes[index][1], 5, passes)

    def test_laser_stops_at_nearest_object_on_this_floor(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            map.fill(ROAD); player.a=0; player.lvl=0; player.wp=3;
            attOn8(3).rail='laser';
            const {x,y}=player;
            const near={x:x+70,y},far={x:x+135,y},roof={x:x+27,y,lvl:1};
            const car=makeCar('sedan',x+103,y,Math.PI/4);
            let reads=0;
            function watched(list){
                return new Proxy(list, {get(a,k) {
                    if (typeof k==='string' && /^[0-9]+$/.test(k)) reads++;
                    return a[k];
                }});
            }
            peds=watched([far,roof,near]);cars=watched([car]);
            laserCalc8();
            const result=[LZ8.hit===near,reads];
            near.dead=true;
            laserCalc8(); result.push(LZ8.hit===car);
            car.lvl=1; laserCalc8(); result.push(LZ8.hit===far);
            map[Math.floor(y/T)*N+Math.floor((x+60)/T)]=BLD;
            laserCalc8(); result.push(!LZ8.hit && LZ8.x<x+90);
            return result;
        }""")
        self.assertEqual(result, [True, 4, True, True, True])

    def test_drawing_rain_does_not_schedule_weather(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);WX.fx=3;wxSet('storm',{instant:true,mins:.001});
            WX.seed=12345;
            for(let i=0;i<4;i++) render();
            return [WX.seed,WX.stats.drops];
        }""")
        self.assertGreater(result[1], 0)
        self.assertEqual(result[0], 12345)

    def test_spray_uses_cosmetic_rng(self):
        results=[]
        for draw in (False, True):
            page=self.open_game()
            results.append(page.evaluate("""draw => {
                startGame(true); __game.tick(1,true);
                const h=W4.hyd.find(h=>Math.abs(h.x-cam.x)>LW/S);
                __game.dbg.tp(h.x,h.y);
                h.broken=gtime+10;
                if(draw)render();
                __game.tick(1);
                return [PTA.rng.calls(),PTA.rng.state(),parts.filter(p=>p.grow===5).length];
            }""", draw))
        self.assertEqual(results[0], results[1])
        self.assertGreaterEqual(results[0][2], 2)

    def test_unmuting_after_pause_restores_gain(self):
        page = self.open_game()
        page.keyboard.press("Enter")
        for key in ("m", "p", "p", "m"):
            page.keyboard.press(key)
            page.evaluate("updateAudio()")
        self.assertEqual(page.evaluate("[muted,PTA.audio.sfxLevel, state]"), [False, 1, "play"])
