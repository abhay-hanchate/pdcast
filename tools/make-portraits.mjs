// Portrait -> one greyscale atlas with three panels: light | depth | cutout.
// Usage: node make-portraits.mjs <imgDir> <outDir> [id,id]
import path from 'node:path'
import fs from 'node:fs'
import sharp from 'sharp'
import { AutoModel, pipeline, RawImage, Tensor } from '@huggingface/transformers'

const [, , src, out, only] = process.argv
const W = 512, H = 640
fs.mkdirSync(out, { recursive: true })
// x, y, width as fractions of the source; height follows from the 4:5 frame.
const crops = {
  chalamet: ['p1.img', 0, 0, 1], jordan: ['p3.img', 0, 0, 1], ali: ['p4.img', 0, 0, 1],
  kahlo: ['p5.img', 0.12, 0, 0.76], tesla: ['p7.img', 0.05, 0, 0.88], lovelace: ['p8.img', 0, 0.02, 0.8],
  leonardo: ['p10.img', 0.03, 0.12, 0.94], cleopatra: ['p11.img', 0, 0.02, 1],
}
const depthOf = await pipeline('depth-estimation', 'onnx-community/depth-anything-v2-small')
const cutter = await AutoModel.from_pretrained('briaai/RMBG-1.4', { config: { model_type: 'custom' }, dtype: 'fp32' })
const S = 1024
async function cutout(rgbBuffer, channels) {
  const { data } = await sharp(rgbBuffer, { raw: { width: W, height: H, channels } }).resize(S, S, { fit: 'fill' }).toColourspace('srgb').removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const n = S * S, c = data.length / n, x = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[k * n + i] = data[i * c + (c === 3 ? k : 0)] / 255 - 0.5
  const { output } = await cutter({ input: new Tensor('float32', x, [1, 3, S, S]) })
  const o = output.data, u = Buffer.alloc(n)
  for (let i = 0; i < n; i++) u[i] = Math.max(0, Math.min(255, o[i] * 255))
  return sharp(u, { raw: { width: S, height: S, channels: 1 } }).resize(W, H, { fit: 'fill' }).extractChannel(0).raw().toBuffer()
}

for (const [id, [file, fx, fy, fw]] of Object.entries(crops)) {
  if (only && !only.split(',').includes(id)) continue
  const input = path.join(src, file)
  const m = await sharp(input).metadata()
  const width = Math.round(fw * m.width)
  const height = Math.min(Math.round((width * H) / W), m.height - Math.round(fy * m.height))
  const base = sharp(input).extract({ left: Math.round(fx * m.width), top: Math.round(fy * m.height), width, height }).resize(W, H, { fit: 'cover', position: 'top' }).removeAlpha()
  const rgb = await base.clone().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  const image = new RawImage(new Uint8ClampedArray(rgb.data), W, H, rgb.info.channels).rgb()
  const { depth } = await depthOf(image)
  const mask = await cutout(rgb.data, rgb.info.channels)
  // A chalk drawing has no background to remove, so Leonardo gets a soft oval instead.
  if (id === 'leonardo') for (let i = 0; i < W * H; i++) {
    const r = Math.hypot((i % W) / W - 0.5, (Math.floor(i / W) / H - 0.46) * 0.86) / 0.46
    mask[i] = 255 * Math.max(0, Math.min(1, (1 - r) * 4))
  }
  // Stretch depth inside the cutout only, so the face uses the whole range.
  const d = Buffer.from((depth.width === W ? depth : await depth.resize(W, H)).data)
  const inside = []
  for (let i = 0; i < W * H; i += 7) if (mask[i] > 200) inside.push(d[i])
  inside.sort((a, b) => a - b)
  const lo = inside[Math.floor(inside.length * 0.02)] ?? 0, hi = inside[Math.floor(inside.length * 0.995)] ?? 255
  for (let i = 0; i < W * H; i++) d[i] = Math.max(0, Math.min(255, ((d[i] - lo) / (hi - lo)) * 255))
  // Depth and cutout correct each other: dark clothes rejoin the figure, background lettering drops out.
  if (id !== 'leonardo') for (let i = 0; i < W * H; i++) {
    const near = Math.max(0, Math.min(1, (d[i] - 45) / 60)), some = Math.max(0, Math.min(1, (d[i] - 3) / 12))
    mask[i] = Math.max(id === 'lovelace' ? near * 255 : 0, mask[i] * some)
  }
  const raw = { raw: { width: W, height: H, channels: 1 } }
  const grey = sharp(rgb.data, { raw: { width: W, height: H, channels: rgb.info.channels } }).greyscale()
  const light = id === 'leonardo'
    ? await grey.median(5).blur(1.6).normalise({ lower: 3, upper: 80 }).png().toBuffer()
    : await grey.normalise({ lower: 1, upper: 99 }).clahe({ width: 160, height: 160, maxSlope: 2 }).sharpen({ sigma: 1.2 }).png().toBuffer()
  const dep = await sharp(d, raw).blur(2).png().toBuffer()
  const msk = await sharp(mask, raw).blur(1.4).png().toBuffer()
  await sharp({ create: { width: W * 3, height: H, channels: 3, background: '#000' } })
    .composite([{ input: light, left: 0, top: 0 }, { input: dep, left: W, top: 0 }, { input: msk, left: W * 2, top: 0 }])
    .greyscale().webp({ quality: 86 }).toFile(path.join(out, id + '.webp'))
  console.log(id, m.width, m.height)
}
