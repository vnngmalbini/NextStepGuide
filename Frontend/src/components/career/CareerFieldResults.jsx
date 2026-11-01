import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import CareerPhoto from './CareerPhoto'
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
const CARD_GRID = 'grid gap-3 sm:grid-cols-2'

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
      <h4 id={id} className="text-[15px] font-semibold text-[#1a2614]">
        {title}
      </h4>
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

function CareerCard({ career, matchContext }) {
  const reason = matchContext
    ? `Suggested because your answers leaned toward ${matchContext.interestDescription}. ${career.title} is part of ${matchContext.fieldTitle}, which is worth exploring with that interest profile.`
    : null

  return (
    <li className="min-w-0">
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm transition-all hover:border-primary/40 hover:shadow-md">
        <CareerPhoto photo={careerPhoto(career.title)} sizes="(min-width: 640px) 360px, 100vw" className="aspect-[4/3]" />
        <div className="flex flex-1 flex-col p-5">
          <h5 className="min-w-0 break-words font-headline-sm text-[17px] font-bold text-[#14231a]">{career.title}</h5>
          {career.summary && (
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-on-surface-variant">{career.summary}</p>
          )}

          {career.typical_earnings && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/60 bg-emerald-50/80 px-2.5 py-1 text-xs font-semibold text-emerald-900">
              <Icon name="payments" className="text-[16px] text-primary" aria-hidden="true" />
              <span>Typical Earnings: {career.typical_earnings}</span>
            </div>
          )}

          {matchContext?.interestTitle && (
            <div className="mt-3 flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Aligned with {matchContext.interestTitle}
              </span>
            </div>
          )}

          {reason && (
            <p className="mt-2 rounded-xl border border-[#e8ecdf] bg-[#f7f9f4] p-3 text-xs leading-relaxed text-[#2b3a2f]">
              {reason}
            </p>
          )}

          <div className="mt-auto pt-4">
            <Link
              to={`/careers/${career.id}`}
              className={`inline-flex min-h-10 w-fit items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-sm transition-all hover:shadow-md ${FOCUS_RING}`}
            >
              Explore Career
              <Icon name="arrow_forward" className="text-[16px]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    </li>
  )
}

