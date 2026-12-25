import { useMemo, useState } from 'react'
import EmptyState from '../ui/EmptyState'
import ErrorState from '../ui/ErrorState'
import Icon from '../ui/Icon'
import Pager from '../ui/Pager'
import { TableSkeleton } from '../ui/Skeleton'
import { secondaryButton } from '../ui/buttonStyles'
import { adminInput } from './AdminUi'

const PAGE_SIZE = 20

const singular = (noun) => (noun === 'people' ? 'person' : noun.replace(/ies$/, 'y').replace(/s$/, ''))

/**
 * The list on every admin page: search, optional filter chips, then a table on
 * laptops and one card per record on phones.
 *
 * `list` comes from useAdminList. `columns` are { label, render }; the first is
 * the record's name. `filters` are { key, label, test }. `media(item)` is a
 * small picture or icon. `actions(item)` are the buttons for a record.
 */
export default function AdminList({ list, columns, media, actions, filters = [], searchText, searchLabel, noun, emptyText }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState(filters[0]?.key)
  const [page, setPage] = useState(1)
  const { items, loading, failed, reload } = list

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase()
    const test = filters.find((f) => f.key === filter)?.test
    return items.filter((item) => (!test || test(item)) && (!query || searchText(item).toLowerCase().includes(query)))
    // The filter list and searchText are fixed for each page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, search, filter])

  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const [name, ...details] = columns

  if (failed) return <ErrorState title={`We couldn't load the ${noun}`} message="Check your internet and try again." onRetry={reload} />

  return (
    <section>
      <label className="relative block lg:max-w-[460px]">
        <span className="sr-only">{searchLabel}</span>
        <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[22px] text-[#4a5142]" />
        <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder={searchLabel} className={`${adminInput} !rounded-full !pl-12`} />
      </label>
      {filters.length > 0 && (
        <div role="group" aria-label={`Show ${noun}`} className="chip-row mt-3">
          {filters.map((f) => (
            <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => { setFilter(f.key); setPage(1) }} className={`pressable whitespace-nowrap rounded-full border px-4 text-[15px] font-semibold ${filter === f.key ? 'border-primary bg-primary text-white' : 'border-outline-variant bg-white text-[#14231a] hover:border-primary'}`}>
              {f.label}{!loading && <span className={filter === f.key ? 'text-white/85' : 'text-[#4a5142]'}> {items.filter(f.test ?? (() => true)).length}</span>}
            </button>
          ))}
        </div>
      )}
      <p role="status" className="mb-3 mt-4 text-[16px] text-[#4a5142]">{loading ? `Loading ${noun}…` : `${matches.length.toLocaleString()} ${matches.length === 1 ? singular(noun) : noun}`}</p>

      {loading ? <div className="rounded-3xl border border-outline-variant/50 bg-white p-5"><TableSkeleton /></div> : shown.length === 0 ? (
        items.length ? (
          <EmptyState title="Nothing found" text="Try a shorter word, or clear your search.">
            <button type="button" className={secondaryButton} onClick={() => { setSearch(''); setFilter(filters[0]?.key) }}>Clear and see all</button>
          </EmptyState>
        ) : <EmptyState title={`No ${noun} yet`} text={emptyText} />
      ) : (
        <>
          <ul className="grid gap-3 md:grid-cols-2 xl:hidden">
            {shown.map((item) => (
              <li key={item.id} className="flex min-w-0 flex-col rounded-3xl border border-outline-variant/50 bg-white p-4 shadow-[0_8px_24px_rgba(20,35,26,0.05)]">
                <div className="flex items-start gap-3">
                  {media?.(item)}
                  <div className="min-w-0 flex-1 break-words text-[17px] font-bold leading-snug text-[#14231a]">{name.render(item)}</div>
                </div>
                <dl className="mt-3 space-y-1.5 text-[15px]">
                  {details.map((column) => {
                    const value = column.render(item)
                    return value ? (
                      <div key={column.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <dt className="shrink-0 text-[#4a5142]">{column.label}</dt>
                        <dd className="min-w-0 break-words text-right font-medium text-[#14231a]">{value}</dd>
                      </div>
                    ) : null
                  })}
                </dl>
                {actions && <div className="mt-auto flex flex-wrap gap-2 pt-4 [&>*]:grow">{actions(item)}</div>}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.05)] xl:block">
            <table className="w-full text-left text-[16px]">
              <thead className="border-b border-[#e3e5dc] bg-[#f6f8f3] text-[15px] text-[#4a5142]">
                <tr>
                  {columns.map((column) => <th key={column.label} scope="col" className="px-5 py-3.5 font-semibold">{column.label}</th>)}
                  {actions && <th scope="col" className="px-5 py-3.5"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9ebe3]">
                {shown.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-[#fafbf7]">
                    <td className="max-w-[420px] px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {media?.(item)}
                        <div className="min-w-0 break-words font-bold leading-snug text-[#14231a]">{name.render(item)}</div>
                      </div>
                    </td>
                    {details.map((column) => <td key={column.label} className="max-w-[260px] break-words px-5 py-3.5 text-[#3d4637]">{column.render(item) || <span aria-label="None">–</span>}</td>)}
                    {actions && <td className="px-5 py-3.5"><div className="flex justify-end gap-2">{actions(item)}</div></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pager label={`More ${noun}`} page={current} pages={pages} hasNext={current < pages} onPage={(next) => { setPage(next); window.scrollTo({ top: 0 }) }} />
    </section>
  )
}
