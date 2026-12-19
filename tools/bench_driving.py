"""Compare simulation cost on local HTML builds. Requires the browser test setup.

PTA_CHROMIUM=/path/to/chromium python tools/bench_driving.py old.html index.html

Each run uses fresh storage. Results are batch averages per simulation tick.
Transport delay, guest rendering, sound updates and display frame timing are excluded.
"""

import argparse
from collections import defaultdict
from math import ceil
import os
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright


SCENES = (("local", 0), ("local", 1), ("host", 0), ("host", 1), ("host", 3))

MEASURE = """([mode, count]) => {
    startGame(true);
    if (mode === 'host') {
        PTA_MP.host({transport: 'bridge', room: 'ACDEF'});
        for (let i=1; i<=3; i++) {
            const id='bench'+i, ep=new NetEndpoint(id), peer=netHostAddPeer(id,ep);
            ep._emitOpen();
            // Acknowledge the last state synchronously. The host still computes
            // interest sets and serializes normal full and delta snapshots.
            ep._send = buffer => {
                const r = new NR(buffer);
                if (r.u8()===NM.snap) peer.ack = r.u32();
            };
            const hello = new NW(64);
            hello.u8(NM.hello); hello.u8(NET.ver);
            hello.u16(Math.round(LW/S)); hello.u16(Math.round(LH/S));
            hello.str(id); hello.str(id); hello.str(BUILD_ID); hello.str(GAME_VERSION);
            ep._recv(hello.out());
            if (!peer.ready) throw Error('Simulated guest admission failed');
        }
    }
    __game.tick(60, true);
    const available = cars.filter(c => !c.driver && !c.wreck && !c.rest && !c.boat &&
        !c.towed && !c.tow && !c.lvl && !c.fire);
    const sport = available.find(c => c.type==='sport');
    if (!sport) throw Error('Missing starting Sportster');
    const pool = [sport, ...available.filter(c => c!==sport)
        .sort((a,b) => Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))];
    const seats = [];
    for (let i=0; i<count; i++) {
        const q=players[i+1], car=pool[i];
        if (!q || !car) throw Error('Missing car or driver');
        q.inCar=car; car.driver='player'; car.ai=null;
        q.x=car.x; q.y=car.y;
        seats.push([q,car]);
    }
    __game.tick(120);
    const n=mode==='host'?12:20, ticks=mode==='host'?12:15;
    const out=[], snaps=NETH.stats.snaps;
    for (let i=0; i<n; i++) {
        const before=MP.stats.win, start=performance.now();
        __game.tick(ticks);
        const elapsed=performance.now()-start;
        if (seats.some(([q,c]) => q.inCar!==c || !cars.includes(c) || c.wreck))
            throw Error('A driver lost the assigned vehicle');
        if (MP.err || NET.err || EID.err) throw Error(MP.err || NET.err || EID.err);
        out.push([elapsed/ticks,(MP.stats.win-before)/ticks,cars.length]);
    }
    if (mode==='host' && NETH.stats.snaps-snaps!==n*ticks)
        throw Error('Unexpected snapshot count');
    return out;
}"""


def measure(browser, path, scene):
    context = browser.new_context(viewport={"width": 1280, "height": 720}, offline=True)
    try:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script("window.requestAnimationFrame = () => 0")
        query = "?seed=2781&renderer=canvas&hold=1"
        page.goto(path.resolve().as_uri() + query + ("&p2=1" if scene[0] == "local" else ""))
        result = page.evaluate(MEASURE, scene)
        if errors:
            raise RuntimeError(errors)
        return result
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("builds", type=Path, nargs="*", default=[Path("index.html")])
    parser.add_argument("--runs", type=int, default=3, help="Fresh profiles per case")
    args = parser.parse_args()
    if args.runs < 1:
        parser.error("--runs must be positive")
    results = defaultdict(list)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("PTA_CHROMIUM") or None,
            args=["--mute-audio", "--disable-background-networking", "--enable-unsafe-swiftshader"],
        )
        print(f"Chromium {browser.version}, {args.runs} runs per case, 1280x720, seed 2781")
        for run in range(args.runs):
            scenes = SCENES if run % 2 == 0 else reversed(SCENES)
            for scene in scenes:
                builds = args.builds if run % 2 == 0 else reversed(args.builds)
                for path in builds:
                    results[path, scene].extend(measure(browser, path, scene))
        browser.close()
    print("mode\tseated guests\tmedian ms/tick\tp95 ms/tick\tmedian swaps/tick\tmedian cars\tbuild")
    for (path, (mode, count)), rows in results.items():
        times, swaps, cars = zip(*rows)
        p95 = sorted(times)[ceil(len(times)*0.95)-1]
        print(f"{mode}\t{count}\t{median(times):.3f}\t{p95:.3f}\t"
              f"{median(swaps):.2f}\t{median(cars):g}\t{path}")


if __name__ == "__main__":
    main()
