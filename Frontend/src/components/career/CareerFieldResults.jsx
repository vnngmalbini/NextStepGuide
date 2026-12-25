import { photoSources } from '../ui/PhotoHero'
import { subjectPhotos } from '../../data/subjectPhotos'
import SafeImage from '../ui/SafeImage'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import CareerPhoto from './CareerPhoto'
import { secondaryButton } from '../ui/buttonStyles'
import { careerPhoto } from '../../data/careerImages'

/**
 * The careers/courses/institutions lists for one CareerPath field. Shared
 * between the quiz results screen and the standalone field page
 * (/career-fields/:careerPathId) so a young person always lands somewhere
 * that lets them keep exploring other careers and courses in the field,
 * not just the one they clicked into.
 *
 * Pass `limit` to show a short preview of each list (the quiz results) with
 * a link through to the full field page; omit it to show everything.
 * `sections` picks which lists to render.
 * `expandable` makes the careers "See all" open the rest in place instead of
 * linking away (the list response already carries every career).
 * Only fields the API actually returned are shown - nothing is filled in.
 */
const CARD_GRID = 'card-grid sm:grid-cols-2'

const COURSE_LEVELS = {
  certificate: 'Certificate',
  diploma: 'Diploma',
  hnd: 'HND',
  bachelors: "Bachelor's Degree",
  masters: "Master's Degree",
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

function SectionHeader({ id, title, count, noun }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-[24px] font-bold text-[#14231a]">
        {title}
      </h2>
      {Number.isFinite(count) && (
        <span className="shrink-0 text-sm text-on-surface-variant">
          {count} {count === 1 ? noun : `${noun}s`}
        </span>
      )}
    </div>
  )
}

function EmptyNote({ children }) {
  return <p className="py-2 text-body-md text-on-surface-variant">{children}</p>
}

function SeeAllLink({ to, shown, total, noun }) {
  if (!to || !Number.isFinite(total) || total <= shown) return null
  return (
    <div className="mt-3">
      <Link to={to} className="read-more-link -ml-3">
        See all {total} {noun}s <Icon name="arrow_forward" className="text-base" aria-hidden="true" />
      </Link>
    </div>
  )
}

const INSTITUTION_TYPE_LABELS = {
  university: 'University',
  technical_university: 'Technical University',
  college_of_education: 'College of Education',
  nursing_training_college: 'Nursing College',
  school: 'Senior High School',
}

function CareerCard({ career }) {
  return (
    <li className="min-w-0">
      <Link to={`/careers/${career.id}`} className={`photo-zoom group flex h-full flex-col overflow-hidden rounded-3xl border border-outline-variant/50 bg-white shadow-[0_8px_24px_rgba(20,35,26,0.06)] ${FOCUS_RING}`}>
        <span className="block overflow-hidden"><CareerPhoto photo={careerPhoto(career.title)} sizes="(min-width: 1024px) 360px, 50vw" cover /></span>
        <span className="block flex-1 p-3.5 sm:p-5">
          <span className="block break-words text-[16px] font-bold leading-snug text-[#14231a] group-hover:text-primary sm:text-[19px]">{career.title}</span>
          {career.summary && <span className="mt-1.5 hidden text-[16px] leading-relaxed text-on-surface-variant sm:line-clamp-2">{career.summary}</span>}
        </span>
      </Link>
    </li>
  )
}

function RowCard({ to, icon, logo, photo, title, lines }) {
  return (
    <li className="min-w-0">
      <Link to={to} className={`group flex h-full items-center gap-3.5 rounded-3xl border border-outline-variant/50 bg-white p-3.5 shadow-[0_8px_24px_rgba(20,35,26,0.06)] hover:border-primary/40 sm:p-5 ${FOCUS_RING}`}>
        {photo ? (
          <img {...photoSources(photo)} sizes="72px" alt="" loading="lazy" decoding="async" className="h-[72px] w-[72px] max-w-none shrink-0 rounded-2xl object-cover object-[50%_30%]" />
        ) : logo ? (
          <SafeImage src={logo} alt="" className="h-14 w-14 shrink-0 rounded-2xl border border-outline-variant/60 bg-white object-contain p-1" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-secondary-container text-primary"><Icon name={icon} className="text-[28px]" /></span>
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-4 break-words text-[16px] font-bold sm:text-[17px] leading-snug text-[#14231a] group-hover:text-primary">{title}</span>
          {lines.filter(Boolean).map((line) => <span key={line} className="mt-1 line-clamp-2 break-words text-[15px] text-on-surface-variant">{line}</span>)}
        </span>
        <Icon name="chevron_right" className="text-[24px] text-primary" />
      </Link>
    </li>
  )
}

const CourseCard = ({ course, photo }) => (
  <RowCard
    to={`/courses/${course.id}`}
    photo={photo}
    title={course.title}
    lines={[
      course.institution?.name,
      [COURSE_LEVELS[course.level], course.duration].filter(Boolean).join(' · '),
      course.cutoff_point ? `Reported cut-off ${course.cutoff_point}${course.cutoff_point_year ? ` (${course.cutoff_point_year})` : ''}` : '',
    ]}
  />
)

const InstitutionCard = ({ inst }) => (
  <RowCard
    to={`/institutions/${inst.id}`}
    icon="school"
    logo={inst.logo_url}
    title={inst.name}
    lines={[INSTITUTION_TYPE_LABELS[inst.type], inst.region || inst.location]}
  />
)

const FIRST_SHOWN = 6

/** Shows the first few, then more on tap, so long lists don't bury the next section. */
function ShortList({ items, all, className, render, noun }) {
  const [shown, setShown] = useState(FIRST_SHOWN)
  const visible = all ? items : items.slice(0, shown)
  return (
    <>
      <ul className={className}>{visible.map((item, index) => render(item, index))}</ul>
      {visible.length < items.length && (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => setShown((n) => n + 12)} className={secondaryButton}>Show more {noun}</button>
        </div>
      )}
    </>
  )
}

const ALL_SECTIONS = ['careers', 'courses', 'institutions']

export default function CareerFieldResults({
  careerPath,
  limit,
  fieldLink,
  sections = ALL_SECTIONS,
  expandable = false,
}) {
  const [showAllCareers, setShowAllCareers] = useState(false)
  const take = (items) => (limit ? items.slice(0, limit) : items)
  const allCareers = careerPath.careers ?? []
  const careers = expandable && showAllCareers ? allCareers : take(allCareers)
  const allCourses = careerPath.courses ?? []
  const courses = take(allCourses)
  const institutions = take(careerPath.institutions ?? [])
  const careerTotal = careerPath.career_count ?? careerPath.careers?.length
  const courseTotal = careerPath.course_count ?? careerPath.courses?.length
  const coursePhotos = subjectPhotos(courses.map((course) => course.title))

  return (
    <div className="space-y-10 text-left">
      {careerPath.qualification_required && (
        <div className="flex items-center gap-3.5 rounded-xl bg-[#f4f5f0] px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e3f0d6]">
            <Icon name="school" className="text-[18px] text-primary" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">Typically requires</p>
            <p className="mt-0.5 text-[15px] text-[#1a2614]">{careerPath.qualification_required}</p>
          </div>
        </div>
      )}

      {sections.includes('careers') && (
        <section aria-labelledby="field-careers">
          <SectionHeader id="field-careers" title="Jobs you could do" count={careerTotal} noun="career" />
          <p className="mb-3 text-[16px] text-on-surface-variant">These are ideas, not a final choice.</p>
          {careers.length === 0 ? (
            <EmptyNote>We&apos;re still curating specific careers for this field. Check back soon.</EmptyNote>
          ) : (
            <ShortList noun="careers" all={Boolean(limit)} items={careers} className="card-grid grid-cols-2 lg:grid-cols-3" render={(career) => <CareerCard key={career.id} career={career} />} />
          )}
          {limit && expandable ? (
            allCareers.length > limit && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllCareers((v) => !v)}
                  aria-expanded={showAllCareers}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-primary underline-offset-4 hover:underline ${FOCUS_RING}`}
                >
                  {showAllCareers ? 'Show fewer' : `See all ${allCareers.length} careers`}
                  <Icon name={showAllCareers ? 'expand_less' : 'expand_more'} className="text-[18px]" aria-hidden="true" />
                </button>
              </div>
            )
          ) : (
            limit && <SeeAllLink to={fieldLink} shown={careers.length} total={careerTotal} noun="career" />
          )}
        </section>
      )}

      {sections.includes('courses') && (
        <section aria-labelledby="field-courses">
          <SectionHeader id="field-courses" title="What to study" count={courseTotal} noun="course" />
          {courses.length === 0 ? (
            <EmptyNote>We&apos;re still curating courses for this field. Check back soon.</EmptyNote>
          ) : (
            <ShortList noun="courses" all={Boolean(limit)} items={courses} className={CARD_GRID} render={(course, index) => <CourseCard key={course.id} course={course} photo={coursePhotos[index]} />} />
          )}
          {limit && <SeeAllLink to={fieldLink} shown={courses.length} total={courseTotal} noun="course" />}
        </section>
      )}

      {sections.includes('institutions') && (
        <section aria-labelledby="field-institutions">
          <SectionHeader
            id="field-institutions"
            title="Where to study"
            count={careerPath.institutions?.length}
            noun="school"
          />
          <p className="mb-3 text-[16px] text-on-surface-variant">In no special order.</p>
          {institutions.length === 0 ? (
            <EmptyNote>We&apos;re still curating institutions for this field. Check back soon.</EmptyNote>
          ) : (
            <ShortList noun="schools" all={Boolean(limit)} items={institutions} className={CARD_GRID} render={(inst) => <InstitutionCard key={inst.id} inst={inst} />} />
          )}
          {limit && (
            <SeeAllLink
              to={fieldLink}
              shown={institutions.length}
              total={careerPath.institutions?.length}
              noun="school"
            />
          )}
        </section>
      )}

      {sections === ALL_SECTIONS && (
        <p className="border-t border-outline-variant/40 pt-6 text-body-md text-on-surface-variant">
          Questions about a career or course?{' '}
          <Link to="/help" className="font-label-md text-primary hover:underline">
            Ask Auntie NextStepGuide at the Help Centre
          </Link>
        </p>
      )}
    </div>
  )
}
