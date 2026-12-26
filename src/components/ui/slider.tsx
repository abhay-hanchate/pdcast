import { Slider as SliderPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Slider({ className, thumbLabel, valueText, children, ...props }: ComponentProps<typeof SliderPrimitive.Root> & { thumbLabel: string; valueText?: string }) {
  return (
    <SliderPrimitive.Root className={cn('group/slider relative flex w-full cursor-pointer touch-none items-center select-none', className)} {...props}>
      <SliderPrimitive.Track className="relative h-full w-full grow">{children}</SliderPrimitive.Track>
      <SliderPrimitive.Thumb aria-label={thumbLabel} aria-valuetext={valueText} className="block size-1 opacity-0 outline-none" />
    </SliderPrimitive.Root>
  )
}
