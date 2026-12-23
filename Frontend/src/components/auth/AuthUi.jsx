// Shared pieces for the split-screen Login and Sign up pages.
import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import BrandLogo from '../ui/BrandLogo'

export const inputClass =
  'w-full rounded-xl border border-outline bg-white px-4 py-3.5 text-[16px] text-[#1a2614] placeholder:text-[#666d5c] transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'

export const primaryButtonClass =
  'flex w-full items-center justify-center gap-2 min-h-12 rounded-full bg-primary py-3.5 text-[16px] font-semibold text-white pressable hover:bg-[#244a0b] disabled:opacity-70 disabled:active:scale-100'

export const textLinkClass = 'font-semibold text-[#2d5a0e] hover:underline underline-offset-4'

export function Sprout({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
      <path d="M12 21v-9" />
      <path d="M12 13c0-3.5-2.2-6-6-6.5 0 3.6 2.4 6.2 6 6.5Z" />
      <path d="M12 12c0-3.6 2.2-6.1 6-6.5 0 3.6-2.4 6.1-6 6.5Z" />
    </svg>
  )
}

export function AuthLogo() {
  return (
    <Link to="/" className="relative flex w-fit items-center" aria-label="NextStepGuide home">
      {/* Light on phones, where the brand panel is just a slim top bar on the
          page's own background; the white-tile dark version only on the
          full-height dark panel from md up. */}
      <span className="md:hidden">
        <BrandLogo size="lg" />
      </span>
      <span className="glass hidden rounded-2xl px-4 py-2 md:block">
        <BrandLogo size="lg" />
      </span>
    </Link>
  )
}

export function AuthAlert({ tone, icon, children }) {
  const styles = tone === 'error' ? 'border-[#f2c9c4] bg-[#fdecea] text-[#8c1d18]' : 'border-[#cfe2bd] bg-[#e8f2de] text-[#285000]'
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${styles}`}>
      <Icon name={icon} className="mt-px text-[18px]" />
      <p>{children}</p>
    </div>
  )
}

export function PasswordInput({ id, show, onToggle, className = '', ...props }) {
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className={`${inputClass} pr-12 ${className}`} {...props} />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center justify-center text-[#5b6252] hover:text-[#1a2614]"
      >
        <Icon name={show ? 'visibility_off' : 'visibility'} className="text-[20px]" />
      </button>
    </div>
  )
}
