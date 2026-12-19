"""Check delayed pawn confirmations and device preferences across Continue."""

from browser import BrowserCase


class CheckpointEdges(BrowserCase):
    def start(self):
        page = self.open_game()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("state"), "play")
        return page

    def pawn(self):
        page = self.start()
        page.evaluate("""() => {
            player.money=0;
            addLoot('watch');
            addLoot('watch');
            const startXP=xp;
            openPawn(pois.find(p=>p.type==='pawn'));
            window.firstSale=menu.items[0];
            window.wholeSale=menu.items.find(i=>i.label==='Sell everything');
            window.sales=()=>[player.money,xp-startXP,career.fenced||0,player.inv.length];
        }""")
        return page

    def test_one_pawn_sale_cannot_sell_the_next_identical_item(self):
        page = self.pawn()
        price = page.evaluate("Number(firstSale.right.slice(2))")
        page.evaluate("firstSale.act(); firstSale.act(); wholeSale.act()")
        self.assertEqual(page.evaluate("sales()"), [price, 2, 1, 1])
        page.evaluate("refreshMenu(true); activateMenuItem(0)")
        self.assertEqual(page.evaluate("sales()")[1:], [4, 2, 0])

    def test_sell_everything_rejects_replaced_items_and_replayed_confirmation(self):
        page = self.pawn()
        page.evaluate("player.inv[0]={...player.inv[0]}; wholeSale.act()")
        self.assertEqual(page.evaluate("sales()"), [0, 0, 0, 2])
        page.evaluate("""() => {
            refreshMenu(true);
            window.currentSale=menu.items.find(i=>i.label==='Sell everything');
            activateMenuItem(menu.items.indexOf(currentSale));
            currentSale.act();
        }""")
        price = page.evaluate("Number(currentSale.right.slice(2))")
        self.assertEqual(page.evaluate("sales()"), [price, 4, 2, 0])

    def test_pawn_order_expires_when_shop_closes(self):
        page = self.pawn()
        page.evaluate("closeMenu(); firstSale.act(); wholeSale.act()")
        self.assertEqual(page.evaluate("sales()"), [0, 0, 0, 2])

    def test_other_tab_preferences_win_over_old_checkpoint(self):
        page = self.start()
        page.evaluate("goreSet(0); dnSetBright(4); saveGame()")
        page.reload()
        other = page.context.new_page()
        other.add_init_script("window.requestAnimationFrame=()=>0")
        other.goto(page.url)
        other.evaluate("goreSet(2); dnSetBright(9)")
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("[V9.gore,DN.bright,saveGame()]"), [2, 9, True])
        self.assertEqual(page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY)).profile.settings"),
                         {"pta_gore": "2", "pta_nightbright": "9"})
        page.reload()
        self.assertEqual(page.evaluate("[V9.gore,DN.bright]"), [2, 9])

    def test_missing_device_preferences_restore_at_continue(self):
        page = self.start()
        page.evaluate("""() => {
            goreSet(0);
            dnSetBright(3);
            wxSetFx(0);
            kbAssign('up',0,'KeyY');
            DISP.text=1.25;
            saveDisp();
            TS.pref.steer='tank';
            saveTouchPrefs();
            localStorage.setItem('pta_lores','1');
            localStorage.setItem('pta_ticker','1.5');
            saveGame();
            for(const key of SV_PREFS)localStorage.removeItem(key);
        }""")
        settings = page.evaluate("JSON.parse(localStorage.getItem(SAVE_KEY)).profile.settings")
        self.assertIn("pta_keys", settings)
        page.reload()
        page.keyboard.press("Enter")
        self.assertEqual(page.evaluate("""[V9.gore,DN.bright,WX.fx,KB.b.up[0],KB.map.KeyY,
                                            DISP.text,TS.pref.steer,HIRES,TICK_SPEED]"""),
                         [0, 3, 0, "KeyY", ["up"], 1.25, "tank", False, 1.5])
        self.assertEqual(page.evaluate("svSettingsSnap()"), settings)
