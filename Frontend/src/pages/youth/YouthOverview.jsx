import ErrorState, { ErrorNotice } from '../../components/ui/ErrorState'
import OverviewHeader from '../../components/dashboard/OverviewHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import QuickActions from '../../components/dashboard/QuickActions'
import PhotoCard from '../../components/dashboard/PhotoCard'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import DashboardSkeleton from '../../components/dashboard/DashboardSkeleton'
import Icon from '../../components/ui/Icon'
import { useAuth } from '../../context/AuthContext'
import { useDashboardSummary } from '../../hooks/useDashboardSummary'

const SESSION_TYPE_LABELS = {
  academic_checkin: 'School check-in',
  home_visit: 'Home visit',
  mentorship_pairing: 'Meet your mentor',
  crisis_support: 'Urgent help',
  other: 'Meeting',
}

function formatSessionTime(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function YouthOverview() {
  const { user } = useAuth()
  const { summary, loading, error, reload } = useDashboardSummary('youth')
  const firstName = (user?.fullName || 'there').split(' ')[0]

  return (
    <>
      <OverviewHeader
            photo="students-uniform"
            focus="50% 30%"
            title={`Akwaaba, ${firstName}`}
            description="What would you like to do today?"
            to="/career-quiz"
            action="Find my career"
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

          {summary.upcomingSessions?.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-4 text-[24px] font-bold tracking-tight text-[#14231a]">Your next meetings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {summary.upcomingSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-start gap-3.5 rounded-3xl border border-outline-variant/50 bg-white p-4 sm:p-5"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e3f0d6] text-primary">
                      <Icon name="event_available" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[17px] font-bold text-[#14231a]">
                        {SESSION_TYPE_LABELS[session.session_type] || session.session_type_display}
                      </p>
                      <p className="text-[16px] text-[#3d4637]">
                        {formatSessionTime(session.scheduled_at)}
                      </p>
                      {session.counselor_name && (
                        <p className="mt-0.5 text-[15px] text-[#4a5142]">
                          With {session.counselor_name}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <ActivityFeed items={summary.activity} />
            <PhotoCard photo="library-read" title="Free books" text="Read a book on your phone. It costs nothing." to="/dashboard/youth/self-development-library" action="See the books" />
          </section>
        </>
      )}
    </>
  )
}
