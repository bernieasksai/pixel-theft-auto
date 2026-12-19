"""The player can open the standalone file directly on a desktop."""

from browser import BrowserCase


class OfflineTests(BrowserCase):
    def test_file_boot_and_solo(self):
        page = self.open_game(offline=True, hold=False)
        self.assertEqual(page.evaluate("location.protocol"), "file:")
        page.wait_for_function("state === 'title'")
        self.assertEqual(page.evaluate("typeof window.Peer"), "undefined")
        page.keyboard.press("Enter")
        page.wait_for_function("state === 'play' && simTicks > 15 && cars.length > 0")
        self.assertTrue(page.evaluate("player.active && !MP.on && !window.Peer"))
