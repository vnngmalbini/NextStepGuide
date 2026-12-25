import { useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import EmptyState from '../../components/ui/EmptyState'
import Icon from '../../components/ui/Icon'
import Pager from '../../components/ui/Pager'
import { LoadState } from '../../components/ui/WorkflowUi'
import { secondaryButton } from '../../components/ui/buttonStyles'
import { useWorkflow } from '../../hooks/useWorkflow'

// First match wins, so more particular words come first.
const ICONS = [
  [/error/, 'error'], [/payment|donation/, 'payments'], [/sponsor/, 'volunteer_activism'], [/form|order/, 'assignment'],
  [/quiz/, 'psychology'], [/regist|user|account/, 'person_add'], [/support|help|question/, 'support_agent'], [/message/, 'chat_bubble'],
]
const iconFor = (category) => ICONS.find(([pattern]) => pattern.test(category))?.[1] ?? 'timeline'

function plainSummary(item) {
  if (!/error/.test(item.category)) return item.summary
  return /404/.test(item.summary) ? 'Someone opened a page that does not exist' : 'Something on the site did not work'
}

function dayLabel(iso) {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export default function PlatformActivity() {
  const [page, setPage] = useState(1)
  const resource = useWorkflow(`/platform-activity/?page=${page}`)
  const items = resource.data?.results ?? []
  const days = []
  for (const item of items) {
    const label = dayLabel(item.created_at)
    const row = { ...item, text: plainSummary(item), times: 1 }
    const day = days.at(-1)
    const last = day?.items.at(-1)
    // The same thing happening again and again is one line with a count.
    if (day?.label === label && last.text === row.text && last.link === row.link) last.times += 1
    else if (day?.label === label) day.items.push(row)
    else days.push({ label, items: [row] })
  }

  return (
    <>
      <DashboardPageHeader
        title="Activity"
        description="What has been happening on the site."
        action={<button type="button" className={secondaryButton} onClick={resource.reload}><Icon name="refresh" className="text-[20px]" /> Check again</button>}
      />
      <LoadState {...resource} retry={resource.reload}>
        {days.length === 0 ? <EmptyState title="Nothing yet" text="New accounts, questions and payments will show here." /> : (
          <div className="space-y-7">
            {days.map((day) => (
              <section key={day.label}>
                <h2 className="mb-3 text-[20px] font-bold text-[#14231a]">{day.label}</h2>
                <ul className="divide-y divide-[#e9ebe3] overflow-hidden rounded-3xl border border-outline-variant/50 bg-white">
                  {day.items.map((item) => {
                    const failed = /error/.test(item.category)
                    return (
                      <li key={item.id}>
                        <Link to={item.link || '/dashboard/admin'} className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-[#f6f8f3] sm:px-5">
                          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${failed ? 'bg-[#fdecea] text-[#8c1d18]' : 'bg-[#e3f0d6] text-primary'}`}><Icon name={iconFor(item.category)} className="text-[22px]" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block break-words text-[16px] font-semibold leading-snug text-[#14231a]">{item.text}</span>
                            <time dateTime={item.created_at} className="text-[15px] text-[#4a5142]">{new Date(item.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
                            {item.times > 1 && <span className="text-[15px] text-[#4a5142]"> · {item.times} times</span>}
                          </span>
                          <Icon name="chevron_right" className="shrink-0 text-[22px] text-[#4a5142]" />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
        <Pager label="More activity" page={page} hasNext={Boolean(resource.data?.next)} onPage={(next) => { setPage(next); window.scrollTo({ top: 0 }) }} />
      </LoadState>
    </>
  )
}
