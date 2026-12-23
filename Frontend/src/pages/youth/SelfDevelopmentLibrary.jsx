import { secondaryButton } from '../../components/ui/buttonStyles'
import { useEffect, useMemo, useState } from 'react'
import Icon from '../../components/ui/Icon'
import DownloadPdfButton from '../../components/library/DownloadPdfButton'
import FreeBookReaderModal from '../../components/library/FreeBookReaderModal'
import useMyBooks from '../../hooks/useMyBooks'
import { fetchFreeBooks } from '../../services/libraryService'
import { CardGridSkeleton } from '../../components/ui/Skeleton'

// Cover colours for the generated book covers; each title always gets the
// same one so a book is recognisable between visits.
const COVER_COLORS = ['#8a4a1f', '#2f4a6b', '#2d5a0e', '#5a3a68', '#6b5414', '#1f5a52', '#7a2e2e', '#3f4f2a']

function coverColor(title) {
  let hash = 0
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return COVER_COLORS[hash % COVER_COLORS.length]
}

function surname(author) {
  return (author ?? '').trim().split(/\s+/).pop() || ''
}

function BookCover({ book }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-[108px] w-[76px] shrink-0 flex-col justify-between overflow-hidden rounded-md py-2 pl-3.5 pr-2 text-white shadow-[2px_4px_10px_rgba(26,38,20,0.25)]"
      style={{ backgroundColor: coverColor(book.title) }}
    >
      <span className="absolute inset-y-0 left-1.5 w-px bg-white/25" />
      <p className="line-clamp-4 font-serif text-[13px] font-bold leading-[1.15]">{book.title}</p>
      <p className="truncate text-[13px] font-medium uppercase tracking-[0.08em] text-white/80">{surname(book.author)}</p>
    </div>
  )
}

