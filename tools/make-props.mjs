// Ray-marches the microphone and the empty chair into the same light | depth | cutout atlas as the portraits.
// Usage: node make-props.mjs <outDir>
import path from 'node:path'
import fs from 'node:fs'
import sharp from 'sharp'

const out = process.argv[2], W = 512, H = 640
fs.mkdirSync(out, { recursive: true })
const { hypot, abs, max, min, cos, sin, sqrt } = Math
const box = (x, y, z, a, b, c, r = 0.01) => { const X = abs(x) - a + r, Y = abs(y) - b + r, Z = abs(z) - c + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r }
const cyl = (x, y, z, r, h) => { const X = hypot(x, z) - r, Y = abs(y) - h; return hypot(max(X, 0), max(Y, 0)) + min(max(X, Y), 0) }

function mic(x, y, z) {
  // Pill head with deep vertical ribs, a waistband, a yoke and a stand.
  const hy = y - 0.28
  let head = box(x, hy, z, 0.42, 0.62, 0.36, 0.33)
  const band = abs(hy + 0.02) < 0.085
  if (!band && hy < 0.6 && hy > -0.52) head += 0.042 * (0.5 + 0.5 * cos(x * 62))
  const belt = box(x, hy + 0.02, z, 0.445, 0.075, 0.385, 0.07)
  const spine = box(x, hy, z, 0.045, 0.6, 0.375, 0.04)
  const neck = cyl(x, y + 0.46, z, 0.13, 0.12), collar = cyl(x, y + 0.6, z, 0.2, 0.04), stand = cyl(x, y + 1.2, z, 0.075, 0.62)
  return min(head, belt, spine, neck, collar, stand) * 0.6
}
function chair(x, y, z) {
  const seat = box(x, y + 0.12, z, 0.46, 0.045, 0.43, 0.04)
  const legs = box(abs(x) - 0.4, y + 0.58, abs(z) - 0.37, 0.036, 0.46, 0.036, 0.02)
  const posts = box(abs(x) - 0.4, y - 0.36, z + 0.38 + (y - 0.1) * 0.12, 0.036, 0.48, 0.036, 0.02)
  const top = box(x, y - 0.74, z + 0.46, 0.46, 0.12, 0.03, 0.03), mid = box(x, y - 0.38, z + 0.42, 0.4, 0.06, 0.025, 0.02)
  const rungs = min(box(abs(x) - 0.4, y + 0.72, z, 0.02, 0.02, 0.36), box(x, y + 0.6, abs(z) - 0.37, 0.38, 0.02, 0.02))
  return min(seat, legs, posts, top, mid, rungs) * 0.8
}
async function render(name, f, ry, rx, scale, oy) {
  const L = Buffer.alloc(W * H), D = Buffer.alloc(W * H), M = Buffer.alloc(W * H), zs = new Float32Array(W * H).fill(-9)
  const cy = cos(ry), sy = sin(ry), cx = cos(rx), sx = sin(rx)
  const g = (x, y, z) => { const y1 = y * cx - z * sx, z1 = y * sx + z * cx; return f(x * cy - z1 * sy, y1, x * sy + z1 * cy) }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = ((i + 0.5) / W - 0.5) * scale * 0.8, y = (0.5 - (j + 0.5) / H) * scale + oy
    let z = 1.6, hit = false
    for (let s = 0; s < 110 && z > -1.6; s++) { const d = g(x, y, z); if (d < 0.0015) { hit = true; break } z -= max(d, 0.002) }
    if (!hit) continue
    const e = 0.004, k = j * W + i
    let nx = g(x + e, y, z) - g(x - e, y, z), ny = g(x, y + e, z) - g(x, y - e, z), nz = g(x, y, z + e) - g(x, y, z - e)
    const n = hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n
    const key = max(0, nx * -0.55 + ny * 0.55 + nz * 0.62), rim = max(0, nx * 0.9 + ny * 0.1 + nz * -0.1)
    const spec = Math.pow(max(0, nx * -0.3 + ny * 0.32 + nz * 0.9), 24)
    L[k] = min(255, 255 * sqrt(0.02 + key * 0.55 + rim * 0.5 + spec * 0.45)); M[k] = 255; zs[k] = z
  }
  let lo = 9, hi = -9
  for (const z of zs) if (z > -9) { lo = min(lo, z); hi = max(hi, z) }
  for (let k = 0; k < W * H; k++) D[k] = zs[k] > -9 ? 40 + (215 * (zs[k] - lo)) / (hi - lo) : 0
  const raw = { raw: { width: W, height: H, channels: 1 } }
  const p = await Promise.all([sharp(L, raw).png().toBuffer(), sharp(D, raw).blur(1.2).png().toBuffer(), sharp(M, raw).blur(0.8).png().toBuffer()])
  await sharp({ create: { width: W * 3, height: H, channels: 3, background: '#000' } }).composite(p.map((input, i) => ({ input, left: i * W, top: 0 }))).greyscale().webp({ quality: 86 }).toFile(path.join(out, name + '.webp'))
}
await Promise.all([render('mic', mic, -0.5, -0.06, 2.2, -0.1), render('chair', chair, 0.6, -0.3, 2.35, -0.08)])
