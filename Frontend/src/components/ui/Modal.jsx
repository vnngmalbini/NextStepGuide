import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'

const WIDTHS = { sm: 'sm:max-w-[440px]', md: 'sm:max-w-[560px]', lg: 'sm:max-w-[860px]' }

/** A dialog. On phones it rises from the bottom; on larger screens it sits in the middle. */
export default function Modal({ open, onClose, title, size = 'sm', children }) {
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)
  const titleId = useId()
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus({ preventScroll: true })
    function handleKeyDown(e) {
      if (e.key === 'Escape') closeRef.current()
      if (e.key !== 'Tab') return
      const stops = [...panelRef.current.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')].filter((el) => el.offsetParent)
      if (!stops.length) return
      const [first, last] = [stops[0], stops[stops.length - 1]]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = overflow
      opener?.focus?.({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[80] flex animate-fade-in items-end justify-center bg-[#0f1b0c]/50 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : 'Dialog'} style={{ outline: 'none' }} className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[30px] bg-white text-[#14231a] shadow-2xl sm:max-h-[86dvh] sm:animate-scale-in sm:rounded-[30px] ${WIDTHS[size]}`}>
        <div className="flex shrink-0 items-center justify-between gap-4 pb-2 pl-5 pr-3 pt-4 sm:pl-7">
          {title ? <h2 id={titleId} className="min-w-0 break-words text-[22px] font-bold leading-tight tracking-tight sm:text-[24px]">{title}</h2> : <span />}
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-[#f2f5ec]">
            <Icon name="close" className="text-[26px]" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-6 pt-2 sm:px-7 sm:pb-7">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
