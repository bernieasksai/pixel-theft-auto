# Pixel Theft Auto

A single-file GTA2-style top-down action game you can play in the browser.

## GPU preview

[Play Pixel Theft Auto from the title screen](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html)

Choose a menu item with a click or tap, or use the arrow keys and **Enter**. Select **Controls** or press **C** to see the guide. Press **H** to host an online game, **J** to join, or **L** for two players on one keyboard.

[Play with the FPS meter](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1) · [Compare renderers on this device](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?bench=1) · [Previous Astra build](https://raw.githack.com/bernieasksai/pixel-theft-auto/a2f487b20687eba663558bcaa399996ed9477574/index.html)

For co-op, use the same preview on every device and check for build `a28a3d1a`. Each player can use a different renderer. This preview is a single HTML file. The main version is unchanged.

### Comparing performance

Keep the tab visible and hold the device in the same orientation. The driving test runs Canvas 2D, reloads once, then runs WebGL 2 on the same route. It uses a separate save slot and runs locally. Each pass warms up for 60 frames and measures 180 more at standard resolution. It advances one game tick per frame so each pass draws the same traffic. It reports browser frame cadence, which can be limited by the display. Lower P95 frame times mean fewer long frames. A software WebGL implementation can be much slower than Canvas.

Normal play renders at the browser’s refresh rate. The simulation still runs at 60 ticks per second. On fast displays, local play interpolates moving objects and the camera between ticks. Network guests keep their own position smoothing.

### Graphics controls

Open the in-game phone with **C** or the phone button, then choose **System**. The FPS meter shows the active renderer, average frame interval and world resolution. The HUD stays at screen resolution.

| Setting | What it does |
|---|---|
| Renderer · Auto | Prefers hardware WebGL 2 and falls back to Canvas 2D if unavailable or recognized as software. |
| [WebGL 2](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?renderer=webgl2&perf=1) | Batches streets, people, vehicles and room art. Uses a shader for South Beach surf. |
| [WebGPU](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?renderer=webgpu&perf=1) | Experimental. Requires a compatible adapter and secure browser context. Falls back when unavailable. |
| [Canvas 2D](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?renderer=canvas&perf=1) | Compatibility renderer. All modes retain the Astra artwork. |
| Resolution · Auto | Starts at Standard and adjusts world detail after sustained slow frames. |
| Standard / Enhanced | Standard uses the original resolution thresholds. Enhanced restores the sharper Astra thresholds. |
| Pixels · Retro | Forces a coarser pixel grid. |

All GPU modes keep complex building cutaways, lighting, effects and HUD on Canvas 2D. These controls affect graphics only. They do not change the networking protocol or move simulation to a server.

### Jump into a scene

[Drive at night with Enhanced resolution](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?showcase=headlights&perf=1&quality=enhanced)

The night drive starts at 10 p.m. in a Sportster. Turn slowly to see the two beams follow the headlamps, then drive through the intersection to see them on passing cars. The FPS meter shows the world resolution, which can change when you enter fullscreen.

[Start swimming](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=swim) · [Start on South Beach](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=beach)

The swimming preview starts just offshore. Your first movement starts the air timer. Swim left to return to the beach. Stop moving in the water to tread or hold Shift while moving to swim faster.

[Two-dancer lounge stage](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=strip) · [Five-dancer nightclub stage](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=club)

[Fitting room](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=wardrobe) · [Clothing store](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=clothing) · [Grocery store](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=grocery) · [Hospital](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=hosp) · [Laundromat](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=laundry) · [Apartment](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=apt) · [Penthouse](https://raw.githack.com/bernieasksai/pixel-theft-auto/d98ecdc0b93ac6025d2564e4db4538baf061c657/index.html?perf=1&showcase=penthouse)

Each scene starts a fresh solo game with $2,500 and uses a separate save slot. In the fitting room, try a new hairstyle or jacket, then head outside to see the change on your street sprite and HUD portrait. Reload a scene to reset it.

If the preview service shows a prompt, select **Open the page**. You can also download `index.html` from this branch and open it directly in a desktop browser.

## Controls

### Keyboard and mouse

- **WASD** or arrow keys — move or steer
- **Mouse** — aim and shoot
- **E**, **F**, or **Enter** — enter or exit cars, shops, and other prompts
- **R** — rob, mug, or intimidate
- **Space** — handbrake in a car or select the highlighted title option
- **Shift** — sprint on foot, or nitro in a car if it is installed
- **Q** or **Tab** — cycle weapons
- **1–7** — select a weapon
- **C** — phone (GPS, jobs, bank, rep, and save)
- **I** — bag / inventory
- **P** or **Esc** — pause
- **M** — mute

### Touch

Phones and tablets show a movement joystick on the left, an aim stick on the right, and context-sensitive action buttons. The phone, bag, pause and fullscreen controls appear at the top.
