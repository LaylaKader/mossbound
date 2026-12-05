# Mossbound

Mossbound is an original pixel-art platformer about a forest courier. Collect sunseeds, jump over brambles, and reach the gate at the end of each of three trails.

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

## How it works

- **Canvas 2D** draws the original pixel sprites, terrain, and parallax scenery.
- **Vanilla JavaScript** handles movement, collisions, checkpoints, and trail transitions with a fixed 60 Hz simulation step.
- **Pointer Events** let players hold a direction and jump simultaneously. The layout adapts to tall and wide screens.
- **Web Audio** synthesizes optional sound effects. The game has no runtime dependencies or external assets.
