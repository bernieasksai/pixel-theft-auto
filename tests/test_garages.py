"""Keep garage ramps, jumps and per-deck entity lists independent of P1's location."""

from browser import BrowserCase


class GarageTests(BrowserCase):
    def test_remote_ramps_and_jump_with_distant_host(self):
        self.check_remote_driver(inside=False)

    def test_remote_ramps_and_jump_with_indoor_host(self):
        self.check_remote_driver(inside=True)

    def check_remote_driver(self, inside):
        page = self.open_game("&p2=1")
        climb = page.evaluate("""inside => {
            startGame(true);
            const G=GAR.list[0], q=players[1];
            __game.dbg.tp(5100,5200);
            if (inside) __game.dbg.enterPOI(pois.find(o=>o.type==='bank'));
            Object.assign(q,G.ramps[0].bot);
            KB.phys.ArrowUp=true;
            __game.tick(90);
            KB.phys.ArrowUp=false;
            return [GAR.active,q.lvl,q._gz,cars.some(c=>c.gar===G.id)];
        }""", inside)
        self.assertEqual(climb[:2], [True, 1])
        self.assertGreater(climb[2], 0)
        self.assertTrue(climb[3])

        result = page.evaluate("""() => {
            const G=GAR.list[0], q=players[1];
            KB.phys.ArrowDown=true;
            __game.tick(90);
            KB.phys.ArrowDown=false;
            const descent=[q.lvl,q._gz];
            const car=makeCar('sport',G.kick.x,G.kick.y+5,-PI/2);
            Object.assign(car,{driver:'player',lvl:2,_gz:G.H[2],vy:-210});
            cars.push(car);
            Object.assign(q,{inCar:car,x:car.x,y:car.y,lvl:2,_gz:G.H[2]});
            __game.tick(3);
            const flight=[!!car._fly,q.lvl,car.lvl,q._gz===car._gz];
            __game.tick(50);
            return [descent,flight,!!car._fly,q.lvl,car.lvl,G.kick.cd,!!interior,MP.err];
        }""")
        self.assertEqual(result[:5], [[0, 0], [True, 0, 0, True], False, 0, 0])
        self.assertGreater(result[5], 3)  # Only a single shared cooldown tick per step.
        self.assertEqual(result[6:], [inside, ""])

    def test_deck_changes_survive_the_next_actor_in_the_same_tick(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const G=GAR.list[0], x=G.cx, y=G.cy;
            GAR.active=true;
            const lower=makePed(x,y,false), old=makePed(x,y,false), fresh=makePed(x,y,false);
            const cop=makeCar('police',x,y,0), added=makeCar('sedan',x,y,0);
            for (const e of [cop,old]) Object.assign(e,{lvl:1,_gz:G.H[1]});
            peds=[lower,old]; cars=[cop];
            garCall(cop,false,()=>{
                // A simultaneous removal and spawn keeps the pedestrian count unchanged.
                peds.splice(0,1,fresh);
                cars.push(added);
                bullets.push({x,y});
            });
            let onDeck;
            garCall(cop,false,()=>{
                onDeck=[peds.length,peds[0]===fresh,cars.includes(added),LVC];
            });
            return [onDeck,peds.includes(lower),peds.includes(old),fresh.lvl,added.lvl,
                    bullets.at(-1).lvl,fresh._gz===G.H[1],LVC];
        }""")
        self.assertEqual(result, [[1, True, True, 1], True, False, 1, 1, 1, True, 0])

    def test_reference_snapshots_are_shared_on_an_unchanged_deck(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const G=GAR.list[0];
            __game.dbg.tp(G.cx,G.cy);
            __game.tick(120,true);
            const merge=garMerge, snapshots=new Set();
            let calls=0;
            garMerge=(orig,list,snap,...rest)=>{
                calls++; snapshots.add(snap);
                return merge(orig,list,snap,...rest);
            };
            try {
                for (let i=0; i<40; i++) garCall(player,true,()=>{});
            } finally { garMerge=merge; }
            return [calls,snapshots.size];
        }""")
        self.assertEqual(result, [80, 2])
