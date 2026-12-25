import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/ui/Icon'
import Modal from '../../components/ui/Modal'
import OverviewHeader from '../../components/dashboard/OverviewHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import { useAuth } from '../../context/AuthContext'
import { apiGet } from '../../services/apiClient'
import { fetchAllDropoutAssessments, fetchDropoutRiskSummary } from '../../services/dropoutRiskService'
import { FollowUp } from './DropoutRiskAssessment'

const RISK_TOOL = '/dashboard/counselor/dropout-risk'

const LEVEL_LABELS = { BASIC: 'Basic', JHS: 'JHS', SHS: 'SHS', TERTIARY: 'Tertiary' }

const SHORTCUTS = [
  ['My students', '/dashboard/counselor/youth'],
  ['Meetings', '/dashboard/counselor/sessions'],
  ['Messages', '/dashboard/counselor/messages'],
  ['Reports', '/dashboard/counselor/reports'],
]

const levelLabel = (level) => LEVEL_LABELS[level] ?? level

// Mirrors DropoutRiskSummaryView: a model result above threshold, or a
// checklist that recorded warning signs.
function isFlagged(assessment) {
  return assessment.assessment_status === 'MODEL_PREDICTION'
    ? assessment.risk_category === 'ELEVATED'
    : (assessment.observed_circumstances ?? []).length > 0
}

/** Each student's latest assessment that is flagged and has no follow-up yet. */
function needingFollowUp(assessments) {
  const latest = new Map()
  assessments.forEach((a) => {
    if (!latest.has(a.youth)) latest.set(a.youth, a) // list is newest first
  })
  return [...latest.values()].filter((a) => isFlagged(a) && !a.follow_up_recorded_at)
}

function Card({ children, className = '' }) {
  return <section className={`overflow-hidden rounded-3xl border border-outline-variant/50 bg-white ${className}`}>{children}</section>
}

function FollowUpDialog({ assessment, onClose, onSaved }) {
  return (
    <Modal open onClose={onClose} title={assessment.youth_name} size="md">
      <FollowUp assessment={assessment} onSaved={onSaved} />
    </Modal>
  )
}

