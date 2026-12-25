import { useState } from 'react'
import Icon from '../ui/Icon'
import Modal from '../ui/Modal'
import { primaryButton, secondaryButton } from '../ui/buttonStyles'

export const adminInput = 'w-full min-h-12 rounded-xl border border-outline bg-white px-4 py-3 text-[16px] text-[#14231a] placeholder:text-[#666d5c] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'
export const adminLabel = 'mb-1.5 block text-[16px] font-semibold text-[#14231a]'

const BADGES = {
  good: 'bg-[#e3f0d6] text-[#234708]',
  wait: 'bg-[#fbf1dc] text-[#5c3c00]',
  bad: 'bg-[#fdecea] text-[#8c1d18]',
  plain: 'bg-[#eef0ea] text-[#3d4637]',
}

export function Badge({ tone = 'plain', icon, children }) {
  return <span className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-[14px] font-semibold ${BADGES[tone]}`}>{icon && <Icon name={icon} className="text-[16px]" />}{children}</span>
}

const ROW_TONES = {
  plain: 'border-outline-variant text-[#14231a] hover:border-primary hover:text-primary',
  danger: 'border-[#efc7c2] text-[#a1231c] hover:bg-[#fdecea]',
}

/** Small button used beside each row. */
export function RowButton({ tone = 'plain', icon, children, ...props }) {
  return (
    <button type="button" {...props} className={`pressable inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border bg-white px-4 text-[15px] font-semibold disabled:opacity-50 ${ROW_TONES[tone]}`}>
      {icon && <Icon name={icon} className="text-[18px]" />}{children}
    </button>
  )
}

export function AddButton({ children, icon = 'add', onClick }) {
  return <button type="button" onClick={onClick} className={primaryButton}><Icon name={icon} className="text-[22px]" />{children}</button>
}

export function FormError({ children }) {
  if (!children) return null
  return <p role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#f2c9c4] bg-[#fdecea] px-4 py-3 text-[16px] text-[#8c1d18]"><Icon name="error" className="text-[22px]" /><span className="min-w-0 break-words">{children}</span></p>
}

/** Save and Cancel at the foot of an admin form. */
export function FormButtons({ submitting, label, onCancel }) {
  return (
    <div className="grid gap-2.5 pt-3 sm:grid-cols-2 sm:[&>*:first-child]:order-2">
      <button type="submit" disabled={submitting} className={primaryButton}>
        {submitting && <Icon name="progress_activity" className="animate-spin text-[20px]" />}{submitting ? 'Saving…' : label}
      </button>
      <button type="button" onClick={onCancel} disabled={submitting} className={secondaryButton}>Cancel</button>
    </div>
  )
}

/**
 * Asks before doing something that matters, says so if it fails, and stays
 * open so it can be tried again. `ask` = { title, text, action, onConfirm }.
 */
export function ConfirmDialog({ ask, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!ask) return null

  function close() {
    if (busy) return
    setError('')
    onClose()
  }

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      await ask.onConfirm()
      onClose()
    } catch {
      setError('That did not work. Check your internet and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={close} title={ask.title}>
      <p className="break-words text-[17px] leading-relaxed text-[#3d4637]">{ask.text}</p>
      {error && <div className="mt-4"><FormError>{error}</FormError></div>}
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2 sm:[&>*:first-child]:order-2">
        <button type="button" onClick={confirm} disabled={busy} className={`${primaryButton} ${ask.danger === false ? '' : '!bg-[#a1231c] hover:!bg-[#8c1d18]'}`}>{busy ? 'Please wait…' : ask.action}</button>
        <button type="button" onClick={close} disabled={busy} className={secondaryButton}>Cancel</button>
      </div>
    </Modal>
  )
}
