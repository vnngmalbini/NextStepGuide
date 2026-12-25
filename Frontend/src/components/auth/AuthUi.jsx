// Shared pieces for log in, sign up and password reset.
import Icon from '../ui/Icon'

const inputClass =
  'w-full !min-h-[52px] rounded-2xl border bg-white px-4 text-[16px] text-[#14231a] placeholder:text-[#666d5c] transition-colors focus:outline-none focus:ring-2'

const inputTone = (error) =>
  error ? 'border-error focus:border-error focus:ring-error/20' : 'border-outline focus:border-primary focus:ring-primary/20'

export const primaryButtonClass =
  'pressable flex !min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-[17px] font-semibold text-white hover:bg-[#244a0b] disabled:opacity-70 disabled:active:scale-100'

export const textLinkClass = 'font-semibold text-[#2d5a0e] hover:underline underline-offset-4'

export const secondaryLinkClass =
  'pressable flex !min-h-[52px] w-full items-center justify-center rounded-full border border-outline bg-white px-6 text-[17px] font-semibold text-[#14231a] hover:border-primary hover:text-primary'

export function AuthAlert({ tone, icon, children }) {
  const styles = tone === 'error' ? 'border-[#f2c9c4] bg-[#fdecea] text-[#8c1d18]' : 'border-[#cfe2bd] bg-[#e8f2de] text-[#285000]'
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-[16px] leading-snug ${styles}`}>
      <Icon name={icon} className="text-[22px]" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  )
}

/** A labelled text box. `action` sits on the label's line (e.g. "Forgot password?"). */
export function AuthField({ id, label, optional, error, action, describedBy, ...props }) {
  return (
    <div>
      <div className="mb-1.5 flex min-h-7 items-center justify-between gap-3">
        <label htmlFor={id} className="text-[16px] font-semibold">
          {label} {optional && <span className="font-normal text-[#4a5142]">(optional)</span>}
        </label>
        {action}
      </div>
      {props.type === 'password' && props.onToggle ? (
        <PasswordInput id={id} error={error} describedBy={describedBy} {...props} />
      ) : (
        <input id={id} {...props} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : describedBy} className={`${inputClass} ${inputTone(error)}`} />
      )}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-[15px] font-medium text-error">{error}</p>}
    </div>
  )
}

function PasswordInput({ id, show, onToggle, error, describedBy, ...props }) {
  return (
    <div className="relative">
      <input {...props} id={id} type={show ? 'text' : 'password'} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : describedBy} className={`${inputClass} ${inputTone(error)} !pr-[84px]`} />
      <button type="button" onClick={onToggle} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center rounded-xl px-3.5 text-[16px] font-semibold text-primary hover:bg-[#e8f2de]">
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

export function SubmitLabel({ busy, busyLabel, children }) {
  return busy ? <><Icon name="progress_activity" className="animate-spin text-[20px]" /> {busyLabel}</> : children
}

/** Password rules that tick themselves off while typing. */
export function PasswordChecks({ id, password, confirm }) {
  const checks = [
    { label: '8 letters or numbers, or more', ok: password.length >= 8 },
    { label: 'Not only numbers', ok: password !== '' && !/^\d+$/.test(password) },
    { label: 'Both passwords match', ok: password !== '' && password === confirm },
  ]
  return (
    <ul id={id} className="space-y-1.5 rounded-2xl bg-[#f2f5ec] px-4 py-3.5">
      {checks.map((check) => (
        <li key={check.label} className={`flex items-center gap-2.5 text-[15px] ${check.ok ? 'font-semibold text-[#285000]' : 'text-[#4a5142]'}`}>
          <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${check.ok ? 'bg-primary text-white' : 'border-2 border-[#8a917e]'}`}>
            {check.ok && <Icon name="check" className="text-[14px]" />}
          </span>
          {check.label}<span className="sr-only">{check.ok ? ', done' : ', not yet'}</span>
        </li>
      ))}
    </ul>
  )
}
