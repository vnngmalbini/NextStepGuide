import { useEffect, useRef, useState } from 'react'
// The "legacy" build also runs on older Android phones and iPhones, where the
// default build fails to open any book.
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker&url'
import Icon from '../ui/Icon'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const TEXT_SIZES = [16, 18, 20, 23, 26]
const SIZE_KEY = 'nextstepguide_reader_size'

function savedSize() {
  try {
    const index = Number(localStorage.getItem(SIZE_KEY) ?? 1)
    return TEXT_SIZES[index] ? index : 1
  } catch {
    return 1
  }
}

// Our PDFs (Backend/library/pdf_export.py) indent the first line of each
// paragraph and put the page number at the foot, so lines can be joined back
// into paragraphs that wrap to fit any screen.
async function readPage(pdf, number) {
  const page = await pdf.getPage(number)
  const { items } = await page.getTextContent()
  const lines = []
  for (const item of items) {
    if (!item.str) continue
    const [, , , , x, y] = item.transform
    const last = lines.at(-1)
    if (last && Math.abs(last.y - y) < 2) last.text += item.str
    else lines.push({ x, y, text: item.str })
  }
  const body = lines.filter((line) => line.text.trim() && !(line.y < 60 && /^\D{0,8}\d+$/.test(line.text.trim())))
  const left = Math.min(...body.map((line) => line.x))
  const paragraphs = []
  body.forEach((line, index) => {
    const gap = index ? body[index - 1].y - line.y : 0
    if (!index || line.x > left + 10 || gap > 20) paragraphs.push(line.text.trim())
    else paragraphs[paragraphs.length - 1] += ` ${line.text.trim()}`
  })
  return paragraphs
}

/**
 * Shows a book one page at a time as real text, so it fits a small phone, can
 * be made bigger, and works with a screen reader. Turning pages here is what
 * lets FreeBookReaderModal save reading progress.
 */
export default function PdfReader({ data, initialPage = 1, onPageChange }) {
  const scrollRef = useRef(null)
  const [pdf, setPdf] = useState(null)
  const [pageNum, setPageNum] = useState(initialPage)
  const [page, setPage] = useState({ number: 0, paragraphs: [] })
  const [size, setSize] = useState(savedSize)
  const [error, setError] = useState('')
  const numPages = pdf?.numPages ?? 0

  useEffect(() => {
    let cancelled = false
    // pdf.js takes over the buffer it is given, so hand it a copy.
    const task = pdfjsLib.getDocument({ data: data.slice() })
    task.promise
      .then((doc) => {
        if (cancelled) return
        setPageNum(Math.min(Math.max(initialPage, 1), doc.numPages))
        setPdf(doc)
      })
      .catch(() => {
        if (!cancelled) setError('We could not open this book. You can still save it to your phone.')
      })
    return () => {
      cancelled = true
      task.destroy()
    }
    // initialPage is only the starting point; it must not reload the book.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  useEffect(() => {
    if (!pdf) return
    let cancelled = false
    readPage(pdf, pageNum)
      .then((paragraphs) => {
        if (cancelled) return
        setPage({ number: pageNum, paragraphs })
        scrollRef.current?.scrollTo(0, 0)
      })
      .catch(() => {
        if (!cancelled) setError('We could not open this page. Please close the book and try again.')
      })
    return () => {
      cancelled = true
    }
  }, [pdf, pageNum])

  useEffect(() => {
    if (numPages > 0) onPageChange?.(pageNum, numPages)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNum, numPages])

  useEffect(() => {
    if (!numPages) return
    const onKey = (event) => {
      if (event.key === 'ArrowLeft') setPageNum((p) => Math.max(1, p - 1))
      if (event.key === 'ArrowRight') setPageNum((p) => Math.min(numPages, p + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [numPages])

  function changeSize(step) {
    const next = Math.min(TEXT_SIZES.length - 1, Math.max(0, size + step))
    setSize(next)
    try {
      localStorage.setItem(SIZE_KEY, String(next))
    } catch {
      // Private browsing: the size just isn't remembered.
    }
  }

  if (error) return <p role="alert" className="px-6 py-16 text-center text-[17px] text-error">{error}</p>

  const sizeButton = 'flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-white font-semibold text-[#14231a] disabled:opacity-35'

  return (
    <div className="flex h-full flex-col">
      <div ref={scrollRef} tabIndex={0} aria-label="Book page" className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#fdfcf7] !outline-none">
        <div
          data-book-page={page.number}
          className={`mx-auto max-w-[680px] px-6 py-8 font-serif leading-[1.7] text-[#22291f] sm:px-10 sm:py-12 ${page.number === 1 ? 'pt-[18vh] text-center' : ''}`}
          style={{ fontSize: TEXT_SIZES[size] }}
        >
          {page.number === 0 && <p className="text-center text-on-surface-variant">Opening…</p>}
          {page.paragraphs.map((text, index) => (
            <p key={index} className={page.number === 1 && index === 0 ? 'mb-3 text-[1.7em] font-bold leading-tight' : 'mb-[1em]'}>{text}</p>
          ))}
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-outline-variant/40 bg-white px-3 py-2.5 sm:px-6">
        <div className="flex gap-1.5" role="group" aria-label="Text size">
          <button type="button" onClick={() => changeSize(-1)} disabled={size === 0} aria-label="Smaller text" className={`${sizeButton} text-[15px]`}>A−</button>
          <button type="button" onClick={() => changeSize(1)} disabled={size === TEXT_SIZES.length - 1} aria-label="Bigger text" className={`${sizeButton} text-[19px]`}>A+</button>
        </div>
        <span aria-live="polite" className="text-[14px] tabular-nums text-on-surface-variant">
          <span className="max-sm:sr-only">Page </span>{pageNum} of {numPages || '…'}
        </span>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setPageNum((p) => Math.max(1, p - 1))} disabled={pageNum <= 1} aria-label="Previous page" className={sizeButton}>
            <Icon name="arrow_back" className="text-[22px]" />
          </button>
          <button type="button" onClick={() => setPageNum((p) => Math.min(numPages, p + 1))} disabled={pageNum >= numPages} className="flex h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-[16px] font-semibold text-white disabled:opacity-35">
            Next <Icon name="arrow_forward" className="text-[20px]" />
          </button>
        </div>
      </div>
    </div>
  )
}
