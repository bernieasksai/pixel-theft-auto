"""Verify the checked-in game and run the regression suite on a fresh assembly."""

import argparse
from hashlib import sha256
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from assemble import OUTPUT, ROOT, assemble


# Only used by --original. Future game changes should pass the normal checks.
ORIGINAL = "474f9acbf2fc0bf327482b56b0369dc8cfea176c84dc5c91d251bb0bc7043731"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--original", action="store_true",
                        help="also require byte parity with the pre-split game at deb9016")
    args = parser.parse_args()
    try:
        data, _, build_id = assemble()
        if args.original and sha256(data).hexdigest() != ORIGINAL:
            raise ValueError("The game differs from the original a28a3d1a release")
        if not OUTPUT.is_file() or OUTPUT.read_bytes() != data:
            raise ValueError("Stale index.html. Check your edits, then run python tools/assemble.py")
        print(f"Verified index.html against the source for build {build_id}", flush=True)
        with TemporaryDirectory() as directory:
            # Put only index.html here. Browser tests cannot accidentally depend
            # on a neighboring source asset or use an old PTA_HTML override.
            candidate = Path(directory) / "index.html"
            candidate.write_bytes(data)
            return subprocess.run(
                [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"],
                cwd=ROOT, env=dict(os.environ, PTA_HTML=str(candidate)),
            ).returncode
    except (ValueError, OSError) as exc:
        print(f"Verification failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
