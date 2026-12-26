import fs from 'node:fs'
import { expect, test } from 'vitest'
import { stops } from '@/signal/stops'
import { episodes } from './episodes'

test.each(episodes)('$fullName has a tape, a relief and a station', (e) => {
  expect(e.cues).toHaveLength(e.questions.length + 1)
  expect(e.cues.every((c, i) => c.end > c.start && (i === 0 || c.start >= e.cues[i - 1].end))).toBe(true)
  expect(e.cues.at(-1)!.end).toBeLessThan(e.duration)
  expect(fs.existsSync(`public/audio/${e.id}.mp3`)).toBe(true)
  expect(fs.existsSync(`public/signal/${stops.find((s) => s.id === e.id)!.atlas}.webp`)).toBe(true)
})
test('the dial runs backwards through time', () => {
  const years = episodes.map((e) => e.year)
  expect(years).toEqual([...years].sort((a, b) => b - a))
})
