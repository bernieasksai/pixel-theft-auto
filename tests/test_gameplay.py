"""Exercise the assembled game with real keyboard events and a held clock."""

from browser import BrowserCase


class GameplayTests(BrowserCase):
    def start_solo(self):
        page = self.open_game()
        self.assertEqual(page.evaluate("__game.state"), "title")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("__game.state"), "play")
        return page

    def test_walk_enter_drive_and_exit(self):
        page = self.start_solo()
        start_x = page.evaluate("player.x")
        page.keyboard.down("d")
        page.evaluate("__game.tick(36)")  # Walk east to the starter car.
        page.keyboard.up("d")
        self.assertGreater(page.evaluate("player.x"), start_x)

        page.keyboard.press("e")
        self.assertEqual(page.evaluate("player.inCar?.type"), "sport")
        start_y = page.evaluate("player.inCar.y")
        page.keyboard.down("w")
        page.evaluate("__game.tick(24, true)")
        page.keyboard.up("w")
        self.assertLess(page.evaluate("player.inCar.y"), start_y)
        page.keyboard.press("e")
        self.assertIsNone(page.evaluate("player.inCar"))
        self.assertFalse(page.evaluate("cars.some(c => c.driver === 'player')"))

    def test_inventory_equip_and_weapon_shortcut(self):
        page = self.start_solo()
        self.assertEqual(page.evaluate("player.wp"), 3)
        page.keyboard.press("i")
        page.evaluate("__game.tick(1, true)")  # Render the inventory's action rows.
        self.assertTrue(page.evaluate("INV8.open"))
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("player.wp"), 0)
        page.keyboard.press("Escape")
        self.assertFalse(page.evaluate("INV8.open"))
        page.keyboard.press("4")
        self.assertEqual(page.evaluate("player.wp"), 3)

    def test_shot_and_solo_pause(self):
        page = self.start_solo()
        page.evaluate("__game.tick(2, true)")
        rounds = page.evaluate("player.ammo[3]")
        page.mouse.move(850, 360)
        page.mouse.down()
        page.evaluate("__game.tick(1)")
        page.mouse.up()
        self.assertEqual(page.evaluate("player.ammo[3]"), rounds - 1)
        self.assertTrue(page.evaluate("bullets.some(b => b.owner === 'player')"))

        page.keyboard.press("p")
        self.assertEqual(page.evaluate("state"), "pause")
        before = page.evaluate("[gtime, player.shootT]")
        page.evaluate("__game.tick(20)")
        self.assertEqual(page.evaluate("[gtime, player.shootT]"), before)
        page.keyboard.press("p")
        page.evaluate("__game.tick(1)")
        self.assertGreater(page.evaluate("gtime"), before[0])
        self.assertLess(page.evaluate("player.shootT"), before[1])

    def test_delivery_job_from_phone(self):
        page = self.start_solo()
        for key in ("c", "ArrowRight", "Enter", "Enter"):
            page.keyboard.press(key)
        self.assertEqual(page.evaluate("__game.mission?.type"), "delivery")
        self.assertFalse(page.evaluate("__game.phone.open"))
        payout = page.evaluate("[player.money + mission.reward, xp + mission.xp]")

        # Skip the travel time but allow normal world updates to resolve each stop.
        for stage in (0, 1):
            self.assertEqual(page.evaluate("mission.stage"), stage)
            page.evaluate("""() => {
                const {x, y} = mission.target;
                __game.dbg.tp(x, y);
                __game.tick(1);
            }""")
        self.assertIsNone(page.evaluate("__game.mission"))
        self.assertEqual(page.evaluate("[player.money, xp]"), payout)
        self.assertEqual(page.evaluate("career.missions"), 1)

    def test_bank_deposit_and_return_to_street(self):
        page = self.start_solo()
        cash = page.evaluate("player.money")
        street = page.evaluate("""() => {
            const {x, y} = __game.pois.find(p => p.type === 'bank').spot;
            __game.dbg.tp(x, y);
            __game.tick(1);
            return [x, y];
        }""")
        page.keyboard.press("e")
        page.evaluate("__game.tick(60, true)")  # Finish the entry fade.
        self.assertEqual(page.evaluate("__game.interior?.type"), "bank")
        page.evaluate("""() => {
            const teller = interior.spots.find(s => s.key === 'E' && /^Banking/.test(s.label));
            __game.dbg.tp(teller.x, teller.y);
            __game.tick(1);
        }""")
        page.keyboard.press("e")
        self.assertEqual(page.evaluate("menu?.items[0].label"), "Deposit $100")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[player.money, bank]"), [cash - 100, 100])
        page.keyboard.press("Escape")
        page.evaluate("__game.dbg.tp(interior.door.x, interior.door.y - 10); __game.tick(1)")
        page.keyboard.press("e")
        page.evaluate("__game.tick(60)")
        self.assertIsNone(page.evaluate("__game.interior"))
        self.assertEqual(page.evaluate("[player.x, player.y]"), street)
        page.evaluate("__game.tick(130)")  # Allow the transaction autosave to run.
        saved = page.evaluate("JSON.parse(localStorage.getItem('pixeltheftauto_v2')).profile")
        self.assertEqual([saved["money"], saved["bank"]], [cash - 100, 100])

    def test_current_profile_and_world_survive_continue(self):
        page = self.start_solo()
        page.evaluate("""() => {
            __game.dbg.addLoot('watch');
            player.money = 7525;
            bank = 7700;
            xp = 225;
            player.armor = 57;
            player.wp = 4;
            player.owned[4] = true;
            player.ammo[4] = 54;
            stash.cash = 980;
            DN.day = 6;
            DN.min = 235;
            saveGame();
        }""")
        record = page.evaluate("JSON.parse(localStorage.getItem('pixeltheftauto_v2'))")
        self.assertEqual(record["v"], 4)
        self.assertEqual(record["profile"]["money"], 7525)
        self.assertEqual(record["world"]["tday"], 6)

        page.reload()  # Continue from disk with all in-memory state gone.
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[state, player.money, bank, xp]"), ["play", 7525, 7700, 225])
        self.assertEqual(page.evaluate("[player.armor, player.wp, player.owned[4], player.ammo[4]]"),
                         [57, 4, True, 54])
        self.assertEqual(page.evaluate("player.inv.map(item => item.k)"), ["watch"])
        self.assertEqual(page.evaluate("[stash.cash, DN.day, DN.min, SV.stats.err]"), [980, 6, 235, 0])

    def test_legacy_seven_slot_save_migrates(self):
        page = self.open_game()
        # Use the original public key and flat v3 shape, independent of the current writer.
        page.evaluate("""() => localStorage.setItem('pixeltheftauto_v2', JSON.stringify({
            v: 3, money: 425, bank: 320, xp: 70, armor: 48,
            ammo: [-1, 0, 0, 21, 23, 0, 0], owned: [true, false, false, true, true],
            tools: {lockpick: true}, stash: {cash: 88, items: [], ammo: [0, 0, 0, 22, 0, 0, 0]}
        }))""")
        page.reload()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[player.money, bank, xp, player.armor]"), [425, 320, 70, 48])
        self.assertEqual(page.evaluate("[player.ammo[0] === Infinity, player.ammo[3], player.ammo[4]]"),
                         [True, 21, 23])
        self.assertEqual(page.evaluate("[tools.lockpick, stash.cash, stash.ammo[3]]"), [True, 88, 22])
        record = page.evaluate("JSON.parse(localStorage.getItem('pixeltheftauto_v2'))")
        self.assertEqual(record["v"], 4)
        self.assertTrue(record["profile"]["weapons"][4]["owned"])
        self.assertEqual(record["profile"]["weapons"][4]["ammo"], 23)
