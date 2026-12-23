import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import EmptyState from '../components/ui/EmptyState'
import PhotoHero from '../components/ui/PhotoHero'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'
import NextStep from '../components/ui/NextStep'
import DownloadPdfButton from '../components/library/DownloadPdfButton'
import FreeBookReaderModal from '../components/library/FreeBookReaderModal'
import { useApiResource } from '../hooks/useApiResource'
import { CardGridSkeleton } from '../components/ui/Skeleton'

// Dynamic cover colours based on title hash
const COVER_COLORS = ['#8a4a1f', '#2f4a6b', '#2d5a0e', '#5a3a68', '#6b5414', '#1f5a52', '#7a2e2e', '#3f4f2a']

function coverColor(title = '') {
  let hash = 0
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return COVER_COLORS[hash % COVER_COLORS.length]
}

function BookCover({ book }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-[116px] w-[82px] shrink-0 flex-col justify-between overflow-hidden rounded-lg py-2 pl-3.5 pr-2 text-white shadow-[2px_6px_14px_rgba(26,38,20,0.22)]"
      style={{ backgroundColor: coverColor(book.title) }}
    >
      <span className="absolute inset-y-0 left-1.5 w-px bg-white/25" />
      <p className="line-clamp-4 font-serif text-[13px] font-bold leading-[1.15]">{book.title}</p>
    </div>
  )
}

