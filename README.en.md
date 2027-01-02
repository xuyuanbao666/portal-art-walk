<h1 align="center">Portal Art Walk</h1>

<p align="center">Explore twelve connected paintings. The order of your visits shapes the final flower.</p>

<p align="center">
  <a href="https://xuyuanbao666.github.io/portal-art-walk/">Mobile walk</a> &nbsp;·&nbsp; <a href="https://xuyuanbao666.github.io/portal-art-walk/full.html">Full 3D</a> &nbsp;·&nbsp; <a href="https://xuyuanbao666.github.io/portal-art-walk/watch/">Short film</a> &nbsp;·&nbsp; <a href="CREDITS.md">Credits</a> &nbsp;·&nbsp; <a href="README.md">简体中文</a>
</p>

<p align="center">
  <a href="https://xuyuanbao666.github.io/portal-art-walk/"><img src="public/watch/cover.jpg" width="100%" alt="A doorway from the lobby into a starry sky."></a>
</p>

## Pick an entrance

Start with the [mobile walk](https://xuyuanbao666.github.io/portal-art-walk/) to tap through doors or choose automatic touring. The [full Three.js scene](https://xuyuanbao666.github.io/portal-art-walk/full.html) adds close-up views, a screening room and performance capture. The [one-minute film](https://xuyuanbao666.github.io/portal-art-walk/watch/) gives a quick look without the full rendering workload.

## Two routes, two flowers

Collect a color in each of twelve paintings. The outer dots on the final flower record first visits. Returning to a room will not count twice. Try the gallery order first, then use the album to jump from the lobby to the neon city.

| Gallery order | Alternate route |
| --- | --- |
| ![Flower from a sequential walk](docs/route-1.webp) | ![Flower from the route through the neon city first](docs/route-2.webp) |

Both flowers come from the same [drawing function](walk/flower.js). The mobile view starts with projections and loads additional lighting and character detail in the background. The full experience requires WebGL.

## Full 3D controls

| Keys | Action |
| --- | --- |
| WASD, Shift, Space | Move, sprint, jump |
| P, E, hold C | Auto-tour, follow the performance, zoom |
| Tab, R, V | Guide, return to the lobby, ending |
| T, L, B | Screening room, continuous playback, detail views |
| K, J | Open capture, switch recorded performances |
| 1–4, F, H, G | Quality, full screen, hide interface, save image |

Press `K` to choose a video or explicitly enable the camera. Processing is local. The page does not request the microphone. Treat exported motion data as personal to the performer.

## Build and verify

Use Node.js 24. The main branch holds the source. The deployed site uses `gh-pages`.

```sh
npm ci
npm run dev
```

The dev server uses port 5226. After stopping it, run `npm run build` and `npm run preview`. With Chrome installed and the preview running, run `node tools/smoke.mjs http://127.0.0.1:5227/` in another terminal.

`npm run unpack` reconstructs the data in `unpacked/` using the [resource catalog](src/catalog.json). `npm run offline` creates the standalone interactive HTML. The film is distributed separately.

[Art and software credits](CREDITS.md) · [Motion credits](motion/CREDITS.md)

## License

The original scene logic, interaction code, shaders and build tools are available under the [MIT License](LICENSE). Separately credited components retain their own terms.

The software grant excludes paintings, models, textures, motion recordings, films and other media. Refer to the [asset credits](CREDITS.md), [motion terms](motion/CREDITS.md) and [upstream character tool notices](atelier/source/NOTICE.md). Public-domain works keep their existing status.
