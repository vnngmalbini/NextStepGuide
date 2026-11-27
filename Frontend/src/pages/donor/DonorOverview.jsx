import { Link } from 'react-router-dom'
import OverviewHeader from '../../components/dashboard/OverviewHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import QuickActions from '../../components/dashboard/QuickActions'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import DashboardSkeleton from '../../components/dashboard/DashboardSkeleton'
import { useAuth } from '../../context/AuthContext'
import { useDashboardSummary } from '../../hooks/useDashboardSummary'

export default function DonorOverview() {
  const { user } = useAuth()
  const { summary, loading, error, reload } = useDashboardSummary('donor')
  const firstName = (user?.fullName || 'there').split(' ')[0]

  return (
    <>
          <OverviewHeader
            eyebrow="Your impact overview"
            title={`Welcome back, ${firstName}`}
            description="See how your generosity supports the next generation. Follow your contributions and find your next opportunity to make a difference."
            to="/dashboard/donor/sponsorships"
            action="Support a school form"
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
            <QuickActions actions={summary.quickActions.filter(a => !String(a.to || a.href || '').startsWith('/forms'))} />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ActivityFeed items={summary.activity} title="Recent Activity" />
            {summary.featuredProject ? (
              <div className="bg-primary text-on-primary p-md rounded-xl shadow-sm flex flex-col justify-between">
                <div>
                  <h3 className="font-headline-md text-headline-md mb-2">{summary.featuredProject.title}</h3>
                  <p className="font-body-md text-body-md text-on-primary/90">
                    GHS {Number(summary.featuredProject.raised_amount).toLocaleString()} raised
                    {Number(summary.featuredProject.target_amount) > 0 ? ` toward a GHS ${Number(summary.featuredProject.target_amount).toLocaleString()} goal.` : ' so far.'}
                  </p>
                  {Number(summary.featuredProject.target_amount) > 0 && <div className="w-full bg-white/20 h-2 rounded-full mt-md overflow-hidden"><div className="bg-white h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, Number(summary.featuredProject.raised_amount) / Number(summary.featuredProject.target_amount) * 100))}%` }} /></div>}
                </div>
              </div>
            ) : (
              <div className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant/30 shadow-sm flex flex-col justify-center items-center text-center">
                <p className="font-body-md text-body-md text-on-surface-variant">Your impact story starts here. Explore projects to find a cause you care about.</p>
                <Link to="/dashboard/donor/sponsorships" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white">Explore projects</Link>
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