function FreeBookCard({ book, userBook, onRead }) {
  const progress = userBook?.total_pages > 0 ? userBook : null
  return (
    <article className="flex flex-col rounded-2xl border border-[#e3e5dc] bg-white p-4 transition-shadow duration-300 hover:shadow-[0_12px_32px_rgba(26,38,20,0.08)]">
      <div className="flex flex-1 gap-4">
        <BookCover book={book} />
        <div className="min-w-0 flex-1">
          {book.category_display && (
            <span className="inline-block rounded-md bg-[#efefea] px-2 py-0.5 text-[13px] font-medium text-[#3a4232]">
              {book.category_display}
            </span>
          )}
          <h3 className="mt-1.5 font-headline-md text-[18px] font-semibold leading-snug text-[#1a2614]">{book.title}</h3>
          <p className="mt-0.5 text-sm text-on-surface-variant">{book.author}</p>
          {book.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#3a4232]">{book.description}</p>}
        </div>
      </div>

      {progress && (
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs text-on-surface-variant">
            <span>
              Page {progress.current_page} of {progress.total_pages}
            </span>
            <span>{progress.progress_percent}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-[#eeefe8]">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress.progress_percent}%` }} />
          </div>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => onRead(book)}
          className="flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2d5700] active:scale-[0.98]"
        >
          <Icon name="menu_book" className="text-[17px]" />
          {progress && progress.current_page > 1 ? 'Continue' : 'Read now'}
        </button>
        <DownloadPdfButton
          book={book}
          label="PDF"
          icon="download"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#d5d9cc] py-2.5 text-sm font-medium text-primary transition-colors hover:bg-[#f4f5f0] disabled:opacity-60"
        />
      </div>
    </article>
  )
}

/**
 * Real, public-domain classics from Project Gutenberg - every book here can
 * be read in full or downloaded right on the platform, no external links.
 * The Reading Tracker is where curated, externally-linked recommendations
 * live (trackable via UnifiedBookCard - a different job from this page).
 */
export default function SelfDevelopmentLibrary() {
  const { myBooks } = useMyBooks()

  const [freeBooks, setFreeBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [shown, setShown] = useState(9)
  const [search, setSearch] = useState('')
  const [readerTarget, setReaderTarget] = useState(null)

  useEffect(() => {
    fetchFreeBooks()
      .then((res) => setFreeBooks((res.results ?? res).map((b) => ({ ...b, kind: 'free_book' }))))
      .catch(() => setLoadError('Could not load the library right now.'))
      .finally(() => setLoading(false))
  }, [])

  // Automatic reading progress lives on the youth's UserBook for this free
  // book (see FreeBookViewSet.progress) - keyed here so each card can show
  // its own "page X of Y" bar without every card fetching separately.
  const myBooksByFreeBookId = useMemo(() => {
    const map = new Map()
    myBooks.forEach((ub) => ub.free_book && map.set(ub.free_book.id, ub))
    return map
  }, [myBooks])

  const categories = useMemo(() => {
    const seen = new Map()
    freeBooks.forEach((b) => b.category && seen.set(b.category, b.category_display))
    return [...seen.entries()]
  }, [freeBooks])

  const q = search.trim().toLowerCase()
  const filteredBooks = useMemo(
    () =>
      freeBooks.filter(
        (b) =>
          (categoryFilter === 'all' || b.category === categoryFilter) &&
          (!q || b.title.toLowerCase().includes(q) || (b.author ?? '').toLowerCase().includes(q)),
      ),
    [freeBooks, categoryFilter, q],
  )

  const pillClass = (active) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
      active ? 'border-[#1a2614] bg-[#1a2614] text-white' : 'border-[#dfe2d8] bg-white text-[#1a2614] hover:border-[#1a2614]/40'
    }`

  return (
    <>
      <header className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">Self development library</p>
          <h1 className="font-headline-lg text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-[#1a2614] md:text-[40px]">
            Timeless books, free to read
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant">
            Public-domain classics you can read in full or download for free, right here on the platform.
          </p>
        </div>
        <div className="relative w-full lg:w-[260px] lg:shrink-0">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or author"
            aria-label="Search the library"
            className="w-full rounded-xl border border-[#dfe2d8] bg-white py-3 pl-11 pr-4 text-sm text-[#1a2614] placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </header>

      {loading ? (
        <CardGridSkeleton count={6} className="py-2" />
      ) : loadError ? (
        <p className="text-error">{loadError}</p>
      ) : (
        <>
          <div className="chip-row mb-7" role="group" aria-label="Filter by category">
            <button type="button" onClick={() => {
                setCategoryFilter('all')
                setShown(9)
              }} aria-pressed={categoryFilter === 'all'} className={pillClass(categoryFilter === 'all')}>
              All categories
            </button>
            {categories.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setCategoryFilter(value)
                  setShown(9)
                }}
                aria-pressed={categoryFilter === value}
                className={pillClass(categoryFilter === value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e3e5dc] pb-4 text-sm">
            <span className="text-on-surface-variant">
              {filteredBooks.length} {filteredBooks.length === 1 ? 'book' : 'books'}
            </span>
            <span className="flex items-center gap-1.5 font-medium text-primary">
              <Icon name="verified_user" className="text-[16px]" />
              Every title is free and in the public domain
            </span>
          </div>

          {filteredBooks.length === 0 ? (
            <p className="py-xl text-center text-on-surface-variant">
              {q ? 'No books match your search.' : 'No books in this category yet.'}
            </p>
          ) : (
            <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredBooks.slice(0, shown).map((book) => (
                <FreeBookCard key={book.id} book={book} userBook={myBooksByFreeBookId.get(book.id)} onRead={setReaderTarget} />
              ))}
            </div>
          )}
          {filteredBooks.length > shown && (
            <div className="mt-6 text-center">
              <button type="button" onClick={() => setShown((n) => n + 9)} className={secondaryButton}>Show more books</button>
            </div>
          )}
        </>
      )}

      {readerTarget && <FreeBookReaderModal book={readerTarget} onClose={() => setReaderTarget(null)} />}
    </>
  )
}
