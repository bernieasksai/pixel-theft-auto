# How Pixel Theft Auto fits together

The editable game lives in [src](src/). The release is the top-level [index.html](index.html). Players can still open that file directly or play on GitHub Pages. Development and builds work offline. Browser tests need a one-time Playwright setup.

## Finding the source

Start with [src/index.template.html](src/index.template.html). Its include directives are the complete list of JavaScript files in execution order. If a browser error or review refers to line 12420 of the generated page, run this from the repository root.

```sh
python tools/assemble.py --locate 12420
```

On the original release that prints `src/network/ownership.js:24`. The mapping reflects the current source, so use the checkout matching the error report. When a function is wrapped, also search for its hook registrations across `src`. For example, `git grep -n "hookWrap('carCar'" -- src` shows which systems participate in a car collision.

| Folder under `src` | Responsibilities and entry points |
| --- | --- |
| [core](src/core/) | Canvas setup, randomness, geometry, frame clock, hook registry, game flow, pause and boot |
| [world](src/world/) | City generation, roads, points of interest, simulation, weather, incidents, streaming and garage decks |
| [entities](src/entities/) | Vehicle and actor data, spawning, driving, traffic, pursuit, boats, impacts and entity IDs |
| [gameplay](src/gameplay/) | Combat, equipment, shops, interiors, jobs, fishing, reputation, witnesses and police dispatch |
| [assets](src/assets/) | Procedural sprites, vehicle art, room fixtures, wardrobe, swimming, title art and embedded tokens |
| [rendering](src/rendering/) | Canvas, WebGL and WebGPU in `video.js`, world drawing, terrain, lighting, buildings and overlays |
| [audio](src/audio/) | Synthesized effects, engines and sirens. Pause and mute coordination lives in `core/pause-and-sound.js` |
| [input](src/input/) | Touch, steering, keyboard bindings, gamepad and releasing held controls |
| [ui](src/ui/) | Title, HUD, phone, minimap, menus, inventory, accessibility and multiplayer screens |
| [persistence](src/persistence/) | Save detection, legacy reader and writer, v4 profile conversion and entity IDs |
| [network](src/network/) | Player context, ownership, endpoints, client and host simulation, packing, WebRTC and recovery |
| [debug](src/debug/) | Dual-screen test harness, multiplayer automation and showcase shortcuts |
| [vendor](src/vendor/) | Bundled PeerJS 1.5.4, including the original attribution |

## Building and editing

1. Check the current checkout with `python tools/assemble.py --check`. If it already differs, inspect the diff before regenerating. An older tool may have edited the generated page directly.
2. Edit the smallest relevant source file. To add JavaScript, put a UTF-8 file with a final newline under the appropriate folder. Add its own line such as `// @include gameplay/example.js` in the template where its dependencies and hooks belong. Only the template expands directives.
3. Run `python tools/assemble.py`. The assembler validates missing, duplicate and unused inputs, normalizes line endings and replaces the page after assembly succeeds. To build elsewhere, run `python tools/assemble.py --output preview.html`.
4. Run `python tools/verify.py`. Review the changes in `src` and the generated page before committing both. When two branches change the page, merge the source edits first and regenerate.

On Windows, `py -3` works in place of `python`. On systems that expose Python 3 as `python3`, use that spelling.

## What must stay in order

The browser receives three script blocks. The first holds PeerJS as inert text until online play needs it. The second runs the optional two-frame debug shell. The last is one classic game script. Its source files share declarations and mutable state. Loading them independently, moving the boot sequence to the end, adding strict mode or sorting includes can change existing behavior.

- **Callbacks.** [core/hooks.js](src/core/hooks.js) composes wrappers on registration. Later wrappers run on the outside. An early return from an inner function can still leave work for an outer wrapper. Inspect `PTA.hooks.get('update')` or `PTA.hooks.dump()` in the browser. The expected registration order for this checkout is in [hook-order.txt](tests/fixtures/hook-order.txt).
- **Players and time.** [network/actor-context.js](src/network/actor-context.js) temporarily places another actor in the shared player context. Store a stable owner ID for delayed effects. Check that a new player action runs once per actor and a shared timer runs once per world tick. Keep the fixed 60 Hz simulation independent of display refresh.
- **Networking.** [host.js](src/network/host.js) handles game state and snapshots. [hosting.js](src/network/hosting.js) opens rooms and admits connections. The browser host remains authoritative. Changing this client does not update a separate server deployment.
- **Persistence.** Start at [session.js](src/persistence/session.js). [profile.js](src/persistence/profile.js) validates and serializes the slot. [legacy.js](src/persistence/legacy.js) consumes the flattened fields and [entity-ids.js](src/persistence/entity-ids.js) restores identifiers. Preserve the normal save key, the old flat format and the separate trial and showcase slots. Use disposable profiles when testing upgrades.
- **Release identity.** The assembler removes only the `@BUILD_ID@` placeholder from the assembled page, hashes the UTF-8 bytes with SHA-256 and inserts the first eight hex digits. Keep the quotes in [build-version.js](src/network/build-version.js). Update `GAME_VERSION` there for a new release. A wire layout change also requires a `NET.ver` change in [endpoints.js](src/network/endpoints.js) and corresponding protocol tests.

