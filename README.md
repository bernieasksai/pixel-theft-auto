# Pixel Theft Auto

A single-file GTA2-style top-down action game you can play in the browser.

**[Play Pixel Theft Auto](https://bernieasksai.github.io/pixel-theft-auto/)**

## Testing 0.4.0-qa

[Open the QA build](https://raw.githack.com/bernieasksai/pixel-theft-auto/8e4cefe7c3b133fd6b747c2a83221233e92bf8eb/index.html) on each device for this round of testing. The Pages link above follows `main`.

This checkout uses multiplayer protocol 7. Use the same build ID on every device, including the host. The browser host still runs the game. Installing a new client does not change a separate server.

- **Progress** — Continue reads the previous profile. New Game asks before replacing existing progress and leaves the old slot in place until a successful save. A warning about blocked storage means progress in that session cannot be saved. Keep one active game per browser profile.
- **Co-op** — The host owns the saved account, property and garages. Guests keep individual wallets. Opening a local menu stops that player's controls while the shared world continues.
- **Tests** — See [QA results and device checks](QA.md) for measured performance, what changed and what remains to verify.

## Working on the game

To play a different checkout offline, open its `index.html`. The whole game still ships in that one file.

Edit [src/](src/) and use [the source guide](ARCHITECTURE.md) to find the right file. The build needs only Python 3.9 or newer. Run these commands from the repository root.

```sh
python tools/assemble.py
python tools/assemble.py --check
```

Commit source changes together with the rebuilt `index.html`. The [regression suite](ARCHITECTURE.md#running-the-tests) checks a fresh build in disposable browser profiles.

## Getting started

Choose a menu item with a click or tap, or use the arrow keys and **Enter**. Select **Controls** or press **C** to see the guide. Press **H** to host an online game, **J** to join, or **L** for two players on one keyboard.

[Play with the FPS meter](https://bernieasksai.github.io/pixel-theft-auto/?perf=1) · [Compare renderers on this device](https://bernieasksai.github.io/pixel-theft-auto/?bench=1) · [Previous Astra build](https://raw.githack.com/bernieasksai/pixel-theft-auto/a2f487b20687eba663558bcaa399996ed9477574/index.html)

For co-op, open the same link on every device and check that the build IDs on the title screen match. Each player can use a different renderer.

### Comparing performance

Keep the tab visible and hold the device in the same orientation. The driving test runs Canvas 2D, reloads once, then runs WebGL 2 on the same route. It uses a separate save slot and runs locally. Each pass warms up for 60 frames and measures 180 more at standard resolution. It advances one game tick per frame so each pass draws the same traffic. It reports browser frame cadence, which can be limited by the display. Lower P95 frame times mean fewer long frames. A software WebGL implementation can be much slower than Canvas.

Normal play renders at the browser’s refresh rate. The simulation still runs at 60 ticks per second. On fast displays, local play interpolates moving objects and the camera between ticks. Network guests keep their own position smoothing.

### Graphics controls

Open the in-game phone with **C** or the phone button, then choose **System**. The FPS meter shows the active renderer, average frame interval and world resolution. The HUD stays at screen resolution.

| Setting | What it does |
|---|---|
| Renderer · Auto | Prefers hardware WebGL 2 and falls back to Canvas 2D if unavailable or recognized as software. |
| [WebGL 2](https://bernieasksai.github.io/pixel-theft-auto/?renderer=webgl2&perf=1) | Batches streets, people, vehicles and room art. Uses a shader for South Beach surf. |
| [WebGPU](https://bernieasksai.github.io/pixel-theft-auto/?renderer=webgpu&perf=1) | Experimental. Requires a compatible adapter and secure browser context. Falls back when unavailable. |
| [Canvas 2D](https://bernieasksai.github.io/pixel-theft-auto/?renderer=canvas&perf=1) | Compatibility renderer. All modes retain the Astra artwork. |
| Resolution · Auto | Starts at Standard and adjusts world detail after sustained slow frames. |
| Standard / Enhanced | Standard uses the original resolution thresholds. Enhanced restores the sharper Astra thresholds. |
| Pixels · Retro | Forces a coarser pixel grid. |

All GPU modes keep complex building cutaways, lighting, effects and HUD on Canvas 2D. These controls affect graphics only. They do not change the networking protocol or move simulation to a server.

### Jump into a scene

[Drive at night with Enhanced resolution](https://bernieasksai.github.io/pixel-theft-auto/?showcase=headlights&perf=1&quality=enhanced)

The night drive starts at 10 p.m. in a Sportster. Turn slowly to see the two beams follow the headlamps, then drive through the intersection to see them on passing cars. The FPS meter shows the world resolution, which can change when you enter fullscreen.

[Start swimming](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=swim) · [Start on South Beach](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=beach)

The swimming scene starts just offshore. Your first movement starts the air timer. Swim left to return to the beach. Stop moving in the water to tread or hold Shift while moving to swim faster.

[Two-dancer lounge stage](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=strip) · [Five-dancer nightclub stage](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=club)

[Fitting room](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=wardrobe) · [Clothing store](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=clothing) · [Grocery store](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=grocery) · [Hospital](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=hosp) · [Laundromat](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=laundry) · [Apartment](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=apt) · [Penthouse](https://bernieasksai.github.io/pixel-theft-auto/?perf=1&showcase=penthouse)

Each scene starts a fresh solo game with $2,500 and uses a separate save slot. In the fitting room, try a new hairstyle or jacket, then head outside to see the change on your street sprite and HUD portrait. Reload a scene to reset it.

For offline solo play, download `index.html` and open it directly in a desktop browser.

## Controls

### Keyboard and mouse

- **WASD** or arrow keys — move or steer
- **Mouse** — aim and shoot
- **E**, **F**, or **Enter** — enter or exit cars, shops, and other prompts
- **R** — rob, mug, or intimidate
- **Space** — handbrake in a car or select the highlighted title option
- **Shift** — sprint on foot, or nitro in a car if it is installed
- **Q** or **Tab** — cycle weapons
- **1–9**, **0**, **−** or **=** — select a weapon slot
- **C** — phone (GPS, jobs, bank, rep, and save)
- **I** — bag / inventory
- **P** or **Esc** — pause
- **M** — mute

### Touch

Phones and tablets show a movement joystick on the left, an aim stick on the right, and context-sensitive action buttons. The phone, bag, pause and fullscreen controls appear at the top. If touch controls were explicitly turned off, tap with three fingers together to restore Auto.
