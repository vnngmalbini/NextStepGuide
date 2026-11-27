import { Link } from 'react-router-dom'
import OverviewHeader from '../../components/dashboard/OverviewHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import QuickActions from '../../components/dashboard/QuickActions'
import ActivityFeed from '../../components/dashboard/ActivityFeed'
import DashboardSkeleton from '../../components/dashboard/DashboardSkeleton'
import Icon from '../../components/ui/Icon'
import { useAuth } from '../../context/AuthContext'
import { useDashboardSummary } from '../../hooks/useDashboardSummary'

const SESSION_TYPE_LABELS = {
  academic_checkin: 'Academic Check-in',
  home_visit: 'Home Visit',
  mentorship_pairing: 'Mentorship Pairing',
  crisis_support: 'Crisis Support',
  other: 'Session',
}

function formatSessionTime(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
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
            eyebrow="Your journey overview"
            title={`Akwaaba, ${firstName}`}
            description="Your next chapter starts with a small step. Explore opportunities, connect with support, and keep learning."
            to="/dashboard/youth/opportunities"
            action="Explore opportunities"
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

          {summary.upcomingSessions?.length > 0 && (
            <section className="mb-xl">
              <h3 className="font-headline-md text-headline-md text-on-surface mb-4">Upcoming Sessions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {summary.upcomingSessions.map((session) => (
                  <div
                    key={session.id}
                    className="bg-surface-container-lowest p-md rounded-xl border border-outline-variant/40 shadow-sm flex items-start gap-3"
                  >
                    <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center text-on-secondary-container shrink-0">
                      <Icon name="event_available" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-label-md text-label-md text-on-surface">
                        {SESSION_TYPE_LABELS[session.session_type] || session.session_type_display}
                      </p>
                      <p className="font-body-md text-body-md text-on-surface-variant">
                        {formatSessionTime(session.scheduled_at)}
                      </p>
                      {session.counselor_name && (
                        <p className="font-label-sm text-label-sm text-on-surface-variant mt-1">
                          With {session.counselor_name}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ActivityFeed items={summary.activity} title="Recent Activity" />
            <div className="bg-primary text-on-primary p-md rounded-xl shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-headline-md text-headline-md mb-2">Career Discovery Quiz</h3>
                <p className="font-body-md text-body-md text-on-primary/90">Not sure what path fits you? Take the quiz to get personalized scholarship and career recommendations.</p>
              </div>
              <Link to="/career-quiz" className="mt-6 inline-flex w-fit items-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-primary hover:bg-primary-container">Take the Quiz</Link>
            </div>
          </section>
        </>
      )}
    </>
  )
}
