import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/ui/Icon'
import { useAuth } from '../../context/AuthContext'
import { apiGet } from '../../services/apiClient'
import { fetchAllDropoutAssessments, fetchDropoutRiskSummary } from '../../services/dropoutRiskService'
import { FollowUp } from './DropoutRiskAssessment'

const RISK_TOOL = '/dashboard/counselor/dropout-risk'

const LEVEL_LABELS = { BASIC: 'Basic', JHS: 'JHS', SHS: 'SHS', TERTIARY: 'Tertiary' }

const SHORTCUTS = [
  ['Assigned youth', '/dashboard/counselor/youth'],
  ['Counseling sessions', '/dashboard/counselor/sessions'],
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

function Stat({ label, value, caption }) {
  const empty = value === null || value === undefined
  return (
    <div className="px-5 py-4">
      <p className="text-sm text-[#3a4232]">{label}</p>
      {empty ? (
        <span className="my-4 block h-1 w-7 rounded-full bg-[#b9bfae]" aria-label="No data" />
      ) : (
        <p className="mt-1 font-headline-lg text-[30px] font-bold leading-tight text-[#1a2614]">{value}</p>
      )}
      <p className="mt-1 text-[13px] text-on-surface-variant">{caption}</p>
    </div>
  )
}

function Card({ children, className = '' }) {
  return <section className={`overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white ${className}`}>{children}</section>
}

function FollowUpDialog({ assessment, onClose, onSaved }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1a2614]/40 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Record follow-up for ${assessment.youth_name}`}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ecede7] px-6 py-4">
          <div>
            <p className="font-semibold text-[#1a2614]">{assessment.youth_name}</p>
            <p className="text-sm text-on-surface-variant">{levelLabel(assessment.education_level)} assessment</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-on-surface-variant hover:bg-[#f4f5f0]">
            <Icon name="close" />
          </button>
        </div>
        <div className="p-4">
          <FollowUp assessment={assessment} onSaved={onSaved} />
        </div>
      </div>
    </div>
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
  const todayLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  const cell = (counts, value, alert) =>
    counts.assessed === 0 ? (
      <span className="text-on-surface-variant">-</span>
    ) : (
      <span className={alert && value > 0 ? 'font-semibold text-[#b3261e]' : ''}>{value}</span>
    )

  return (
    <>
      <header className="overview-header mb-8">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Counsellor overview</p>
          <p className="text-sm text-on-surface-variant">{todayLabel}</p>
          <h1 className="mt-1 font-headline-lg text-[32px] font-bold leading-tight tracking-[-0.02em] text-[#1a2614] md:text-[36px]">
            Akwaaba, {firstName}
          </h1>
          <p className="mt-1 text-[15px] text-on-surface-variant">Prioritize follow-ups, understand your caseload, and connect students with the support they need.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to={RISK_TOOL}
            className="inline-flex items-center rounded-xl border border-[#d5d9cc] bg-white px-4 py-2.5 text-sm font-medium text-[#1a2614] transition-colors hover:bg-[#f4f5f0]"
          >
            Open assessment tool
          </Link>
          <Link
            to={RISK_TOOL}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2d5a0e] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#244a0b]"
          >
            <Icon name="add" className="text-[18px]" />
            New risk assessment
          </Link>
        </div>
      </header>

      {loadError && <p className="mb-4 text-sm text-error">{loadError}</p>}

      <Card className="mb-6 grid grid-cols-1 divide-y divide-[#ecede7] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <Stat
          label="Students needing attention"
          value={atRisk}
          caption={atRisk ? 'Flagged as high or critical risk' : 'No students flagged right now'}
        />
        <Stat label="Assessments completed" value={summary?.total_assessed ?? 0} caption="Across your assigned students" />
        <Stat
          label="Open support interventions"
          value={openInterventions}
          caption={openInterventions ? 'Across your caseload' : 'No open interventions'}
        />
        <Stat
          label="Avg. attendance · 30 days"
          value={avgAttendance}
          caption={avgAttendance ? `${attendanceRates.length} students with records` : 'No attendance recorded yet'}
        />
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="space-y-6">
          {/* Needs your attention */}
          <Card>
            <div className="flex items-center justify-between gap-3 border-b border-[#ecede7] px-5 py-4">
              <h2 className="text-[17px] font-semibold text-[#1a2614]">Needs your attention</h2>
              {attention.length > 0 && (
                <span className="rounded-md bg-[#fdf3e1] px-2 py-0.5 text-xs font-semibold text-[#9c3412]">
                  {attention.length} {attention.length === 1 ? 'item' : 'items'}
                </span>
              )}
            </div>
            {attention.length === 0 ? (
              <p className="flex items-center gap-2 px-5 py-5 text-sm text-on-surface-variant">
                <Icon name="check_circle" className="text-[18px] text-primary" />
                Nothing needs a follow-up right now.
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
                          {levelLabel(a.education_level)} {model ? 'model result is above threshold' : 'checklist shows warning signs'}
                        </p>
                        <p className="text-sm text-on-surface-variant">No follow-up recorded yet · {a.youth_name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFollowUpTarget(a)}
                        className="w-fit shrink-0 rounded-xl bg-[#1a2614] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2b3a22]"
                      >
                        Record follow-up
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
                  <h2 className="text-[17px] font-semibold text-[#1a2614]">Dropout-risk early warning</h2>
                  <p className="text-sm text-on-surface-variant">Latest assessments by school level</p>
                </div>
                <Link to={RISK_TOOL} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline underline-offset-4">
                  View all assessments <Icon name="arrow_forward" className="text-[17px]" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead className="bg-[#f4f5f0] text-[13px] font-semibold uppercase tracking-[0.06em] text-on-surface-variant">
                    <tr>
                      <th scope="col" className="px-5 py-3 text-left">Level</th>
                      <th scope="col" className="px-4 py-3 text-right">Assessed</th>
                      <th scope="col" className="px-4 py-3 text-right">Checklist warnings</th>
                      <th scope="col" className="px-4 py-3 text-right">Model above threshold</th>
                      <th scope="col" className="px-5 py-3 text-right">Follow-up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ecede7] text-[#1a2614]">
                    {levels.map(([level, counts]) => {
                      const review = counts.with_warning_signs > 0 || counts.elevated > 0
                      return (
                        <tr key={level} className={review ? 'bg-[#fdf7ec]' : ''}>
                          <th scope="row" className="px-5 py-3.5 text-left font-semibold">
                            {levelLabel(level)}
                            {review && (
                              <span className="ml-2 rounded-md bg-[#fdf3e1] px-1.5 py-0.5 text-[13px] font-semibold text-[#9c3412]">
                                Review
                              </span>
                            )}
                          </th>
                          <td className="px-4 py-3.5 text-right">{counts.assessed}</td>
                          <td className="px-4 py-3.5 text-right">{cell(counts, counts.with_warning_signs, true)}</td>
                          <td className="px-4 py-3.5 text-right">{cell(counts, counts.elevated, true)}</td>
                          <td className="px-5 py-3.5 text-right">{cell(counts, counts.follow_up_recorded ?? 0)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot className="border-t border-[#c9cdbf] bg-[#fafaf7] font-semibold text-[#1a2614]">
                    <tr>
                      <th scope="row" className="px-5 py-3.5 text-left">Total</th>
                      <td className="px-4 py-3.5 text-right">{totals.assessed}</td>
                      <td className={`px-4 py-3.5 text-right ${totals.with_warning_signs > 0 ? 'text-[#b3261e]' : ''}`}>{totals.with_warning_signs}</td>
                      <td className={`px-4 py-3.5 text-right ${totals.elevated > 0 ? 'text-[#b3261e]' : ''}`}>{totals.elevated}</td>
                      <td className="px-5 py-3.5 text-right">{totals.follow_up_recorded}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p className="flex items-start gap-1.5 border-t border-[#ecede7] px-5 py-3.5 text-xs text-on-surface-variant">
                <Icon name="info" className="mt-px text-[14px]" />
                Checklist results are preliminary warning signs, not risk predictions; only approved-model results are compared with a
                threshold.
              </p>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <h2 className="border-b border-[#ecede7] px-5 py-4 text-[17px] font-semibold text-[#1a2614]">Shortcuts</h2>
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
            <h2 className="text-[15px] font-semibold text-[#1a2614]">Reading the results</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#3a4232]">
              <li className="flex gap-2.5">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#e08a1e]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-[#1a2614]">Checklist:</strong> early warning signs to discuss with the student.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2d5a0e]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-[#1a2614]">Model:</strong> approved risk score, compared with a threshold.
                </span>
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
