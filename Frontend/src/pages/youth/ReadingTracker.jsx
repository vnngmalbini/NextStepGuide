import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/ui/Icon'
import FreeBookReaderModal from '../../components/library/FreeBookReaderModal'
import ReflectionModal from '../../components/library/ReflectionModal'
import UnifiedBookCard from '../../components/library/UnifiedBookCard'
import useMyBooks from '../../hooks/useMyBooks'
import { fetchReadingChallenges, fetchReadingStats } from '../../services/libraryService'
import { DetailSkeleton } from '../../components/ui/Skeleton'

const STATUS_FILTERS = [
  ['all', 'All'],
  ['currently_reading', 'Currently reading'],
  ['want_to_read', 'Want to read'],
  ['completed', 'Completed'],
  ['favorites', 'Favorites'],
]

const PERIOD_LABELS = { month: 'This month', quarter: 'This quarter', year: 'This year' }

function Panel({ title, meta, action, children }) {
  return (
    <section className="rounded-2xl border border-[#e3e5dc] bg-white p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-headline-md text-[20px] font-semibold text-[#1a2614]">{title}</h2>
        {meta && <span className="text-sm text-on-surface-variant">{meta}</span>}
        {action}
      </div>
      {children}
    </section>
  )
}

function StatTile({ label, value, unit, icon, iconClass = 'text-primary', dark = false }) {
  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border p-5 min-h-[108px] ${
        dark ? 'border-[#1a2614] bg-[#1a2614] text-white' : 'border-[#e3e5dc] bg-white text-[#1a2614]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={`text-sm ${dark ? 'text-white/80' : 'text-on-surface-variant'}`}>{label}</p>
        <Icon name={icon} className={`text-[20px] ${dark ? 'text-white/80' : iconClass}`} />
      </div>
      <p className="mt-3 font-headline-lg text-[34px] font-bold leading-none">
        {value}
        {unit && <span className={`ml-1.5 text-sm font-normal ${dark ? 'text-white/70' : 'text-on-surface-variant'}`}>{unit}</span>}
      </p>
    </div>
  )
}

