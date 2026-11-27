import { Link } from 'react-router-dom'
import OverviewHeader from '../../components/dashboard/OverviewHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import QuickActions from '../../components/dashboard/QuickActions'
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
            eyebrow="Platform overview"
            title={`Welcome back, ${firstName}`}
            description="A clear view of your platform. Review activity, manage your community, and keep opportunities moving."
            to="/dashboard/admin/activity"
            action="View platform activity"
          />
      {!summary ? (
        error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={reload} className="mt-3 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">Try again</button>
          </div>
        ) : (
        <DashboardSkeleton />
        )
      ) : (
        <>
          {loading && <p role="status" className="mb-3 text-sm text-on-surface-variant">Updating dashboard...</p>}
          {error && <div role="alert" className="mb-4 text-sm text-error">{error} <button onClick={reload} className="underline">Retry</button></div>}


          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-xl">
            {summary.stats.map((stat) => (
              <DashboardStatCard key={stat.label} {...stat} />
            ))}
          </section>

          <section className="mb-xl">
            <QuickActions actions={summary.quickActions} />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ActivityFeed items={summary.activity} title="Recent Activity" />
            <div className="bg-primary text-on-primary p-md rounded-xl shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-headline-md text-headline-md mb-2">Keep your platform moving</h3>
                <p className="font-body-md text-body-md text-on-primary/90">Review your community and keep institution listings and learning content up to date.</p>
              </div>
              <Link to="/dashboard/admin/users" className="mt-6 inline-flex w-fit items-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-primary hover:bg-primary-container">Manage users</Link>
            </div>
          </section>
        </>
      )}
    </>
  )
}
