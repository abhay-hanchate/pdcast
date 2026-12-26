# Dead Air

A podcast website for a show that can't exist. Moxie Varga, an imaginary YouTuber, interviews people who can't come to the studio, living or dead. There is a chair, a microphone and three questions. Nobody answers, and the silence stays in.

![Six stations on the dial](docs/stations.jpg)

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5190. Sound starts after your first click, because browsers require one.

## What to try

- Scroll. You are tuning a radio back through time, from 1995 to 69 BC.
- Press play on a guest. The voice travels through the lines of the portrait, and stops when the question ends.
- Drag the dial at the bottom, or focus it and use the arrow keys.
- Move the pointer across the title.
- Take the chair at the end, and answer a question yourself.

## How it works

Each portrait is one greyscale image with three panels: light, depth and cutout. The page draws about 150 horizontal ribbons on the GPU. Depth pushes each ribbon out of the page, light sets its thickness, and everything outside the cutout stays flat.

Live audio is written into a 128-row texture, one row per frame. Each ribbon reads an older row the further it is from the centre, so sound spreads outwards.

| Path | What it does |
| --- | --- |
| `src/signal` | The WebGL engine, its shaders, and the camera and colours for each stop |
| `src/lib/tuning.ts` | Turns a scroll position into two stops and the static between them |
| `src/lib/desk.ts` | Playback, tuning static and the visitor's microphone |
| `src/sections` | The page, top to bottom |
| `src/data` | Scripts, cue times and waveforms |
| `tools` | Scripts that made the reliefs and the audio |

Built with React, Vite, Tailwind CSS, Radix and shadcn/ui components, Lucide, three.js and Lenis.

## Checks

```bash
npm run lint
npm test
npm run build
```

## About the guests

This is fiction. No guest has appeared on the show, agreed to it or heard of it, and no words are put in their mouths. The questions refer to things that are on the public record. Image sources are in [CREDITS.md](CREDITS.md).
