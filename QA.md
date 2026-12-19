# Pixel Theft Auto 0.4.0-qa

[Play build 6b54d72c](https://raw.githack.com/bernieasksai/pixel-theft-auto/8e4cefe7c3b133fd6b747c2a83221233e92bf8eb/index.html) · [Source at 8e4cefe](https://github.com/bernieasksai/pixel-theft-auto/tree/8e4cefe7c3b133fd6b747c2a83221233e92bf8eb) · December 19, 2026

The comparison starts at [9b6f309](https://github.com/bernieasksai/pixel-theft-auto/tree/9b6f309a7e1e957e33e777fe901b199d9f4b6546). Separating the original source into files left the playable page byte-for-byte identical to the earlier `deb9016` build. The changes below are on `qa/stability-and-performance`. Use protocol 7 on all devices for this test. The earlier build uses protocol 6.

## Co-op driving

Previously, the game switched the active player for many cars too far apart to collide. With three guest drivers, the median fell from 247 switches to 8 per tick. The new check rules out distant cars first and keeps collision order for close pairs.

| Test scene | Previous median | QA median | Previous P95 | QA P95 |
| --- | ---: | ---: | ---: | ---: |
| Local co-op, both on foot | 1.863 ms | 1.217 ms | 2.633 ms | 1.800 ms |
| Local co-op, P2 in a car | 5.650 ms | 1.157 ms | 7.053 ms | 1.480 ms |
| Host and three guests, all on foot | 2.158 ms | 1.604 ms | 2.558 ms | 1.967 ms |
| Host and three guests, one guest in a car | 6.808 ms | 1.717 ms | 8.592 ms | 2.500 ms |
| Host and three guests, all three guests in cars | 15.546 ms | 1.708 ms | 18.533 ms | 4.975 ms |

Times measure simulation work per tick. Every tick at 60 Hz has 16.67 ms available for all work including rendering. The benchmark seats drivers in cars and includes host snapshot generation with immediate acknowledgments. It excludes network transit, guest-side work, drawing and audio. It cannot establish a device's FPS or internet latency.

**Method.** Chromium 158.0.8127.0 at 1280 × 720, seed 2781, with 81–82 cars. Three fresh profiles per build and scene, reversing the test order on alternate runs. After 60 setup ticks and 120 warm-up ticks, each local run samples 20 batches of 15 ticks and each hosted run samples 12 batches of 12 ticks. The table gives the median and 95th percentile of the batch averages. To reproduce, save the baseline page as `../original.html` and use the [browser test setup](ARCHITECTURE.md#running-the-tests).

```sh
python tools/assemble.py --check
python tools/verify.py
python tools/bench_driving.py --runs 3 ../original.html index.html
```

### What still affects performance

- **Guest latency (A2).** The host now processes steering on the tick the input arrives. With a simulated seven ticks each way (about 233 ms round trip), the host first moved on tick 7 instead of 8. Across three snapshot timings, the guest first saw motion on ticks 17, 16 and 15, previously 17, 16 and 18. Two timings were unchanged. The guest still waits for an authoritative update. Predicting motion locally needs separate collision and correction testing.
- **Small map scans (I4).** A separate timing sample measured about 1.3 microseconds per tick for 1,184 parking spaces and about 2.9 microseconds for 10 hydrants. These scans remain simple loops. Recheck at higher densities before maintaining another spatial index.
- **Graphics and memory.** The terrain atlas can use up to 16 MiB more on wide views to avoid evicting tiles that are still visible. A separate shoreline comparison produced identical pixels across 45 tiles. Garage updates now reuse unchanged lists. In a fixed garage scene, copied entries fell from 719,663 to 12,732 while all 18,302 checks still ran.

## Verification

A fresh checkout rebuilt the exact 1,427,850-byte playable page. The pinned preview matched the same SHA-256 digest, `4b4faa51e012385c6446557fe9ff91ae6786dd97448ad699cc7e9c5bf5bc5f86`. The full suite passed **136 of 136 tests** with an isolated copy of the game.

A separate local WebRTC check used two Chromium sessions and manual signaling. It exercised a playing host and a screen-only host, each with the optional Wi-Fi permission path disabled and with a simulated microphone grant. All 96 snapshots matched across four sessions. The guest joined, drove and disconnected, the car was released and the rejoin reservation survived. These checks did not exercise a public broker, external server, cellular connection or physical microphone.

## What changed

The IDs refer to the December 18 review of build `a28a3d1a`. This table maps each group to the [tests](tests/) that cover it. Two performance decisions remain open, A2 and I4, as described above.

| Review | Behavior to protect | Test files |
| --- | --- | --- |
| A1–A4 | Rule out distant cars before changing player context. Read steering before physics. Release despawned entities and finished mission actors. | [Driving](tests/test_driving.py), [Input delay](tests/test_driver_delay.py) |
| B1–B4 | Preserve the last good save after a read or migration failure. Include indoor changes and final respawn state. Confirm New Game before replacing progress. | [Saves](tests/test_saves.py), [Checkpoints](tests/test_checkpoint_edges.py) |
| C1–C4 | Reject repeat property payments, guest use of host funds, invalid spares and expired buybacks. Recheck item identity on pawn sales. | [Transactions](tests/test_transactions.py), [Checkpoints](tests/test_checkpoint_edges.py) |
| D1–D4 | Keep movement, aim, shooting, brakes and overlays with their owners. Advance the world once while tracking each player's tools. | [Controls](tests/test_controls.py), [Actors](tests/test_actor_isolation.py) |
| E1–E4 | Release late microphone grants. Ignore stale joins. Validate a complete snapshot before accepting it. Include weather, boat, elevation and motion data. | [Connections](tests/test_connections.py), [Snapshots](tests/test_snapshot.py) |
| F1–F4 | Respect floors, armor and player identity for police rounds, duels, respawns and traffic collisions, including an indoor host. | [Combat](tests/test_combat.py), [Actors](tests/test_actor_isolation.py) |
| G1–G4 | Protect occupied cars and damage state. Keep distant ramps working. Use outdoor positions for joins and mission placement. | [Transactions](tests/test_transactions.py), [Garages](tests/test_garages.py), [Exteriors](tests/test_exterior.py) |
| H1–H4 | Preserve tracer coordinates. Let Auto detail recover at 60 Hz. Keep more terrain resident on wide screens. Stop city simulation on the static title. | [Frame cost](tests/test_frame_cost.py), [Controls](tests/test_controls.py) |
| I1–I4 | Cache shoreline work, share garage lists until they change and use the nearest laser hit on the correct floor. Leave small fixed-feature scans in place. | [Frame cost](tests/test_frame_cost.py), [Garages](tests/test_garages.py), separate timing samples |
| J1–J4 | Keep seeded starts independent of title dwell time, isolate drawing from weather and gameplay randomness, and pause solo timers together. | [Controls](tests/test_controls.py), [Frame cost](tests/test_frame_cost.py), [Saves](tests/test_saves.py) |
| K1–K4 | Preserve bindings and local sprint. Cycle the whole weapon set. Reject stale menu targets. Cancel interrupted touch actions. | [Controls](tests/test_controls.py), [Transactions](tests/test_transactions.py), [Checkpoints](tests/test_checkpoint_edges.py) |
| L1–L4 | Keep valid long casts, use the angler's position, avoid double-booking berths and let marine police pursue a wanted second player. | [Fishing](tests/test_fishing.py), [Transactions](tests/test_transactions.py) |
| M1–M4 | Keep pending reports independent. Attribute NPC shots correctly. Align witness visibility with stealth. Require a real equipment change or the right weapon. | [Incidents](tests/test_incidents.py), [Combat](tests/test_combat.py) |
| N1–N4 | Check both directions at merges. Free interrupted victims and vacated stalls. Respect one-way streets when driving and keep walking and boating guidance separate. | [Incidents](tests/test_incidents.py), [Driving](tests/test_driving.py), [Roads](tests/test_roads.py) |
| O1–O4 | Restore sound after pausing. Keep the empty pistol. Apply indoor throw damage. Persist message read state. | [Frame cost](tests/test_frame_cost.py), [Controls](tests/test_controls.py), [Combat](tests/test_combat.py), [Saves](tests/test_saves.py) |
| V1–V4 | Drop obsolete movement under load while retaining actions. Count successful sends, close both links and prevent a timed-out join from redialing. | [Connections](tests/test_connections.py) |

The suite also covers [assembly](tests/test_assembly.py), [hook order and protocol](tests/test_contracts.py), [offline play](tests/test_offline.py), [gameplay](tests/test_gameplay.py), [rendering](tests/test_rendering.py) and [multiplayer](tests/test_multiplayer.py).

## Before promoting this build

1. Open the **same QA build** on both devices. Check the build ID on each. Use fresh test profiles. Storage belongs to the browser and site, so a preview can show an empty slot even when the live game has progress.
2. Reproduce the reported slowdown with a desktop host and phone guest. Spend 30 seconds on foot, 30 seconds in a parked car, then 30 seconds driving through busy traffic. Compare both screens, including frame time, ping and visible steering delay. Repeat with the host in a building and then in screen-only mode. Check Wi-Fi and cellular separately.
3. Drive up a garage ramp, fire from the vehicle, exit and rejoin. Check weather and deck agreement. Interrupt a join, background the phone, resume, and verify the microphone is released after disconnecting.
4. Compare Auto detail, fullscreen, night lighting and rain on the laptop, phone and tablet. Try the phone's virtual controls and a hardware keyboard. Check audio after pause and resume. Physical GPU, speaker and touchscreen behavior still need this pass.
5. Use disposable profiles to load an older save, buy something indoors, save and reload. Check the wallet, wanted level, garage damage, messages and key bindings. Cancel New Game and confirm the slot still loads.

**Known save limitation.** Keep one active saving tab per profile and site. A stale tab detects a completed write, but two tabs can check the same record before either writes. Both saves can report success and the last write wins. This was reproduced with synchronized tabs.

**Rollback.** For live play, switch everyone back to the same release on [GitHub Pages](https://bernieasksai.github.io/pixel-theft-auto/). Keep test data separate. Older clients may discard fields they do not understand. No server change is part of this branch.
