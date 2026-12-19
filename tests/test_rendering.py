"""Exercise the shipped title, touch targets, scene artwork and graphics backends."""

from browser import BrowserCase


class RenderingTests(BrowserCase):
    def assert_canvas_painted(self, page):
        # Sample the middle of the scene, away from HUD widgets. Allow font,
        # antialiasing and color differences between machines.
        colors = page.evaluate("""() => {
            const frame = document.querySelector('#c');
            const sample = document.createElement('canvas');
            sample.width = 48;
            sample.height = 24;
            const ctx = sample.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            const {width, height} = frame;
            ctx.drawImage(frame, width*.2, height*.2, width*.6, height*.6, 0, 0, 48, 24);
            const rgba = ctx.getImageData(0, 0, 48, 24).data;
            return new Set(new Uint32Array(rgba.buffer)).size;
        }""")
        self.assertGreater(colors, 16, "Missing or nearly blank scene")

    def press_button(self, page, name, *, touch=False):
        # Use the game's CSS hit centers so these are real clicks or taps.
        button = page.evaluate("id => __game.touch.btns.find(b => b.id === id)", name)
        self.assertIsNotNone(button, f"Missing {name} button")
        press = page.touchscreen.tap if touch else page.mouse.click
        press(button["x"], button["y"])
        page.evaluate("__game.tick(1, true)")

    def test_title_guide_and_mouse_start(self):
        page = self.open_game()
        page.evaluate("__game.tick(1, true)")
        self.assertEqual(page.evaluate("__game.state"), "title")
        self.assert_canvas_painted(page)
        page.keyboard.press("c")
        self.assertEqual(page.evaluate("__game.touch.btns.map(b => b.id)"), ["back"])
        page.keyboard.press("Escape")
        self.press_button(page, "new")
        self.assertEqual(page.evaluate("__game.state"), "play")
        self.assert_canvas_painted(page)

    def test_portrait_touch_controls(self):
        page = self.open_game(width=390, height=844, touch=True)
        page.evaluate("__game.tick(1, true)")
        self.assertTrue(page.evaluate("__game.touch.on && __game.touch.sticks.port"))
        for button, state in [("new", "play"), ("pause", "pause"), ("resume", "play")]:
            self.press_button(page, button, touch=True)
            self.assertEqual(page.evaluate("__game.state"), state)
        self.press_button(page, "phone", touch=True)
        self.assertTrue(page.evaluate("__game.phone.open"))

    def test_indoor_showcases(self):
        for scene, cast in [("strip", 2), ("club", 5), ("wardrobe", 0)]:
            with self.subTest(scene=scene):
                page = self.open_game("&showcase=" + scene)
                page.evaluate("__game.tick(2, true)")
                room = "clothing" if scene == "wardrobe" else scene
                self.assertEqual(page.evaluate("__game.interior.type"), room)
                self.assert_canvas_painted(page)
                if cast:
                    poses = "__game.interior.npcs.filter(n => n.role === 'dancer').map(n => n.walk)"
                    before = page.evaluate(poses)
                    self.assertEqual(len(before), cast)
                    page.evaluate("__game.tick(12, true)")
                    self.assertNotEqual(page.evaluate(poses), before)
                else:
                    self.assertTrue(page.evaluate("!!__game.menu.preview"))

    def test_swimming_waits_for_input(self):
        page = self.open_game("&showcase=swim")
        page.evaluate("__game.tick(30, true)")
        self.assert_canvas_painted(page)
        self.assertTrue(page.evaluate("__game.player.swim"))
        self.assertEqual(page.evaluate("__game.player.breath"), 1)
        page.keyboard.down("d")
        page.evaluate("__game.tick(12, true)")
        page.keyboard.up("d")
        self.assertLess(page.evaluate("__game.player.breath"), 1)

    def test_night_drive_and_graphics_fallback(self):
        page = self.open_game("&showcase=headlights", renderer="webgl2")
        page.evaluate("__game.tick(2, true)")
        self.assertTrue(page.evaluate("PTA.time.isNight()"))
        stats = page.evaluate("__game.gfx.stats")
        if stats["mode"] == "WebGL 2":
            self.assertGreater(stats["quads"], 0)
            self.assertGreater(stats["batches"], 0)
            page.evaluate("""() => {
                const layer = document.querySelector('#pta-world');
                const ext = layer.getContext('webgl2').getExtension('WEBGL_lose_context');
                if (ext) ext.loseContext();
                else layer.dispatchEvent(new Event('webglcontextlost'));
            }""")
            # The harness holds requestAnimationFrame, so poll this event by timer.
            page.wait_for_function("__game.gfx.stats.mode === 'Canvas 2D'", polling=25, timeout=3000)
        else:
            self.assertEqual(stats["reason"], "WebGL 2 unavailable")
        page.evaluate("__game.tick(2, true)")
        self.assertEqual(page.evaluate("__game.gfx.stats.mode"), "Canvas 2D")
        self.assertEqual(page.evaluate("__game.player.inCar.type"), "sport")
        self.assert_canvas_painted(page)
