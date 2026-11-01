import { useEffect, useMemo, useState } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import Button from '../../components/ui/Button'
import Icon from '../../components/ui/Icon'
import { apiGet } from '../../services/apiClient'
import { fetchDropoutModelStatus, predictDropoutRisk, recordDropoutFollowUp } from '../../services/dropoutRiskService'

const LEVELS = [
  { value: 'BASIC', label: 'Basic School' },
  { value: 'JHS', label: 'JHS' },
  { value: 'SHS', label: 'SHS' },
  { value: 'TERTIARY', label: 'Tertiary' },
]

const COMMON = [
  ['age', 'Age', 'number'], ['class_level', 'Class or level', 'text'],
  ['attendance_rate', 'Attendance rate (%)', 'number'], ['average_score', 'Average academic score', 'number'],
  ['previous_academic_performance', 'Previous academic performance', 'number'],
]

const FIELD_GROUPS = {
  BASIC: [
    { title: 'Student profile', fields: COMMON },
    { title: 'Learning and support', fields: [['days_absent', 'Days absent', 'number'], ['assignment_completion', 'Homework or assignment completion (%)', 'number'], ['parent_guardian_support', 'Parent or guardian support', 'choice', ['High', 'Medium', 'Low', 'None']], ['school_engagement', 'School engagement', 'choice', ['High', 'Medium', 'Low']]] },
    { title: 'Barriers and wellbeing', fields: [['financial_difficulty', 'Financial difficulty', 'boolean'], ['distance_transport_difficulty', 'Distance or transport difficulty', 'boolean'], ['repeated_class', 'Repeated class', 'boolean'], ['disciplinary_incidents', 'Disciplinary incidents', 'number']] },
  ],
  JHS: [
    { title: 'Student profile', fields: COMMON },
    { title: 'Learning and support', fields: [['failed_subjects', 'Failed subjects', 'number'], ['days_absent', 'Days absent', 'number'], ['assignment_completion', 'Assignment completion (%)', 'number'], ['parent_guardian_support', 'Parent or guardian support', 'choice', ['High', 'Medium', 'Low', 'None']], ['school_engagement', 'School engagement', 'choice', ['High', 'Medium', 'Low']], ['study_hours', 'Study hours per week', 'number']] },
    { title: 'Barriers and plans', fields: [['repeated_class', 'Repeated class', 'boolean'], ['financial_difficulty', 'Financial difficulty', 'boolean'], ['fee_difficulty', 'Fee difficulty', 'boolean'], ['distance_transport_difficulty', 'Distance or transport difficulty', 'boolean'], ['disciplinary_incidents', 'Disciplinary incidents', 'number'], ['intention_to_continue_education', 'Intention to continue education', 'choice', ['Yes', 'Unsure', 'No']]] },
  ],
  SHS: [
    { title: 'Student profile', fields: [...COMMON.slice(0, 1), ['class_level', 'SHS level', 'text'], ['programme', 'Programme', 'text'], ...COMMON.slice(2)] },
    { title: 'Learning and support', fields: [['failed_subjects', 'Failed subjects', 'number'], ['assignment_completion', 'Assignment completion (%)', 'number'], ['parent_guardian_support', 'Parent or guardian support', 'choice', ['High', 'Medium', 'Low', 'None']], ['school_engagement', 'School engagement', 'choice', ['High', 'Medium', 'Low']], ['study_hours', 'Study hours per week', 'number'], ['internet_access', 'Internet access', 'boolean'], ['device_access', 'Device access', 'boolean']] },
    { title: 'Barriers and plans', fields: [['repeated_class', 'Repeated class', 'boolean'], ['financial_difficulty', 'Financial difficulty', 'boolean'], ['fee_difficulty', 'Fee difficulty', 'boolean'], ['accommodation_difficulty', 'Accommodation difficulty', 'boolean'], ['transport_difficulty', 'Transport difficulty', 'boolean'], ['disciplinary_incidents', 'Disciplinary incidents', 'number'], ['intention_to_continue_education', 'Intention to continue education', 'choice', ['Yes', 'Unsure', 'No']]] },
  ],
  TERTIARY: [
    { title: 'Student profile', fields: [...COMMON.slice(0, 1), ['class_level', 'Level', 'text'], ['programme', 'Programme', 'text'], ['cwa_cgpa', 'Current CWA or CGPA', 'number'], ['previous_semester_cwa_cgpa', 'Previous semester CWA or CGPA', 'number'], ['attendance_rate', 'Attendance rate (%)', 'number']] },
    { title: 'Academic progress', fields: [['failed_courses', 'Failed courses', 'number'], ['repeated_courses', 'Repeated courses', 'number'], ['assignment_completion', 'Assignment completion (%)', 'number'], ['academic_probation', 'Academic probation', 'boolean'], ['school_engagement', 'School engagement', 'choice', ['High', 'Medium', 'Low']], ['study_hours', 'Study hours per week', 'number']] },
    { title: 'Life and continuation plans', fields: [['fee_difficulty', 'Fee difficulty', 'boolean'], ['financial_difficulty', 'Financial difficulty', 'boolean'], ['accommodation_difficulty', 'Accommodation difficulty', 'boolean'], ['employment_status', 'Employment status', 'choice', ['Not employed', 'Part-time', 'Full-time']], ['working_hours_per_week', 'Working hours per week', 'number'], ['internet_access', 'Internet access', 'boolean'], ['device_access', 'Device access', 'boolean'], ['intention_to_continue_education', 'Intention to continue education', 'choice', ['Yes', 'Unsure', 'No']]] },
  ],
}

