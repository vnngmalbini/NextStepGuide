import ErrorState, { ErrorNotice } from '../../components/ui/ErrorState'
import OverviewHeader from '../../components/dashboard/OverviewHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import QuickActions from '../../components/dashboard/QuickActions'
import PhotoCard from '../../components/dashboard/PhotoCard'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import DashboardSkeleton from '../../components/dashboard/DashboardSkeleton'
import { useAuth } from '../../context/AuthContext'
import { useDashboardSummary } from '../../hooks/useDashboardSummary'

export default function AdminOverview() {
  const { user } = useAuth()
  const { summary, loading, error, reload } = useDashboardSummary('admin')
  const firstName = (user?.fullName || 'Admin').split(' ')[0]

  return (
    <>
      <OverviewHeader
            photo="mentor-laptop"
            focus="55% 35%"
            title={`Hello, ${firstName}`}
            description="See what is new and keep the site up to date."
            to="/dashboard/admin/activity"
            action="See what happened"
          />
      {!summary ? (
        error ? (
          <ErrorState title="We couldn't load your dashboard" message={error} onRetry={reload} />
        ) : (
        <DashboardSkeleton />
        )
      ) : (
        <>
          {loading && <p role="status" className="mb-3 text-[16px] text-on-surface-variant">Updating…</p>}
          {error && <ErrorNotice className="mb-4" message={error} onRetry={reload} />}


          <section className="mb-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 max-md:[&>*:last-child:nth-child(odd)]:col-span-2">
            {summary.stats.map((stat) => (
              <DashboardStatCard key={stat.label} {...stat} />
            ))}
          </section>

          <section className="mb-10">
            <QuickActions actions={summary.quickActions} />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <ActivityFeed items={summary.activity} />
            <PhotoCard photo="women-laptop" title="Write to people" text="Answer messages from young people, counsellors and sponsors." to="/dashboard/admin/messages" action="Open messages" />
          </section>
        </>
      )}
    </>
  )
}