function FreeBookCard({ book, onRead }) {
  return (
    <article className="flex flex-col rounded-3xl border border-outline-variant/50 bg-white p-4 shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:p-5">
      <div className="flex flex-1 gap-4">
        <BookCover book={book} />
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-[18px] font-bold leading-snug text-[#14231a]">{book.title}</h3>
          <p className="mt-1 text-[15px] text-on-surface-variant">{book.author}</p>
          {book.category_display && <p className="mt-2 w-fit rounded-full bg-[#eef3e8] px-3 py-1 text-caption font-semibold text-[#285000]">{book.category_display}</p>}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2.5">
        <button type="button" onClick={() => onRead(book)} aria-label={`Read ${book.title}`} className={`${primaryButton} flex-1`}>
          <Icon name="auto_stories" className="text-[22px]" /> Read
        </button>
        <DownloadPdfButton book={book} label="Save" icon="download" className={`${secondaryButton} flex-1`} />
      </div>
    </article>
  )
}

function CuratedBookCard({ book }) {
  const lessons = Array.isArray(book.key_lessons) ? book.key_lessons : []
  return (
    <article className="flex flex-col rounded-3xl border border-outline-variant/50 bg-white p-4 shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:p-5">
      <div className="flex gap-4">
        <BookCover book={book} />
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-[18px] font-bold leading-snug text-[#14231a]">{book.title}</h3>
          <p className="mt-1 text-[15px] text-on-surface-variant">{book.author}</p>
          {book.category_display && <p className="mt-2 w-fit rounded-full bg-[#eef3e8] px-3 py-1 text-caption font-semibold text-[#285000]">{book.category_display}</p>}
        </div>
      </div>
      {(book.why_recommended || lessons.length > 0) && (
        <details className="mt-2">
          <summary className="inline-flex items-center text-[16px] font-semibold text-primary">Why read it?</summary>
          <div className="space-y-2 pb-2 text-[16px] leading-relaxed text-on-surface-variant">
            {book.why_recommended && <p>{book.why_recommended}</p>}
            {lessons.length > 0 && (
              <ul className="space-y-1.5">
                {lessons.map((lesson) => <li key={lesson} className="flex gap-2"><Icon name="check" className="mt-0.5 text-[20px] text-primary" />{lesson}</li>)}
              </ul>
            )}
            {book.who_should_read && <p>Best for: {book.who_should_read}</p>}
          </div>
        </details>
      )}
      <div className="mt-auto flex items-center gap-2.5 pt-3">
        {book.external_link && (
          <a href={book.external_link} target="_blank" rel="noopener noreferrer" aria-label={`Find ${book.title}`} className={`${primaryButton} flex-1`}>
            Open <Icon name="open_in_new" className="text-[20px]" />
          </a>
        )}
        <DownloadPdfButton book={book} label="Summary" icon="download" className={`${secondaryButton} flex-1`} />
      </div>
    </article>
  )
}

const FIRST_SHOWN = 9

export default function BooksHub() {
  const [activeTab, setActiveTab] = useState('free') // 'free' | 'curated'
  const free = useApiResource('/free-books/')
  const curated = useApiResource('/books/')
  const freeBooks = useMemo(() => (free.data?.results ?? free.data ?? []).map(b => ({ ...b, kind: 'free_book' })), [free.data])
  const curatedBooks = useMemo(() => (curated.data?.results ?? curated.data ?? []).map(b => ({ ...b, kind: 'book' })), [curated.data])
  const active = activeTab === 'free' ? free : curated
  const loading = active.loading
  const loadError = active.error
  const [shown, setShown] = useState(FIRST_SHOWN)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [readerTarget, setReaderTarget] = useState(null)

  const currentList = activeTab === 'free' ? freeBooks : curatedBooks

  // Extract available categories
  const categories = useMemo(() => {
    const map = new Map()
    currentList.forEach((b) => {
      if (b.category && b.category_display) {
        map.set(b.category, b.category_display)
      }
    })
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [currentList])

  // Reset category filter when switching tabs
  const handleTabChange = (tab) => {
    setActiveTab(tab)
    setSelectedCategory('all')
    setShown(FIRST_SHOWN)
  }

  // Filter books by query and category
  const q = search.trim().toLowerCase()
  const filteredBooks = useMemo(() => {
    return currentList.filter((b) => {
      const matchesCategory = selectedCategory === 'all' || b.category === selectedCategory
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.author && b.author.toLowerCase().includes(q)) ||
        (b.description && b.description.toLowerCase().includes(q)) ||
        (b.why_recommended && b.why_recommended.toLowerCase().includes(q))

      return matchesCategory && matchesSearch
    })
  }, [currentList, selectedCategory, q])

  const shownBooks = filteredBooks.slice(0, shown)

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="bookshop" focus="60% 15%" title="Read good books" text="Read here for free, or save to your phone.">
        <Link to="/growth-librarian" className={secondaryButton}><Icon name="auto_stories" className="text-[22px] text-primary" />Help me pick a book</Link>
      </PhotoHero>

      {/* Tab Switcher */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full gap-1 rounded-full bg-[#e6ebe0] p-1 sm:w-auto" role="tablist" aria-label="Book lists">
          {[['free', 'Free to read', freeBooks.length], ['curated', 'We suggest', curatedBooks.length]].map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => handleTabChange(key)}
              className={`pressable min-h-11 min-w-0 flex-1 rounded-full max-sm:text-[14px] px-4 text-[16px] font-semibold sm:px-6 ${activeTab === key ? 'bg-white text-[#14231a] shadow-sm' : 'text-on-surface-variant hover:text-[#14231a]'}`}
            >
              {label}{count ? ` (${count})` : ''}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search books"
            aria-label="Search books"
            className="w-full rounded-xl border border-outline-variant/60 bg-white py-3 pl-10 pr-4 text-[16px] text-[#14231a] placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      {categories.length > 0 && (
        <div className="chip-row mt-5" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            aria-pressed={selectedCategory === 'all'}
            className={`rounded-full px-4 py-2 text-[15px] font-semibold transition-colors ${
              selectedCategory === 'all'
                ? 'bg-primary text-white'
                : 'bg-white text-on-surface-variant border border-outline-variant/60 hover:border-primary/40'
            }`}
          >
            All
          </button>
          {categories.map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setSelectedCategory(val)}
              aria-pressed={selectedCategory === val}
              className={`rounded-full px-4 py-2 text-[15px] font-semibold transition-colors ${
                selectedCategory === val
                  ? 'bg-primary text-white'
                  : 'bg-white text-on-surface-variant border border-outline-variant/60 hover:border-primary/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Content Area */}
      {loading && currentList.length > 0 && <p role="status" className="mt-4 text-sm text-on-surface-variant">Updating books...</p>}
      {loadError && currentList.length > 0 && <ErrorNotice className="mt-4" message={loadError} onRetry={active.reload} />}
      {loading && currentList.length === 0 ? (
        <CardGridSkeleton count={6} variant="book" className="mt-12 gap-6" />
      ) : loadError && currentList.length === 0 ? (
        <ErrorState className="mt-12" title="We couldn't load the books" message={loadError} onRetry={active.reload} />
      ) : filteredBooks.length === 0 ? (
        <EmptyState className="mt-8" photo="step-discover" title="No book found" text="Try another word, or see all books.">
          <button type="button" onClick={() => { setSearch(''); setSelectedCategory('all') }} className={secondaryButton}>See all books</button>
        </EmptyState>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {activeTab === 'free'
            ? shownBooks.map((book) => (
                <FreeBookCard key={book.id} book={book} onRead={setReaderTarget} />
              ))
            : shownBooks.map((book) => (
                <CuratedBookCard key={book.id} book={book} />
              ))}
        </div>
      )}

      {!loading && filteredBooks.length > shownBooks.length && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setShown((n) => n + FIRST_SHOWN)} className={secondaryButton}>Show more books</button>
        </div>
      )}

      {/* In-App PDF Reader Modal */}
      {readerTarget && (
        <FreeBookReaderModal book={readerTarget} onClose={() => setReaderTarget(null)} />
      )}

      {/* What To Do Next */}
      <div className="mt-16">
        <NextStep photo="students-robotics" description="Put what you learn to work." to="/opportunities" action="Internships and more" secondaryTo="/career-quiz" secondaryAction="Find my career" />
      </div>
    </div>
  )
}
