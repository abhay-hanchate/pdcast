# Asset tools

These made the files in `public/signal`, `public/audio` and `src/data/tape.json`. You only need them to add a guest.

They run outside the site's own dependencies: `npm i @huggingface/transformers kokoro-js sharp`, plus `ffmpeg` on your path.

```bash
node make-portraits.mjs <imgDir> <outDir>      # photo -> light | depth | cutout
node make-props.mjs <outDir>                   # microphone and chair
node make-audio.mjs episodes.json <outDir>     # scripts -> mp3, cue times and peaks
```
