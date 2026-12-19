"""Check actual world steps with deterministic contacts and isolated players."""

from browser import BrowserCase


class CombatTests(BrowserCase):
    def test_police_rounds_respect_decks_armor_rooms_and_close_misses(self):
        page = self.open_game("&p2=1")
        page.evaluate("""() => {
            startGame(true);
            const garage = GAR.list[0];
            window.takeShot = (level, targetLevel, offset, indoors, life) => {
                const q = players[1];
                Object.assign(q, {x: garage.cx, y: garage.cy, lvl: targetLevel, hp: 100, armor: 100});
                q.mpG.interior = indoors ? {type:'bank'} : null;
                cars = []; peds = []; manageT = 10;
                bullets = [{x:q.x-10, y:q.y+offset, vx:600, vy:0, life, owner:'cop', lvl:level, dmg:20}];
                updateWorld(1/60);
                return [q.hp, q.armor, bullets.length, MP.err];
            };
        }""")
        for level in range(3):
            for target in range(3):
                with self.subTest(level=level, target=target):
                    result = page.evaluate("([l,t]) => takeShot(l,t,0,false,1)", [level, target])
                    self.assertEqual(result, [95, 85, 0, ""] if level == target else [100, 100, 1, ""])
        self.assertEqual(page.evaluate("takeShot(0,0,6,false,1)"), [100, 100, 1, ""])
        self.assertEqual(page.evaluate("takeShot(0,0,0,true,1)"), [100, 100, 1, ""])
        self.assertEqual(page.evaluate("takeShot(0,0,0,false,.001)"), [100, 100, 0, ""])

    def test_solo_damage_and_nonlocal_shooter_level(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const {cx,cy}=GAR.list[0];
            Object.assign(player,{x:cx,y:cy,armor:100,hp:100});
            peds=[]; cars=[]; manageT=10;
            bullets=[{x:cx-10,y:cy,vx:600,vy:0,owner:'thug',dmg:20,life:1}];
            updateWorld(1/60);
            const solo=[player.hp,player.armor,bullets.length];

            // The host is too far away to activate the garage rendering hooks.
            const q=netNewRemote({id:'guest'});
            Object.assign(q,{x:cx,y:cy,lvl:2});
            GAR.active=false;
            mpRun(q,()=>fire(cx-10,cy,0,3,'player',null,1,0));
            const level=bullets[0].lvl;
            MP.ff=true;
            updateWorld(1/60);
            return [solo,level,player.hp,player.armor,MP.err];
        }""")
        self.assertEqual(result, [[95, 85, 0], 2, 95, 85, ""])

    def test_guest_duel_is_independent_of_world_driver(self):
        # The first guest steps the outside world while P1 is inside. Exercise
        # both that guest's own shots and shots between two different guests.
        page = self.open_game()
        page.evaluate("""() => {
            startGame(true);
            const a=netNewRemote({id:'a'}), b=netNewRemote({id:'b'}), c=netNewRemote({id:'c'});
            const {cx,cy}=GAR.list[0];
            window.duel=([mode,from,to,ff])=>{
                if(mode==='screen' && localPlayer){
                    players.splice(players.indexOf(player),1);
                    localPlayer=null; player.active=false; eidDrop(player); player.eid=0;
                }
                MP.ff=ff;
                interior=mode==='indoor'?buildRoom({type:'bank'}):null;
                fade=mode==='fade'?{t:0,hold:0}:null;
                cars=[]; peds=[]; pickups=[]; manageT=10;
                const guests=[a,b,c];
                guests.forEach((q,i)=>Object.assign(q,{x:cx, y:cy+i*25, hp:100, armor:0, lvl:0}));
                const dest=guests[to], shooter=guests[from];
                bullets=[{x:dest.x-10,y:dest.y,vx:600,vy:0,owner:'player',oe:shooter.eid,dmg:10,life:1}];
                __game.tick(1);
                return [guests.map(q=>q.hp),bullets.length,MP.err,NET.err];
            };
        }""")
        for mode in ("street", "indoor", "fade", "street", "screen"):
            for shooter, victim, ff in ((0, 1, True), (1, 0, True), (1, 2, True),
                                        (2, 0, False), (1, 1, True)):
                with self.subTest(mode=mode, shooter=shooter, victim=victim, ff=ff):
                    hp = [100, 100, 100]
                    hit = ff and shooter != victim
                    if hit:
                        hp[victim] -= 10
                    self.assertEqual(page.evaluate("duel", [mode, shooter, victim, ff]),
                                     [hp, 0 if hit else 1, "", ""])

    def test_death_and_arrest_only_remove_the_affected_players_effects(self):
        for actor in (0, 1):
            for outcome in ("wasted", "busted"):
                with self.subTest(actor=actor, outcome=outcome):
                    page = self.open_game("&p2=1")
                    result = page.evaluate("""([down,outcome]) => {
                        startGame(true);
                        const q=players[down], survivor=players[1-down];
                        peds=[]; cars=[]; bullets=[];
                        const damaged=players.map((p,i)=>{
                            const car=makeCar('police',1000+i*400,1000,0);
                            cars.push(car);
                            mpRun(p,()=>{
                                fire(player.x,player.y,0,3,'player');
                                damageCar(car,car.hp+1,true);
                            });
                            return car;
                        });
                        const burn=damaged[1-down];
                        mpRun(q,()=>outcome==='wasted'?wasted():busted());
                        if(down)mpRun(q,()=>mpRespawnActor()); else respawn();
                        const kept=[bullets.length,bullets[0]?.oe===survivor.eid,
                            !!damaged[down].byPlayer,!!burn.byPlayer,burn.byUid===survivor.mpUid,
                            cars.includes(burn)];
                        const before=survivor.money;
                        explode(burn);
                        return [...kept,survivor.money-before,MP.err];
                    }""", [actor, outcome])
                    self.assertEqual(result, [1, True, False, True, True, True, 250, ""])

    def test_ai_traffic_avoids_and_hits_each_exposed_player(self):
        page = self.open_game("&p2=1")
        page.evaluate("""() => {
            startGame(true);
            netNewRemote({id:'remote'});
            const {cx,cy}=GAR.list[0];
            window.crossing=([slot,level,inside])=>{
                peds=[]; GAR.active=false;
                const c=makeCar('sedan',cx,cy,0);
                // One braking tick reduces 192 to roughly 182 pixels/second at impact.
                Object.assign(c,{driver:'ai',ai:{mode:'idle'},vx:192,vf:192});
                cars=[c];
                for(const q of players){
                    Object.assign(q,{x:cx-80,y:cy,hp:100,armor:0,lvl:0});
                    if(q.mpG)q.mpG.interior=null;
                }
                const p=players[slot];
                Object.assign(p,{x:cx+40,lvl:level});
                if(inside)p.mpG.interior={type:'bank'};
                const sees=laneAhead(c,60,0,false)?.o===p, clear=laneClear(c,0,5,60);
                p.x=cx+7;
                updateCar(c,1/60);
                const hp=p.hp;
                // Sustained contact cannot deal a second hit before separation.
                Object.assign(p,{x:c.x+7,y:c.y});
                updateCar(c,1/60);
                return [sees,clear,hp,p.hp,MP.err];
            };
        }""")
        for slot in (0, 1, 2):
            with self.subTest(slot=slot):
                sees, clear, hp, held, error = page.evaluate("crossing", [slot, 0, False])
                self.assertTrue(sees)
                self.assertFalse(clear)
                self.assertAlmostEqual(hp, 72, delta=1)
                self.assertEqual(held, hp)
                self.assertEqual(error, "")
        for level, inside in ((1, False), (0, True)):
            self.assertEqual(page.evaluate("crossing", [2, level, inside]), [False, True, 100, 100, ""])

    def test_goodwill_follows_the_shooter(self):
        page = self.open_game("&p2=1")
        result = page.evaluate("""() => {
            startGame(true);
            const {cx,cy}=GAR.list[0];
            Object.assign(player,{x:cx-30,y:cy});
            Object.assign(players[1],{x:cx-40,y:cy});
            for(const q of players)mpRun(q,()=>{
                RP().gw=50;
                V7.cd.wit=1e9; // Isolate damage from the separate witnessed-crime penalty.
            });
            const officer=makePed(cx,cy,true);
            officer.hp=30;
            cars=[]; peds=[officer];
            r7Tick(1/60);
            const shot=(shooter,dy)=>{
                bullets=[{x:cx-10,y:cy+dy,vx:600,vy:0,life:1,dmg:6,
                    owner:shooter?'player':'thug',oe:shooter?.eid}];
                stepBullet(0,1/60);
                r7Tick(1/60);
                return [officer.hp,RP().gw,mpRun(players[1],()=>RP().gw)];
            };
            return [shot(null,0),shot(player,8),shot(players[1],0),shot(player,0),MP.err];
        }""")
        self.assertEqual(result, [[24, 50, 50], [24, 50, 50], [18, 50, 46], [12, 46, 46], ""])

    def test_indoor_hammer_uses_impact_position_and_stops_at_cover(self):
        page = self.open_game()
        page.evaluate("startGame(true)")
        for distance, blocked in ((36, False), (120, False), (120, True)):
            with self.subTest(distance=distance, blocked=blocked):
                result = page.evaluate("""([distance,blocked]) => {
                    const r=interior=buildRoom({type:'bank'});
                    const target=r.guard, other=npc(15,190,'guard',{hp:70});
                    r.npcs.push(other);
                    if(blocked)r.props.push({solid:true,x:90,y:170,w:15,h:40});
                    Object.assign(player,{wp:WI_HAM,x:target.x+distance,y:target.y,a:Math.PI,shootT:0});
                    player.ammo[WI_HAM]=1;
                    const hits=V9C.stats.hits;
                    rmThrow9(r);
                    for(let t=0;t<40;t++)rmHamTick9(r,1/60);
                    return [target.hp,target.hostile,other.hp,V9C.stats.hits-hits,r.ham9.length];
                }""", [distance, blocked])
                self.assertEqual(result, [70, False, 70, 0, 0] if blocked else [25, True, 70, 1, 0])
