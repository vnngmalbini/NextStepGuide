import { LoadingStatus, Skeleton } from '../ui/Skeleton'

export default function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <LoadingStatus label="Loading dashboard" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[178px] rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-40 rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </div>
  )
}
