"""Use isolated browser profiles and simulate storage failures only for PTA's game slot."""

from browser import BrowserCase


class SaveTests(BrowserCase):
    def start(self, **options):
        page = self.open_game(**options)
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("state"), "play")
        return page

    def seed(self, page):
        page.evaluate("""() => {
            player.money = 7525;
            bank = 7700;
            xp = 225;
            player.ammo[4] = 47;
            player.owned[4] = true;
            saveGame();
        }""")
        return page.evaluate("localStorage.getItem(SAVE_KEY)")

    def monitor(self, page):
        page.evaluate("""() => {
            const {setItem, getItem} = Storage.prototype;
            window.slot = {reads: 0, writes: [], denyRead: false, denyWrite: false};
            Storage.prototype.getItem = function(key) {
                if (key === SAVE_KEY) {
                    slot.reads++;
                    if (slot.denyRead) throw new Error('read denied');
                }
                return getItem.call(this, key);
            };
            Storage.prototype.setItem = function(key, value) {
                if (key === SAVE_KEY) {
                    let v;
                    try { v = JSON.parse(value).v; } catch { v = 'invalid'; }
                    slot.writes.push(v);
                    if (slot.denyWrite || (slot.denyV4 && v === 4)) throw new Error('quota');
                }
                return setItem.call(this, key, value);
            };
        }""")

    def test_continue_is_read_only_and_save_is_one_complete_record(self):
        page = self.start()
        original = self.seed(page)
        page.reload()
        self.monitor(page)
        page.evaluate("slot.denyWrite = true")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[player.money, bank, xp, player.ammo[4], slot.writes]"),
                         [7525, 7700, 225, 47, []])
        page.evaluate("""() => {
            openPhone('system');
            phoneView().items.find(i => i.label === 'Save game').act();
        }""")
        self.assertEqual(page.evaluate("slot.writes"), [4])
        self.assertIn("SAVE FAILED", page.evaluate("noteInit().hist[0].text"))
        self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), original)
        page.evaluate("slot.denyWrite = false; slot.denyV4 = true; player.money += 1")
        self.assertFalse(page.evaluate("saveGame()"))
        self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), original)
        self.assertTrue(page.evaluate("slot.denyV4 = false; saveGame()"))
        self.assertEqual(page.evaluate("slot.writes"), [4, 4, 4])
        page.reload()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[player.money, bank, xp, player.ammo[4]]"), [7526, 7700, 225, 47])

    def test_failed_read_or_invalid_record_disables_writes_until_recovery(self):
        page = self.start()
        original = self.seed(page)
        for bad in (None, "{", '{"v":4,"profile":{},"world":{}}', '{"v":5,"money":100}'):
            with self.subTest(record=bad):
                page.evaluate("text => localStorage.setItem(SAVE_KEY, text)", bad or original)
                page.reload()
                self.monitor(page)
                page.evaluate("value => slot.denyRead = value", bad is None)
                page.keyboard.press("Enter")
                page.evaluate("""() => {
                    slot.denyRead = false;
                    saveT = 0;
                    __game.tick(2);
                    saveGame();
                }""")
                self.assertEqual(page.evaluate("slot.writes"), [])
                self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), bad or original)
        page.evaluate("s => localStorage.setItem(SAVE_KEY, s)", original)
        self.assertTrue(page.evaluate("__game.dbg.loadGame()"))
        self.assertEqual(page.evaluate("[player.money, bank, xp]"), [7525, 7700, 225])
        self.assertTrue(page.evaluate("saveGame()"))

    def test_legacy_migration_never_replaces_the_slot_on_a_failed_write(self):
        page = self.open_game()
        old = '{"v":3,"money":223,"bank":47,"ammo":[-1,0,0,38,0,0,0],"tod":57,"tday":4}'
        page.evaluate("s => localStorage.setItem(SAVE_KEY, s)", old)
        self.monitor(page)
        page.evaluate("slot.denyV4 = true")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[player.money, bank, player.ammo[3], DN.day, DN.min]"),
                         [223, 47, 38, 4, 57])
        self.assertTrue(page.evaluate("player.owned[3]"))
        self.assertEqual(page.evaluate("slot.writes"), [4])
        self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), old)
        self.assertTrue(page.evaluate("slot.denyV4 = false; saveGame()"))
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY)).profile.money"), 223)

    def test_indoor_transactions_autosave_once_after_unpausing(self):
        page = self.start()
        for room, label, expected in [
                ("bank", "Deposit $100", [50, 100, 0]),
                ("grocery", "Candy bar", [45, 100, 0]),
                ("apt", "Stash ALL cash", [0, 100, 45])]:
            with self.subTest(room=room):
                page.evaluate("""([type, label]) => {
                    const poi = pois.find(p => p.type === type && (type !== 'apt' || p.owned));
                    __game.dbg.enterRoom(poi);
                    if (type === 'bank') openBank('Bank');
                    else if (type === 'apt') openStash(poi);
                    else openShop(poi);
                    activateMenuItem(menu.items.findIndex(i => i.label === label));
                    closeMenu();
                }""", [room, label])
                self.monitor(page)
                page.keyboard.press("p")
                page.evaluate("__game.tick(130)")
                self.assertEqual(page.evaluate("slot.writes"), [])
                page.keyboard.press("p")
                page.evaluate("__game.tick(130)")
                self.assertEqual(page.evaluate("[interior.type, slot.writes]"), [room, [4]])
                page.reload()
                page.keyboard.press("Enter")
                self.assertEqual(page.evaluate("[player.money, bank, stash.cash]"), expected)

    def test_death_checkpoint_includes_final_gear_and_recovery_state(self):
        for outcome in ("wasted", "busted"):
            for inside in (False, True):
                with self.subTest(outcome=outcome, inside=inside):
                    page = self.start()
                    self.monitor(page)
                    page.evaluate("""([outcome, inside]) => {
                        if (inside) __game.dbg.enterRoom(pois.find(p => p.type === 'bank'));
                        player.money = 1000;
                        bank = 560;
                        TKR().ms[25] = true;
                        player.armor = 0;
                        player.inv = [{k: 'watch', name: 'Watch', val: 100, w: 1},
                                      {k: 'fish', sp: 'snapper', name: 'Fish', val: 20, w: 1},
                                      {k: 'gun', wi: 3, name: 'Spare pistol', val: 85, w: 1}];
                        player.owned[3] = true;
                        heat = 340;
                        stars = 3;
                        lastSeen = 1;
                        if (outcome === 'wasted') wasted(); else busted();
                    }""", [outcome, inside])
                    self.assertEqual(page.evaluate("[state,slot.writes]"), ["dead", [4]])
                    saved = page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY))")
                    self.assertEqual(saved["world"]["wanted"], dict(heat=0, stars=0, lastSeen=99))
                    if inside:
                        # End the death screen without granting the next periodic save.
                        page.evaluate("__game.tick(212)")
                        self.assertEqual(page.evaluate("[state,stars,player.armor,slot.writes]"),
                                         ["play", 0, 50, [4]])
                    page.reload()
                    page.keyboard.press("Enter")
                    expected = [0, 48, ["fish", "gun"], 1] if outcome == "wasted" else [900, 0, ["fish"], 0]
                    self.assertEqual(page.evaluate("[player.money,player.ammo[3],player.inv.map(x=>x.k),BB9?.items.length||0]"),
                                     expected)
                    self.assertEqual(page.evaluate("[bank, heat, stars, player.armor]"), [560, 0, 0, 50])

    def test_new_game_requires_confirmation_and_keeps_previous_slot_until_save(self):
        for method in ("keyboard", "mouse", "touch", "phone"):
            with self.subTest(method=method):
                page = self.start(touch=method == "touch")
                original = self.seed(page)
                if method != "phone":
                    page.reload()
                    page.evaluate("__game.tick(1, true)")
                decisions = []
                def decide(dialog):
                    decisions.append(dialog.message)
                    if len(decisions) == 1:
                        dialog.dismiss()
                    else:
                        dialog.accept()

                page.on("dialog", decide)

                def request():
                    if method == "keyboard":
                        page.keyboard.press("n")
                    elif method == "phone":
                        page.evaluate("""() => {
                            openPhone('system');
                            phoneView().items.find(i => /new game/i.test(i.label)).act();
                        }""")
                    else:
                        button = page.evaluate("__game.touch.btns.find(b => b.id === 'new')")
                        click = page.touchscreen.tap if method == "touch" else page.mouse.click
                        click(button["x"], button["y"])

                request()
                self.assertEqual(len(decisions), 1)
                self.assertEqual(page.evaluate("state"), "play" if method == "phone" else "title")
                self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), original)
                request()
                self.assertEqual(len(decisions), 2)
                self.assertEqual(page.evaluate("[state,player.money]"), ["play", 150])
                self.monitor(page)
                page.evaluate("slot.denyWrite = true; saveGame()")
                self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), original)
                self.assertTrue(page.evaluate("slot.denyWrite = false; saveGame()"))
                self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY)).profile.money"), 150)

    def test_interrupted_restart_and_stale_tab_cannot_clobber_progress(self):
        page = self.start()
        original = self.seed(page)
        page.on("dialog", lambda dialog: dialog.accept())
        interrupted = page.evaluate("""() => {
            const spawn = spawnPed;
            spawnPed = () => { throw new Error('interrupted'); };
            try { startGame(true); }
            catch (e) { return e.message; }
            finally { spawnPed = spawn; }
        }""")
        self.assertEqual(interrupted, "interrupted")
        page.evaluate("saveGame()")
        self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), original)
        page.reload()
        page.keyboard.press("Enter")
        page.evaluate("""() => {
            const newer = JSON.parse(localStorage.getItem(SAVE_KEY));
            newer.profile.money++;
            localStorage.setItem(SAVE_KEY, JSON.stringify(newer));
            saveGame();
        }""")
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY)).profile.money"), 7526)

    def test_read_and_clear_persist_in_game_time_with_pending_buyback(self):
        page = self.start()
        page.evaluate("""() => {
            DN.day = 8;
            DN.min = 603;
            bbFence9([{k:'watch',name:'Watch',val:100,w:1}], player.x, player.y);
            notify('TEST MEMO', 'info', 2, {imp:true});
            saveGame();
            player.money = 999;
            for (const h of noteInit().hist.filter(h => h.imp)) imp9Mark(h,true);
        }""")
        saved = page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY))")
        self.assertNotIn("msg9", saved)
        self.assertEqual(saved["profile"]["money"], 150)
        self.assertEqual(len(saved["profile"]["msgs"]), 2)
        self.assertTrue(all(m["read"] for m in saved["profile"]["msgs"]))
        page.reload()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("imp9Pack().map(m => [m.read,m.day,m.minute])"),
                         [[True, 8, 603], [True, 8, 603]])
        page.evaluate("""() => {
            openPhone('msgs');
            phoneView().items.find(i => i.label === 'Clear all messages').act();
        }""")
        page.reload()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("imp9Pack().map(m => [m.read,m.ref])"), [[True, "bb9"]])

    def test_guest_and_remote_actor_cannot_modify_the_local_save(self):
        page = self.open_game("&p2=1")
        page.keyboard.press("Enter")
        old = self.seed(page)
        self.monitor(page)
        page.evaluate("""() => {
            notify('TEST MEMO', 'info', 2, {imp:true});
            mpRun(players[1], () => { saveGame(); imp9Store(); });
            NET.role = 'client';
            saveGame();
            imp9Store();
        }""")
        self.assertEqual(page.evaluate("[MP.err,slot.writes]"), ["", []])
        self.assertEqual(page.evaluate("localStorage.getItem(SAVE_KEY)"), old)

    def test_weather_schedule_survives_continue(self):
        page = self.start()
        page.evaluate("""() => {
            Object.assign(WX, {st:'storm', left:0.123, seed:4000000100, nextBolt:2.12, light:0.8});
            saveGame();
        }""")
        page.reload()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[WX.st,WX.left,WX.seed,WX.nextBolt,WX.light]"),
                         ["storm", 0.123, 4000000100, 2.12, 0.8])

    def test_legacy_message_clock_and_top_level_read_status_are_recovered(self):
        page = self.open_game()
        page.evaluate("""() => {
            const date = new Date(2025, 4, 1, 13, 17).getTime();
            const msg9 = [{text0:'OLD MESSAGE', read:false, date}];
            localStorage.setItem(SAVE_KEY, JSON.stringify({v:3, money:25, tod:900, tday:9, msg9}));
        }""")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("imp9Pack().map(m => [m.read,m.day,m.minute])"), [[False, 9, 797]])
        page.evaluate("""() => {
            const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
            // A prior release wrote this newer flag outside the v4 profile.
            saved.msg9 = [{...saved.profile.msgs[0], read:true}];
            localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
        }""")
        page.reload()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("imp9Pack().map(m => [m.read,m.day,m.minute])"), [[True, 9, 797]])

    def test_art_and_benchmark_slots_remain_separate(self):
        page = self.start()
        original = self.seed(page)
        base = page.url
        for query, key in (("&showcase=swim", "pixeltheftauto_art_tour"),
                           ("&bench=1", "pta_drive_trial")):
            with self.subTest(query=query):
                page.goto(base + query)
                page.evaluate("startGame(true); saveGame()")
                self.assertEqual(page.evaluate("SAVE_KEY"), key)
                self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY)).v"), 4)
                self.assertEqual(page.evaluate("localStorage.getItem('pixeltheftauto_v2')"), original)
