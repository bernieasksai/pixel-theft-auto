"""Fishing and police-boat regressions using isolated, deterministic water scenes."""

from browser import BrowserCase


class FishingTests(BrowserCase):
    def start(self, coop=False):
        page = self.open_game("&p2=1" if coop else "")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("state"), "play")
        return page

    def test_all_long_cast_ranks_and_rod_bonuses(self):
        page = self.start()
        casts = page.evaluate("""() => {
            const c=makeBoat('fishing',90*T,191*T,0);
            cars=[c];c.driver='player';player.inCar=c;
            const rows=[];
            for(const rod of ['rod0','rod1','rod2','rod3']) {
                I8().gear[rod]=true;
                gearEquip8(rod,true);
                for(let rank=0;rank<=3;rank++){
                    FL().perks.cast=rank;
                    FL().bait={shrimp:3,lure:3};
                    v6Start(v6Avail());
                    F6.pow=1;
                    v6Cast();
                    for(let i=0;i<35;i++)v6Tick(1/60);
                    rows.push([F6?.st,F6?.cd,FL().bait.shrimp,FL().bait.lure]);
                }
            }
            c.vy=-10;c.y-=50;
            v6Tick(1/60);
            return [rows,!F6,V6.stats.lastCancel];
        }""")
        expected = [["wait", 160 + (rank + bonus) * 25, 2, 2]
                    for bonus in (0, 1, 1, 2) for rank in range(4)]
        self.assertEqual(casts, [expected, True, "DRIFTED TOO FAR - LINE IN"])

    def test_only_cast_owner_can_interrupt_by_movement_or_damage(self):
        page = self.start(coop=True)
        page.evaluate("""() => {
            const s=FSPOT6[0];
            player.x=s.x;player.y=s.y;player.swim=false;
            window.castHere=()=>{
                v6Start(v6Avail());
                F6.pow=0.4;
                v6Cast();
                F6.st='wait';F6.wait=10;
            };
            castHere();
        }""")
        page.keyboard.down("ArrowUp")
        page.evaluate("__game.tick(1)")
        page.keyboard.up("ArrowUp")
        self.assertEqual(page.evaluate("F6?.st"), "wait")
        result = page.evaluate("""() => {
            const guest=players[1];
            const prompt=mpRun(guest,()=>{
                computePrompts();
                hurtPlayer(4);
                return prompts.E?.label||'';
            });
            guest.mpG.interior={type:'shop'};
            v6Tick(1/60);
            guest.mpG.interior=null;
            const after=F6?.st;
            hurtPlayer(4);
            return [after,prompt!=='Stop fishing',F6===null,MP.err];
        }""")
        self.assertEqual(result, ["wait", True, True, ""])
        page.evaluate("castHere()")
        page.keyboard.down("w")
        page.evaluate("__game.tick(1)")
        self.assertIsNone(page.evaluate("F6"))

    def test_wanted_guest_spawns_police_boat_and_gets_arrested(self):
        page = self.start(coop=True)
        result = page.evaluate("""() => {
            const guest=players[1];
            Object.assign(guest,{x:90*T,y:191*T,swim:true});
            Object.assign(guest.mpG,{stars:3,heat:400,lastSeen:10});
            gtime=50;V5.tick=0;V5.copT=0;
            v5Tick(1/60);
            const boat=cars.find(c=>c.driver==='copboat');
            if(!boat)return ['missing'];
            const d=Math.hypot(boat.x-guest.x,boat.y-guest.y);
            const targeting=mpOwnerOfCar(boat)===guest;
            boat.x=guest.x-20;boat.y=guest.y;boat.cb.bust=1.19;
            updateCar(boat,1/60);
            return [targeting,d>479&&d<721,state,guest.mpG.state,guest.mpG.deadMsg,MP.err];
        }""")
        self.assertEqual(result, [True, True, "play", "dead", "BUSTED", ""])

    def test_shared_fleet_cap_and_target_departure(self):
        page = self.start(coop=True)
        result = page.evaluate("""() => {
            const guest=players[1];
            Object.assign(guest,{x:110*T,y:191*T,swim:true});
            Object.assign(guest.mpG,{stars:4,heat:700});
            const c=makeBoat('fishing',90*T,191*T,0);
            cars=[c];c.driver='player';player.inCar=c;
            stars=5;
            const step=()=>{gtime+=6;V5.tick=0;v5Tick(1/60);};
            const fleet=()=>cars.filter(c=>c.driver==='copboat'&&!c.cb.leave);
            step();step();step();
            const size=fleet().length;
            const targets=new Set(fleet().map(c=>c.cb.tgtEid)).size;
            c.driver=null;player.inCar=null;
            for(const boat of fleet())updateCar(boat,1/60);
            const retargeted=fleet().every(c=>mpOwnerOfCar(c)===guest);
            players.splice(players.indexOf(guest),1);
            for(const boat of fleet())updateCar(boat,1/60);
            return [size,targets,retargeted,fleet().length,MP.err];
        }""")
        self.assertEqual(result, [2, 2, True, 0, ""])

    def test_indoor_host_and_second_outdoor_suspect(self):
        page = self.start(coop=True)
        result = page.evaluate("""() => {
            const driver=players[1],suspect=mpAddP2();
            interior={type:'shop'};
            Object.assign(suspect,{x:90*T,y:191*T,swim:true});
            Object.assign(suspect.mpG,{stars:3,heat:400,lastSeen:10});
            const boat=makeBoat('policeboat',suspect.x-20,suspect.y,0);
            boat.driver='copboat';
            boat.cb={shootT:2,bust:1.19,leave:false,tgtEid:suspect.eid};
            cars=[boat];
            mpRun(driver,()=>updateCar(boat,1/60));
            return [state,driver.mpG.state,suspect.mpG.state,suspect.mpG.deadMsg,MP.err];
        }""")
        self.assertEqual(result, ["play", "play", "dead", "BUSTED", ""])
