import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import SafeImage from '../components/ui/SafeImage'
import { StoryDetailModal } from '../components/ui/StoryCard'
import { apiGet } from '../services/apiClient'

const ALL = 'all'

// Soft photo-panel tints, alternating so neighbouring cards differ.
const PANEL_TINTS = [
  { bg: 'bg-[#dfe8cf]', icon: 'text-[#3d6b1a]' },
  { bg: 'bg-[#e1e5ee]', icon: 'text-[#4a5a78]' },
  { bg: 'bg-[#f1e4d3]', icon: 'text-[#8a5a24]' },
]

function StoryTile({ story, featured, tint, onOpen }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white transition-shadow duration-300 hover:shadow-[0_12px_32px_rgba(26,38,20,0.08)]">
      <div className={`relative flex h-48 items-center justify-center overflow-hidden ${tint.bg}`}>
        <SafeImage
          src={story.photo}
          alt={story.speaker_name ? `Portrait of ${story.speaker_name}` : story.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          fallback={<Icon name="person" className={`text-[44px] ${tint.icon}`} />}
        />
        {story.region && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[#1a2614] shadow-sm">
            <Icon name="location_on" className="text-[14px]" />
            {story.region}
          </span>
        )}
        {featured && (
          <span className="absolute right-3 top-3 rounded-full bg-[#1a2614] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {story.career_path?.title && (
          <span className="mb-2 w-fit rounded-md bg-[#efefea] px-2 py-0.5 text-[11px] font-medium text-[#3a4232]">
            {story.career_path.title}
          </span>
        )}
        <h3 className="font-headline-md text-[20px] font-semibold leading-snug text-[#1a2614]">{story.title}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[#4a5142]">{story.narrative}</p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#ecede7] pt-4">
          <span className="truncate text-sm font-semibold text-[#1a2614]">{story.speaker_name}</span>
          <button
            type="button"
            onClick={() => onOpen(story)}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline underline-offset-4"
          >
            Read story <Icon name="arrow_forward" className="text-[16px]" />
          </button>
        </div>
      </div>
    </article>
  )
}

function ShareStoryCard() {
  return (
    <aside className="flex min-h-[280px] flex-col justify-between rounded-2xl bg-[#1a2614] p-6 text-white">
      <div>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2d5a0e]">
          <Icon name="add_comment" className="text-[20px]" />
        </span>
        <h3 className="mt-4 font-headline-md text-[22px] font-semibold leading-snug">Your story could inspire someone</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/75">Has NextStepGuide helped you take a step forward? Share it with the community.</p>
      </div>
      <Link
        to="/contact"
        className="mt-6 w-fit rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#1a2614] transition-colors hover:bg-[#eef4e6]"
      >
        Share your story
      </Link>
    </aside>
  )
}

export default function Stories() {
  const [stories, setStories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [region, setRegion] = useState(ALL)
  const [openStory, setOpenStory] = useState(null)

  useEffect(() => {
    apiGet('/stories/')
      .then((data) => setStories(data.results ?? data))
      .catch(() => setLoadError('Could not load stories right now. Please try again later.'))
      .finally(() => setLoading(false))
  }, [])

  const regions = useMemo(() => [...new Set(stories.map((s) => s.region).filter(Boolean))], [stories])

  const filtered = useMemo(
    () => (region === ALL ? stories : stories.filter((s) => s.region === region)),
    [stories, region],
  )

  const pillClass = (active) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
      active ? 'border-[#1a2614] bg-[#1a2614] text-white' : 'border-[#dfe2d8] bg-white text-[#1a2614] hover:border-[#1a2614]/40'
    }`

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-8 md:px-10 md:py-10">
      <header className="mb-8 max-w-2xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-primary">Community voices</p>
        <h1 className="font-headline-lg text-[40px] font-bold leading-[1.02] tracking-[-0.03em] text-[#1a2614] md:text-[52px]">
          Real stories,
          <br />
          unfiltered hope.
        </h1>
        <p className="mt-5 text-[16px] leading-relaxed text-on-surface-variant">
          Every young person belongs here. Discover how young Ghanaians in rural communities are breaking barriers and
          building futures through the NextStepGuide ecosystem.
        </p>
      </header>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e5dc] pb-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by region">
          <span className="mr-1 text-sm text-on-surface-variant">Region</span>
          <button type="button" onClick={() => setRegion(ALL)} aria-pressed={region === ALL} className={pillClass(region === ALL)}>
            All stories
          </button>
          {regions.map((r) => (
            <button key={r} type="button" onClick={() => setRegion(r)} aria-pressed={region === r} className={pillClass(region === r)}>
              {r}
            </button>
          ))}
        </div>
        {!loading && !loadError && (
          <span className="text-sm text-on-surface-variant">
            {filtered.length} {filtered.length === 1 ? 'story' : 'stories'}
          </span>
        )}
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-on-surface-variant">Loading…</p>
      ) : loadError ? (
        <p className="py-12 text-center text-sm font-medium text-error">{loadError}</p>
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((story, i) => (
            <StoryTile
              key={story.id}
              story={story}
              featured={i === 0}
              tint={PANEL_TINTS[i % PANEL_TINTS.length]}
              onOpen={setOpenStory}
            />
          ))}
          {filtered.length === 0 && (
            <p className="flex items-center justify-center rounded-2xl border border-dashed border-[#d5d9cc] p-8 text-center text-sm text-on-surface-variant">
              No stories to show yet.
            </p>
          )}
          <ShareStoryCard />
        </section>
      )}

      {openStory && <StoryDetailModal story={openStory} onClose={() => setOpenStory(null)} />}
    </div>
  )
}
