import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// shadcn/ui button, recut as a desk key: it takes its two colours from whichever station it sits on.
const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-[5px] font-semibold whitespace-nowrap transition-[transform,background-color,color] duration-200 ease-tape select-none active:translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.15em] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        solid: 'bg-(--ink) text-(--field) hover:bg-[color-mix(in_oklab,var(--ink)_86%,var(--field))]',
        outline: 'text-(--ink) ring-2 ring-(--ink) ring-inset hover:bg-(--ink) hover:text-(--field)',
        quiet: 'text-current underline decoration-current/35 decoration-2 underline-offset-[0.3em] hover:decoration-current',
      },
      size: { default: 'h-12 px-5 text-base', lg: 'h-14 px-7 text-lg', icon: 'size-12', bare: 'min-h-11' },
    },
    defaultVariants: { variant: 'solid', size: 'default' },
  },
)

export function Button({ className, variant, size, asChild, ...props }: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button'
  return <Comp type={asChild ? undefined : 'button'} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
