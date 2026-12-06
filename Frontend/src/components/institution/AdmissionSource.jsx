// `hideTuition`: the programme card shows tuition on its own line already.
export default function AdmissionSource({ course, hideTuition = false }) {
  const recorded = course.cutoff_source_kind && course.cutoff_source_kind !== 'unrecorded' && course.cutoff_source_name
  const url = /^https:\/\//i.test(course.cutoff_source_url || '') ? course.cutoff_source_url : null
  return (
    <details className="space-y-1 text-xs leading-relaxed text-on-surface-variant">
      <summary className="cursor-pointer font-semibold text-primary">{recorded ? 'Admission source & notes' : 'Source review needed'}</summary>
      <p>{recorded ? `Source: ${course.cutoff_source_name}` : 'Cut-off source not recorded. This figure has not been verified against a recorded source.'}</p>
      {!course.cutoff_point && recorded && <p>The source provides program or entry guidance; no individual program cut-off is recorded here.</p>}
      {recorded && course.cutoff_source_kind === 'document' && <p>Transcribed from a supplied document; independent verification is not recorded.</p>}
      {recorded && url && <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-2">Check the institution’s admissions source</a>}
      {course.verification_notes && course.verification_status !== 'unreviewed' && (
        <p><span className="font-semibold text-[#14231a]">From the official source: </span>{course.verification_notes}</p>
      )}
      {hideTuition ? null : course.tuition_fee ? (
        <p>
          <span className="font-semibold text-[#14231a]">Tuition: </span>{course.tuition_fee}
          {course.tuition_academic_year && ` (${course.tuition_academic_year})`}
          {/^https:\/\//i.test(course.tuition_source_url || '') && (
            <> · <a href={course.tuition_source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-2">fee schedule</a></>
          )}
        </p>
      ) : (course.unverified_fields || []).includes('tuition_fee') && (
        <p><span className="font-semibold text-[#14231a]">Tuition: </span>not published in the official source. Confirm fees with the institution.</p>
      )}
      {course.last_verified_at && course.verification_status !== 'unreviewed' && (
        <p>Checked against the source on {new Date(course.last_verified_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      )}
      <p>Admission depends on the applicable year, applicant category, and full entry requirements. A cut-off is not an admission guarantee.</p>
    </details>
  )
}