function CourseCard({ course, fieldTitle }) {
  const level = COURSE_LEVELS[course.level]
  const schoolPath = course.institution?.id ? `/institutions/${course.institution.id}` : `/courses/${course.id}`

  return (
    <li className="min-w-0">
      <article className="flex h-full flex-col rounded-2xl border border-[#e3e5dc] bg-white p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md">
        <div className="flex items-start justify-between gap-2">
          <h5 className="font-headline-sm text-[16px] font-bold text-[#14231a]">{course.title}</h5>
          {level && (
            <span className="shrink-0 rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
              {level}
            </span>
          )}
        </div>

        {course.institution?.name && (
          <p className="mt-1.5 text-sm text-on-surface-variant">
            {course.institution.id ? (
              <Link to={`/institutions/${course.institution.id}`} className="font-medium text-primary hover:underline">
                {course.institution.name}
              </Link>
            ) : (
              <span>{course.institution.name}</span>
            )}
            {course.institution.region ? ` · ${course.institution.region}` : ''}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {course.duration && (
            <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
              <Icon name="schedule" className="text-[14px]" aria-hidden="true" />
              {course.duration}
            </span>
          )}
          {course.faculty && (
            <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
              <Icon name="domain" className="text-[14px]" aria-hidden="true" />
              {course.faculty}
            </span>
          )}
        </div>

        {course.cutoff_point ? (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900">
            <Icon name="verified" className="text-[15px] text-amber-700" aria-hidden="true" />
            <span>Cut-off: Aggregate {course.cutoff_point}</span>
            {course.cutoff_point_year && (
              <span className="font-normal text-amber-800/80">({course.cutoff_point_year})</span>
            )}
          </div>
        ) : (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-600">
            <Icon name="info" className="text-[15px] text-stone-400" aria-hidden="true" />
            <span>Cut-off: Check admissions office</span>
          </div>
        )}

        {course.description && (
          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-on-surface-variant">
            {course.description}
          </p>
        )}

        {fieldTitle && !course.description && (
          <p className="mt-2 text-xs leading-relaxed text-[#2b3a2f]">
            This programme is linked to {fieldTitle}. Other routes may also lead to related careers.
          </p>
        )}

        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <Link
            to={schoolPath}
            className={`inline-flex min-h-10 items-center rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-sm hover:shadow-md transition-all ${FOCUS_RING}`}
          >
            Find Schools & Requirements
          </Link>
          <Link
            to={`/courses/${course.id}`}
            className={`inline-flex min-h-10 items-center rounded-xl border border-outline-variant bg-white px-3.5 py-2 text-xs font-semibold text-[#14231a] hover:bg-[#f1f4ee] transition-colors ${FOCUS_RING}`}
          >
            View Programme
          </Link>
        </div>
      </article>
    </li>
  )
}

function InstitutionCard({ inst, relatedCourse }) {
  const typeLabel = INSTITUTION_TYPE_LABELS[inst.type] || (inst.type ? inst.type.replace(/_/g, ' ') : 'Institution')

  return (
    <li className="min-w-0">
      <article className="flex h-full flex-col rounded-2xl border border-[#e3e5dc] bg-white p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md">
        <div className="flex items-start gap-3">
          {inst.logo_url ? (
            <img
              src={inst.logo_url}
              alt=""
              className="h-11 w-11 shrink-0 rounded-xl border border-stone-200 bg-white object-contain p-1 shadow-xs"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary-container text-primary">
              <Icon name="school" className="text-[22px]" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h5 className="font-headline-sm text-[16px] font-bold text-[#14231a] leading-snug">{inst.name}</h5>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-600">
                {typeLabel}
              </span>
              <span className="text-xs text-on-surface-variant">
                {[inst.location, inst.region].filter(Boolean).join(' · ') || 'Ghana'}
              </span>
            </div>
          </div>
        </div>

        {relatedCourse && (
          <div className="mt-3 rounded-xl border border-[#e8ecdf] bg-[#f9faf7] p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">Offered Programme</p>
            <p className="mt-0.5 text-xs font-semibold text-[#1a2614]">{relatedCourse.title}</p>
            {relatedCourse.cutoff_point && (
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                <Icon name="verified" className="text-[13px] text-amber-700" aria-hidden="true" />
                Cut-off: Aggregate {relatedCourse.cutoff_point}
              </p>
            )}
          </div>
        )}

        {inst.website_url && (
          <a
            href={inst.website_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>Official website</span>
            <Icon name="open_in_new" className="text-[14px]" aria-hidden="true" />
          </a>
        )}

        <div className="mt-auto pt-4">
          <Link
            to={`/institutions/${inst.id}`}
            className={`inline-flex min-h-10 w-fit items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-sm hover:shadow-md transition-all ${FOCUS_RING}`}
          >
            View School & Programs
            <Icon name="arrow_forward" className="text-[15px]" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </li>
  )
}

const ALL_SECTIONS = ['careers', 'courses', 'institutions']

export default function CareerFieldResults({
  careerPath,
  limit,
  fieldLink,
  sections = ALL_SECTIONS,
  expandable = false,
  matchContext,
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
  const context = matchContext
    ? { ...matchContext, fieldTitle: matchContext.fieldTitle || careerPath.title }
    : null

  const courseForInstitution = (inst) =>
    allCourses.find((course) => course.institution?.id === inst.id) || allCourses[0] || null

  return (
    <div className="space-y-8 text-left">
      {careerPath.qualification_required && (
        <div className="flex items-center gap-3.5 rounded-xl bg-[#f4f5f0] px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e3f0d6]">
            <Icon name="school" className="text-[18px] text-primary" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">Typically requires</p>
            <p className="mt-0.5 text-[15px] text-[#1a2614]">{careerPath.qualification_required}</p>
          </div>
        </div>
      )}

      {sections.includes('careers') && (
        <section aria-labelledby="field-careers">
          <SectionHeader id="field-careers" title="Your recommended careers" count={careerTotal} noun="career" />
          <p className="mb-3 text-sm text-on-surface-variant">
            These are suggestions for exploration, not a fixed decision about your future.
          </p>
          {careers.length === 0 ? (
            <EmptyNote>We&apos;re still curating specific careers for this field. Check back soon.</EmptyNote>
          ) : (
            <ul className={CARD_GRID}>
              {careers.map((career) => (
                <CareerCard key={career.id} career={career} matchContext={context} />
              ))}
            </ul>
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
          <SectionHeader id="field-courses" title="Courses you should consider" count={courseTotal} noun="programme" />
          <p className="mb-3 text-sm text-on-surface-variant">
            More than one programme can prepare you for the same career. Compare a few before you decide.
          </p>
          {courses.length === 0 ? (
            <EmptyNote>We&apos;re still curating courses for this field. Check back soon.</EmptyNote>
          ) : (
            <ul className={CARD_GRID}>
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} fieldTitle={careerPath.title} />
              ))}
            </ul>
          )}
          {limit && <SeeAllLink to={fieldLink} shown={courses.length} total={courseTotal} noun="programme" />}
        </section>
      )}

      {sections.includes('institutions') && (
        <section aria-labelledby="field-institutions">
          <SectionHeader
            id="field-institutions"
            title="Schools where you can pursue your goals"
            count={careerPath.institutions?.length}
            noun="institution"
          />
          <p className="mb-3 text-sm text-on-surface-variant">
            These are institutions in our directory that are linked to this field. This is not a ranking.
          </p>
          {institutions.length === 0 ? (
            <EmptyNote>We&apos;re still curating institutions for this field. Check back soon.</EmptyNote>
          ) : (
            <ul className={CARD_GRID}>
              {institutions.map((inst) => (
                <InstitutionCard key={inst.id} inst={inst} relatedCourse={courseForInstitution(inst)} />
              ))}
            </ul>
          )}
          {limit && (
            <SeeAllLink
              to={fieldLink}
              shown={institutions.length}
              total={careerPath.institutions?.length}
              noun="institution"
            />
          )}
        </section>
      )}

      {sections === ALL_SECTIONS && (
        <p className="border-t border-outline-variant/40 pt-6 text-body-md text-on-surface-variant">
          Questions about a career or course?{' '}
          <Link to="/help" className="font-label-md text-primary hover:underline">
            Ask Auntie DERA at the Help Centre
          </Link>
        </p>
      )}
    </div>
  )
}
