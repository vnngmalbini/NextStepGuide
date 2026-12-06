import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import { Link, useParams } from 'react-router-dom'
import CareerRoleLinks from '../components/career/CareerRoleLinks'
import {
  DetailBanner,
  DetailColumns,
  DetailContainer,
  DetailSection,
  DetailStatus,
  HelpCard,
  SideCard,
} from '../components/career/DetailPage'
import Icon from '../components/ui/Icon'
import NextStep from '../components/ui/NextStep'
import { useApiResource } from '../hooks/useApiResource'
import { DetailSkeleton } from '../components/ui/Skeleton'
import AdmissionSource from '../components/institution/AdmissionSource'
import VerificationBadge from '../components/institution/VerificationBadge'
import ProgrammeOfferings from '../components/institution/ProgrammeOfferings'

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
  const { data: course, loading, error: loadError, reload } = useApiResource(`/courses/${courseId}/`)

  const fieldLink = course?.qualification ? '/programmes' : course ? `/career-fields/${course.career_path.id}` : '/career-quiz'

  return (
    <DetailContainer backTo={fieldLink} backLabel={course?.qualification ? 'programmes' : course ? course.career_path.title : 'courses'}>
      {loading && !course ? (
        <DetailSkeleton />
      ) : !course ? (
        loadError ? (
        <ErrorState className="my-10" title="We couldn't load this course" message={loadError} onRetry={reload} />
      ) : (
        <DetailStatus>Course not found.</DetailStatus>
      )
      ) : (
        <>
          {loadError && <ErrorNotice className="mb-4" message={loadError} onRetry={reload} />}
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
                        icon="info"
                        label="Reported cut-off"
                        value={`Aggregate ${course.cutoff_point} (${course.cutoff_point_year || 'Academic year not recorded'})`}
                      />
                    )}
                    {course.tuition_fee && (
                      <Fact
                        icon="payments"
                        label="Tuition"
                        value={`${course.tuition_fee}${course.tuition_academic_year ? ` (${course.tuition_academic_year})` : ''}`}
                      />
                    )}
                  </div>
                  {course.institution.id && (
                    <Link
                      to={`/institutions/${course.institution.id}`}
                      className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full border border-primary/40 bg-[#eef5e6]/50 px-5 font-label-lg text-label-lg text-primary hover:bg-secondary-container/70 transition-colors"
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
            <ProgrammeOfferings course={course} />

            {course.cutoff_point && (
              <DetailSection icon="analytics" title="Cut-off Point & Admission Standards">
                <div className="bg-[#fbf1dc]/60 border border-[#ecd9ad]/80 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#5c3c00] text-base">
                      Reported cut-off: Aggregate {course.cutoff_point}
                    </span>
                    {course.cutoff_point_year && (
                      <span className="text-xs font-semibold text-[#5c3c00] bg-[#f6e6c2]/80 px-2.5 py-0.5 rounded-full">
                        {course.cutoff_point_year}
                      </span>
                    )}
                  </div>
                  <VerificationBadge course={course} />
                  <p className="text-sm text-[#5c3c00]/80 leading-relaxed">
                    {course.cutoff_point_system ||
                      'Confirm the scoring system and applicant category with the institution.'}
                  </p>
                  <AdmissionSource course={course} />
                </div>
              </DetailSection>
            )}

            {!course.cutoff_point && course.cutoff_source_name && course.cutoff_source_kind !== 'unrecorded' && (
              <DetailSection icon="source" title="Admission Source">
                <AdmissionSource course={course} />
              </DetailSection>
            )}

            {(course.core_requirements || course.elective_requirements || course.additional_requirements || course.entry_requirements) && (
              <DetailSection icon="checklist" title="Entry & Subject Requirements">
                <p className="mb-3 text-sm text-on-surface-variant">Confirm full requirements with the institution. A recorded cut-off source does not verify every subject requirement or assessment listed below.</p>
                <div className="space-y-3">
                  {course.core_requirements && (
                    <div className="bg-white p-3.5 rounded-xl border border-outline-variant/60">
                      <span className="font-bold text-[#14231a] block text-sm mb-1">Core Subjects Requirement:</span>
                      <p className="text-on-surface-variant text-sm leading-relaxed">{course.core_requirements}</p>
                    </div>
                  )}
                  {course.elective_requirements && (
                    <div className="bg-white p-3.5 rounded-xl border border-outline-variant/60">
                      <span className="font-bold text-[#14231a] block text-sm mb-1">Elective Subjects Requirement:</span>
                      <p className="text-on-surface-variant text-sm leading-relaxed">{course.elective_requirements}</p>
                    </div>
                  )}
                  {course.additional_requirements && (
                    <div className="bg-white p-3.5 rounded-xl border border-outline-variant/60">
                      <span className="font-bold text-[#14231a] block text-sm mb-1">Source Notes & Additional Conditions:</span>
                      <p className="text-on-surface-variant text-sm leading-relaxed">{course.additional_requirements}</p>
                    </div>
                  )}
                  {!course.core_requirements && !course.elective_requirements && course.entry_requirements && (
                    <p className="text-body-lg leading-relaxed text-on-surface-variant whitespace-pre-line">{course.entry_requirements}</p>
                  )}
                </div>
              </DetailSection>
            )}

            <CareerRoleLinks careers={course.careers} headingAs="h2" />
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
