"""Regressions for co-op actor changes and one world step per frame."""

from browser import BrowserCase


class ActorIsolationTests(BrowserCase):
    def play(self):
        page = self.open_game("&p2=1")
        page.evaluate("startGame(true); __game.tick(3)")
        return page

    def test_car_contact_credits_driver_with_host_in_bank(self):
        for inside in (False, True):
            with self.subTest(inside=inside):
                result = self.play().evaluate("""inside => {
                    const a=players[1], b=netNewRemote({id:'third'});
                    peds=[]; pickups=[]; manageT=10;
                    const x=(5*P+.5)*T,y=(4*P+6.5)*T;
                    const c=makeCar('sedan',x,y,0), d=makeCar('sedan',x+24,y,0);
                    cars=[c,d]; b.inCar=c; c.driver='player'; c.vx=190;
                    a.x=x-70; a.y=y;
                    if(inside)__game.dbg.enterPOI(pois.find(o=>o.type==='bank'));
                    const hp=d.hp, previous=MP.headWin;
                    __game.tick(1);
                    return [d.hp<hp, d.byUid===b.mpUid, MP.headWin===previous, MP.err];
                }""", inside)
                self.assertEqual(result, [True, True, True, ""])

    def test_guest_cannot_release_host_sword_or_spend_saw_fuel(self):
        result = self.play().evaluate("""() => {
            const q=players[1];
            for (const p of players){p.wp=7; p.ammo[7]=Infinity;}
            keys.Space=true; __game.tick(25);
            const held=V9.sw.hold;
            keys.Space=false; __game.tick(1);
            const release=[V9.stats.heavy,V9.stats.quick,player.shootT>0,q.shootT>0];
            for (const p of players){p.wp=WI_SAW; p.ammo[WI_SAW]=10;}
            keys.Space=true; __game.tick(5);
            return [held,release,V9.saw.rev,q.mpG.saw.rev,q.ammo[WI_SAW],MP.err];
        }""")
        self.assertAlmostEqual(result[0], 25 / 60)
        self.assertEqual(result[1:], [[1, 0, True, False], True, False, 10, ""])

    def test_respawn_preserves_other_wanted_players_chase(self):
        result = self.play().evaluate("""() => {
            const q=players[1];
            q.mpG.stars=3; q.mpG.heat=330;
            const patrols=[player.eid,q.eid,0].map(tgtEid=>{
                const car=makeCar('police',q.x+200,q.y,0);
                car.driver='cop'; car.ai={mode:'chase',tgtEid}; return car;
            });
            cars=patrols;
            wasted(); respawn();
            return [cars.map(c=>c.ai.mode), q.mpG.stars, MP.err];
        }""")
        self.assertEqual(result, [["idle", "chase", "chase"], 3, ""])

    def test_remote_penalties_follow_local_inventory_and_standing_rules(self):
        for penalty, goodwill, kept in (("wasted", 0, 3), ("busted", 0, 2), ("busted", 90, 3)):
            with self.subTest(penalty=penalty, goodwill=goodwill):
                result = self.play().evaluate("""([penalty,gw]) => {
                    const q=players[1], apply=penalty==='busted'?busted:wasted;
                    const lose=()=>{
                        player.inv=[{k:'gun',wi:1},{k:'fish',sp:'trout'},{k:'gun',wi:3},
                                    {k:'fish',sp:'package'}];
                        player.ammo[7]=Infinity;
                        RP().gw=gw; player.money=1000;
                        apply();
                        return [player.ammo.length===WEAPONS.length,player.ammo[7]===Infinity,
                                player.inv.length,player.money,player.ammo[3],RP().gw];
                    };
                    const remote=mpRun(q,lose), local=lose();
                    return [remote,local,MP.err];
                }""", [penalty, goodwill])
                self.assertEqual(result[2], "")
                self.assertEqual(result[0], result[1])
                self.assertEqual(result[0][:3], [True, True, kept])

    def test_last_guest_can_leave_bank_on_screen_only_host(self):
        result = self.play().evaluate("""() => {
            players.splice(players.indexOf(player),1);
            localPlayer=null; player.active=false; eidDrop(player); player.eid=0;
            const q=players[0], bank=pois.find(o=>o.type==='bank');
            q.mpIn={ec:0,rc:0,wc:0};
            mpRun(q,()=>{__game.dbg.enterPOI(bank); player.y=interior.door.y-10;});
            __game.tick(2);
            const prompt=q.mpG.prompts.E?.label;
            q.mpIn.ec=1; __game.tick(2);
            return [prompt,!!q.mpG.interior,MP.err];
        }""")
        self.assertEqual(result, ["Exit to the street", False, ""])

    def test_outdoor_pickup_ages_once_per_frame_through_fade(self):
        result = self.play().evaluate("""() => {
            __game.dbg.enterPOI(pois.find(o=>o.type==='bank'));
            exitInterior();
            V9C.pk.push({x:-100,y:-100,t:0});
            __game.tick(52);
            return [V9C.pk[0].t,!!fade,MP.err];
        }""")
        self.assertAlmostEqual(result[0], 52 / 60)
        self.assertEqual(result[1:], [False, ""])
