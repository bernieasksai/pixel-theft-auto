"""Check transaction and vehicle ownership at the time an action runs."""

from browser import BrowserCase


class TransactionTests(BrowserCase):
    def start(self, coop=False):
        page = self.open_game("&p2=1" if coop else "")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("state"), "play")
        return page

    def test_property_and_pickup_only_once_between_frames(self):
        page = self.start()
        page.evaluate("""() => {
            const apt=pois.find(o=>o.type==='apt'&&o.big);
            player.money=4000;
            bank=9000;
            Object.assign(player,apt.spot);
            computePrompts();
        }""")
        self.assertIn("Buy SKYLINE", page.evaluate("prompts.E.label"))
        page.keyboard.press("e")
        page.keyboard.press("Enter")
        page.evaluate("pressBtn({id:'act',key:'KeyE'},77)")
        self.assertEqual(page.evaluate("[player.money,bank,xp]"), [0, 7000, 50])

        # Stand at a real loot prompt. Its original callback must also reject replay.
        page.evaluate("""() => {
            for(const house of pois.filter(o=>o.type==='house')){
                const r=buildRoom3(house);
                const spot=r.spots.find(s=>typeof s.label==='function'&&/Game Console/.test(s.label()));
                if(!spot)continue;
                interior=r;
                player.x=spot.x;
                player.y=spot.y;
                computePrompts();
                window.originalPickup=prompts.E.act;
                break;
            }
        }""")
        self.assertIn("Game Console", page.evaluate("prompts.E.label"))
        page.keyboard.press("e")
        page.keyboard.press("Enter")
        page.evaluate("originalPickup()")
        self.assertEqual(page.evaluate("[player.inv.length,interior.took,xp]"), [1, 1, 54])

    def test_guest_cannot_debit_host_profile(self):
        page = self.start(coop=True)
        result = page.evaluate("""() => {
            const apt=pois.find(o=>o.type==='apt'&&o.big),guest=players[1];
            bank=6200;
            Object.assign(guest,apt.spot);
            mpRun(guest,()=>{
                computePrompts();
                mpActs({ed:true});
                bankTx(-100);
                player.money=85;
                shopItems({type:'grocery'}).find(i=>i.label==='Candy bar').act();
            });
            saveGame();
            const saved=JSON.parse(localStorage.getItem(SAVE_KEY)).profile;
            return [bank,apt.owned,guest.money,guest.mpG.xp,saved.bank,saved.apts.includes(apt.name),MP.err];
        }""")
        self.assertEqual(result, [6200, False, 80, 0, 6200, False, ""])

    def test_spares_recheck_weight_and_copy_limits_before_payment(self):
        page = self.start()
        result = page.evaluate("""() => {
            player.money=5000;
            const buySaw=()=>hwItems9({}).find(i=>/chainsaw/i.test(i.label)).act();
            buySaw(); // First saw includes fuel, no spare weight.
            const stale=hwItems9({}).find(i=>i.label==='Spare chainsaw');
            buySaw();
            stale.act(); // The first spare has filled 5 out of 8 kg.
            const rejected=[player.money,spares8(WI_SAW).length,player.ammo[WI_SAW]];
            player.inv=[{k:'guitar',w:3}];
            buySaw();
            const exact=[player.money,carryW(),spares8(WI_SAW).length];
            player.inv=[];
            tools.bag=true;
            for(let i=0;i<3;i++)addSpare8(WI_MACHETE);
            player.ammo[WI_MACHETE]=Infinity;
            hwItems9({}).find(i=>i.label==='Spare machete').act();
            const cap=[player.money,spares8(WI_MACHETE).length];
            for(let i=0;i<3;i++)addSpare8(3);
            player.ammo[WI_CROW]=Infinity;
            const pawn=pois.find(o=>o.type==='pawn');
            openPawn(pawn);
            activateMenuItem(menu.items.findIndex(i=>/Used crowbar/.test(i.label)));
            return [rejected,exact,cap,player.money,spares8().length,
                pawn.stock.find(s=>s.s.id==='crow9').sold];
        }""")
        self.assertEqual(result, [[3200, 1, 100], [2300, 8, 1], [2300, 3], 2300, 6, False])

    def pawn(self, page):
        page.evaluate("""() => {
            player.money=300;
            const shop=pois.find(o=>o.type==='pawn');
            BB9={shop,items:[
                {x:{k:'watch',name:'Watch',w:1,val:120},until:bbNow9()+1},
                {x:{k:'tv',name:'TV',w:6,val:320},until:bbNow9()+2}
            ]};
            openPawn(shop);
            window.watchAction=menu.items.find(i=>i.label==='Buy back: Watch').act;
            window.allAction=menu.items.find(i=>i.label.includes('Buy back ALL')).act;
        }""")

    def test_expired_buyback_cannot_take_another_listing(self):
        page = self.start()
        self.pawn(page)
        page.evaluate("DN.min+=1; __game.tick(1); watchAction(); allAction()")
        self.assertEqual(page.evaluate("[player.money,player.inv.length,BB9.items.map(e=>e.x.k)]"),
                         [300, 0, ["tv"]])
        self.assertFalse(page.evaluate("menu.items.some(i=>/Buy back: Watch/.test(i.label))"))
        page.evaluate("""() => {
            const last=menu.items.find(i=>i.label==='Buy back: TV').act;
            DN.min+=2;
            __game.tick(1);
            last();
        }""")
        self.assertEqual(page.evaluate("[player.money,player.inv.length,BB9]"), [300, 0, None])

    def test_buyback_checks_shop_deadline_and_whole_order(self):
        page = self.start()
        self.pawn(page)
        page.evaluate("closeMenu(); watchAction()")
        self.assertEqual(page.evaluate("[player.money,player.inv.length]"), [300, 0])
        self.pawn(page)
        page.evaluate("DN.min+=1; allAction()")  # No update after expiry yet.
        self.assertEqual(page.evaluate("[player.money,player.inv.length]"), [300, 0])
        self.pawn(page)
        page.evaluate("player.money=100; allAction()")
        self.assertEqual(page.evaluate("[player.money,player.inv.length,BB9.items.length]"), [100, 0, 2])
        page.evaluate("player.money=300; allAction()")
        self.assertEqual(page.evaluate("[player.money,player.inv.map(x=>x.k),BB9]"),
                         [80, ["watch", "tv"], None])

    def test_inventory_uses_current_tab_without_a_frame(self):
        page = self.start()
        page.keyboard.press("i")
        page.evaluate("__game.tick(1,true)")
        page.keyboard.press("ArrowRight")
        page.keyboard.press("1")
        self.assertEqual(page.evaluate("[player.wp,gps?.type,INV8.open]"), [3, "gun", False])

    def test_inventory_ignores_stale_hit_and_shifted_items(self):
        page = self.start()
        page.evaluate("""() => {
            addLoot('watch');addLoot('watch');
            openInv8(TABS8.findIndex(t=>t[0]==='items'));
            INV8.sel=2;
            __game.tick(1,true);
            player.inv.shift();
            invKey8('Digit2'); // The next watch shifted into the selected row.
            openInv8(0);
            __game.tick(1,true);
            const action=INV8.rects[1+TABS8.length];
            invKey8('ArrowRight');
            tap8(action.x+4,action.y+4);
        }""")
        self.assertEqual(page.evaluate("[player.inv.length,player.wp,INV8.tab]"), [1, 3, 1])

    def test_towing_an_occupied_car_and_sale_after_reentry(self):
        page = self.start(coop=True)
        result = page.evaluate("""() => {
            const {x,y}=pois.find(o=>o.type==='chop').spot;
            const t=makeCar('tow',x+38,y,0),c=makeCar('sedan',x,y,0);
            cars=[t,c];
            t.driver=c.driver='player';
            player.inCar=t;
            players[1].inCar=c;
            player.money=0;
            const blocked=!w4TowAction();
            if(t.tow)w4Drop(t);
            const first=[blocked,cars.includes(c),player.money];
            players[1].inCar=null;c.driver=null;
            w4TowAction();
            players[1].inCar=c;c.driver='player';
            w4Drop(t);
            const late=[cars.includes(c),player.money,!c.towed,!t.tow];
            players[1].inCar=null;c.driver=null;
            w4TowAction();
            w4Drop(t);
            return [first,late,cars.includes(c),player.money];
        }""")
        self.assertEqual(result, [[True, True, 0], [True, 0, True, True], False, 180])

    def test_garage_swap_and_damage_survive_continue(self):
        page = self.start()
        page.evaluate("""() => {
            const h=pois.find(o=>o.type==='apt'&&o.owned);
            const car=makeCar('sedan',h.spot.x,h.spot.y,0);
            cars=[car];
            player.inCar=car;
            car.driver='player';
            car.up.arm=2;car.up.nitro=1;applyUpgrades(car);
            car.hp=25;car.flat=true;car.nos=0;
            computePrompts();
        }""")
        self.assertIn("garage", page.evaluate("prompts.E.label"))
        page.keyboard.press("e")
        page.keyboard.press("Enter")
        page.evaluate("saveGame()")
        page.reload()
        page.keyboard.press("Enter")
        result = page.evaluate("""() => {
            const h=pois.find(o=>o.type==='apt'&&o.owned);
            const next=makeCar('sport',h.spot.x,h.spot.y,0);
            cars=[next];
            player.inCar=next;next.driver='player';
            storeCar(h);
            const out=cars[0];
            return [garages[h.id]?.type,cars.length,out?.type,out?.hp,out?.flat,out?.nos,out?.up.arm];
        }""")
        self.assertEqual(result, ["sport", 1, "sedan", 25, True, 0, 2])

    def test_storage_eligibility_and_vehicle_identity_rechecked(self):
        page = self.start()
        result = page.evaluate("""() => {
            const h=pois.find(o=>o.type==='apt'&&o.owned);
            const results=[];
            for(const problem of [{fire:1},{hp:0},{wreck:true},{missionCar:true}]){
                const car=makeCar('sedan',h.spot.x,h.spot.y,0);
                cars=[car];player.inCar=car;car.driver='player';
                computePrompts();
                const action=prompts.E.act;
                Object.assign(car,problem);
                action();
                computePrompts();
                results.push(cars.includes(car)&&!garages[h.id]&&!prompts.E);
            }
            const first=makeCar('sedan',h.spot.x,h.spot.y,0);
            const second=makeCar('van',h.spot.x,h.spot.y,0);
            cars=[first,second];player.inCar=first;
            computePrompts();
            player.inCar=second;
            prompts.E.act();
            results.push(player.inCar===second&&!garages[h.id]);
            return results;
        }""")
        self.assertEqual(result, [True] * 5)

    def test_blocked_retrieval_preserves_both_vehicles_and_other_decks(self):
        page = self.start(coop=True)
        result = page.evaluate("""() => {
            const h=pois.find(o=>o.type==='apt'&&o.owned);
            const [nx,ny]=h.n,x=h.spot.x+nx*26,y=h.spot.y+ny*26;
            cars=[0,48,-48,96,-96].map(d=>makeCar('sedan',x-ny*d,y+nx*d,0));
            const guest=players[1],first=cars[0];
            guest.inCar=first; first.driver='player';
            const saved={type:'sport',hp:45,nos:0};
            garages[h.id]=saved;
            takeCar(h);
            const blocked=[cars.includes(first),garages[h.id]===saved,cars.length];
            first.lvl=1;
            takeCar(h);
            const out=cars.find(c=>c.type==='sport');
            return [blocked,cars.includes(first),!garages[h.id],out?.hp,out?.nos,out?.x===x,out?.y===y];
        }""")
        self.assertEqual(result, [[True, True, 5], True, True, 45, 0, True, True])

    def test_mission_spawn_keeps_guest_driver(self):
        page = self.start(coop=True)
        result = page.evaluate("""() => {
            const spot=lotSlots.find(s=>Math.hypot(s.x-player.x,s.y-player.y)>500&&
                Math.hypot(s.x-player.x,s.y-player.y)<1500);
            lotSlots.splice(0,lotSlots.length,spot);
            const occupied=makeCar('sedan',spot.x,spot.y,spot.a);
            occupied.driver='player';players[1].inCar=occupied;
            cars=[occupied];
            startMission(genOffer('steal'));
            return [cars.includes(occupied),mission?.type,Math.hypot(mission.car.x-spot.x,mission.car.y-spot.y)>30];
        }""")
        self.assertEqual(result, [True, "steal", True])

    def test_marina_capacity_departure_and_return(self):
        page = self.start()
        result = page.evaluate("""() => {
            player.money=500;
            const marina=M5.moor.filter(m=>m.zone==='marina'&&m.kind!=='police');
            M5.moor=[marina[0],marina[1]];
            v5Moor();
            const rent=rentBoat5('jetski',60);
            rent();rent();rent();
            __game.tick(40);
            const [a,b]=M5.moor;
            const count=m=>cars.filter(c=>c.boat&&Math.hypot(c.x-m.x,c.y-m.y)<10).length;
            const before=[player.money,count(a),count(b),a.c?.rented,b.c?.rented,a.c?.moor===a];
            const first=a.c;
            first.x+=250;first.driver='player';player.inCar=first;
            v5Moor();
            const departed=[!first.moor,cars.includes(first),first!==a.c];
            // A hull back at the dock blocks both restocking and new rentals.
            cars=cars.filter(c=>c!==a.c);
            first.x=a.x;first.y=a.y;
            v5Moor();rent();
            const returned=[count(a),player.money];
            first.driver=null;player.inCar=null;first.wreck=true;first.sinkT=6;
            boatUpdate5(first,1/60);
            V5.tick=0;v5Tick(1/60);v5Moor();
            return [before,departed,returned,!cars.includes(first),count(a)];
        }""")
        self.assertEqual(result, [[380, 1, 1, True, True, True], [True, True, True], [1, 380], True, 1])
