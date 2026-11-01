import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getInstitution, getInstitutionCourses } from '../services/institutionService'
import ProgramCard from '../components/institution/ProgramCard'
import NextStep from '../components/ui/NextStep'

export default function InstitutionDetail() {
  const { institutionId } = useParams()
  const [institution, setInstitution] = useState(null)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLevel, setSelectedLevel] = useState('all')
  const [selectedFaculty, setSelectedFaculty] = useState('all')

  useEffect(() => {
    let isMounted = true

    async function loadData() {
      try {
        setLoading(true)
        setError(null)
        const [instData, coursesData] = await Promise.all([
          getInstitution(institutionId),
          getInstitutionCourses(institutionId),
        ])

        if (isMounted) {
          setInstitution(instData)
          setCourses(Array.isArray(coursesData) ? coursesData : (coursesData.results || []))
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load institution details:', err)
          setError(err.message || 'Could not load institution details.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    if (institutionId) {
      loadData()
    }

    return () => {
      isMounted = false
    }
  }, [institutionId])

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

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50/50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
          <div className="h-6 w-36 bg-stone-200 rounded"></div>
          <div className="h-64 bg-stone-200 rounded-3xl"></div>
          <div className="h-12 bg-stone-200 rounded-2xl"></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-48 bg-stone-200 rounded-2xl"></div>
            <div className="h-48 bg-stone-200 rounded-2xl"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !institution) {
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
            {error || "We couldn't find the institution you are looking for."}
          </p>
          <Link
            to="/institutions"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1a2614] text-white text-sm font-semibold hover:bg-stone-800 transition-colors"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Back to Institutions
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-stone-50/60 pb-20">
      {/* Breadcrumb Header */}
      <div className="border-b border-stone-200/70 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <Link
            to="/institutions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            <span>All Institutions</span>
          </Link>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500">
            <span className="material-symbols-outlined text-sm text-emerald-700">verified</span>
            <span>DERA Education Directory</span>
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* School Hero Card */}
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-sm overflow-hidden p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Logo */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border border-stone-200 bg-stone-50 flex items-center justify-center p-2.5 shrink-0 overflow-hidden shadow-inner">
              {institution.logo_url ? (
                <img
                  src={institution.logo_url}
                  alt={institution.name}
                  className="max-h-full max-w-full object-contain"
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = ''
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <span className="material-symbols-outlined text-4xl text-stone-400">
                  school
                </span>
              )}
            </div>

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
                    Verified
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
                  `${institution.name} is a leading ${formatType(institution.type).toLowerCase()} located in ${institution.location || institution.region || 'Ghana'}, committed to academic excellence, skills development, and research.`}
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
                <span className="font-bold text-stone-900">{courses.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Programs Offered Section Header & Controls */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-700 text-2xl">
                  menu_book
                </span>
                <h2 className="text-2xl font-extrabold text-stone-900 tracking-tight">
                  Academic Programs & Courses
                </h2>
              </div>
              <p className="text-sm text-stone-600 mt-1">
                Explore programs offered at {institution.name}, cut-off aggregate scores, entry requirements, and career options.
              </p>
            </div>

            <span className="text-xs font-semibold text-stone-500 bg-white px-3 py-1.5 rounded-xl border border-stone-200 self-start sm:self-auto">
              Showing {filteredCourses.length} of {courses.length} {courses.length === 1 ? 'program' : 'programs'}
            </span>
          </div>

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
                <option value="all">All Degree Levels</option>
                <option value="bachelors">Bachelor's Degree</option>
                <option value="diploma">Diploma</option>
                <option value="hnd">HND</option>
                <option value="certificate">Certificate</option>
                <option value="masters">Master's Degree</option>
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
        {filteredCourses.length > 0 ? (
          <div className="space-y-4">
            {filteredCourses.map((course) => (
              <ProgramCard key={course.id} course={course} />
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
