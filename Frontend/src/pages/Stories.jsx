import { useState } from 'react'
import { useWorkflow } from '../hooks/useWorkflow'
import EmptyState from '../components/ui/EmptyState'
import Icon from '../components/ui/Icon'
import Pager from '../components/ui/Pager'
import PhotoHero from '../components/ui/PhotoHero'
import SafeImage from '../components/ui/SafeImage'
import { LoadState } from '../components/ui/WorkflowUi'
import { primaryButton } from '../components/ui/buttonStyles'

function StoryCard({ story }) {
  const name = story.speaker_name || story.title
  const intro = story.invitation || story.narrative
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)]">
      <div className="h-72 bg-[#eef2e9]">
        <SafeImage
          src={story.photo}
          alt={name}
          className="h-full w-full object-contain"
          fallback={<span className="flex h-full items-center justify-center"><Icon name="person" className="text-[88px] text-primary/40" /></span>}
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h2 className="text-[22px] font-bold text-[#14231a]">{name}</h2>
        {intro && <p className="mb-3 line-clamp-2 text-[16px] leading-relaxed text-on-surface-variant">{intro}</p>}
        {story.youtube_url ? (
          <a className={`${primaryButton} mt-auto`} href={story.youtube_url} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${name} on YouTube`}>
            <Icon name="play_circle" className="text-[24px]" /> Watch the video
          </a>
        ) : intro?.length > 90 && (
          <details className="mt-auto">
            <summary className="inline-flex items-center text-[16px] font-semibold text-primary">Read the story</summary>
            <p className="mt-1 whitespace-pre-line text-[16px] leading-relaxed text-on-surface-variant">{story.narrative || intro}</p>
          </details>
        )}
      </div>
    </article>
  )
}

export default function Stories() {
  const [page, setPage] = useState(1)
  const resource = useWorkflow(`/stories/?view=cards&page=${page}`)
  const stories = resource.data?.results ?? []

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="woman-speaker" focus="50% 25%" title="Real stories" text="Watch people who found their way." />
      <div className="mt-8">
        <LoadState variant="stories" {...resource} retry={resource.reload}>
          {stories.length ? (
            <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">{stories.map((story) => <StoryCard key={story.id} story={story} />)}</div>
          ) : (
            <EmptyState photo="step-next" title="Stories are coming soon" text="Please check again later." />
          )}
          <Pager label="Story pages" page={page} hasNext={Boolean(resource.data?.next)} onPage={setPage} />
        </LoadState>
      </div>
    </div>
  )
}