function BadgeRow({ badge }) {
  return (
    <div
      className={`flex items-center gap-3.5 rounded-xl border px-3.5 py-3 ${
        badge.earned ? 'border-[#cfe2bd] bg-[#e8f2de]' : 'border-[#e8e9e3] bg-[#fafaf8]'
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          badge.earned ? 'bg-primary text-white' : 'border border-dashed border-[#c9cdbf] bg-[#f1f2ec] text-on-surface-variant/70'
        }`}
      >
        <Icon name={badge.earned ? badge.icon : 'lock'} className="text-[18px]" filled={badge.earned} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold leading-tight text-[#1a2614]">{badge.label}</p>
        <p className="mt-0.5 text-sm leading-tight text-on-surface-variant">{badge.earned ? 'Earned' : badge.description}</p>
      </div>
      {badge.earned && <Icon name="check_circle" className="shrink-0 text-[22px] text-primary" />}
    </div>
  )
}

function ChallengeRow({ challenge }) {
  const { completed, target, is_met: isMet } = challenge.progress
  const pct = Math.min(100, Math.round((completed / target) * 100))
  return (
    <div className="border-t border-[#ecede7] py-4 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-[#1a2614]">{challenge.title}</p>
          {PERIOD_LABELS[challenge.period] && (
            <span className="mt-1.5 inline-block rounded-md bg-[#e8f2de] px-2 py-0.5 text-xs font-medium text-[#285000]">
              {PERIOD_LABELS[challenge.period]}
            </span>
          )}
        </div>
        <span className={`shrink-0 text-sm font-semibold ${isMet ? 'text-primary' : 'text-[#1a2614]'}`}>
          {completed} / {target}
          {isMet && ' ✓'}
        </span>
      </div>
      <div className="mt-3 h-1.5 w-full rounded-full bg-[#eeefe8]">
        {/* min-width keeps a visible dot at 0% so the bar reads as a track */}
        <div className="h-full min-w-[6px] rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function ReadingTracker() {
  const { myBooks, loading, loadError, reload, handleUpdate, handleRemove } = useMyBooks()

  const [stats, setStats] = useState(null)
  const [challenges, setChallenges] = useState([])
  const [statsError, setStatsError] = useState('')
  const [challengesError, setChallengesError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [reflectionTarget, setReflectionTarget] = useState(null)
  const [readerTarget, setReaderTarget] = useState(null)

  const refreshStats = useCallback(async () => {
    const [statsResult, challengesResult] = await Promise.allSettled([
      fetchReadingStats(),
      fetchReadingChallenges(),
    ])
    if (statsResult.status === 'fulfilled') {
      setStats(statsResult.value)
      setStatsError('')
    } else {
      setStatsError(statsResult.reason?.message || 'Could not load your reading stats. Please try again.')
    }
    if (challengesResult.status === 'fulfilled') {
      const result = challengesResult.value
      setChallenges(result.results ?? result)
      setChallengesError('')
    } else {
      setChallengesError(challengesResult.reason?.message || 'Could not load reading challenges. Please try again.')
    }
  }, [])

  useEffect(() => {
    refreshStats()
  }, [refreshStats])

  const libraryBooks = useMemo(() => {
    if (statusFilter === 'all') return myBooks
    if (statusFilter === 'favorites') return myBooks.filter((ub) => ub.is_favorite)
    return myBooks.filter((ub) => ub.status === statusFilter)
  }, [myBooks, statusFilter])

  const withRefresh = (fn) => async (...args) => {
    const result = await fn(...args)
    refreshStats()
    return result
  }
  const onUpdate = withRefresh(handleUpdate)
  const onRemove = withRefresh(handleRemove)

  if (loading) {
    return (
      <>
        <DetailSkeleton className="py-xl" />
      </>
    )
  }

  const earnedBadges = stats?.badges?.filter((b) => b.earned) ?? []
  const lockedBadges = stats?.badges?.filter((b) => !b.earned) ?? []

  return (
    <>
      <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">Reading tracker</p>
          <h1 className="font-headline-lg text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-[#1a2614] md:text-[40px]">
            Your reading life
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant">
            Track what you're reading, reflect on what you finish, and grow your library.
          </p>
        </div>
        <Link
          to="/dashboard/youth/self-development-library"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2d5700] sm:self-auto"
        >
          <Icon name="add" className="text-[18px]" />
          Add a book
        </Link>
      </header>

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatTile dark icon="menu_book" label="Currently reading" value={stats.currently_reading} />
          <StatTile icon="check_circle" label="Completed" value={stats.books_completed} />
          <StatTile icon="bookmark" label="Want to read" value={stats.want_to_read} />
          <StatTile icon="favorite" label="Favorites" value={stats.favorites} />
          <StatTile
            icon="local_fire_department"
            iconClass="text-[#c4471c]"
            label="Week streak"
            value={stats.reading_streak_weeks}
            unit={stats.reading_streak_weeks === 1 ? 'week' : 'weeks'}
          />
        </div>
      )}
      {statsError && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {statsError}{' '}
          <button type="button" onClick={refreshStats} className="font-semibold underline">Retry</button>
        </p>
      )}

      <div className="mb-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {stats && (
          <Panel title="Badges" meta={`${earnedBadges.length} of ${stats.badges.length} earned`}>
            <div className="mb-5 h-1.5 w-full rounded-full bg-[#eeefe8]">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${stats.badges.length ? (earnedBadges.length / stats.badges.length) * 100 : 0}%` }}
              />
            </div>
            <div className="space-y-2.5">
              {[...earnedBadges, ...lockedBadges].map((b) => (
                <BadgeRow key={b.key} badge={b} />
              ))}
            </div>
          </Panel>
        )}

        {challenges.length > 0 && (
          <Panel title="Reading challenges" meta={`${challenges.length} active`}>
            {challenges.map((c) => (
              <ChallengeRow key={c.id} challenge={c} />
            ))}
          </Panel>
        )}
        {challengesError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {challengesError}{' '}
            <button type="button" onClick={refreshStats} className="font-semibold underline">Retry</button>
          </p>
        )}
      </div>

      {loadError && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {loadError}{' '}
          <button type="button" onClick={reload} className="font-semibold underline">Retry</button>
        </p>
      )}

      <Panel
        title="My library"
        action={
          <Link
            to="/dashboard/youth/self-development-library"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#dfe2d8] bg-white px-4 py-1.5 text-sm font-medium text-[#1a2614] transition-colors hover:border-[#1a2614]/40"
          >
            <Icon name="storefront" className="text-[16px]" />
            Browse catalog
          </Link>
        }
      >
        <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
          {STATUS_FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              aria-pressed={statusFilter === key}
              className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                statusFilter === key
                  ? 'border-[#1a2614] bg-[#1a2614] text-white'
                  : 'border-[#dfe2d8] bg-white text-[#1a2614] hover:border-[#1a2614]/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {libraryBooks.length === 0 ? (
          <div className="text-center py-xl">
            <Icon name="auto_stories" className="text-4xl text-on-surface-variant/40 mb-2" />
            <p className="text-on-surface-variant">Nothing here yet.</p>
            <Link
              to="/dashboard/youth/self-development-library"
              className="text-primary font-label-md text-label-md hover:underline mt-1 inline-block"
            >
              Browse the catalog to add your first book
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {libraryBooks.map((userBook) => {
              const book = {
                ...(userBook.book ?? userBook.free_book),
                kind: userBook.book ? 'book' : 'free_book',
              }
              return (
                <UnifiedBookCard
                  key={`${book.kind}-${book.id}`}
                  book={book}
                  userBook={userBook}
                  onUpdate={onUpdate}
                  onRemove={onRemove}
                  onMarkComplete={setReflectionTarget}
                  onRead={setReaderTarget}
                />
              )
            })}
          </div>
        )}
      </Panel>

      {reflectionTarget && (
        <ReflectionModal
          userBook={reflectionTarget}
          onClose={() => setReflectionTarget(null)}
          onSave={(payload) => onUpdate(reflectionTarget, payload)}
        />
      )}

      {readerTarget && <FreeBookReaderModal book={readerTarget} onClose={() => setReaderTarget(null)} />}
    </>
  )
}
