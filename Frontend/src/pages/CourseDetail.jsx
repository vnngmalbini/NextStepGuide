import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  DetailBanner,
  DetailColumns,
  DetailContainer,
  DetailSection,
  DetailStatus,
  HelpCard,
  LINK_LIST,
  LinkRow,
  SideCard,
} from '../components/career/DetailPage'
import Icon from '../components/ui/Icon'
import NextStep from '../components/ui/NextStep'
import { apiGet } from '../services/apiClient'

const LEVEL_LABELS = {
  certificate: 'Certificate',
  diploma: 'Diploma',
  hnd: 'HND',
  bachelors: "Bachelor's Degree",
  masters: "Master's Degree",
}

function Fact({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <Icon name={icon} className="mt-0.5 text-xl text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-label-md text-on-surface-variant">{label}</p>
        <p className="break-words font-label-lg text-base text-on-surface">{value}</p>
      </div>
    </div>
  )
}

export default function CourseDetail() {
  const { courseId } = useParams()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    apiGet(`/courses/${courseId}/`)
      .then(setCourse)
      .catch(() => setLoadError("We couldn't load this course. It may have been removed."))
      .finally(() => setLoading(false))
  }, [courseId])

  const fieldLink = course ? `/career-fields/${course.career_path.id}` : '/career-quiz'

  return (
    <DetailContainer backTo={fieldLink} backLabel={course ? course.career_path.title : 'courses'}>
      {loading ? (
        <DetailStatus>Loading course…</DetailStatus>
      ) : loadError || !course ? (
        <DetailStatus>{loadError || 'Course not found.'}</DetailStatus>
      ) : (
        <>
          <DetailBanner
            eyebrow={[course.career_path.title, LEVEL_LABELS[course.level] || course.level].filter(Boolean).join(' · ')}
            title={course.title}
            icon="school"
          >
            <p className="flex items-center gap-2">
              <Icon name="account_balance" className="text-xl text-inverse-primary" aria-hidden="true" />
              {course.institution.id ? (
                <Link to={`/institutions/${course.institution.id}`} className="hover:underline font-semibold">
                  {course.institution.name}
                </Link>
              ) : (
                <span>{course.institution.name}</span>
              )}
              {course.institution.region && ` · ${course.institution.region}`}
            </p>
          </DetailBanner>

          <DetailColumns
            aside={
              <>
                <SideCard title="Course facts">
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Icon name="account_balance" className="mt-0.5 text-xl text-primary" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-label-md text-on-surface-variant">Institution</p>
                        {course.institution.id ? (
                          <Link
                            to={`/institutions/${course.institution.id}`}
                            className="break-words font-label-lg text-base text-primary hover:underline font-semibold"
                          >
                            {course.institution.name}
                          </Link>
                        ) : (
                          <p className="break-words font-label-lg text-base text-on-surface">{course.institution.name}</p>
                        )}
                      </div>
                    </div>
                    {course.faculty && <Fact icon="domain" label="Faculty / College" value={course.faculty} />}
                    {course.institution.region && (
                      <Fact icon="location_on" label="Region" value={course.institution.region} />
                    )}
                    {course.level && (
                      <Fact icon="workspace_premium" label="Level" value={LEVEL_LABELS[course.level] || course.level} />
                    )}
                    {course.duration && <Fact icon="schedule" label="Duration" value={course.duration} />}
                    {course.cutoff_point && (
                      <Fact
                        icon="verified"
                        label="Cut-off Point"
                        value={`Aggregate ${course.cutoff_point} (${course.cutoff_point_year || 'Latest'})`}
                      />
                    )}
                  </div>
                  {course.institution.id && (
                    <Link
                      to={`/institutions/${course.institution.id}`}
                      className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full border border-primary/40 bg-emerald-50/50 px-5 font-label-lg text-label-lg text-primary hover:bg-emerald-100/70 transition-colors"
                    >
                      <Icon name="school" className="text-lg" aria-hidden="true" />
                      View All Programs at School
                    </Link>
                  )}
                  {course.institution.application_url && (
                    <a
                      href={course.institution.application_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-on-primary-fixed-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      Official Admissions Portal
                      <Icon name="open_in_new" className="text-lg" aria-hidden="true" />
                    </a>
                  )}
                </SideCard>
                <HelpCard />
              </>
            }
          >
            {course.description && (
              <DetailSection icon="info" title="About this course">
                <p className="text-body-lg leading-relaxed text-on-surface-variant">{course.description}</p>
              </DetailSection>
            )}

            {course.cutoff_point && (
              <DetailSection icon="analytics" title="Cut-off Point & Admission Standards">
                <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950 text-base">
                      Required Cut-off: Aggregate {course.cutoff_point}
                    </span>
                    {course.cutoff_point_year && (
                      <span className="text-xs font-semibold text-amber-800 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
                        {course.cutoff_point_year}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-amber-900/80 leading-relaxed">
                    {course.cutoff_point_system ||
                      'WASSCE Aggregate (Best 3 Core subjects + Best 3 Electives). Lower aggregate scores reflect higher academic competitiveness.'}
                  </p>
                </div>
              </DetailSection>
            )}

            {(course.core_requirements || course.elective_requirements || course.additional_requirements || course.entry_requirements) && (
              <DetailSection icon="checklist" title="Entry & Subject Requirements">
                <div className="space-y-3">
                  {course.core_requirements && (
                    <div className="bg-white p-3.5 rounded-xl border border-stone-200">
                      <span className="font-bold text-stone-900 block text-sm mb-1">Core Subjects Requirement:</span>
                      <p className="text-stone-700 text-sm leading-relaxed">{course.core_requirements}</p>
                    </div>
                  )}
                  {course.elective_requirements && (
                    <div className="bg-white p-3.5 rounded-xl border border-stone-200">
                      <span className="font-bold text-stone-900 block text-sm mb-1">Elective Subjects Requirement:</span>
                      <p className="text-stone-700 text-sm leading-relaxed">{course.elective_requirements}</p>
                    </div>
                  )}
                  {course.additional_requirements && (
                    <div className="bg-white p-3.5 rounded-xl border border-stone-200">
                      <span className="font-bold text-stone-900 block text-sm mb-1">Additional Conditions & Interviews:</span>
                      <p className="text-stone-700 text-sm leading-relaxed">{course.additional_requirements}</p>
                    </div>
                  )}
                  {!course.core_requirements && !course.elective_requirements && course.entry_requirements && (
                    <p className="text-body-lg leading-relaxed text-on-surface-variant whitespace-pre-line">{course.entry_requirements}</p>
                  )}
                </div>
              </DetailSection>
            )}

            {Array.isArray(course.career_opportunities) && course.career_opportunities.length > 0 && (
              <DetailSection icon="rocket_launch" title="What Careers Can You Pursue?">
                <div className="grid gap-3 sm:grid-cols-2">
                  {course.career_opportunities.map((job, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-xl border border-emerald-200/80 shadow-sm flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-stone-900 text-sm mb-1">{job.job_title}</h4>
                        {job.job_description && <p className="text-xs text-stone-600 mb-2 leading-relaxed">{job.job_description}</p>}
                        {job.target_industries && job.target_industries.length > 0 && (
                          <div className="mb-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-0.5">Industries</span>
                            <div className="flex flex-wrap gap-1">
                              {job.target_industries.map((ind, i) => (
                                <span key={i} className="text-[10px] bg-stone-100 text-stone-700 px-1.5 py-0.5 rounded font-medium">
                                  {ind}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      {job.certifications_prerequisites && (
                        <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-600">
                          <span className="font-bold text-amber-800 block text-[10px] uppercase">Prerequisites / Licensure:</span>
                          {job.certifications_prerequisites}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </DetailSection>
            )}

            <DetailSection icon="work" title="Related Career Roles">
              {course.careers.length === 0 ? (
                <p className="text-body-md text-on-surface-variant">
                  Explore the{' '}
                  <Link to={fieldLink} className="text-primary hover:underline">
                    field&apos;s full career list
                  </Link>
                  .
                </p>
              ) : (
                <ul className={LINK_LIST}>
                  {course.careers.map((career) => (
                    <LinkRow key={career.id} to={`/careers/${career.id}`} title={career.title} subtitle={career.summary} />
                  ))}
                </ul>
              )}
            </DetailSection>
          </DetailColumns>

          <div className="mt-12">
            <NextStep
              title="Your Next Step"
              description={`Ready to pursue ${course.title}? Check admission requirements and explore all programs at ${course.institution.name}, or search for scholarships you may be eligible for.`}
              to={course.institution.id ? `/institutions/${course.institution.id}` : '/institutions'}
              action={course.institution.name ? `View ${course.institution.name}` : 'Explore Schools'}
              secondaryTo="/scholarships"
              secondaryAction="Find Scholarships"
            />
          </div>
        </>
      )}
    </DetailContainer>
  )
}