## Following one frame

1. The animation callback in [frame.js](src/core/frame.js) passes elapsed time to the fixed-step accumulator. It runs at most five simulation steps before drawing. A held test page can advance the same simulation with `__game.tick(n)`.
2. [simulation.js](src/network/simulation.js) separates hosts from guests. A guest sends input and draws the last accepted state. A host passes through [player-step.js](src/network/player-step.js) and stages continuous driving input before vehicle physics. The actor who owns the world step can change when the host enters a building.
3. [pause-and-sound.js](src/core/pause-and-sound.js) keeps the title and solo menus out of gameplay updates. Multiplayer parks the host's overlay while updating other players. Keep time-sensitive work on the correct side of this boundary.
4. [game-flow.js](src/core/game-flow.js) selects outdoor or indoor play. [world simulation](src/world/simulation.js) advances cars, contacts, pedestrians and projectiles. A collision can change the next pair's positions. Reject impossible contacts before switching drivers, then retain the original pair order.
5. A host builds a snapshot every third tick. [host.js](src/network/host.js) sends differences from an acknowledged state. [client.js](src/network/client.js) checks the complete frame and reconstructed entities. A failed check leaves the last good frame visible and requests a full replacement.
6. [video.js](src/rendering/video.js) presents a frame after simulation. Interpolated poses are temporary. Use the effects generator for drawing and the weather generator only for simulation. The GPU terrain atlas starts at 2048 × 2048 and can grow once to 2048 × 4096 for views with over 48 chunks. This costs up to 16 MiB extra for that texture.

## Save and multiplayer invariants

- One checkpoint writes one complete v4 record. Pass the validated snapshot down the load chain. Never stage a partly updated profile in browser storage. A failed or malformed load disables writes to the slot. Legacy profiles upgrade after initialization, and an unsuccessful upgrade leaves the previous record in place.
- Revalidate a purchase at the moment of payment. Use the exact item, vehicle or property shown to the player. A menu can outlive a buyback offer or a car's availability.
- Guest inputs occupy 13 bytes. In the action byte, bit 5 carries Space or handbrake, bit 6 marks aim and bit 7 carries independent fire. Protocol 7 adds vehicle motion, boat data, floor height, ramp and jump state, and weather. Update both [codec.js](src/network/codec.js) and the reader tests for future layout changes.
- On a congested channel, skip obsolete movement and retain action counters for the next successful packet. A local send does not prove delivery. A new transport must retain the distinction between queued, skipped, failed, accepted and acknowledged messages.

Some legacy comments reference an external `gta2test` suite. The maintained tests are in [tests](tests/). No external assembler or test repository is required.

## Running the tests

For the dependency-free build checks alone, use `python -m unittest discover -s tests -p test_assembly.py`. For the full suite, install the browser dependencies once in your Python environment.

```sh
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python tools/verify.py
```

Set `PTA_CHROMIUM` to use an existing compatible Chromium executable. The full command checks the generated page against the sources and exercises a newly assembled copy in an otherwise empty directory. No broker, production save or live microphone is needed.

| Test | What it protects |
| --- | --- |
| [Assembly](tests/test_assembly.py) | Release bytes, build stamp, script boundaries, source locations, invalid inputs and line endings |
| [Contracts](tests/test_contracts.py) | Hook order, fixed simulation steps, lazy PeerJS loading and sample protocol 7 records |
| [Gameplay](tests/test_gameplay.py) | Movement, shooting, inventory, missions, driving, banking, autosave, Continue and v3 migration |
| [Multiplayer](tests/test_multiplayer.py) | Shared keyboard, seats, guest driving, snapshots, four-player rooms in both host modes, reconnects and mixed-build rejection |
| [Rendering](tests/test_rendering.py) | Title controls, portrait touch, interiors, animation, swimming, night driving and graphics fallback |
| [Offline](tests/test_offline.py) | File startup and live solo simulation |

The historical check `python tools/verify.py --original` is for the source split at [9b6f309](https://github.com/bernieasksai/pixel-theft-auto/commit/9b6f309a7e1e957e33e777fe901b199d9f4b6546) only. It requires the exact page from [deb9016](https://github.com/bernieasksai/pixel-theft-auto/commit/deb90167734325fa730549260962ed5060401bf6), build `a28a3d1a`, game `0.3.1-gl`, protocol 6. Use `python tools/verify.py` for this checkout. Update fixtures only after reviewing each change in registration order or packet format.

See [QA.md](QA.md) for subsystem tests and the simulation benchmark. For rendering comparisons, run the same `?bench=1` route on the same device at the same viewport and refresh rate. Record P95 frame times alongside FPS. Also check a host and guest driving together, since the built-in renderer benchmark exercises solo play. Test live connections, background tabs, touch controls and physical GPU performance separately before a release.
