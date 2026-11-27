const published = (value) => value || 'Not published in this listing'

export default function ProgrammeOfferings({ course }) {
  if (!course.offerings?.length) return null
  return (
    <details className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-emerald-900">Study options & published requirements ({course.offerings.length})</summary>
      <div className="mt-4 space-y-5">
        {course.offerings.map((offering) => (
          <section key={offering.id} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 text-sm">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['Qualification', course.qualification], ['Faculty', course.faculty], ['Department', course.department], ['Campus', offering.campus], ['Study mode', offering.study_mode],
                ['Entry route', offering.entry_route], ['Duration', offering.duration], ['Admission year', offering.admission_year],
                ['Minimum eligibility aggregate', offering.minimum_aggregate], ['Competitive programme cut-off', offering.competitive_cutoff],
                ['Specialisations', offering.specialisations?.join('; ')],
              ].map(([label, value]) => <div key={label}><dt className="text-xs text-stone-500">{label}</dt><dd className="mt-1 text-stone-900">{published(value)}</dd></div>)}
            </dl>
            <p className="whitespace-pre-line"><strong>Entry requirements:</strong> {published(offering.entry_requirements)}</p>
            <p className="whitespace-pre-line"><strong>Required subjects:</strong> {published(offering.required_subjects)}</p>
            <p className="text-xs text-stone-500">Checked: {offering.last_checked_at ? new Date(offering.last_checked_at).toLocaleDateString('en-GB') : 'Not published'}. Minimum eligibility is separate from selection cut-offs; neither guarantees admission.</p>
            <ul className="space-y-1 text-xs">{offering.source_urls?.filter((url) => /^https?:\/\//i.test(url)).map((url) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-emerald-800 underline">{url}</a></li>)}</ul>
          </section>
        ))}
      </div>
    </details>
  )
}
