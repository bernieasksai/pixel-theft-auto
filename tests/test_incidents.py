"""Exercise delayed witness reports, stealth and interrupted street events."""

from browser import BrowserCase


class IncidentTests(BrowserCase):
    def test_a_dropped_report_does_not_clear_other_crimes(self):
        page = self.open_game()
        page.evaluate("""() => {
            startGame(true);
            const {cx,cy}=GAR.list[0];
            Object.assign(player,{x:cx,y:cy});
            cars=[];
            // Only the first witness will lose sight. Force that specific
            // post-call roll to succeed without replacing the game RNG.
            Object.assign(CR9.fz,{max:1,postK:100});
            window.report=([second,later,seen])=>{
                heat=stars=0;
                CR9post.length=0;
                const q=makePed(cx+3,cy,false);
                peds=[q];
                stCall(q,'assault',60,false);
                if(second){
                    const other=makePed(cx-3,cy,false);
                    peds.push(other);
                    stCall(other,'assault',second,false);
                }
                for(const c of ST.calls)c.t=.01;
                stTickCalls(1/60);
                const booked=heat;
                if(later)addHeat(later);
                stars=calcStars();
                AL.gate={t0:gtime,eta:12};
                W9.st.phase='due';
                q.x+=1000;
                if(seen)peds.push(makePed(cx+4,cy,true));
                stTickCalls(CR9.fz.postT);
                return [booked,heat,stars,!!AL.gate,W9.st.phase];
            };
        }""")
        for case, expected in [
            ([0, 0, False], [60, 0, 0, False, "none"]),
            ([0, 400, False], [60, 400, 3, True, "due"]),
            ([100, 0, False], [160, 100, 1, True, "due"]),
            ([0, 0, True], [60, 60, 1, True, "due"]),
        ]:
            with self.subTest(case=case):
                self.assertEqual(page.evaluate("report", case), expected)

    def test_weather_and_crouch_agree_with_witness_sight(self):
        page = self.open_game()
        result = page.evaluate("""() => {
            startGame(true);
            const {cx,cy}=GAR.list[0];
            Object.assign(player,{x:cx,y:cy});
            cars=[]; peds=[makePed(cx+4,cy,false)];
            DN.dark=1;
            WX.rain=1; WX.flash=0;
            ST.crouch=true;
            const readings=[];
            function record(){
                stTick(1/60);
                readings.push([ST.vis,stFind(cx,cy).vis]);
            }
            record();
            WX.flash=1;
            record();
            WX.flash=0; WX.rain=0;
            record();
            ST.crouch=false;
            record();
            return readings;
        }""")
        for meter, witness in result:
            self.assertAlmostEqual(meter, witness)
        self.assertAlmostEqual(result[1][0], 0.95)
        self.assertLess(result[0][0], result[2][0])
        self.assertLess(result[2][0], result[3][0])

    def test_noise_perk_is_applied_once_at_every_tier(self):
        page = self.open_game()
        values = page.evaluate("""() => {
            startGame(true);
            const {cx,cy}=GAR.list[0];
            Object.assign(player,{x:cx,y:cy,vx:150,vy:0});
            peds=[makePed(cx+3,cy,false)]; cars=[];
            keys.ShiftLeft=true;
            return [0,3,10,25].map(unseen=>{
                STR().unseen=unseen;
                ST.noise=0;
                stTick(1/60);
                return stFind(cx,cy).hearR;
            });
        }""")
        for actual, factor in zip(values, (1, .8, .6, .4)):
            self.assertAlmostEqual(actual, 430 * .35 * factor)

    def test_disguise_requires_a_change(self):
        page = self.open_game()
        page.evaluate("startGame(true)")
        stars = page.evaluate("""() => {
            interior=buildRoom({type:'clothing'});
            heat=160; stars=2;
            player.outfit.hat=null;
            wear('hat',null);
            const empty=stars;
            const top=player.outfit.top;
            wear('top',top.t,top.c);
            const same=stars;
            wear('hat','cap','#ffffff');
            const changed=stars;
            wear('hat',null);
            return [empty,same,changed,stars];
        }""")
        self.assertEqual(stars, [2, 2, 1, 1])

    def test_bank_prompt_and_robbery_use_firearm_capability(self):
        page = self.open_game()
        page.evaluate("startGame(true)")
        robberies = page.evaluate("""() => WEAPONS.map((weapon,i)=>{
            const room=interior=buildRoom({type:'bank'});
            player.wp=i;
            const action=room.spots.find(s=>s.key==='R');
            const needGun=action.label().includes('need a gun');
            action.act();
            return [weapon.name,needGun,!!room.rob];
        })""")
        for name, prompt, started in robberies:
            with self.subTest(name=name):
                allowed = name in {"PISTOL", "S-UZI", "SHOTGUN", "RIFLE"}
                self.assertEqual((prompt, started), (not allowed, allowed))

    def test_lane_clearance_uses_both_ends_of_a_rotated_lane(self):
        page = self.open_game()
        failed = page.evaluate("""() => {
            startGame(true);
            const c=makeCar('sedan',500,500,0), other=makeCar('sedan',0,0,0);
            cars=[c,other];
            const errors=[];
            for(const a of [0,Math.PI/4,Math.PI/2,-Math.PI/3]){
                c.a=a;
                const x=Math.cos(a), y=Math.sin(a);
                for(const lat of [0,32,-32])for(const f of [-175.01,-174.99,-150,-81,-80,39.99,40.01])
                for(const side of [0,19.99,20.01]){
                    other.x=c.x+x*f-y*(lat+side);
                    other.y=c.y+y*f+x*(lat+side);
                    const clear=f<=-175||f>=40||side>=20;
                    if(laneClear(c,lat,175,40)!==clear)errors.push([a,lat,f,side]);
                }
            }
            c.a=0; other.y=c.y; other.x=c.x-175;
            if(!laneClear(c,0,175,40))errors.push('exact rear limit');
            return errors.slice(0,5);
        }""")
        self.assertEqual(failed, [])

    def test_interrupted_mugging_releases_the_victim(self):
        page = self.open_game()
        page.evaluate("""() => {
            startGame(true);
            const {cx,cy}=GAR.list[0];
            focus.x=cx-200; focus.y=cy; cars=[];
            window.interrupt=mode=>{
                const v=makePed(cx,cy,false);
                peds=[v];
                const job=startMug(), m=job.mugger;
                Object.assign(m,{x:cx-6,y:cy});
                updatePed(m,1/60);
                const held=!!v.mugHeld;
                if(mode==='dead')killPed(m,true);
                if(mode==='arrest')job.cuffed=m.cuffed=true;
                if(mode==='gone')peds.splice(peds.indexOf(m),1);
                if(mode==='lost')peds.splice(peds.indexOf(v),1);
                if(mode==='timeout')job.t=240;
                if(mode==='success'){job.ph=2;updatePed(m,1/60);}
                tickJob(job,3);
                const released=!v.mugHeld&&!v.mugV;
                if(mode!=='lost')for(let i=0;i<30;i++)updatePed(v,1/60);
                return [held,released,mode==='lost'||Math.hypot(v.x-cx,v.y-cy)>1,
                        mode==='success'?job.phase==='flee':job.done&&!m.mug];
            };
        }""")
        for mode in ("dead", "arrest", "gone", "lost", "timeout", "success"):
            with self.subTest(mode=mode):
                self.assertEqual(page.evaluate("interrupt", mode), [True] * 4)
