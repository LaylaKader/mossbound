# Mossbound

Mossbound is an original pixel-art platformer about a forest courier. Collect sunseeds, jump over brambles, and reach the gate at the end of each of three trails.

**[Play Mossbound](https://mossbound-fvib.onrender.com/)** in your phone or desktop browser. The demo uses touch controls on mobile and keyboard controls on desktop.

![Mossbound's title screen and pixel-art forest](docs/mossbound.png)

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or ← / → | Left and right buttons |
| Jump | Space, W, or ↑ | Jump button |
| Pause or resume | P or Esc | Pause button |

Hold Jump to clear wider gaps. Land on crawlers to stomp them, and cross the checkpoint flag to save your place on the current trail.

## Run locally

With Python 3 installed, run this from the repository root.

```sh
python3 -m http.server 3000
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Technology

| Technology | Role |
| --- | --- |
| HTML5 and CSS | The game screen, menus, and HUD. Media queries adapt the display and touch controls to portrait and landscape layouts. |
| Canvas 2D | Draws original pixel sprites, terrain, particles, and layered parallax scenery. The canvas is rendered at low resolution and scaled with pixelated interpolation. |
| Vanilla JavaScript | A fixed 60 Hz simulation handles gravity, movement, rectangle collisions, enemies, collectibles, and checkpoints. Rendering runs via `requestAnimationFrame`. |
| Keyboard and Pointer Events | Keyboard input and simultaneous touch controls share the same movement and jump logic. |
| Web Audio API | Synthesizes optional jump, pickup, damage, and completion effects directly in the browser. |
| Render Static Sites | Serves the HTML, CSS, and JavaScript over HTTPS and deploys automatically from GitHub's `main` branch. |

The game runs entirely in the browser with no framework, backend, package installation, or external assets. Each trail is defined by its terrain, enemy patrol ranges, hazards, and color palette in `game.js`.
