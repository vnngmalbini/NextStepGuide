import PhotoHero from '../components/ui/PhotoHero'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'
import Icon from '../components/ui/Icon'
import ErrorState from '../components/ui/ErrorState'
import InstitutionLogo from '../components/institution/InstitutionLogo'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useApiResource } from '../hooks/useApiResource'
import ProgramCard from '../components/institution/ProgramCard'
import NextStep from '../components/ui/NextStep'
import { DetailSkeleton, CardGridSkeleton } from '../components/ui/Skeleton'
import BackButton from '../components/ui/BackButton'

const PROGRAMME_LEVELS = {
  secondary: 'Secondary programmes', certificate: 'Certificates', diploma: 'Diplomas', hnd: 'Higher National Diplomas',
  bachelors: 'Bachelor’s degrees', masters: 'Master’s degrees', doctorate: 'Doctoral degrees',
  foundation: 'Foundation and access programmes', other: 'Other programmes',
}

export default function InstitutionDetail() {
  const { institutionId } = useParams()
  const { state, hash } = useLocation()
  const directoryUrl = { pathname: '/institutions', search: state?.directorySearch ?? '' }
  const { data: institution, loading, error, reload } = useApiResource(`/institutions/${institutionId}/`)
  const isSchool = institution?.type === 'school'
  useEffect(() => {
    if (institution && hash === '#institution-programmes') {
      const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView())
      return () => cancelAnimationFrame(frame)
    }
  }, [institution, hash])
  const loadCourses = institution
    ? !isSchool || institution.courses_count > 0
    : state?.school === false || state?.hasCourses
  const { data: courseData, loading: coursesLoading, error: coursesError, reload: reloadCourses } = useApiResource(
    loadCourses ? `/courses/?institution=${institutionId}` : null,
  )
  const electives = institution?.shs_electives ?? []
  const schoolProgrammes = (institution?.shs_programmes ?? []).filter(title => !electives.includes(title))
  const courses = useMemo(() => courseData?.results ?? courseData ?? [], [courseData])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLevel, setSelectedLevel] = useState('all')
  const [selectedFaculty, setSelectedFaculty] = useState('all')
  const isKnust = /\bknust\b|kwame nkrumah university of science and technology/i.test(institution?.name || '')
  const isUniversityOfGhana = /^university of ghana(?:\s*\(.*\))?$/i.test((institution?.name || '').trim())
  const admissionGuide = isKnust ? {
    institution: 'KNUST',
    file: 'knust-admission-requirements.pdf',
    description: 'Read the entry requirements, subject combinations, application guidelines, and published cut-off aggregates in KNUST’s undergraduate admissions guide.',
    details: 'PDF · 56 pages · 6.7 MB · Cut-offs: 2024/2025 academic year',
    notice: 'The 2024/2025 cut-offs are historical guidance and may change for each admission cycle. Meeting a cut-off does not guarantee admission. Confirm current requirements with KNUST admissions before applying.',
  } : isUniversityOfGhana ? {
    institution: 'University of Ghana',
    file: 'university-of-ghana-undergraduate-cut-off-points.pdf',
    description: 'Explore undergraduate programs, first-choice and fee-paying cut-off aggregates, and subject requirements, organised by college and study location.',
    details: 'PDF · 4 pages · 35 KB · Academic year not specified in the document',
    notice: 'This document was compiled from the University of Ghana admissions webpage. Cut-offs may change for each admission cycle, and meeting a cut-off does not guarantee admission. Confirm the applicable academic year, table notation, and current requirements with University of Ghana admissions before applying.',
  } : null
  const admissionGuideUrl = admissionGuide ? `${import.meta.env.BASE_URL}documents/${admissionGuide.file}` : null

  // Extract unique faculties from courses for filter dropdown
  const faculties = useMemo(() => {
    const list = courses
      .map((c) => c.faculty)
      .filter((f) => f && f.trim().length > 0)
    return Array.from(new Set(list)).sort()
  }, [courses])

  // Filter courses by search, level, and faculty
  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchesSearch =
        !searchTerm ||
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.faculty && c.faculty.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.department && c.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.description && c.description.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesLevel = selectedLevel === 'all' || c.level === selectedLevel
      const matchesFaculty = selectedFaculty === 'all' || c.faculty === selectedFaculty

      return matchesSearch && matchesLevel && matchesFaculty
    })
  }, [courses, searchTerm, selectedLevel, selectedFaculty])
  const levels = [...new Set(courses.map(course => course.level))]
  const groupedCourses = new Map()
  for (const course of filteredCourses) {
    if (!groupedCourses.has(course.level)) groupedCourses.set(course.level, [])
    groupedCourses.get(course.level).push(course)
  }

  const formatType = (type) => {
    switch (type) {
      case 'university':
        return 'University'
      case 'technical_university':
        return 'Technical University'
      case 'college_of_education':
        return 'College of Education'
      case 'nursing_training_college':
        return 'Nursing Training College'
      case 'school':
        return 'Senior High School'
      default:
        return type ? type.replace(/_/g, ' ') : 'Institution'
    }
  }

  if (loading && !institution) {
    return (
      <div className="min-h-screen bg-[#f6f8f3]/50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <DetailSkeleton />
        </div>
      </div>
    )
  }

  if (!institution && error) {
    return (
      <div className="min-h-screen bg-[#f6f8f3]/50 py-16 px-4 sm:px-6 lg:px-8">
        <ErrorState className="mx-auto max-w-md" title="We couldn't load this institution" message={error} onRetry={reload} />
        <div className="mt-6 text-center">
          <BackButton to={directoryUrl} className="pressable inline-flex items-center gap-2 rounded-xl border border-outline-variant/60 bg-white px-5 py-2.5 text-sm font-semibold text-[#14231a] hover:bg-[#f6f8f3]">
            Back to Institutions
          </BackButton>
        </div>
      </div>
    )
  }

  if (!institution) {
    return (
      <div className="min-h-screen bg-[#f6f8f3]/50 py-16 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-outline-variant/60 shadow-sm">
          <span className="material-symbols-outlined text-error text-5xl mb-3">
            error_outline
          </span>
          <h2 className="text-xl font-bold text-[#14231a] mb-2">
            Institution Not Found
          </h2>
          <p className="text-sm text-on-surface-variant mb-6">
            We couldn&apos;t find the institution you are looking for.
          </p>
          <BackButton
            to={directoryUrl}
            className="pressable inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-[#2f5c00]"
          >
            Back to Institutions
          </BackButton>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f6f8f3]/60 pb-6">
      <div className="mx-auto max-w-7xl space-y-6 px-margin-mobile pt-4 md:px-8 md:pt-6">
        <BackButton to={directoryUrl} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-on-surface-variant hover:text-[#14231a]">
          <span>All schools</span>
        </BackButton>

        {/* The photo shows students in general, not this school, so it has no caption claiming otherwise. */}
        <PhotoHero
          photo="step-institutions"
          focus="60% 30%"
          title={institution.name}
          text={[formatType(institution.type), institution.location || institution.region].filter(Boolean).join(' · ')}
          className="!mt-2"
        >
          {institution.application_url && (
            <a href={institution.application_url} target="_blank" rel="noopener noreferrer" className={primaryButton}>
              Apply <Icon name="open_in_new" className="text-[20px]" />
            </a>
          )}
          {institution.website_url && (
            <a href={institution.website_url} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
              Website <Icon name="language" className="text-[20px] text-primary" />
            </a>
          )}
        </PhotoHero>

        {(institution.admissions_phone || institution.admissions_email || institution.verification_source || institution.description) && <div className="flex items-center gap-4 rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:gap-5 sm:p-6">
          <InstitutionLogo src={institution.logo_url} large />
          <div className="min-w-0 flex-1">
            <ul className="flex flex-col flex-wrap gap-x-6 text-[16px] font-semibold sm:flex-row">
              {institution.admissions_phone && (
                <li><a href={`tel:${institution.admissions_phone}`} className="flex items-center gap-2 text-primary"><Icon name="call" className="text-[22px]" />{institution.admissions_phone}</a></li>
              )}
              {institution.admissions_email && (
                <li className="min-w-0"><a href={`mailto:${institution.admissions_email}`} className="flex items-center gap-2 break-all text-primary"><Icon name="mail" className="text-[22px]" />{institution.admissions_email}</a></li>
              )}
              {institution.verification_source && (
                <li className="flex min-h-11 items-center gap-2 text-on-surface-variant"><Icon name="verified" className="text-[22px] text-primary" />Source listed</li>
              )}
            </ul>
            {institution.description && (
              <details className="group">
                <summary className="flex w-fit list-none items-center gap-1 text-[16px] font-semibold text-[#14231a]">
                  About this school <Icon name="expand_more" className="text-[22px] text-primary transition-transform group-open:rotate-180" />
                </summary>
                <p className="max-w-3xl pb-2 text-[16px] leading-relaxed text-on-surface-variant">{institution.description}</p>
              </details>
            )}
          </div>
        </div>}

        {isSchool && (
          <section id="institution-programmes" aria-labelledby="shs-programmes-heading" className="scroll-mt-24 rounded-2xl border border-outline-variant/60 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="shs-programmes-heading" className="text-2xl font-extrabold text-[#14231a]">Programmes Offered</h2>
              <span className="text-sm text-on-surface-variant">{schoolProgrammes.length} {schoolProgrammes.length === 1 ? 'programme' : 'programmes'}</span>
            </div>
            {institution.shs_category && <p className="mt-2 text-sm text-on-surface-variant">Category {institution.shs_category}</p>}
            {schoolProgrammes.length > 0 ? (
              <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {schoolProgrammes.map((programme) => (
                  <li key={programme} className="min-w-0 break-words rounded-lg bg-[#f6f8f3] px-3 py-2 text-sm text-[#14231a]">{programme}</li>
                ))}
              </ul>
            ) : !loadCourses && <p className="mt-4 text-sm text-on-surface-variant">Programme information unavailable.</p>}
            {electives.length > 0 && (
              <div className="mt-4 border-t border-outline-variant/60 pt-4">
                <h3 className="text-sm font-bold text-[#14231a]">Elective subjects</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-on-surface-variant">
                  {electives.map(title => <li key={title}>{title}</li>)}
                </ul>
              </div>
            )}
          </section>
        )}

        {(!isSchool || loadCourses) && <>
        {/* Programs Offered Section Header & Controls */}
        <div id={isSchool ? undefined : 'institution-programmes'} className="scroll-mt-24 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-2xl">
                  menu_book
                </span>
                <h2 className="text-2xl font-extrabold text-[#14231a] tracking-tight">
                  Courses
                </h2>
              </div>
            </div>

            {courses.length > 0 && <span className="text-[14px] font-semibold text-on-surface-variant bg-white px-3 py-1.5 rounded-xl border border-outline-variant/60 self-start sm:self-auto">
              {filteredCourses.length} of {courses.length}
            </span>}
          </div>

          <p className="text-[15px] leading-relaxed text-on-surface-variant">Always check with the school before you apply. <Link to="/information-standards" className="underline">Where our facts come from</Link></p>
          {admissionGuide && (
            <section aria-labelledby="institution-admission-guide" className="overflow-hidden rounded-2xl border border-primary/25 bg-white shadow-sm">
              <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eef5e6] text-primary">
                    <span aria-hidden="true" className="material-symbols-outlined text-2xl">picture_as_pdf</span>
                  </div>
                  <div>
                    {!isUniversityOfGhana && <p className="text-xs font-bold uppercase tracking-wider text-primary">{admissionGuide.institution} admissions resource</p>}
                    <h3 id="institution-admission-guide" className="mt-1 text-lg font-bold text-[#14231a]">{isUniversityOfGhana ? 'Undergraduate Cut-off Points' : 'Undergraduate Programs & Cut-off Points'}</h3>
                    {!isUniversityOfGhana && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-on-surface-variant">
                      {admissionGuide.description}
                    </p>}
                    {!isUniversityOfGhana && <p className="mt-2 text-xs font-medium text-outline">{admissionGuide.details}</p>}
                  </div>
                </div>
                {!isUniversityOfGhana && <div className="flex flex-wrap gap-2 lg:shrink-0">
                  <a href={admissionGuideUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    View guide
                    <span aria-hidden="true" className="material-symbols-outlined text-base">open_in_new</span>
                    <span className="sr-only"> (PDF, opens in a new tab)</span>
                  </a>
                </div>}
              </div>
              <p className="border-t border-primary/25 bg-[#eef5e6]/60 px-5 py-3 text-xs leading-relaxed text-[#2f5c00] sm:px-6">
                {isUniversityOfGhana ? 'Confirm current cut-off points and entry requirements with UG admissions before applying.' : <><strong>Planning your application:</strong> {admissionGuide.notice}</>}
              </p>
            </section>
          )}

          {coursesLoading && !courseData && <CardGridSkeleton count={3} />}
          {coursesError && <div role="alert" className="rounded-xl bg-error-container p-4">{coursesError} <button onClick={reloadCourses} className="underline">Retry programs</button></div>}
          {error && <p role="alert">{error} <button onClick={reload}>Retry institution</button></p>}
          {/* Search and Filters Bar */}
          {courses.length > 5 && <div className="bg-white p-4 rounded-2xl border border-outline-variant/60 shadow-sm flex flex-col md:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-lg">
                search
              </span>
              <input
                type="text"
                placeholder="Search courses"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm bg-[#f6f8f3] border border-outline-variant/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>

            {/* Level Filter */}
            <div className="w-full md:w-48 shrink-0">
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#f6f8f3] border border-outline-variant/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-on-surface-variant"
              >
                <option value="all">All qualification levels</option>
                {levels.map(level => <option key={level} value={level}>{PROGRAMME_LEVELS[level] || 'Other programmes'}</option>)}
              </select>
            </div>

            {/* Faculty Filter */}
            {faculties.length > 0 && (
              <div className="w-full md:w-60 shrink-0">
                <select
                  value={selectedFaculty}
                  onChange={(e) => setSelectedFaculty(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#f6f8f3] border border-outline-variant/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-medium text-on-surface-variant truncate"
                >
                  <option value="all">All Faculties / Colleges</option>
                  {faculties.map((f, i) => (
                    <option key={i} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>}
        </div>

        {/* Program Cards Grid / List */}
        {coursesLoading && !courseData || coursesError && !courseData ? null : !courses.length ? (
          <p className="rounded-2xl border border-outline-variant/60 bg-white p-5 text-on-surface-variant">Programme information unavailable.</p>
        ) : filteredCourses.length > 0 ? (
          <div className="space-y-8">
            {Array.from(groupedCourses, ([level, programmes]) => (
              <section key={level} className="space-y-4">
                <h3 className="text-lg font-bold text-[#14231a]">{PROGRAMME_LEVELS[level] || 'Other programmes'}</h3>
                {programmes.map(course => <ProgramCard key={course.id} course={course} />)}
              </section>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-outline-variant/60 p-12 text-center">
            <span className="material-symbols-outlined text-outline-variant text-5xl mb-3">
              search_off
            </span>
            <h3 className="text-lg font-bold text-[#14231a] mb-1">
              No programs match your search
            </h3>
            <p className="text-sm text-outline max-w-sm mx-auto mb-4">
              Try adjusting your search terms or clearing the level/faculty filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('')
                setSelectedLevel('all')
                setSelectedFaculty('all')
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f1f4ee] hover:bg-[#e6ebe0] text-on-surface-variant text-xs font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-sm">restart_alt</span>
              Reset All Filters
            </button>
          </div>
        )}

        </>}

        <div className="mt-12">
          <NextStep
            description="Find money for school, or ask us a question."
            to="/scholarships"
            action="Find money"
            secondaryTo="/ai-chat"
            secondaryAction="Ask a question"
          />
        </div>
      </div>
    </div>
  )
}
