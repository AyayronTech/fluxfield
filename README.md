# 🌌 Fluxfield

Interactive generative flow-field art in a single zero-dependency JS file. Hundreds of neon particles surf a slowly-evolving angle field. Move your mouse to stir it, click for a burst.

**Author:** Aaron Richards ([@AaronRicha54778](https://x.com/AaronRicha54778))

![license](https://img.shields.io/badge/license-MIT-green.svg)
![deps](https://img.shields.io/badge/dependencies-zero-blue.svg)

## 10-second start

Open `examples/playground.html` in a browser — that's it. No build, no install.

Or embed it anywhere:

```html
<canvas id="art" style="width:100%;height:60vh"></canvas>
<script type="module">
  import { createFluxField } from "./flux.js";
  import { PRESETS } from "./presets.js";
  const fx = createFluxField(document.querySelector("#art"), PRESETS[0]);
  fx.onFps((fps) => console.log(fps + " fps"));
</script>
```

## What you can do

- **6 tuned presets** — Nebula, Solar Wind, Deep Current, Candy Storm, Silk, Plasma Bloom
- **Live controls** — particle count, speed, trail persistence, line width
- **Mouse physics** — move to stir the field, click for a shockwave burst
- **PNG export** — one click saves your composition (`fx.exportPNG()`)
- **Shareable URLs** — playground encodes the preset + sliders in `#` hash
- **Respects users** — DPR-aware, pauses offscreen, honors `prefers-reduced-motion`

## Files

```
fluxfield/
├── flux.js                  # the whole engine (~250 lines, zero deps)
├── presets.js               # 6 tuned looks
├── examples/playground.html # full-screen interactive playground
├── tests/smoke.mjs          # offline math tests (no browser needed)
├── package.json / CONTRIBUTING / LICENSE
```

## API

| Call | Effect |
|---|---|
| `createFluxField(canvas, opts)` | start the animation, returns handle |
| `fx.applyPreset(p)` / `fx.setOptions({...})` | retune live |
| `fx.shuffle()` | new random seed |
| `fx.pause()` / `fx.play()` | freeze / resume |
| `fx.exportPNG("art.png")` | download current frame |
| `fx.onFps(cb)` | monitor performance |
| `fx.destroy()` | stop + remove listeners |

## Dev

```bash
npm test          # offline checks, no browser needed
npx serve examples -l 3000   # open the playground
```

Performance: the field function is layered sin/cos (no simplex tables), trails use a single translucent fill, and DPR is capped at 2. 700 particles hold 60fps on a mid-range laptop; lower `count` on mobile.

## Contributing

Small, focused PRs welcome — new presets especially. Keep `flux.js` dependency-free. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT — use it in commercial work, no attribution required (though appreciated).
