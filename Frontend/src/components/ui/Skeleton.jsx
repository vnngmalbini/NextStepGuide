export function Skeleton({ className = '' }) {
  return <span aria-hidden="true" className={`skeleton ${className}`} />
}

export function LoadingStatus({ label = 'Loading content' }) {
  return (
    <span className="sr-only" role="status" aria-live="polite">
      {label}
    </span>
  )
}

function SkeletonFrame({ children, className = '', label = 'Loading content' }) {
  return (
    <div className={className} aria-busy="true">
      <LoadingStatus label={label} />
      {children}
    </div>
  )
}

export function CardGridSkeleton({ count = 6, variant = 'default', className = '' }) {
  return (
    <SkeletonFrame
      className={`grid grid-cols-1 gap-5 max-sm:[&>*:nth-child(n+5)]:hidden sm:grid-cols-2 lg:grid-cols-3 ${className}`}
      label="Loading cards"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={`min-h-[200px] overflow-hidden sm:min-h-[270px] rounded-2xl border border-outline-variant/40 bg-white shadow-sm dark:bg-surface-container ${
            variant === 'career' ? 'p-0' : 'p-5'
          }`}
        >
          {variant === 'institution' ? (
            <>
              <div className="flex items-start gap-3.5">
                <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-5 w-full rounded" />
                  <Skeleton className="h-5 w-2/3 rounded" />
                </div>
              </div>
              <div className="mt-6 space-y-3">
                <Skeleton className="h-3 w-2/5 rounded" />
                <Skeleton className="h-6 w-32 rounded-md" />
                <Skeleton className="h-3 w-full rounded" />
                <Skeleton className="h-3 w-4/5 rounded" />
              </div>
            </>
          ) : variant === 'career' ? (
            <>
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="p-5">
                <Skeleton className="h-6 w-4/5 rounded" />
                <Skeleton className="mt-2 h-3 w-1/2 rounded" />
                <Skeleton className="mt-4 h-4 w-full rounded" />
                <Skeleton className="mt-2 h-4 w-5/6 rounded" />
                <Skeleton className="mt-5 h-4 w-32 rounded" />
              </div>
            </>
          ) : variant === 'book' ? (
            <>
              <div className="flex gap-4">
                <Skeleton className="h-[116px] w-[82px] shrink-0 rounded-lg" />
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-5 w-24 rounded-md" />
                  <Skeleton className="h-5 w-full rounded" />
                  <Skeleton className="h-4 w-2/3 rounded" />
                  <Skeleton className="h-3 w-full rounded" />
                </div>
              </div>
              <Skeleton className="mt-5 h-10 w-full rounded-xl" />
            </>
          ) : variant === 'scholarship' ? (
            <>
              <Skeleton className="-mx-5 -mt-5 mb-5 h-11 rounded-none" />
              <Skeleton className="h-5 w-24 rounded-md" />
              <Skeleton className="mt-4 h-6 w-full rounded" />
              <Skeleton className="mt-2 h-6 w-4/5 rounded" />
              <Skeleton className="mt-5 h-4 w-2/3 rounded" />
              <div className="mt-6 flex gap-2">
                <Skeleton className="h-10 flex-1 rounded-xl" />
                <Skeleton className="h-10 flex-1 rounded-xl" />
              </div>
            </>
          ) : (
            <>
              <Skeleton className="h-6 w-2/3 rounded" />
              <Skeleton className="mt-4 h-4 w-full rounded" />
              <Skeleton className="mt-2 h-4 w-5/6 rounded" />
              <Skeleton className="mt-8 h-10 w-32 rounded-xl" />
            </>
          )}
        </div>
      ))}
    </SkeletonFrame>
  )
}

export function ResourceGridSkeleton({ count = 6 }) {
  return <CardGridSkeleton count={count} variant="resource" className="mt-10" />
}

export function ListSkeleton({ count = 5, className = '' }) {
  return (
    <SkeletonFrame className={`space-y-3 ${className}`} label="Loading list">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-xl border border-outline-variant/30 bg-white p-4 shadow-sm dark:bg-surface-container">
          <Skeleton className="h-5 w-2/3 rounded" />
          <Skeleton className="mt-3 h-3 w-1/2 rounded" />
          <Skeleton className="mt-2 h-3 w-4/5 rounded" />
        </div>
      ))}
    </SkeletonFrame>
  )
}

export function DetailSkeleton({ className = '', photo = false }) {
  return (
    <SkeletonFrame className={`space-y-6 ${className}`} label="Loading details">
      <Skeleton className="h-8 w-40 rounded" />
      <div className={`rounded-3xl bg-surface-container-low p-6 md:p-10 ${photo ? 'grid items-center gap-8 md:grid-cols-2' : ''}`}>
        <div><Skeleton className="h-5 w-28 rounded" /><Skeleton className="mt-4 h-14 w-4/5 rounded" /><Skeleton className="mt-4 h-4 w-full rounded" /><Skeleton className="mt-2 h-4 w-5/6 rounded" /></div>
        {photo && <Skeleton className="aspect-[4/3] w-full rounded-2xl" />}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    </SkeletonFrame>
  )
}

export function TableSkeleton({ rows = 6, className = '' }) {
  return (
    <SkeletonFrame className={`overflow-hidden rounded-2xl border border-outline-variant/30 bg-white ${className}`} label="Loading table">
      <div className="grid grid-cols-3 gap-4 border-b border-outline-variant/30 p-4">
        {[0, 1, 2].map((index) => <Skeleton key={index} className="h-4 rounded" />)}
      </div>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="grid grid-cols-3 gap-4 border-b border-outline-variant/20 p-4 last:border-b-0">
          <Skeleton className="h-4 w-4/5 rounded" />
          <Skeleton className="h-4 w-3/5 rounded" />
          <Skeleton className="h-4 w-2/5 rounded" />
        </div>
      ))}
    </SkeletonFrame>
  )
}