function inputClasses() {
  return 'w-full rounded-lg border border-outline-variant bg-surface px-3 py-3 text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'
}

// What produced an assessment. Only MODEL_PREDICTION carries an estimate.
const STATUS = {
  MODEL_PREDICTION: {
    badge: 'Approved model',
    icon: 'verified',
    tone: 'bg-secondary-container text-on-secondary-container',
    levelHint: 'Approved model estimate',
  },
  PRELIMINARY_HEURISTIC: {
    badge: 'Preliminary checklist',
    icon: 'checklist',
    tone: 'bg-tertiary-fixed text-on-tertiary-fixed',
    levelHint: 'Preliminary checklist, no validated model yet',
  },
  UNAVAILABLE: {
    badge: 'Unavailable',
    icon: 'block',
    tone: 'bg-error-container text-on-error-container',
    levelHint: 'Assessment unavailable',
  },
}

function StatusBadge({ status }) {
  const info = STATUS[status] || STATUS.UNAVAILABLE
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${info.tone}`}>
      <Icon name={info.icon} className="text-base" />
      {info.badge}
    </span>
  )
}

function formatCi(intervals, key) {
  const ci = intervals?.[key]
  return ci ? ` (95% CI ${ci.low} to ${ci.high})` : ''
}

function ModelDetails({ model }) {
  const metrics = model.metrics || {}
  const ci = metrics.confidence_intervals_95
  const rows = [
    ['Model', `${model.model_id} (${model.model_type.replaceAll('_', ' ')})`],
    ['Training dataset', `${model.dataset_version}, trained ${model.trained_at?.slice(0, 10)}`],
    ['Prediction horizon', `Confirmed withdrawal within ${model.prediction_horizon_days} days`],
    ['Validation', model.validation_description],
    ['ROC-AUC on held-out records', `${metrics.roc_auc}${formatCi(ci, 'roc_auc')}`],
    ['PR-AUC on held-out records', `${metrics.pr_auc}${formatCi(ci, 'pr_auc')}`],
    ['Recall at follow-up threshold', `${metrics.recall_at_threshold}${formatCi(ci, 'recall')}`],
    ['Precision at follow-up threshold', `${metrics.precision_at_threshold}${formatCi(ci, 'precision')}`],
    ['Brier score', metrics.brier_score],
  ]
  return (
    <details className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
      <summary className="cursor-pointer font-bold text-on-surface">Model and evaluation details</summary>
      <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[14rem_1fr]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-bold text-on-surface-variant">{label}</dt>
            <dd className="text-on-surface">{value ?? '-'}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

export function FollowUp({ assessment, onSaved }) {
  const [notes, setNotes] = useState(assessment.counselor_notes || '')
  const [appropriate, setAppropriate] = useState(
    assessment.intervention_appropriate === null || assessment.intervention_appropriate === undefined
      ? ''
      : String(assessment.intervention_appropriate),
  )
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      await recordDropoutFollowUp(assessment.id, {
        counselorNotes: notes,
        interventionAppropriate: appropriate === '' ? null : appropriate === 'true',
      })
      setMessage('Follow-up saved.')
      onSaved?.()
    } catch (err) {
      setMessage(err.message || 'Could not save the follow-up.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl bg-surface-container-low p-6">
      <div>
        <h3 className="font-headline-md text-headline-md font-bold text-on-surface">Your follow-up</h3>
        <p className="mt-1 text-sm text-on-surface-variant">
          Record context the indicators cannot capture, and whether the suggested support was appropriate.
        </p>
      </div>
      <label className="block space-y-2 text-sm font-bold text-on-surface">
        Counsellor notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          maxLength={5000}
          className={inputClasses()}
        />
      </label>
      <label className="block space-y-2 text-sm font-bold text-on-surface">
        Was the suggested support appropriate?
        <select value={appropriate} onChange={(event) => setAppropriate(event.target.value)} className={inputClasses()}>
          <option value="">Not decided yet</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" icon={saving ? 'progress_activity' : 'save'} disabled={saving}>
          {saving ? 'Saving...' : 'Save follow-up'}
        </Button>
        {message && <p className="text-sm text-on-surface-variant" role="status">{message}</p>}
      </div>
    </form>
  )
}

function IndicatorList({ title, note, items, icon, iconClass }) {
  return (
    <div className="rounded-2xl bg-surface-container-low p-6">
      <h3 className="font-headline-md text-headline-md font-bold text-on-surface">{title}</h3>
      {note && <p className="mt-1 text-sm text-on-surface-variant">{note}</p>}
      {items.length === 0 ? (
        <p className="mt-4 text-on-surface-variant">None recorded.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.label} className="flex gap-2 text-on-surface-variant">
              <Icon name={icon} className={iconClass} />
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function RiskResult({ result, onReset }) {
  const status = result.assessment_status
  const isModel = status === 'MODEL_PREDICTION'
  const elevated = result.risk_category === 'ELEVATED'

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-primary">
            {status === 'UNAVAILABLE' ? 'No assessment produced' : 'Assessment recorded'}
          </p>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">Dropout Risk Assessment</h2>
          <div className="mt-2"><StatusBadge status={status} /></div>
        </div>
        <Button variant="outline" icon="restart_alt" onClick={onReset}>New assessment</Button>
      </div>

      <p className={`rounded-xl p-4 text-sm ${STATUS[status]?.tone || ''}`} role="status">{result.status_message}</p>

      {status === 'UNAVAILABLE' ? null : (
        <>
          {isModel && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl bg-surface-container-lowest p-6 shadow-sm">
                <p className="text-sm text-on-surface-variant">
                  Estimated chance of confirmed withdrawal within {result.prediction_horizon_days} days
                </p>
                <p className="mt-2 text-5xl font-bold text-on-surface">{Math.round(result.risk_probability * 100)}%</p>
                <p className="mt-3 text-xs text-on-surface-variant">
                  A calibrated estimate from historical patterns, not a certainty about this student.
                </p>
              </div>
              <div className={`rounded-2xl p-6 ${elevated ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-secondary-container'}`}>
                <p className="text-sm font-bold uppercase tracking-widest">Follow-up threshold</p>
                <p className="mt-3 text-2xl font-bold">{elevated ? 'At or above threshold' : 'Below threshold'}</p>
                <p className="mt-3 text-sm">
                  {elevated
                    ? 'The model suggests prioritising a supportive follow-up with this student.'
                    : 'The model does not flag this student, but your own judgement still applies.'}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            {isModel && result.contributing_indicators.length > 0 && (
              <IndicatorList
                title="Indicators raising the estimate"
                note="Statistical associations in this model, not causes of this student's situation."
                items={result.contributing_indicators}
                icon="trending_up"
                iconClass="text-tertiary"
              />
            )}
            <IndicatorList
              title={isModel ? 'Circumstances recorded' : 'Warning signs recorded'}
              note={isModel
                ? 'Recorded facts used to tailor the suggested support.'
                : 'From fixed checklist rules that have not been validated against student outcomes.'}
              items={result.observed_circumstances}
              icon="info"
              iconClass="text-on-surface-variant"
            />
            <div className="rounded-2xl bg-surface-container-low p-6">
              <h3 className="font-headline-md text-headline-md font-bold text-on-surface">Suggested support</h3>
              <ul className="mt-4 space-y-3">
                {result.recommendations.map((item) => (
                  <li key={item} className="flex gap-2 text-on-surface-variant">
                    <Icon name="check_circle" className="text-primary" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
            <h3 className="font-bold text-on-surface">Limitations</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-on-surface-variant">
              {result.limitations.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>

          {isModel && result.model && <ModelDetails model={result.model} />}
          {result.id && <FollowUp assessment={result} />}
        </>
      )}
    </section>
  )
}

export default function DropoutRiskAssessment() {
  const [roster, setRoster] = useState([])
  const [level, setLevel] = useState('')
  const [youthId, setYouthId] = useState('')
  const [step, setStep] = useState(0)
  const [values, setValues] = useState({})
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [levelStatus, setLevelStatus] = useState({})
  const groups = useMemo(() => FIELD_GROUPS[level] || [], [level])

  useEffect(() => { apiGet('/counselor-roster/').then(setRoster).catch(() => setError('Could not load assigned students.')) }, [])
  useEffect(() => { fetchDropoutModelStatus().then((data) => setLevelStatus(data.levels || {})).catch(() => {}) }, [])

  const update = (name, value) => setValues((current) => ({ ...current, [name]: value }))
  const chooseLevel = (value) => { setLevel(value); setValues({}); setStep(1); setError('') }
  const submit = async (event) => {
    event.preventDefault()
    if (!youthId) return setError('Select the student being assessed.')
    setLoading(true); setError('')
    try { setResult(await predictDropoutRisk({ youthId, educationLevel: level, data: values })) }
    catch (err) { setError(err.message || 'The assessment could not be generated.') }
    finally { setLoading(false) }
  }
  const reset = () => { setResult(null); setLevel(''); setValues({}); setStep(0); setError('') }

  return <>
    <DashboardPageHeader title="Dropout Risk Assessment" description="Use level-specific early-warning indicators to plan timely student support." />
    {result ? <RiskResult result={result} onReset={reset} /> : <form onSubmit={submit} className="space-y-6">
      <div className="flex items-center gap-2 text-sm font-bold text-on-surface-variant"><span className="rounded-full bg-primary px-3 py-1 text-on-primary">Step {step + 1} of 4</span><span>{step === 0 ? 'Choose educational level' : 'Complete the student profile'}</span></div>
      {error && <p className="rounded-lg bg-error-container p-3 text-error">{error}</p>}
      {step === 0 && <section className="grid gap-4 sm:grid-cols-2">{LEVELS.map((item) => <button type="button" key={item.value} onClick={() => chooseLevel(item.value)} className="rounded-2xl border-2 border-outline-variant bg-surface-container-lowest p-6 text-left transition hover:border-primary hover:shadow-md"><span className="text-2xl font-bold text-on-surface">{item.label}</span><span className="mt-2 block text-sm text-on-surface-variant">{STATUS[levelStatus[item.value]?.status]?.levelHint || 'Tailored early-warning questions'}</span></button>)}</section>}
      {step > 0 && <>
        {levelStatus[level] && <p className={`rounded-xl p-4 text-sm ${STATUS[levelStatus[level].status]?.tone || ''}`}>{levelStatus[level].status === 'MODEL_PREDICTION' ? `This level uses an approved model (${levelStatus[level].model.model_id}), evaluated on held-out historical records.` : levelStatus[level].status === 'PRELIMINARY_HEURISTIC' ? 'No validated model is approved for this level yet. You will get a preliminary warning-sign checklist, not a risk prediction.' : 'Assessments are unavailable for this level right now.'}</p>}
        <section className="rounded-2xl bg-surface-container-lowest p-5 shadow-sm"><label className="block font-bold text-on-surface" htmlFor="student">Student being assessed</label><select id="student" value={youthId} onChange={(event) => setYouthId(event.target.value)} className={`${inputClasses()} mt-2`}><option value="">Select an assigned student</option>{roster.map((student) => <option key={student.id} value={student.id}>{student.full_name}</option>)}</select></section>
        <section className="grid gap-6 rounded-2xl bg-surface-container-lowest p-5 shadow-sm md:grid-cols-2">{groups[step - 1]?.fields.map(([name, label, type, options]) => <label key={name} className="space-y-2 text-sm font-bold text-on-surface">{label}<span className="text-error"> *</span>{type === 'boolean' ? <select value={values[name] ?? ''} onChange={(event) => update(name, event.target.value === 'true')} className={inputClasses()}><option value="">Select yes or no</option><option value="true">Yes</option><option value="false">No</option></select> : type === 'choice' ? <select value={values[name] || ''} onChange={(event) => update(name, event.target.value)} className={inputClasses()}><option value="">Select an option</option>{options.map((option) => <option key={option}>{option}</option>)}</select> : <input required value={values[name] ?? ''} onChange={(event) => update(name, event.target.value)} type={type} className={inputClasses()} />}</label>)}</section>
        <div className="flex justify-between gap-3">{step > 1 ? <Button type="button" variant="outline" icon="arrow_back" iconPosition="left" onClick={() => setStep(step - 1)}>Back</Button> : <Button type="button" variant="outline" icon="arrow_back" iconPosition="left" onClick={() => setStep(0)}>Change level</Button>}{step < 3 ? <Button type="button" icon="arrow_forward" onClick={() => setStep(step + 1)}>Continue</Button> : <Button type="submit" icon={loading ? 'progress_activity' : 'assessment'} disabled={loading}>{loading ? 'Generating...' : 'Generate assessment'}</Button>}</div>
      </>}
    </form>}
  </>
}