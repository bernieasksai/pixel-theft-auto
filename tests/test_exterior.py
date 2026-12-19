"""World jobs and new players must use city coordinates, even from inside rooms."""

from browser import BrowserCase


class ExteriorTests(BrowserCase):
    def test_job_targets_match_on_both_sides_of_door(self):
        page = self.open_game()
        page.evaluate("startGame(true)")
        for kind, minimum, maximum in (
            ("delivery", 350, 800), ("steal", 500, 1500), ("hit", 700, 1300)
        ):
            with self.subTest(kind=kind):
                outside, inside, distance = page.evaluate("""kind => {
                    const door = pois.find(o => o.type==='apt' && o.owned);
                    const initialCars = cars.slice(), initialPeds = peds.slice();
                    const offer = genOffer(kind);
                    function target(indoors) {
                        __game.dbg.tp(door.spot.x,door.spot.y);
                        if(indoors)__game.dbg.enterPOI(door);
                        PTA.rng.seed(2781);
                        startMission(offer);
                        const {x,y} = mission.target;
                        cleanupMission();
                        if(indoors)__game.dbg.exitPOI();
                        cars=initialCars.slice(); peds=initialPeds.slice();
                        return [x,y];
                    }
                    const outside=target(false), inside=target(true);
                    return [outside, inside, Math.hypot(door.spot.x-inside[0],
                                                        door.spot.y-inside[1])];
                }""", kind)
                self.assertEqual(outside, inside)
                self.assertGreaterEqual(distance, minimum)
                self.assertLessEqual(distance, maximum)

    def test_join_at_bank_uses_a_clean_outdoor_actor(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const shop = pois.find(o => o.type==='bank');
            __game.dbg.tp(shop.spot.x,shop.spot.y);
            const street = netNewRemote({id:'street'});
            players.splice(players.indexOf(street),1);
            eidDrop(street);
            __game.dbg.enterPOI(shop);
            openBank('Bank');
            Object.assign(player, {vx:90, vy:80, shootT:1, swingT:2, hurtT:1, lvl:2,
                                   swim:true, breath:.1, stam:3, walk:9});
            const a = netNewRemote({id:'a'}), b = netNewRemote({id:'b'});
            const at = q => [Math.hypot(q.x-shop.spot.x,q.y-shop.spot.y),
                              tileW(q.x,q.y)===SIDE, !carNear(q.x,q.y,22), q.mpG.interior,
                              q.vx,q.vy,q.shootT,q.swingT,q.hurtT,q.lvl,!!q.swim,q.breath,q.stam,q.walk];
            return [at(a),at(b),Math.hypot(a.x-b.x,a.y-b.y),interior.poi===shop,
                    player.vx,player.shootT,a.x===street.x&&a.y===street.y];
        }""")
        for guest in result[:2]:
            self.assertLess(guest[0], 256)
            self.assertEqual(guest[1:], [True, True, None, 0, 0, 0, 0, 0, 0, False, 1, 100, 0])
        self.assertGreaterEqual(result[2], 12)
        self.assertEqual(result[3:], [True, 90, 1, True])

    def test_failed_random_search_uses_a_ground_sidewalk(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const apt = pois.find(o=>o.type==='apt' && o.owned);
            __game.dbg.enterPOI(apt);
            // Force every random candidate past the city limits.
            const s = randSidewalk(apt.spot.x,apt.spot.y,3*WORLD,4*WORLD);
            return [tileW(s.x,s.y)===SIDE, s.x!==player.x||s.y!==player.y];
        }""")
        self.assertEqual(result, [True, True])
