import EmptyState from '../components/ui/EmptyState'
import Pager from '../components/ui/Pager'
import { secondaryButton } from '../components/ui/buttonStyles'
import ErrorState, { ErrorNotice } from '../components/ui/ErrorState'
import InstitutionLogo from '../components/institution/InstitutionLogo'
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useApiResource } from '../hooks/useApiResource'
import { CardGridSkeleton } from '../components/ui/Skeleton'

const INSTITUTION_TYPES = [
  { key: 'all', label: 'All', icon: 'domain' },
  { key: 'university', label: 'Universities', icon: 'account_balance' },
  { key: 'technical_university', label: 'Technical Universities', icon: 'precision_manufacturing' },
  { key: 'college_of_education', label: 'Teacher Training', icon: 'history_edu' },
  { key: 'nursing_training_college', label: 'Nursing', icon: 'medical_services' },
  { key: 'tvet_centre', label: 'Skills Training', icon: 'construction' },
  { key: 'school', label: 'Senior High Schools', icon: 'school' },
]

const REGIONS = [
  'All Regions',
  'Greater Accra',
  'Ashanti',
  'Central',
  'Eastern',
  'Western',
  'Volta',
  'Northern',
  'Upper East',
  'Upper West',
  'Bono',
  'Bono East',
  'Ahafo',
  'Oti',
  'North East',
  'Savannah',
  'Western North',
]

