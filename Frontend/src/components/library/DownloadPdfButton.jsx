import { useState } from 'react'
import Icon from '../ui/Icon'
import { downloadBookBriefPdf, downloadFreeBookPdf } from '../../services/libraryService'

// A plain <a href={epub_url}> would save under Gutenberg's own filename
// (e.g. "pg2944-images-3.epub") since browsers ignore the `download`
// attribute's suggested filename for cross-origin links. Fetching the file
// ourselves and saving it via a blob: object URL (same-origin) lets us
// give it the book's real title instead.
async function triggerPdfDownload(book) {
  // Free (public-domain) books download the real full text; curated,
  // copyrighted books download NextStepGuide's own "Book Brief" summary instead -
  // see Backend/library/pdf_export.py for why the two can't be the same.
  const isFree = book.kind === 'free_book'
  const blob = isFree ? await downloadFreeBookPdf(book.id) : await downloadBookBriefPdf(book.id)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download =
    `${book.title} - ${book.author}${isFree ? '' : ' (NextStepGuide Book Brief)'}`
      .replace(/[^\w\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() + '.pdf'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export default function DownloadPdfButton({ book, className, label = 'Download PDF', icon = 'picture_as_pdf' }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const handleClick = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await triggerPdfDownload(book)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-label={failed ? `Try again: ${book.title} PDF` : `${label}: ${book.title} (PDF)`}
      title={failed ? 'PDF download failed. Try again' : 'Download PDF'}
      className={className}
    >
      <Icon
        name={busy ? 'progress_activity' : failed ? 'error' : icon}
        className={`text-[16px] ${busy ? 'animate-spin' : ''} ${failed ? 'text-error' : ''}`}
      />
      {failed ? 'Try again' : label}
    </button>
  )
}
