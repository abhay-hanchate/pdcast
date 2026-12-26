import { X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogTitle = DialogPrimitive.Title
export const DialogDescription = DialogPrimitive.Description

export function DialogContent({ className, children, ...props }: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="sheet-veil fixed inset-0 z-50 bg-[#05082e]/55" />
      <DialogPrimitive.Content data-lenis-prevent className={cn('sheet fixed inset-y-0 right-0 z-50 w-full max-w-[44rem] overflow-y-auto overscroll-contain bg-(--field) p-6 text-(--ink) sm:p-12', className)} {...props}>
        {children}
        <DialogPrimitive.Close className="absolute top-4 right-4 grid size-12 cursor-pointer place-items-center rounded-[5px] hover:bg-(--ink) hover:text-(--field) sm:top-8 sm:right-8" aria-label="Close">
          <X className="size-6" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