export default function InstitutionsDirectory() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const activeType = INSTITUTION_TYPES.find(({ key }) => key === searchParams.get('type'))?.key || 'all'
  const activeRegion = searchParams.get('region') || 'All Regions'
  const activeSearch = searchParams.get('search') || ''

  const [searchTerm, setSearchTerm] = useState(activeSearch)
  useEffect(() => setSearchTerm(activeSearch), [activeSearch])

  const params = new URLSearchParams()
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  params.set('view', 'directory')
  params.set('page', String(page))
  if (activeType !== 'all') params.set('type', activeType)
  if (activeRegion !== 'All Regions') params.set('region', activeRegion)
  if (activeSearch) params.set('search', activeSearch)
  const { data, loading, error, reload } = useApiResource(`/institutions/?${params}`, { keepPreviousData: true })
  const institutions = data?.results ?? data ?? []
  const institutionGroups = INSTITUTION_TYPES.slice(1)
    .map(({ key, label }) => ({
      key,
      label,
      institutions: institutions.filter((institution) => institution.type === key),
    }))
    .filter((group) => group.institutions.length > 0)

  const handleTypeChange = (type) => {
    const next = new URLSearchParams(searchParams)
    next.delete('page')
    if (type === 'all') next.delete('type')
    else next.set('type', type)
    setSearchParams(next)
  }

  const handleRegionChange = (region) => {
    const next = new URLSearchParams(searchParams)
    next.delete('page')
    if (region === 'All Regions') next.delete('region')
    else next.set('region', region)
    setSearchParams(next)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const next = new URLSearchParams(searchParams)
    next.delete('page')
    if (searchTerm.trim()) next.set('search', searchTerm.trim())
    else next.delete('search')
    setSearchParams(next)
  }

  const handleClearFilters = () => {
    setSearchTerm('')
    setSearchParams(new URLSearchParams())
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
      case 'tvet_centre':
        return 'TVET Centre'
      case 'school':
        return 'Senior High'
      default:
        return type ? type.replace(/_/g, ' ') : 'Institution'
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8f3]/60 pb-20">
      {/* Hero Header */}
      <div className="bg-[#1a2614] text-white pt-12 pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Balme Library, University of Ghana. Photo: Unsplash (Unsplash License). */}
        <img
          src="/images/institutions-hero-1280.webp"
          srcSet="/images/institutions-hero-640.webp 640w, /images/institutions-hero-960.webp 960w, /images/institutions-hero-1280.webp 1280w"
          sizes="100vw"
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
          className="site-image absolute inset-0 h-full w-full !object-cover !object-[center_40%] pointer-events-none"
        />
        <div className="absolute inset-0 bg-[#1a2614]/60 sm:hidden pointer-events-none" />
        <div className="absolute inset-0 hidden sm:block bg-gradient-to-r from-[#1a2614]/85 via-[#1a2614]/50 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#1a2614]/60 to-transparent pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10 space-y-4 text-center sm:text-left [text-shadow:0_1px_12px_rgba(0,0,0,0.45)]">
          <h1 className="text-[40px] sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] leading-[1.05]">
            Find your school
          </h1>

          <p className="text-[18px] text-white max-w-2xl leading-relaxed">
            Schools and colleges all over Ghana.
          </p>

          {/* Search bar inside hero */}
          <form onSubmit={handleSearchSubmit} className="pt-2 max-w-2xl flex items-center gap-2">
            <div className="relative flex-1">
              <span className="max-sm:!hidden material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-lg">
                search
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  const value = e.target.value
                  setSearchTerm(value)
                  if (!value) {
                    const next = new URLSearchParams(searchParams)
                    next.delete('search')
                    next.delete('page')
                    setSearchParams(next, { replace: true })
                  }
                }}
                placeholder="School name or town" aria-label="School name or town"
                className="w-full pl-5 sm:pl-10 pr-12 py-3 rounded-full bg-white text-[#14231a] text-[16px] focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('')
                    const next = new URLSearchParams(searchParams)
                    next.delete('search')
                    next.delete('page')
                    setSearchParams(next, { replace: true })
                  }}
                  aria-label="Clear search" className="absolute right-0.5 top-1/2 flex -translate-y-1/2 items-center justify-center text-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>
            <button
              type="submit"
              aria-label="Search"
              className="pressable flex min-h-12 items-center justify-center gap-2 px-6 py-3 max-sm:w-12 max-sm:px-0 rounded-full bg-primary hover:bg-[#2f5c00] text-white font-semibold text-[16px] shadow shrink-0"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">search</span>
              <span className="hidden sm:inline">Search</span>
            </button>
          </form>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 space-y-6">
        {/* Type Filter Pills & Region Filter */}
        <div className="glass p-4 rounded-3xl flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 overflow-hidden">
          {/* Scrollable Type Pills */}
          <div className="-mr-4 flex items-center gap-1.5 overflow-x-auto pb-1 pr-8 [mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)] [scrollbar-width:none] md:mr-0 md:flex-wrap md:overflow-visible md:pb-0 md:pr-0 md:[mask-image:none] [&::-webkit-scrollbar]:hidden">
            {INSTITUTION_TYPES.map((t) => {
              const active = activeType === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => handleTypeChange(t.key)}
                  aria-pressed={active}
                  className={`pressable inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[15px] font-semibold whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-white hover:bg-[#e6ebe0] text-[#14231a]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]">{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              )
            })}
          </div>

          {/* Region Dropdown */}
          <div className="shrink-0 flex items-center gap-2">
            <label htmlFor="school-region" className="text-[15px] font-medium text-[#14231a]">Region</label>
            <select
              id="school-region"
              value={activeRegion}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="flex-1 px-4 py-2 text-[16px] bg-white border border-outline-variant/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-on-surface-variant"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Count Bar (hidden while the list failed to load) */}
        <div className={`flex items-center justify-between text-[15px] text-on-surface-variant px-1 ${error && institutions.length === 0 ? 'hidden' : ''}`}>
          <span role="status">
            {loading && !data ? 'Loading schools…' : <><strong className="text-[#14231a]">{data?.count ?? institutions.length}</strong> schools</>}
            {activeType !== 'all' && ` in ${INSTITUTION_TYPES.find(t => t.key === activeType)?.label}`}
            {activeRegion !== 'All Regions' && ` (${activeRegion} Region)`}
          </span>
          {(activeType !== 'all' || activeRegion !== 'All Regions' || activeSearch) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-primary hover:text-primary font-semibold underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Institutions Grid */}
        {loading && data && <p role="status" className="mb-3 text-sm text-on-surface-variant">Loading…</p>}
        {loading && !data ? (
          <CardGridSkeleton count={6} variant="institution" className="gap-4" />
        ) : error && institutions.length === 0 ? (
          <ErrorState title="We couldn't load the institutions" message={error} onRetry={reload} />
        ) : institutions.length === 0 ? (
          <EmptyState photo="step-discover" title="No school found" text="Try another name, or see all schools.">
            <button type="button" onClick={handleClearFilters} className={secondaryButton}>See all schools</button>
          </EmptyState>
        ) : (
          <>
          {error && (
            <ErrorNotice className="mb-4" message={`${error} Showing the last available results.`} onRetry={reload} />
          )}
          <div className="space-y-8">
            {institutionGroups.map((group) => (
              <section key={group.key} aria-labelledby={`institution-category-${group.key}`}>
                <div className="mb-3 flex items-center justify-between border-b border-outline-variant/60 pb-2">
                  <h2 id={`institution-category-${group.key}`} className="text-lg font-bold text-[#14231a]">
                    {group.label}
                  </h2>
                                  </div>
                <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {group.institutions.map((inst) => (
                    <Link
                      key={inst.id}
                      to={`/institutions/${inst.id}`}
                      state={{ directorySearch: location.search, hasCourses: inst.courses_count > 0, school: inst.type === 'school' }}
                      className="group flex items-center gap-4 rounded-3xl border border-outline-variant/50 bg-white p-4 shadow-[0_8px_24px_rgba(20,35,26,0.06)] hover:border-primary/40 sm:p-5"
                    >
                      <InstitutionLogo src={inst.logo_url} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-3 break-words text-[16px] sm:text-[18px] font-bold leading-snug text-[#14231a] group-hover:text-primary">{inst.name}</span>
                        <span className="mt-1 block text-[15px] text-on-surface-variant">{inst.region || inst.location || formatType(inst.type)}</span>
                        <span className={`mt-1 block text-[15px] ${inst.programme_count ? 'font-semibold text-primary' : 'text-on-surface-variant'}`}>
                          {inst.programme_count ? `${inst.programme_count} ${inst.programme_count === 1 ? 'course' : 'courses'}` : 'No courses listed yet'}
                        </span>
                      </span>
                      <span className="material-symbols-outlined text-primary" aria-hidden="true">chevron_right</span>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
          </>
        )}
        <Pager
          label="School pages"
          page={page}
          pages={Math.ceil((data?.count ?? institutions.length) / 24)}
          hasNext={Boolean(data?.next)}
          loading={loading}
          onPage={(n) => { const next = new URLSearchParams(searchParams); next.set('page', String(n)); setSearchParams(next); window.scrollTo(0, 0) }}
        />
        <div className="pb-8 text-center"><Link to="/programmes" className={secondaryButton}>See all courses</Link></div>
      </div>
    </div>
  )
}
