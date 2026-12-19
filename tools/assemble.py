"""Build the standalone PTA page in the order specified by src/index.template.html."""

import argparse
from hashlib import sha256
from pathlib import Path
import re
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
OUTPUT = ROOT / "index.html"
TEMPLATE = "index.template.html"
STAMP = "@BUILD_ID@"
INCLUDE = re.compile(r'(?P<prefix><script type="text/plain" id="pta-peerjs">)?'
                     r'// @include (?P<name>(?:[a-z0-9_-]+/)+[a-z0-9_.-]+\.js)\n')


def read_source(path):
    # Treat a Windows checkout as the same input. The release always contains LF.
    text = path.read_text(encoding="utf-8")
    if not text.endswith("\n") or text.startswith("\ufeff"):
        raise ValueError(f"{path} needs UTF-8 without BOM and a final newline")
    return text


def assemble(source=SOURCE):
    """Return the release bytes and the source location of each generated line."""
    template = read_source(source / TEMPLATE)
    scripts = {p.relative_to(source).as_posix() for p in source.rglob("*.js")}
    included = set()
    chunks = []
    origins = []
    for number, line in enumerate(template.splitlines(keepends=True), 1):
        match = INCLUDE.fullmatch(line)
        if not match:
            if "@include" in line:
                raise ValueError(f"{TEMPLATE}:{number} has an invalid include")
            chunks.append(line)
            origins.append((TEMPLATE, number))
            continue

        name = match["name"]
        if name in included:
            raise ValueError(f"Duplicate include for {name}")
        path = source / name
        if name not in scripts or not path.resolve().is_relative_to(source.resolve()):
            raise ValueError(f"Missing or out-of-tree source {name}")
        script = read_source(path)
        if re.search(r"</script[\s/>]", script, re.IGNORECASE):
            raise ValueError(f"{name} closes its containing script tag")
        included.add(name)
        chunks.append((match["prefix"] or "") + script)
        origins.extend((name, n) for n in range(1, script.count("\n") + 1))

    unused = scripts - included
    if unused:
        raise ValueError("Unlisted JavaScript files in src: " + ", ".join(sorted(unused)))

    # Multiplayer checks all game bytes, including the shell and embedded library.
    # Keep the quotes, blank just the literal, then stamp the first eight hex digits.
    page = "".join(chunks)
    if page.count(STAMP) != 1 or f"const BUILD_ID='{STAMP}';" not in page:
        raise ValueError("Expected exactly one BUILD_ID placeholder in its declaration")
    build_id = sha256(page.replace(STAMP, "").encode("utf-8")).hexdigest()[:8]
    return page.replace(STAMP, build_id).encode("utf-8"), origins, build_id


def write_release(path, data):
    # Replace only completed builds. A failed build leaves the last playable page intact.
    if path.is_file() and path.read_bytes() == data:
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        temp = Path(handle.name)
    try:
        temp.write_bytes(data)
        temp.chmod(0o644)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="fail if index.html is stale, without writing")
    mode.add_argument("--locate", type=int, metavar="LINE", help="map a generated line back to its source")
    mode.add_argument("--output", type=Path, metavar="FILE", help="write a separate HTML file")
    args = parser.parse_args()
    try:
        data, origins, build_id = assemble()
        if args.locate is not None:
            if not 1 <= args.locate <= len(origins):
                raise ValueError(f"Line must be in the range 1–{len(origins)}")
            name, number = origins[args.locate - 1]
            print(f"src/{name}:{number}")
            return 0
        if args.check:
            if not OUTPUT.exists() or data != OUTPUT.read_bytes():
                raise ValueError("index.html differs from src. Rebuild with python tools/assemble.py")
        else:
            target = args.output or OUTPUT
            if target.suffix.lower() != ".html" or target.resolve().is_relative_to(SOURCE.resolve()):
                raise ValueError("Choose an HTML output outside src")
            write_release(target, data)
        print(f"PTA {build_id}  |  {len(data):,} bytes  |  SHA-256 {sha256(data).hexdigest()}")
    except (ValueError, OSError) as exc:
        print(f"Build failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
