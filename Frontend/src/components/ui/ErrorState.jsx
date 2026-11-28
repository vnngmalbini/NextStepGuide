import Icon from './Icon'

/**
 * The slim version, for when older content is still on screen and only a
 * refresh failed: same icon, wording and "Try again", but as a banner so it
 * doesn't push the useful content out of view.
 */
export function ErrorNotice({ message, onRetry, className = '' }) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-2xl border border-[#ecd9ad] bg-[#fbf1dc] px-4 py-3 text-sm text-[#5c3c00] ${className}`}
    >
      <Icon name="cloud_off" className="mt-0.5 shrink-0 text-[20px] text-[#7a4f00]" aria-hidden="true" />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={() => onRetry()}
          className="pressable shrink-0 rounded-lg px-2 py-0.5 font-semibold text-[#5c3c00] underline underline-offset-2 hover:bg-white/60"
        >
          Try again
        </button>
      )}
    </div>
  )
}

/**
 * The one way a list or page says "this didn't load". Used everywhere data
 * can fail, so a student sees the same calm, recognisable message and the
 * same green "Try again" button whichever page they're on.
 *
 * `message` is the specific reason (apiClient already turns network
 * failures into plain language); `title` names what didn't load.
 */
export default function ErrorState({ title = "We couldn't load this", message, onRetry, className = '' }) {
  return (
    <div
      role="alert"
      className={`rounded-3xl border border-outline-variant/50 bg-white px-6 py-12 text-center ${className}`}
    >
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#fbf1dc] text-[#7a4f00]">
        <Icon name="cloud_off" className="text-[28px]" aria-hidden="true" />
      </span>
      <h3 className="text-lg font-bold text-[#14231a]">{title}</h3>
      {message && <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-on-surface-variant">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={() => onRetry()}
          className="pressable mt-5 inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-sm hover:bg-[#2f5c00]"
        >
          <Icon name="refresh" className="text-[18px]" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  )
}
