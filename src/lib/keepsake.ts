import { clock } from './utils'

/** Draws the visitor's own silence and speech as a picture they can keep. */
export async function saveKeepsake(levels: number[], seconds: number) {
  await document.fonts.load('900 100px "Anybody Variable"')
  const c = document.createElement('canvas')
  c.width = 1600
  c.height = 1000
  const g = c.getContext('2d')!
  g.fillStyle = '#1722e8'
  g.fillRect(0, 0, 1600, 1000)
  g.fillStyle = '#f4f6ff'
  g.font = '900 150px "Anybody Variable"'
  g.fillText('Dead Air', 80, 220)
  const n = 240, top = Math.max(0.05, ...levels)
  for (let i = 0; i < n; i++) {
    const v = levels[Math.floor((i / n) * levels.length)] ?? 0
    const h = Math.max(3, (v / top) * 420)
    g.fillRect(80 + i * 6, 560 - h / 2, 3.4, h)
  }
  g.font = '600 44px "Schibsted Grotesk Variable"'
  g.fillText(seconds < 1 ? 'I took the chair and kept the silence.' : `I took the chair and filled ${clock(seconds)} of dead air.`, 80, 900)
  const a = document.createElement('a')
  a.href = c.toDataURL('image/png')
  a.download = 'my-dead-air.png'
  a.click()
}
