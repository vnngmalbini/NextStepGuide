import Icon from './Icon'

export default function SubmitButton({ submitting, children = 'Save and continue', busyLabel = 'Saving…' }) {
  return (
    <div className="pt-2">
      <button
        type="submit"
        disabled={submitting}
        className="pressable flex !min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-[17px] font-semibold text-white hover:bg-[#244a0b] disabled:opacity-70 disabled:active:scale-100"
      >
        {submitting ? (
          <>
            <Icon name="progress_activity" className="animate-spin text-[20px]" />
            {busyLabel}
          </>
        ) : (
          children
        )}
      </button>
    </div>
  )
}
