import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import NextStep from '../components/ui/NextStep'
import DownloadPdfButton from '../components/library/DownloadPdfButton'
import FreeBookReaderModal from '../components/library/FreeBookReaderModal'
import { fetchBooks, fetchFreeBooks } from '../services/libraryService'

// Dynamic cover colours based on title hash
const COVER_COLORS = ['#8a4a1f', '#2f4a6b', '#2d5a0e', '#5a3a68', '#6b5414', '#1f5a52', '#7a2e2e', '#3f4f2a']

function coverColor(title = '') {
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
      className="relative flex h-[116px] w-[82px] shrink-0 flex-col justify-between overflow-hidden rounded-lg py-2 pl-3.5 pr-2 text-white shadow-[2px_6px_14px_rgba(26,38,20,0.22)]"
      style={{ backgroundColor: coverColor(book.title) }}
    >
      <span className="absolute inset-y-0 left-1.5 w-px bg-white/25" />
      <p className="line-clamp-4 font-serif text-[12px] font-bold leading-[1.15]">{book.title}</p>
      <p className="truncate text-[8px] font-medium uppercase tracking-[0.08em] text-white/80">{surname(book.author)}</p>
    </div>
  )
}

function FreeBookCard({ book, onRead }) {
  return (
    <article className="flex flex-col rounded-2xl border border-[#e3e5dc] bg-white p-5 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
      <div className="flex flex-1 gap-4">
        <BookCover book={book} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {book.category_display && (
              <span className="inline-block rounded-md bg-[#eef3e8] px-2 py-0.5 text-[11px] font-semibold text-[#285000]">
                {book.category_display}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-stone-600">
              <Icon name="menu_book" className="text-[12px] text-primary" />
              Full Book
            </span>
          </div>
          <h3 className="mt-2 font-headline-sm text-[17px] font-bold leading-snug text-[#14231a]">{book.title}</h3>
          <p className="mt-0.5 text-xs font-medium text-on-surface-variant">{book.author}</p>
          {book.description && (
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#3a4232]">{book.description}</p>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-[#f0f2eb] pt-4">
        <button
          type="button"
          onClick={() => onRead(book)}
          className="flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-on-primary-fixed-variant hover:shadow-md active:scale-[0.98]"
        >
          <Icon name="auto_stories" className="text-[16px]" />
          Read Now
        </button>
        <DownloadPdfButton
          book={book}
          label="Download PDF"
          icon="download"
          className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-outline-variant bg-white py-2.5 text-xs font-semibold text-[#14231a] transition-colors hover:bg-[#f1f4ee] disabled:opacity-60"
        />
      </div>
    </article>
  )
}

function CuratedBookCard({ book }) {
  return (
    <article className="flex flex-col rounded-2xl border border-[#e3e5dc] bg-white p-5 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md">
      <div className="flex flex-1 gap-4">
        <BookCover book={book} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {book.category_display && (
              <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200/60">
                {book.category_display}
              </span>
            )}
            {book.reading_level_display && (
              <span className="inline-block rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                {book.reading_level_display}
              </span>
            )}
            {book.estimated_reading_time && (
              <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                <Icon name="schedule" className="text-[12px]" />
                {book.estimated_reading_time}
              </span>
            )}
          </div>
          <h3 className="mt-2 font-headline-sm text-[17px] font-bold leading-snug text-[#14231a]">{book.title}</h3>
          <p className="mt-0.5 text-xs font-medium text-on-surface-variant">By {book.author}</p>
        </div>
      </div>

      {book.why_recommended && (
        <div className="mt-4 rounded-xl border border-[#e8ecdf] bg-[#f9faf6] p-3 text-xs leading-relaxed text-[#2b3a2f]">
          <p className="font-bold text-primary mb-1 flex items-center gap-1">
            <Icon name="recommend" className="text-[14px]" />
            Why You Should Read It:
          </p>
          <p>{book.why_recommended}</p>
        </div>
      )}

      {Array.isArray(book.key_lessons) && book.key_lessons.length > 0 && (
        <div className="mt-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">Key Lessons:</p>
          <ul className="space-y-1 text-xs text-stone-700">
            {book.key_lessons.map((lesson, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <Icon name="check" className="text-[14px] text-primary shrink-0 mt-0.5" />
                <span>{lesson}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {book.who_should_read && (
        <p className="mt-3 text-xs text-stone-600 italic">
          <strong>Best for:</strong> {book.who_should_read}
        </p>
      )}

      <div className="mt-5 flex items-center gap-2 border-t border-[#f0f2eb] pt-4">
        <DownloadPdfButton
          book={book}
          label="Book Brief (PDF)"
          icon="description"
          className="flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-on-primary-fixed-variant hover:shadow-md disabled:opacity-60"
        />
        {book.external_link && (
          <a
            href={book.external_link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-outline-variant bg-white py-2.5 text-xs font-semibold text-[#14231a] transition-colors hover:bg-[#f1f4ee]"
          >
            <span>Read Book</span>
            <Icon name="open_in_new" className="text-[14px] text-stone-500" />
          </a>
        )}
      </div>
    </article>
  )
}

export default function BooksHub() {
  const [activeTab, setActiveTab] = useState('free') // 'free' | 'curated'
  const [freeBooks, setFreeBooks] = useState([])
  const [curatedBooks, setCuratedBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [readerTarget, setReaderTarget] = useState(null)

  useEffect(() => {
    setLoading(true)
    setLoadError('')

    Promise.all([
      fetchFreeBooks().catch(() => []),
      fetchBooks().catch(() => []),
    ])
      .then(([freeRes, curatedRes]) => {
        const freeList = (Array.isArray(freeRes) ? freeRes : (freeRes.results || [])).map((b) => ({
          ...b,
          kind: 'free_book',
        }))
        const curatedList = (Array.isArray(curatedRes) ? curatedRes : (curatedRes.results || [])).map((b) => ({
          ...b,
          kind: 'book',
        }))
        setFreeBooks(freeList)
        setCuratedBooks(curatedList)
      })
      .catch((err) => {
        console.error('Error loading library:', err)
        setLoadError('Could not load books right now. Please refresh and try again.')
      })
      .finally(() => setLoading(false))
  }, [])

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

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-10 md:px-margin-desktop md:py-14">
      {/* Header */}
      <div className="max-w-3xl">
        <p className="mb-3 font-label-sm text-label-sm uppercase tracking-[0.14em] text-primary">
          Learn <span aria-hidden="true">•</span> Reading & Development
        </p>
        <h1 className="font-display-lg text-[32px] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#14231a] md:text-[44px]">
          Books & Recommendations
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#2b3a2f] md:text-lg">
          Discover timeless books you can read in full for free right on the platform, alongside curated recommendations
          of books worth reading to build strong habits, career direction, and personal growth.
        </p>
      </div>

      {/* AI Growth Librarian Callout */}
      <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-[#cfe2bd] bg-[#eef5e7] p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
            <Icon name="auto_stories" className="text-2xl" />
          </div>
          <div>
            <h2 className="font-headline-sm text-lg font-bold text-[#14231a]">Want a personalized recommendation?</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#3a4232]">
              Chat with our AI Growth Librarian to find the right book for your exact goals, study habits, or career interests.
            </p>
          </div>
        </div>
        <Link
          to="/growth-librarian"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-on-primary-fixed-variant hover:shadow-md"
        >
          Ask the AI Librarian
          <Icon name="arrow_forward" className="text-base" />
        </Link>
      </div>

      {/* Tab Switcher */}
      <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#e3e5dc] pb-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Book collections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'free'}
            onClick={() => handleTabChange('free')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === 'free'
                ? 'bg-[#14231a] text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Icon name="menu_book" className="text-[18px]" />
            <span>Books to Read for Free</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                activeTab === 'free' ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-700'
              }`}
            >
              {freeBooks.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'curated'}
            onClick={() => handleTabChange('curated')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              activeTab === 'curated'
                ? 'bg-[#14231a] text-white shadow-sm'
                : 'bg-white text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Icon name="recommend" className="text-[18px]" />
            <span>Curated Recommendations</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                activeTab === 'curated' ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-700'
              }`}
            >
              {curatedBooks.length}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or author…"
            aria-label="Search books"
            className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-10 pr-4 text-xs font-medium text-[#14231a] placeholder:text-stone-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      {categories.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === 'all'
                ? 'bg-primary text-white'
                : 'bg-white text-stone-700 border border-stone-200 hover:border-primary/40'
            }`}
          >
            All Categories
          </button>
          {categories.map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setSelectedCategory(val)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === val
                  ? 'bg-primary text-white'
                  : 'bg-white text-stone-700 border border-stone-200 hover:border-primary/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Content Area */}
      {loading ? (
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-[#eeefe8]" />
          ))}
        </div>
      ) : loadError ? (
        <div className="mt-12 rounded-2xl border border-dashed border-red-200 bg-red-50/50 p-8 text-center text-red-700">
          <p>{loadError}</p>
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-stone-200 bg-white p-12 text-center">
          <Icon name="search_off" className="text-4xl text-stone-300 mx-auto mb-2" />
          <h3 className="text-base font-bold text-stone-800">No books found</h3>
          <p className="mt-1 text-xs text-stone-500">Try adjusting your search terms or selecting All Categories.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setSelectedCategory('all')
            }}
            className="mt-4 inline-flex items-center gap-1 rounded-xl bg-stone-100 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-200"
          >
            <Icon name="restart_alt" className="text-sm" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {activeTab === 'free'
            ? filteredBooks.map((book) => (
                <FreeBookCard key={book.id} book={book} onRead={setReaderTarget} />
              ))
            : filteredBooks.map((book) => (
                <CuratedBookCard key={book.id} book={book} />
              ))}
        </div>
      )}

      {/* In-App PDF Reader Modal */}
      {readerTarget && (
        <FreeBookReaderModal book={readerTarget} onClose={() => setReaderTarget(null)} />
      )}

      {/* What To Do Next */}
      <div className="mt-16">
        <NextStep
          title="Your Next Step"
          description="Learning is a key foundation for your future. Connect the lessons you're learning to actual career opportunities and educational pathways across Ghana."
          to="/opportunities"
          action="Explore Opportunities"
          secondaryTo="/career-quiz"
          secondaryAction="Discover Your Career"
        />
      </div>
    </div>
  )
}
