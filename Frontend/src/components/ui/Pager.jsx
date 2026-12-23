import Icon from './Icon'
import { primaryButton, secondaryButton } from './buttonStyles'

/** Previous / Next for long lists. Hidden when there is only one page. */
export default function Pager({ page, pages, hasNext, loading = false, onPage, label = 'Pages' }) {
  if (page <= 1 && !hasNext) return null
  return (
    <nav aria-label={label} className="mt-8 flex items-center justify-center gap-4">
      <button type="button" disabled={loading || page <= 1} onClick={() => onPage(page - 1)} className={`${secondaryButton} !px-4`}>
        <Icon name="arrow_back" className="text-[20px]" /> Back
      </button>
      <span className="text-[15px] text-on-surface-variant">{pages ? `${page} of ${pages}` : `Page ${page}`}</span>
      <button type="button" disabled={loading || !hasNext} onClick={() => onPage(page + 1)} className={`${primaryButton} !px-5`}>
        Next <Icon name="arrow_forward" className="text-[20px]" />
      </button>
    </nav>
  )
}
