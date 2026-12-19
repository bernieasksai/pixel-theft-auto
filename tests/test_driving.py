"""Regression checks for collision work, actor ownership and streaming lifetimes."""

from browser import BrowserCase


class DrivingTests(BrowserCase):
    def test_distant_pairs_skip_driver_swaps(self):
        page = self.open_game("&p2=1")
        result = page.evaluate("""() => {
            startGame(true);
            const fleet = Array.from({length:80}, (_,i) =>
                makeCar('sedan', 100+i%10*150, 100+Math.floor(i/10)*150, 0));
            const a = fleet[0], b = fleet[1], q = players[1];
            a.driver = 'player'; q.inCar = a;
            const before = MP.stats.win;
            for (let i=0; i<fleet.length; i++)
                for (let j=i+1; j<fleet.length; j++) carCar(fleet[i],fleet[j]);
            b.x = a.x+25; b.lvl = 1;
            carCar(a,b);
            b.lvl = 0; a._fly = {};
            carCar(b,a);
            a._fly = null; a.tow = b; b.towed = a;
            carCar(a,b);
            return [MP.stats.win-before, a.x, b.x, a.tow===b, b.towed===a, MP.err];
        }""")
        self.assertEqual(result, [0, 100, 125, True, True, ""])

    def test_contact_preserves_impact_and_remote_credit(self):
        page = self.open_game("&p2=1")
        result = page.evaluate("""() => {
            startGame(true);
            const a = makeCar('sedan',100,100,0), b = makeCar('police',127,100,0);
            a.driver='player'; a.vx=160; players[1].inCar=a; b.driver='cop';
            const before = MP.stats.win;
            carCar(a,b);
            const q=players[1];
            return [a.vx,b.vx,a.hp,b.hp,a.byEid===q.eid,b.byEid===q.eid,
                    heat,q.mpG.heat,MP.stats.win-before,q.inCar===a,MP.err];
        }""")
        # Reference impact on the original build. The local player's heat stays unchanged.
        self.assertAlmostEqual(result[0], 42.4347826087)
        self.assertAlmostEqual(result[1], 90.4347826087)
        self.assertEqual(result[2:], [89.5, 159.5, True, True, 0, 12, 1, True, ""])

    def test_registry_tracks_world_and_retained_people(self):
        page = self.open_game("&p2=1")
        result = page.evaluate("""() => {
            startGame(true);
            const missing = [];
            for (let i=0; i<8; i++) {
                const coord=i%2 ? 1500 : 4200;
                __game.dbg.tp(coord,coord);
                __game.tick(24,true);
                const live = new Set([...players,...cars,...peds,...pickups,...bullets,...explosions]);
                for (const c of cars) if (c.perp) live.add(c.perp.ped);
                for (const [id,e] of EID.map)
                    if (e.eid!==id || !live.has(e)) missing.push(id);
                for (const e of live)
                    if (e.eid && eidGet(e.eid)!==e) missing.push(e.eid);
            }
            return [missing.length, MP.err, EID.err||''];
        }""")
        self.assertEqual(result, [0, "", ""])

        retained = page.evaluate("""() => {
            const remote = players[1];
            const room = buildRoom(pois.find(o=>o.type==='bank'));
            remote.mpG.interior = room;
            const cruiser=makeCar('police',player.x,player.y,0), suspect=makePed(0,0,false);
            cruiser.perp={ped:suspect}; cruiser.driver='cop'; cars.push(cruiser);
            const held = [suspect,...room.npcs], step = () => {
                // No outdoor updates while testing the retained references.
                for (let i=0; i<6; i++) eidPruneWorld();
                return held.every(e=>eidGet(e.eid)===e);
            };
            const whileHeld=step();
            bu9Pop(cruiser,'stolen');
            const afterRelease=step();
            remote.mpG.interior=null;
            peds.splice(peds.indexOf(suspect),1);
            step();
            return [whileHeld, afterRelease, held.every(e=>!eidGet(e.eid))];
        }""")
        self.assertEqual(retained, [True, True, True])

    def test_guest_hide_show_cycles_only_keep_visible_ids(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true); NET.role='client'; netClientStart(new NetEndpoint('test'));
            NETC.eid=91;
            const self={x:100,y:100,a:0,hp:100,armor:0,wp:0,ammo:0,heat:0,stars:0,
                        xp:0,stam:100,money:0,active:true,inside:false};
            const pl=[{eid:92,slot:0,x:120,y:120,a:0,active:true}];
            const visible=new Map([
                [1,{k:1,x:120,y:100,a:0,hp:1,type:'sedan',color:'#808080',drv:0}],
                [2,{k:2,x:120,y:110,a:0,kindS:'civilian'}],
                [3,{k:3,x:100,y:100,vx:10,vy:0}],
                [4,{k:4,x:145,y:110,type:'cash'}],
            ]);
            const alloc=EID.stats.alloc;
            let correct=true;
            for (let tick=1; tick<=20; tick++) {
                const ents=tick%2 ? visible : new Map();
                NETC.states.set(tick,{tick,dn:600,self,pl,ents});
                NETC.last=tick;
                netClientApply(1/60);
                const expected = [player,...NETC.others.values(),...NETC.by.values()];
                if (EID.map.size!==ents.size+2 || NETC.by.size!==ents.size ||
                    expected.some(e=>eidGet(e.eid)!==e)) correct=false;
            }
            // A returned player may have a new ID while the same world is visible.
            NETC.eid=93;
            netClientApply(1/60);
            return [correct,EID.map.size,EID.stats.alloc-alloc,!!eidGet(91),
                    eidGet(93)===player,cars.length,peds.length,bullets.length,pickups.length];
        }""")
        self.assertEqual(result, [True, 2, 0, False, True, 0, 0, 0, 0])

    def test_completed_or_abandoned_job_releases_only_its_own_hold(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const old=[];
            for (let i=0; i<50; i++) {
                startMission(genOffer('steal'));
                const c=mission.car;
                c.x=player.x+3900;
                if (i===0) applyUpgrades(c);
                old.push(c);
                if (i%2) failMission('CANCELLED'); else cleanupMission();
            }
            const upgraded=old.shift(), targets=[];
            for (let i=0; i<4; i++) {
                r7Accept({kind:'hit',gang:GANGS7[0].id});
                V7.task.x=player.x+50; V7.task.y=player.y;
                r7TaskTick(1/60);
                const q=V7.task.ped;
                if (i%2) r7Cancel();
                else { q.down=10; r7TaskTick(1/60); }
                q.x=player.x+3900;
                targets.push(q);
            }
            startMission(genOffer('steal'));
            mission.car.x=player.x+3900;
            manage();
            return [cars.includes(upgraded),cars.includes(mission.car),
                    old.filter(c=>c.missionCar||cars.includes(c)).length,
                    targets.filter(q=>q.keep||q.r7target||peds.includes(q)).length,
                    V7.stats.jobs];
        }""")
        self.assertEqual(result, [True, True, 0, 0, 2])

    def test_parking_interruption_releases_only_the_owned_stall(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const lot=pk9Lots()[0], side=lot.sides[0];
            __game.dbg.tp(lot.cx,lot.cy);
            __game.tick(1,true);
            PK9.inP=1;
            function arrival() {
                const c=makeCar('sedan',(side.tx+.5)*T,lot.ay-90,PI/2);
                c.driver='ai'; c.ai={mode:'traffic',dir:1,L:side.L,cruise:110};
                cars=[c];
                if (!pk9TryIn()) throw Error('Failed to reserve test stall');
                return [c,c.ai.pk.st];
            }
            const [a,st]=arrival();
            player.x=a.x; player.y=a.y; tryEnter();
            const took=player.inCar===a;
            a.x+=100;
            const free=pk9Free(st);
            player.inCar=null;
            const [b,other]=arrival();
            other.pkRes=a;
            pk9Abort(b,'hit');
            const preserved=other.pkRes===a;
            const [c,abandoned]=arrival();
            cars=[];
            __game.tick(6);
            return [took,free,preserved,!abandoned.pkRes,!eidGet(c.eid)];
        }""")
        self.assertEqual(result, [True, True, True, True, True])
