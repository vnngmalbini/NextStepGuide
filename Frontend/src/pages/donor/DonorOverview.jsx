import ErrorState, { ErrorNotice } from '../../components/ui/ErrorState'
import OverviewHeader from '../../components/dashboard/OverviewHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import QuickActions from '../../components/dashboard/QuickActions'
import PhotoCard from '../../components/dashboard/PhotoCard'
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
            photo="study-friends"
            focus="50% 35%"
            title={`Hello, ${firstName}`}
            description="See the students you are helping."
            to="/dashboard/donor/sponsorships"
            action="Help a student"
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
            <QuickActions actions={summary.quickActions.filter(a => !String(a.to || a.href || '').startsWith('/forms'))} />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <ActivityFeed items={summary.activity} />
            {summary.featuredProject ? (
              <div className="rounded-3xl bg-[#2d5a0e] p-6 text-white flex flex-col justify-between">
                <div>
                  <h2 className="mb-2 text-[24px] font-bold tracking-tight">{summary.featuredProject.title}</h2>
                  <p className="text-[17px] text-white/95">
                    ₵{Number(summary.featuredProject.raised_amount).toLocaleString()} given
                    {Number(summary.featuredProject.target_amount) > 0 ? ` out of ₵${Number(summary.featuredProject.target_amount).toLocaleString()}.` : ' so far.'}
                  </p>
                  {Number(summary.featuredProject.target_amount) > 0 && <div className="w-full bg-white/20 h-2 rounded-full mt-md overflow-hidden"><div className="bg-white h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, Number(summary.featuredProject.raised_amount) / Number(summary.featuredProject.target_amount) * 100))}%` }} /></div>}
                </div>
              </div>
            ) : (
              <PhotoCard photo="step-scholarships" title="Help your first student" text="Pay for one school form and change a life." to="/dashboard/donor/sponsorships" action="See students" />
            )}
          </section>
        </>
      )}
    </>
  )
}
