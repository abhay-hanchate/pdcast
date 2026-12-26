// Renders each episode: the host's lines with Kokoro, then real room tone where the answers would be.
// Usage: node make-audio.mjs <episodes.json> <outDir> [id,id]
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { KokoroTTS } from 'kokoro-js'

const [, , src, out, only] = process.argv
const ids = only?.split(',')
const RATE = 24000
fs.mkdirSync(out, { recursive: true })
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })

for (const ep of JSON.parse(fs.readFileSync(src, 'utf8'))) {
  if (ids && !ids.includes(ep.id)) continue
  const parts = []
  const cues = []
  let at = 0
  const hush = (s) => { parts.push(new Float32Array(Math.round(s * RATE))); at += s }
  const say = async (text) => {
    const { audio } = await tts.generate(text, { voice: 'af_heart', speed: 0.94 })
    parts.push(audio)
    at += audio.length / RATE
  }
  hush(0.8)
  let start = at
  await say(ep.intro)
  cues.push({ kind: 'intro', start, end: at })
  hush(1.4)
  for (const q of ep.questions) {
    start = at
    await say(q.text)
    cues.push({ kind: 'question', start, end: at, silence: q.silence })
    hush(q.silence)
  }
  const total = parts.reduce((n, p) => n + p.length, 0)
  const mix = new Float32Array(total)
  let o = 0
  for (const p of parts) { mix.set(p, o); o += p.length }
  // Room tone: brown noise plus a faint mains hum, so silence sounds like a room and not a mute button.
  let b = 0
  for (let i = 0; i < total; i++) {
    b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02
    mix[i] = mix[i] * 0.9 + b * 0.05 + Math.sin((i / RATE) * Math.PI * 2 * 60) * 0.0012
  }
  const N = 180
  const peaks = Array.from({ length: N }, (_, k) => {
    let m = 0
    for (let i = Math.floor((k * total) / N); i < Math.floor(((k + 1) * total) / N); i++) m = Math.max(m, Math.abs(mix[i]))
    return +m.toFixed(3)
  })
  const raw = path.join(out, ep.id + '.f32')
  fs.writeFileSync(raw, Buffer.from(mix.buffer))
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', raw, '-b:a', '64k', path.join(out, ep.id + '.mp3')])
  fs.unlinkSync(raw)
  fs.writeFileSync(path.join(out, ep.id + '.json'), JSON.stringify({ duration: +(total / RATE).toFixed(2), cues: cues.map((c) => ({ ...c, start: +c.start.toFixed(2), end: +c.end.toFixed(2) })), peaks }))
  console.log(ep.id, (total / RATE).toFixed(1) + 's')
}
