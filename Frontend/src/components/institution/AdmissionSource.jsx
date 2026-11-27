export default function AdmissionSource({ course }) {
  const recorded = course.cutoff_source_kind && course.cutoff_source_kind !== 'unrecorded' && course.cutoff_source_name
  const url = /^https:\/\//i.test(course.cutoff_source_url || '') ? course.cutoff_source_url : null
  return (
    <details className="space-y-1 text-xs leading-relaxed text-stone-600">
      <summary className="cursor-pointer font-semibold text-emerald-800">{recorded ? 'Admission source & notes' : 'Source review needed'}</summary>
      <p>{recorded ? `Source: ${course.cutoff_source_name}` : 'Cut-off source not recorded. This figure has not been verified against a recorded source.'}</p>
      {!course.cutoff_point && recorded && <p>The source provides program or entry guidance; no individual program cut-off is recorded here.</p>}
      {recorded && course.cutoff_source_kind === 'document' && <p>Transcribed from a supplied document; independent verification is not recorded.</p>}
      {recorded && url && <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-800 underline underline-offset-2">Check the institution’s admissions source</a>}
      <p>Admission depends on the applicable year, applicant category, and full entry requirements. A cut-off is not an admission guarantee.</p>
    </details>
  )
}
