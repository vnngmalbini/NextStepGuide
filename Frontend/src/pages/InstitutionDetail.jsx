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
      <div className="min-h-screen bg-stone-50/50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <DetailSkeleton />
        </div>
      </div>
    )
  }

  if (!institution && error) {
    return (
      <div className="min-h-screen bg-stone-50/50 py-16 px-4 sm:px-6 lg:px-8">
        <ErrorState className="mx-auto max-w-md" title="We couldn't load this institution" message={error} onRetry={reload} />
        <div className="mt-6 text-center">
          <BackButton to={directoryUrl} className="pressable inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50">
            Back to Institutions
          </BackButton>
        </div>
      </div>
    )
  }

  if (!institution) {
    return (
      <div className="min-h-screen bg-stone-50/50 py-16 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-stone-200/80 shadow-sm">
          <span className="material-symbols-outlined text-red-500 text-5xl mb-3">
            error_outline
          </span>
          <h2 className="text-xl font-bold text-stone-900 mb-2">
            Institution Not Found
          </h2>
          <p className="text-sm text-stone-600 mb-6">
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
    <div className="min-h-screen bg-stone-50/60 pb-20">
      {/* Breadcrumb Header */}
      <div className="border-b border-stone-200/70 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <BackButton
            to={directoryUrl}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors"
          >
            <span>All Institutions</span>
          </BackButton>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500">
            <span className="material-symbols-outlined text-sm text-emerald-700">verified</span>
            <span>NextStepGuide Education Directory</span>
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* School Hero Card */}
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Logo */}
            <InstitutionLogo src={institution.logo_url} large />

            {/* School Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/60 capitalize">
                  {formatType(institution.type)}
                </span>
                {institution.region && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-700">
                    <span className="material-symbols-outlined text-[13px]">location_on</span>
                    {institution.region} Region
                  </span>
                )}
                {institution.verification_source && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/60">
                    <span className="material-symbols-outlined text-[14px]">verified</span>
                    Source listed
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight leading-tight">
                {institution.name}
              </h1>

              {institution.location && (
                <p className="text-sm text-stone-600 mt-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-stone-400">place</span>
                  <span>{institution.location}</span>
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-row sm:flex-col items-center sm:items-stretch gap-2.5 w-full sm:w-auto mt-2 sm:mt-0 shrink-0">
              {institution.application_url && (
                <a
                  href={institution.application_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm hover:shadow transition-all"
                >
                  <span>Apply Online</span>
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                </a>
              )}
              {institution.website_url && (
                <a
                  href={institution.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs font-semibold transition-colors"
                >
                  <span>Official Website</span>
                  <span className="material-symbols-outlined text-sm">language</span>
                </a>
              )}
            </div>
          </div>

          {/* Description & Contact Details */}
          <div className="mt-6 pt-6 border-t border-stone-100 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                About the Institution
              </h2>
              <p className="text-sm text-stone-700 leading-relaxed">
                {institution.description ||
                  `Institution profile details have not yet been published. Consult the institution for current information.`}
              </p>
            </div>

            {/* Contact Box */}
            <div className="bg-stone-50/80 rounded-2xl p-4 border border-stone-200/70 space-y-2.5 text-xs">
              <h3 className="font-bold text-stone-900 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-emerald-700">contact_phone</span>
                Admissions & Inquiries
              </h3>
              {institution.admissions_phone ? (
                <p className="flex items-center gap-2 text-stone-600">
                  <span className="material-symbols-outlined text-stone-400 text-sm">call</span>
                  <a href={`tel:${institution.admissions_phone}`} className="hover:text-emerald-700 font-medium">
                    {institution.admissions_phone}
                  </a>
                </p>
              ) : null}
              {institution.admissions_email ? (
                <p className="flex items-center gap-2 text-stone-600 truncate">
                  <span className="material-symbols-outlined text-stone-400 text-sm">mail</span>
                  <a href={`mailto:${institution.admissions_email}`} className="hover:text-emerald-700 font-medium truncate">
                    {institution.admissions_email}
                  </a>
                </p>
              ) : null}
              <div className="pt-2 border-t border-stone-200/60 flex items-center justify-between text-stone-500">
                <span>Available Programs:</span>
                <span className="font-bold text-stone-900">{(institution.shs_programme_count ?? 0) + (institution.courses_count ?? 0)}</span>
              </div>
            </div>
          </div>
        </div>

        {isSchool && (
          <section id="institution-programmes" aria-labelledby="shs-programmes-heading" className="scroll-mt-24 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="shs-programmes-heading" className="text-2xl font-extrabold text-stone-900">Programmes Offered</h2>
              <span className="text-sm text-stone-600">{schoolProgrammes.length} {schoolProgrammes.length === 1 ? 'programme' : 'programmes'}</span>
            </div>
            {institution.shs_category && <p className="mt-2 text-sm text-stone-600">Category {institution.shs_category}</p>}
            {schoolProgrammes.length > 0 ? (
              <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {schoolProgrammes.map((programme) => (
                  <li key={programme} className="min-w-0 break-words rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-800">{programme}</li>
                ))}
              </ul>
            ) : !loadCourses && <p className="mt-4 text-sm text-stone-600">Programme information unavailable.</p>}
            {electives.length > 0 && (
              <div className="mt-4 border-t border-stone-200 pt-4">
                <h3 className="text-sm font-bold text-stone-900">Elective subjects</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-700">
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
                <span className="material-symbols-outlined text-emerald-700 text-2xl">
                  menu_book
                </span>
                <h2 className="text-2xl font-extrabold text-stone-900 tracking-tight">
                  Programmes offered
                </h2>
              </div>
              <p className="text-sm text-stone-600 mt-1">
                Browse listed programs and admission guidance. Confirm current requirements with the institution.
              </p>
            </div>

            <span className="text-xs font-semibold text-stone-500 bg-white px-3 py-1.5 rounded-xl border border-stone-200 self-start sm:self-auto">
              Showing {filteredCourses.length} of {courses.length} {courses.length === 1 ? 'program' : 'programs'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-stone-500">Independent admission guidance; confirm current requirements with the institution. <Link to="/information-standards" className="underline">Sources & information standards</Link></p>
          {admissionGuide && (
            <section aria-labelledby="institution-admission-guide" className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
              <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                    <span aria-hidden="true" className="material-symbols-outlined text-2xl">picture_as_pdf</span>
                  </div>
                  <div>
                    {!isUniversityOfGhana && <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{admissionGuide.institution} admissions resource</p>}
                    <h3 id="institution-admission-guide" className="mt-1 text-lg font-bold text-stone-900">{isUniversityOfGhana ? 'Undergraduate Cut-off Points' : 'Undergraduate Programs & Cut-off Points'}</h3>
                    {!isUniversityOfGhana && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone-600">
                      {admissionGuide.description}
                    </p>}
                    {!isUniversityOfGhana && <p className="mt-2 text-xs font-medium text-stone-500">{admissionGuide.details}</p>}
                  </div>
                </div>
                {!isUniversityOfGhana && <div className="flex flex-wrap gap-2 lg:shrink-0">
                  <a href={admissionGuideUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
                    View guide
                    <span aria-hidden="true" className="material-symbols-outlined text-base">open_in_new</span>
                    <span className="sr-only"> (PDF, opens in a new tab)</span>
                  </a>
                </div>}
              </div>
              <p className="border-t border-emerald-100 bg-emerald-50/60 px-5 py-3 text-xs leading-relaxed text-emerald-900 sm:px-6">
                {isUniversityOfGhana ? 'Confirm current cut-off points and entry requirements with UG admissions before applying.' : <><strong>Planning your application:</strong> {admissionGuide.notice}</>}
              </p>
            </section>
          )}

          {coursesLoading && !courseData && <CardGridSkeleton count={3} />}
          {coursesError && <div role="alert" className="rounded-xl bg-error-container p-4">{coursesError} <button onClick={reloadCourses} className="underline">Retry programs</button></div>}
          {error && <p role="alert">{error} <button onClick={reload}>Retry institution</button></p>}
          {/* Search and Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-sm flex flex-col md:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-lg">
                search
              </span>
              <input
                type="text"
                placeholder="Search programs by name, faculty, or keyword..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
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
                className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 font-medium text-stone-700"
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
                  className="w-full px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 font-medium text-stone-700 truncate"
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
          </div>
        </div>

        {/* Program Cards Grid / List */}
        {coursesLoading && !courseData || coursesError && !courseData ? null : !courses.length ? (
          <p className="rounded-2xl border border-stone-200 bg-white p-5 text-stone-700">Programme information unavailable.</p>
        ) : filteredCourses.length > 0 ? (
          <div className="space-y-8">
            {Array.from(groupedCourses, ([level, programmes]) => (
              <section key={level} className="space-y-4">
                <h3 className="text-lg font-bold text-stone-900">{PROGRAMME_LEVELS[level] || 'Other programmes'}</h3>
                {programmes.map(course => <ProgramCard key={course.id} course={course} />)}
              </section>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center">
            <span className="material-symbols-outlined text-stone-300 text-5xl mb-3">
              search_off
            </span>
            <h3 className="text-lg font-bold text-stone-800 mb-1">
              No programs match your search
            </h3>
            <p className="text-sm text-stone-500 max-w-sm mx-auto mb-4">
              Try adjusting your search terms or clearing the level/faculty filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('')
                setSelectedLevel('all')
                setSelectedFaculty('all')
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold transition-colors"
            >
              <span className="material-symbols-outlined text-sm">restart_alt</span>
              Reset All Filters
            </button>
          </div>
        )}

        </>}

        <div className="mt-12">
          <NextStep
            title="Ready to take the next step?"
            description={`Explore scholarships to support your education at ${institution.name}, or talk with our AI Career Counsellor to discuss which course matches your goals.`}
            to="/scholarships"
            action="Find Scholarships"
            secondaryTo="/ai-chat"
            secondaryAction="Talk to AI Counsellor"
          />
        </div>
      </div>
    </div>
  )
}
