import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { stops } from '@/signal/stops'

/** A stretch of page that belongs to one stop on the dial, and carries its two colours. */
export function Station({ id, className, style, ...props }: ComponentProps<'section'> & { id: string }) {
  const stop = stops.find((s) => s.id === id)!
  return <section id={id} data-stop={id} className={cn('station relative text-(--ink)', className)} style={{ '--field': stop.field, '--ink': stop.ink, '--p': 0, ...style } as React.CSSProperties} {...props} />
}
