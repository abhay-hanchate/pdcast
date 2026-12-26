import type { Tuning } from '@/signal/engine'
import { clamp } from './utils'

export type Span = { top: number; height: number }

/** Turns a scroll position into what the signal should show: two neighbouring stops and how far between them we are. */
export function tuningAt(scroll: number, view: number, spans: Span[]): Tuning {
  let a = 0
  while (a < spans.length - 1 && scroll >= spans[a + 1].top) a++
  const b = Math.min(a + 1, spans.length - 1)
  const progress = (s: Span) => clamp((scroll - s.top) / Math.max(1, s.height - view))
  // The colour boundary rides exactly on the edge between the two sections.
  const mix = b === a ? 0 : clamp(1 - (spans[b].top - scroll) / view)
  return { a, b, mix, pa: progress(spans[a]), pb: progress(spans[b]) }
}

/** A resting place just inside a stop, after its relief has fully formed. */
export const restingPoint = (s: Span, view: number) => s.top + Math.max(0, s.height - view) * 0.1