export default function CounselorOverview() {
  const { user } = useAuth()
  const [roster, setRoster] = useState([])
  const [loadError, setLoadError] = useState('')
  const [summary, setSummary] = useState(null)
  const [assessments, setAssessments] = useState([])
  const [followUpTarget, setFollowUpTarget] = useState(null)
  const firstName = (user?.fullName || 'there').split(' ')[0]

  useEffect(() => {
    apiGet('/counselor-roster/')
      .then(setRoster)
      .catch(() => setLoadError('Could not load your roster right now.'))
  }, [])

  const loadRisk = useCallback(() => {
    fetchDropoutRiskSummary().then(setSummary).catch(() => {})
    fetchAllDropoutAssessments().then(setAssessments).catch(() => {})
  }, [])

  useEffect(loadRisk, [loadRisk])

  const atRisk = roster.filter((r) => ['High', 'Critical'].includes(r.risk_level)).length
  const attendanceRates = roster.map((r) => r.attendance_rate_30d).filter((v) => v !== null && v !== undefined)
  const avgAttendance =
    attendanceRates.length > 0 ? `${(attendanceRates.reduce((sum, v) => sum + v, 0) / attendanceRates.length).toFixed(1)}%` : null
  const openInterventions = roster.reduce((sum, r) => sum + (r.open_interventions_count || 0), 0)

  const attention = useMemo(() => needingFollowUp(assessments), [assessments])

  const levels = summary ? Object.entries(summary.by_education_level) : []
  const totals = summary && {
    assessed: summary.total_assessed,
    with_warning_signs: summary.preliminary_checklists.with_warning_signs,
    elevated: summary.model_predictions.elevated,
    follow_up_recorded: summary.follow_up_recorded,
  }

  const cell = (counts, value, alert) =>
    counts.assessed === 0 ? (
      <span className="text-on-surface-variant">-</span>
    ) : (
      <span className={alert && value > 0 ? 'font-semibold text-[#b3261e]' : ''}>{value}</span>
    )

  return (
    <>
      <OverviewHeader photo="mentor-laptop" focus="55% 35%" title={`Akwaaba, ${firstName}`} description={attention.length ? `${attention.length} ${attention.length === 1 ? 'student needs' : 'students need'} you to follow up.` : 'See how your students are doing.'} to={RISK_TOOL} action="Check on a student" />

      {loadError && <p role="alert" className="mb-4 text-[16px] text-error">{loadError}</p>}

      <section className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <DashboardStatCard icon="health_and_safety" value={atRisk} label="Students at high risk" tone={atRisk ? 'error' : 'primary'} />
        <DashboardStatCard icon="fact_check" value={summary?.total_assessed ?? 0} label="Students checked" />
        <DashboardStatCard icon="handshake" value={openInterventions} label="Getting help now" />
        <DashboardStatCard icon="calendar_today" value={avgAttendance ?? '–'} label={avgAttendance ? 'In school, last 30 days' : 'No attendance written yet'} />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="space-y-6">
          {/* Needs you now */}
          <Card>
            <div className="flex items-center justify-between gap-3 border-b border-[#ecede7] px-5 py-4">
              <h2 className="text-[20px] font-bold text-[#1a2614]">Needs you now</h2>
              {attention.length > 0 && (
                <span className="rounded-md bg-[#fdf3e1] px-2 py-0.5 text-[14px] font-semibold text-[#9c3412]">
                  {attention.length} {attention.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
            {attention.length === 0 ? (
              <p className="flex items-center gap-2 px-5 py-5 text-[15px] text-on-surface-variant">
                <Icon name="check_circle" className="text-[18px] text-primary" />
                All good. No one is waiting for you.
              </p>
            ) : (
              <ul className="divide-y divide-[#ecede7]">
                {attention.map((a) => {
                  const model = a.assessment_status === 'MODEL_PREDICTION'
                  return (
                    <li key={a.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fdf3e1] text-[#9c3412]">
                        <Icon name="error" className="text-[19px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-[#1a2614]">
                          {a.youth_name}: {model ? 'high score' : 'warning signs'} ({levelLabel(a.education_level)})
                        </p>
                        <p className="text-[15px] text-on-surface-variant">You have not written what you did yet</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFollowUpTarget(a)}
                        className="pressable w-fit shrink-0 rounded-full bg-primary px-5 text-[15px] font-semibold text-white hover:bg-[#2b5400] max-sm:w-full"
                      >
                        Write what you did
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          {/* Dropout-risk table */}
          {summary && (
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div>
                  <h2 className="text-[20px] font-bold text-[#1a2614]">Students who may leave school</h2>
                  <p className="text-[15px] text-on-surface-variant">Newest check for each student, by school level</p>
                </div>
                <Link to={RISK_TOOL} className="inline-flex items-center gap-1 text-[15px] font-semibold text-primary hover:underline underline-offset-4">
                  See all <Icon name="arrow_forward" className="text-[17px]" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[14px] sm:text-[15px]">
                  <thead className="align-bottom bg-[#f4f5f0] text-[14px] font-semibold text-on-surface-variant">
                    <tr>
                      <th scope="col" className="py-3 pl-4 pr-1 text-left sm:px-5">Level</th>
                      <th scope="col" className="px-1.5 py-3 sm:px-4 text-right">Checked</th>
                      <th scope="col" className="px-1.5 py-3 sm:px-4 text-right">Warning signs</th>
                      <th scope="col" className="px-1.5 py-3 sm:px-4 text-right">High score</th>
                      <th scope="col" className="py-3 pl-1.5 pr-4 text-right sm:px-5">Followed up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ecede7] text-[#1a2614]">
                    {levels.map(([level, counts]) => {
                      const review = counts.with_warning_signs > 0 || counts.elevated > 0
                      return (
                        <tr key={level} className={review ? 'bg-[#fdf7ec]' : ''}>
                          <th scope="row" className="py-3.5 pl-4 pr-1 text-left sm:px-5 font-semibold">
                            {levelLabel(level)}
                            {review && (
                              <span className="ml-2 rounded-md bg-[#fdf3e1] px-1.5 py-0.5 text-[13px] font-semibold text-[#9c3412]">
                                Review
                              </span>
                            )}
                          </th>
                          <td className="px-1.5 py-3.5 sm:px-4 text-right">{counts.assessed}</td>
                          <td className="px-1.5 py-3.5 sm:px-4 text-right">{cell(counts, counts.with_warning_signs, true)}</td>
                          <td className="px-1.5 py-3.5 sm:px-4 text-right">{cell(counts, counts.elevated, true)}</td>
                          <td className="py-3.5 pl-1.5 pr-4 text-right sm:px-5">{cell(counts, counts.follow_up_recorded ?? 0)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot className="border-t border-[#c9cdbf] bg-[#fafaf7] font-semibold text-[#1a2614]">
                    <tr>
                      <th scope="row" className="py-3.5 pl-4 pr-1 text-left sm:px-5">Total</th>
                      <td className="px-1.5 py-3.5 sm:px-4 text-right">{totals.assessed}</td>
                      <td className={`px-1.5 py-3.5 sm:px-4 text-right ${totals.with_warning_signs > 0 ? 'text-[#b3261e]' : ''}`}>{totals.with_warning_signs}</td>
                      <td className={`px-1.5 py-3.5 sm:px-4 text-right ${totals.elevated > 0 ? 'text-[#b3261e]' : ''}`}>{totals.elevated}</td>
                      <td className="py-3.5 pl-1.5 pr-4 text-right sm:px-5">{totals.follow_up_recorded}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="flex items-start gap-1.5 border-t border-[#ecede7] px-5 py-3.5 text-[14px] text-on-surface-variant">
                <Icon name="info" className="mt-px text-[14px]" />
                Warning signs are a first look. They do not say for sure that a student will leave school.
              </p>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <h2 className="border-b border-[#ecede7] px-5 py-4 text-[20px] font-bold text-[#1a2614]">Go to</h2>
            <ul className="divide-y divide-[#ecede7]">
              {SHORTCUTS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="flex items-center justify-between px-5 py-3.5 text-[15px] text-[#1a2614] transition-colors hover:bg-[#fafaf7]">
                    {label}
                    <Icon name="chevron_right" className="text-[20px] text-on-surface-variant" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <section className="rounded-2xl bg-[#eceee6] p-5">
            <h2 className="text-[15px] font-semibold text-[#1a2614]">What the words mean</h2>
            <ul className="mt-3 space-y-2.5 text-[15px] text-[#3a4232]">
              <li className="flex gap-2.5">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#e08a1e]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-[#1a2614]">Warning signs:</strong> things you noticed. Talk about them with the student.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2d5a0e]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-[#1a2614]">High score:</strong> the computer check says this student may leave school.</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      {followUpTarget && (
        <FollowUpDialog
          assessment={followUpTarget}
          onClose={() => setFollowUpTarget(null)}
          onSaved={() => {
            loadRisk()
            setTimeout(() => setFollowUpTarget(null), 900)
          }}
        />
      )}
    </>
  )
}
