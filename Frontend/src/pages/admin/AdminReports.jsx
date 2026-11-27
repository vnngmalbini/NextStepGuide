import { useEffect, useMemo, useState } from 'react'
import Icon from '../../components/ui/Icon'
import { apiGet } from '../../services/apiClient'
import { TableSkeleton } from '../../components/ui/Skeleton'

const ROLE_META = {
  youth: 'Youth',
  counselor: 'Counselors',
  donor: 'Donors',
  admin: 'Admins',
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function lastSixMonths() {
  const now = new Date()
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
    return { year: d.getFullYear(), month: d.getMonth(), current: i === 5 }
  })
}

// /users/ is paginated; the report needs every account, not the first page.
async function fetchAllUsers() {
  const all = []
  for (let page = 1; ; page++) {
    const data = await apiGet(`/users/?page=${page}`)
    if (!data.results) return data
    all.push(...data.results)
    if (!data.next) return all
  }
}

function joinAnd(items) {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

function StatTile({ label, value, dark = false }) {
  return (
    <div className={`rounded-2xl border p-5 ${dark ? 'border-[#1a2614] bg-[#1a2614] text-white' : 'border-[#e3e5dc] bg-white text-[#1a2614]'}`}>
      <p className={`text-sm ${dark ? 'text-white/80' : 'text-on-surface-variant'}`}>{label}</p>
      <p className="mt-2 font-headline-lg text-[36px] font-bold leading-none">{value}</p>
    </div>
  )
}

function SignupChart({ months }) {
  const max = Math.max(1, ...months.map((m) => m.count))
  const step = Math.max(1, Math.ceil(max / 4))
  const top = step * 4
  const ticks = [4, 3, 2, 1, 0].map((i) => i * step)

  return (
    <div className="flex gap-3">
      <div className="flex h-56 flex-col justify-between pb-6 text-right text-[11px] text-on-surface-variant" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
            {t}
          </span>
        ))}
      </div>
      <div className="relative flex-1">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%-1.5rem)]" aria-hidden="true">
          {ticks.map((t, i) => (
            <div
              key={t}
              className={`absolute inset-x-0 border-t ${i === ticks.length - 1 ? 'border-[#c9cdbf]' : 'border-dashed border-[#e6e8e0]'}`}
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            />
          ))}
        </div>
        <ul className="relative flex h-56 items-end gap-3 sm:gap-6">
          {months.map((m) => (
            <li key={m.label} className="flex h-full flex-1 flex-col items-center justify-end">
              <div className="flex h-[calc(100%-1.5rem)] w-full flex-col items-center justify-end">
                <span className="mb-1 text-[13px] font-semibold text-[#1a2614]">{m.count}</span>
                <div
                  className="w-full max-w-[64px] rounded-t-md bg-[#2d5a0e] transition-[height] duration-500"
                  style={{ height: `${(m.count / top) * 100}%` }}
                  title={`${m.count} new ${m.count === 1 ? 'user' : 'users'} in ${m.longLabel}`}
                />
              </div>
              <span className="mt-2 h-4 text-xs text-on-surface-variant">
                {m.label}
                {m.current && '*'}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function AdminReports() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    fetchAllUsers()
      .then(setUsers)
      .catch(() => setLoadError('Could not load report data right now.'))
      .finally(() => setLoading(false))
  }, [])

  const months = useMemo(() => {
    return lastSixMonths().map(({ year, month, current }) => ({
      label: MONTH_SHORT[month],
      longLabel: MONTH_LONG[month],
      current,
      count: users.filter((u) => {
        const d = new Date(u.created_at)
        return d.getFullYear() === year && d.getMonth() === month
      }).length,
    }))
  }, [users])

  const roles = useMemo(() => {
    const counts = {}
    users.forEach((u) => {
      counts[u.role] = (counts[u.role] ?? 0) + 1
    })
    return Object.entries(ROLE_META).map(([role, label]) => {
      const value = counts[role] ?? 0
      return { label, value, pct: users.length ? Math.round((value / users.length) * 100) : 0 }
    })
  }, [users])

  const total = users.length
  const thisMonth = months[5]
  const lastMonth = months[4]
  const windowTotal = months.reduce((sum, m) => sum + m.count, 0)
  const peak = Math.max(...months.map((m) => m.count))
  const peakMonths = peak > 0 ? months.filter((m) => m.count === peak).map((m) => m.longLabel) : []
  const youthPct = roles.find((r) => r.label === 'Youth')?.pct ?? 0
  const rangeLabel = `${months[0].label} to ${thisMonth.label} ${new Date().getFullYear()}`

  return (
    <>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-headline-lg text-[32px] font-bold leading-tight tracking-[-0.02em] text-[#1a2614] md:text-[36px]">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-[15px] text-on-surface-variant">Platform-wide growth and usage trends.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#dfe2d8] bg-white px-4 py-2.5 text-sm font-medium text-[#1a2614]">
          <Icon name="calendar_today" className="text-[17px]" />
          {rangeLabel}
        </span>
      </header>

      {loading ? (
        <TableSkeleton className="my-10" />
      ) : loadError ? (
        <p className="py-10 text-center text-error">{loadError}</p>
      ) : (
        <>
          <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile dark label="Total users" value={total.toLocaleString()} />
            <StatTile label={`New in ${lastMonth.longLabel}`} value={lastMonth.count.toLocaleString()} />
            <StatTile label={`New in ${thisMonth.longLabel} so far`} value={thisMonth.count.toLocaleString()} />
            <StatTile label="Youth share of users" value={`${youthPct}%`} />
          </section>

          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="rounded-2xl border border-[#e3e5dc] bg-white p-6">
              <h2 className="font-headline-md text-[20px] font-semibold text-[#1a2614]">New sign-ups per month</h2>
              <p className="mt-0.5 text-sm text-on-surface-variant">
                {windowTotal} {windowTotal === 1 ? 'sign-up' : 'sign-ups'} since {months[0].longLabel}
                {peakMonths.length > 0 && peakMonths.length < 6 && ` · most in ${joinAnd(peakMonths)}`}
              </p>
              <div className="mt-6">
                <SignupChart months={months} />
              </div>
              <p className="mt-3 text-xs text-on-surface-variant">* {thisMonth.longLabel} is still in progress.</p>
            </section>

            <section className="rounded-2xl border border-[#e3e5dc] bg-white p-6">
              <h2 className="font-headline-md text-[20px] font-semibold text-[#1a2614]">Users by role</h2>
              <p className="mt-0.5 text-sm text-on-surface-variant">
                {total} {total === 1 ? 'user' : 'users'} in total
              </p>
              <ul className="mt-6 space-y-5">
                {roles.map((row) => (
                  <li key={row.label}>
                    <div className="mb-1.5 flex items-baseline justify-between text-[15px]">
                      <span className="font-medium text-[#1a2614]">{row.label}</span>
                      <span className="text-sm text-on-surface-variant">
                        <span className="font-semibold text-[#1a2614]">{row.value.toLocaleString()}</span> · {row.pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#eeefe8]">
                      <div
                        className="h-full rounded-full bg-[#2d5a0e] transition-[width] duration-700"
                        style={{ width: `${row.pct}%`, minWidth: row.value > 0 ? '12px' : 0 }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  )
}
