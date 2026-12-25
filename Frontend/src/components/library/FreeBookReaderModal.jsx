import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import Icon from '../ui/Icon'
import { useAuth } from '../../context/AuthContext'
import DownloadPdfButton from './DownloadPdfButton'
import { downloadFreeBookPdf, fetchMyFreeBookProgress, trackFreeBookProgress } from '../../services/libraryService'

// pdf.js is ~400 KB; load it only when a book is actually opened, not
// whenever the library or reading tracker page that hosts this modal loads.
const loadPdfReader = () => import('./PdfReader')
const PdfReader = lazy(loadPdfReader)

const PROGRESS_SAVE_DEBOUNCE_MS = 1000

function LoadingBook() {
  return (
    <div className="flex items-center justify-center gap-2 text-on-surface-variant py-xl h-full">
      <Icon name="progress_activity" className="animate-spin" />
      Loading book…
    </div>
  )
}

export default function FreeBookReaderModal({ book, onClose }) {
  // Only students have a saved place in a book; everyone else can still read.
  const { user } = useAuth()
  const savesProgress = user?.role === 'youth'
  const closeRef = useRef(null)
  const [pdfData, setPdfData] = useState(null)
  const [initialPage, setInitialPage] = useState(1)
  const [error, setError] = useState('')
  const [progressPercent, setProgressPercent] = useState(null)

  const saveTimerRef = useRef(null)
  const latestProgressRef = useRef(null)

  // Fetch the reader code alongside the book itself rather than after it.
  useEffect(() => {
    loadPdfReader()
  }, [])

  useEffect(() => {
    let cancelled = false
    setPdfData(null)
    setError('')

    Promise.all([downloadFreeBookPdf(book.id), savesProgress ? fetchMyFreeBookProgress(book.id).catch(() => null) : null])
      .then(async ([blob, existing]) => {
        if (cancelled) return
        setInitialPage(existing?.current_page || 1)
        setProgressPercent(existing?.progress_percent ?? null)
        setPdfData(new Uint8Array(await blob.arrayBuffer()))
      })
      .catch(() => {
        if (!cancelled) setError('We could not open this book. Check your internet and try again.')
      })

    return () => {
      cancelled = true
    }
  }, [book.id, savesProgress])

  const flushProgress = () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    if (savesProgress && latestProgressRef.current) {
      const { currentPage, totalPages } = latestProgressRef.current
      trackFreeBookProgress(book.id, currentPage, totalPages).catch(() => {})
    }
  }

  // Save on every page turn (debounced against rapid clicking), and flush
  // immediately when the reader closes so the last page isn't lost.
  useEffect(() => () => flushProgress(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const handlePageChange = (currentPage, totalPages) => {
    setProgressPercent(Math.round((100 * currentPage) / totalPages))
    if (!savesProgress) return
    latestProgressRef.current = { currentPage, totalPages }
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      trackFreeBookProgress(book.id, currentPage, totalPages).catch(() => {})
    }, PROGRESS_SAVE_DEBOUNCE_MS)
  }

  const handleClose = () => {
    flushProgress()
    onClose()
  }

  // Escape closes the book, and the page behind it stays still.
  const closeHandler = useRef(handleClose)
  closeHandler.current = handleClose
  useEffect(() => {
    const opener = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (event) => event.key === 'Escape' && closeHandler.current()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  return (
    <div role="dialog" aria-modal="true" aria-label={`Reading ${book.title}`} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-sm sm:p-6">
      <div className="flex h-[100dvh] w-full max-w-4xl flex-col overflow-hidden bg-white shadow-2xl sm:h-full sm:rounded-3xl">
        <div className="flex shrink-0 items-center gap-3 border-b border-outline-variant/40 px-3 py-2.5 sm:px-6 sm:py-4">
          <button ref={closeRef} type="button" onClick={handleClose} aria-label="Close book" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-white text-[#14231a]">
            <Icon name="close" className="text-[24px]" />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-bold text-[#14231a] sm:text-[20px]">{book.title}</h2>
            <p className="truncate text-[14px] text-on-surface-variant">
              {book.author}{progressPercent !== null && ` · ${progressPercent}% read`}
            </p>
          </div>
          <DownloadPdfButton
            book={{ ...book, kind: 'free_book' }}
            label="Save"
            icon="download"
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-outline-variant px-4 text-[15px] font-semibold text-[#14231a] disabled:opacity-60"
          />
        </div>

        <div className="flex-1 min-h-0 bg-surface-container">
          {error ? (
            <p className="text-error text-center py-xl">{error}</p>
          ) : pdfData === null ? (
            <LoadingBook />
          ) : (
            <Suspense fallback={<LoadingBook />}>
              <PdfReader data={pdfData} initialPage={initialPage} onPageChange={handlePageChange} />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  )
}
