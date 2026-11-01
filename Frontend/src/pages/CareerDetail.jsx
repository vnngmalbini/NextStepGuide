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
import { careerPhoto } from '../data/careerImages'
import { apiGet } from '../services/apiClient'

export default function CareerDetail() {
  const { careerId } = useParams()
  const [career, setCareer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    apiGet(`/careers/${careerId}/`)
      .then(setCareer)
      .catch(() => setLoadError("We couldn't load this career. It may have been removed."))
      .finally(() => setLoading(false))
  }, [careerId])

  const fieldLink = career ? `/career-fields/${career.career_path.id}` : '/career-quiz'

  return (
    <DetailContainer backTo={fieldLink} backLabel={career ? career.career_path.title : 'careers'}>
      {loading ? (
        <DetailStatus>Loading career…</DetailStatus>
      ) : loadError || !career ? (
        <DetailStatus>{loadError || 'Career not found.'}</DetailStatus>
      ) : (
        <>
          <DetailBanner eyebrow={career.career_path.title} title={career.title} icon="work" photo={careerPhoto(career.title)}>
            {career.summary && <p>{career.summary}</p>}
          </DetailBanner>

          <DetailColumns
            aside={
              <>
                {career.typical_earnings && (
                  <SideCard title="Typical earnings">
                    <p className="flex items-start gap-2 font-label-lg text-base text-on-surface">
                      <Icon name="payments" className="mt-0.5 text-xl text-primary" aria-hidden="true" />
                      {career.typical_earnings}
                    </p>
                  </SideCard>
                )}
                <SideCard title="Career field">
                  <p className="mb-2 font-label-lg text-base font-semibold text-on-surface">
                    {career.career_path.title}
                  </p>
                  <Link to={fieldLink} className="read-more-link -ml-3">
                    See all careers in this field <Icon name="arrow_forward" className="text-base" aria-hidden="true" />
                  </Link>
                </SideCard>
                <HelpCard />
              </>
            }
          >
            {career.day_to_day && (
              <DetailSection icon="today" title="What a typical day looks like">
                <p className="text-body-lg leading-relaxed text-on-surface-variant">{career.day_to_day}</p>
              </DetailSection>
            )}

            <DetailSection icon="menu_book" title="Courses that lead here">
              {career.courses.length === 0 ? (
                <p className="text-body-md text-on-surface-variant">
                  We&apos;re still linking courses to this career. Check back soon, or explore the{' '}
                  <Link to={fieldLink} className="text-primary hover:underline">
                    field&apos;s full course list
                  </Link>
                  .
                </p>
              ) : (
                <ul className={LINK_LIST}>
                  {career.courses.map((course) => (
                    <LinkRow
                      key={course.id}
                      to={`/courses/${course.id}`}
                      title={course.title}
                      subtitle={[
                        course.institution.name,
                        course.institution.region,
                        course.duration,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    />
                  ))}
                </ul>
              )}
            </DetailSection>
          </DetailColumns>

          <div className="mt-12">
            <NextStep
              title="Your Next Step"
              description={`Interested in pursuing a career as a ${career.title}? Explore the educational institutions offering relevant programs, or search for scholarships to fund your education.`}
              to="/institutions"
              action="Explore Educational Institutions"
              secondaryTo="/scholarships"
              secondaryAction="Find Scholarships"
            />
          </div>
        </>
      )}
    </DetailContainer>
  )
}
