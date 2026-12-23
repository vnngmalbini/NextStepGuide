import ErrorState from './ErrorState'
import { Skeleton } from './Skeleton'
export const inputClass = 'w-full rounded-xl border border-outline-variant p-3 bg-white text-on-surface'
export const buttonClass = 'pressable rounded-full bg-primary text-white px-5 py-2.5 font-semibold hover:bg-[#2b5400] disabled:opacity-50 disabled:cursor-wait'
export function LoadState({ loading, error, retry, children, variant = 'list' }) {
  if(loading && variant !== 'list') return <div role="status" aria-label="Loading cards" className={`grid gap-6 ${variant === 'stories' ? 'sm:grid-cols-2 lg:grid-cols-3' : 'lg:grid-cols-2'}`}>{[1,2,3,4,5,6].map(i=><div key={i} className="rounded-2xl border overflow-hidden bg-white">{variant==='stories'&&<Skeleton className="h-64 w-full block"/>}<div className="p-5 space-y-4"><Skeleton className="h-6 w-2/3 block"/><Skeleton className="h-20 w-full block"/><Skeleton className="h-5 w-1/2 block"/></div></div>)}</div>
  if(loading) return <div role="status" aria-label="Loading content" className="space-y-4 min-h-64">{[1,2,3].map(i => <div key={i} className="p-5 border rounded-xl"><Skeleton className="h-5 w-2/3 block mb-3"/><Skeleton className="h-12 w-full block"/></div>)}</div>
  if(error) return <ErrorState message={error} onRetry={retry} />
  return children
}
export function Pages({ data, page, setPage }) {
  if (page <= 1 && !data?.next) return null
  return <div className="flex gap-3 py-4"><button disabled={page <= 1} className={buttonClass} onClick={() => setPage(page-1)}>Previous</button><span className="p-2">Page {page}</span><button className={buttonClass} disabled={!data?.next} onClick={() => setPage(page+1)}>Next</button></div>
}
