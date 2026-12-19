"""Shared Playwright fixture. Only the local game and its own blob URLs can load."""

import os
from pathlib import Path
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
HTML = Path(os.environ.get("PTA_HTML", ROOT / "index.html")).resolve()
ORIGIN = "https://pta.invalid"


class BrowserCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.addClassCleanup(cls.playwright.stop)
        cls.browser = cls.playwright.chromium.launch(
            executable_path=os.environ.get("PTA_CHROMIUM") or None,
            args=["--mute-audio", "--disable-background-networking", "--enable-unsafe-swiftshader"],
        )
        cls.addClassCleanup(cls.browser.close)

    def open_game(self, params="", *, width=1280, height=720, renderer="canvas",
                  touch=False, offline=False, hold=True):
        """Create one disposable profile per player. Pass query overrides as '&p2=1' etc."""
        context = self.browser.new_context(
            viewport={"width": width, "height": height}, has_touch=touch, service_workers="block"
        )
        failures = []

        def cleanup():
            context.close()
            self.assertEqual(failures, [], "Unexpected requests or browser errors")

        def route_game(route):
            url = urlsplit(route.request.url)
            path = url._replace(query="", fragment="").geturl()
            if path == ORIGIN + "/index.html" or path == HTML.as_uri():
                route.fulfill(path=HTML, content_type="text/html; charset=utf-8")
            else:
                failures.append(f"Unexpected resource {url.scheme}://{url.hostname}{url.path}")
                route.abort()

        self.addCleanup(cleanup)
        context.route("**/*", route_game)
        context.route_web_socket("**/*", lambda socket: socket.close())
        page = context.new_page()
        page.on("pageerror", lambda error: failures.append(str(error)))
        if hold:
            page.add_init_script("window.requestAnimationFrame = () => 0")
        base = HTML.as_uri() if offline else ORIGIN + "/index.html"
        query = f"?seed=2781&renderer={renderer}" + ("&hold=1" if hold else "")
        page.goto(base + query + params)
        return page
