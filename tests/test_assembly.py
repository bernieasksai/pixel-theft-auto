"""Build and validation tests. Run from the project root with unittest discovery."""

from hashlib import sha256
from pathlib import Path
import re
import tempfile
import unittest

from tools.assemble import OUTPUT, SOURCE, TEMPLATE, assemble, write_release


class ReleaseTests(unittest.TestCase):
    def test_index_is_current(self):
        page, _, build_id = assemble()
        self.assertEqual(page, OUTPUT.read_bytes(), "Run python tools/assemble.py to refresh index.html")
        matches = re.findall(rb"const BUILD_ID='([0-9a-f]{8})';", page)
        self.assertEqual(matches, [build_id.encode()])
        canonical = page.replace(b"const BUILD_ID='" + matches[0] + b"';", b"const BUILD_ID='';")
        self.assertEqual(build_id, sha256(canonical).hexdigest()[:8])
        self.assertNotIn(b"\r", page)

    def test_standalone_script_boundaries(self):
        page = assemble()[0].decode("utf-8")
        # A comment mentions the PeerJS tag, so count only actual tags at column zero.
        self.assertEqual(re.findall(r"^<script[^>]*>", page, re.MULTILINE), [
            '<script type="text/plain" id="pta-peerjs">', "<script>", "<script>",
        ])
        self.assertEqual(page.count("</script>"), 3)
        self.assertNotIn("// @include ", page)

    def test_every_generated_line_has_a_source(self):
        page, origins, build_id = assemble()
        generated = page.decode("utf-8").splitlines()
        self.assertEqual(len(generated), len(origins))
        files = {}
        for number, (name, line) in enumerate(origins, start=1):
            if name not in files:
                files[name] = (SOURCE / name).read_text(encoding="utf-8").splitlines()
            expected = files[name][line - 1].replace("@BUILD_ID@", build_id)
            if name.startswith("vendor/") and line == 1:
                expected = '<script type="text/plain" id="pta-peerjs">' + expected
            self.assertEqual(generated[number - 1], expected, f"index.html:{number} from {name}:{line}")


class FixtureTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.source = Path(temp.name) / "src"
        (self.source / "core").mkdir(parents=True)
        self.template = self.source / TEMPLATE
        self.entry = self.source / "core" / "main.js"
        self.template.write_bytes(b"<script>\n// @include core/main.js\n</script>\n")
        self.stamp = b"const BUILD_ID='@BUILD_ID@';\n"
        self.entry.write_bytes(self.stamp)

    def test_windows_line_endings_and_new_source(self):
        data, _, first = assemble(self.source)
        self.entry.write_bytes(self.stamp.replace(b"\n", b"\r\n"))
        self.assertEqual(data, assemble(self.source)[0])
        self.entry.write_bytes(self.stamp + b"const next = 1;\n")
        self.assertNotEqual(assemble(self.source)[2], first)

    def test_missing_duplicate_invalid_and_unlisted_sources(self):
        for replacement, problem in (
            ("// @include core/no.js\n", "Missing"),
            ("// @include core/main.js\n" * 2, "Duplicate"),
            ("// @include ../main.js\n", "invalid include"),
            ("<script></script>\n", "Unlisted"),
        ):
            with self.subTest(problem=problem):
                self.template.write_text(replacement, encoding="utf-8")
                with self.assertRaisesRegex(ValueError, problem):
                    assemble(self.source)

    def test_invalid_content_leaves_previous_release_playable(self):
        output = self.source.parent / "index.html"
        data = assemble(self.source)[0]
        write_release(output, data)
        for broken in (self.stamp * 2, self.stamp.rstrip(), b"// no stamp\n",
                       self.stamp + b"const t = '</ScRiPt>';\n"):
            with self.subTest(broken=broken):
                self.entry.write_bytes(broken)
                with self.assertRaises(ValueError):
                    write_release(output, assemble(self.source)[0])
                self.assertEqual(output.read_bytes(), data)
