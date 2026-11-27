import InstitutionLogo from '../components/institution/InstitutionLogo'
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useApiResource } from '../hooks/useApiResource'
import { CardGridSkeleton } from '../components/ui/Skeleton'

const INSTITUTION_TYPES = [
  { key: 'all', label: 'All Institutions', icon: 'domain' },
  { key: 'university', label: 'Universities', icon: 'account_balance' },
  { key: 'technical_university', label: 'Technical Universities', icon: 'precision_manufacturing' },
  { key: 'college_of_education', label: 'Colleges of Education', icon: 'history_edu' },
  { key: 'nursing_training_college', label: 'Nursing Training Colleges', icon: 'medical_services' },
  { key: 'tvet_centre', label: 'TVET Centres', icon: 'construction' },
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
    <div className="min-h-screen bg-stone-50/60 pb-20">
      {/* Hero Header */}
      <div className="bg-[#1a2614] text-white pt-12 pb-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        
        <div className="max-w-6xl mx-auto relative z-10 space-y-4 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-emerald-300 border border-white/10">
            <span className="material-symbols-outlined text-sm">school</span>
            <span>Ghana Education Directory</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
            Educational Institutions & Cut-Off Points
          </h1>

          <p className="text-base text-stone-300 max-w-2xl leading-relaxed">
            Find senior high schools, universities and colleges across Ghana. See the programmes they offer and check published admission requirements.
          </p>

          {/* Search bar inside hero */}
          <form onSubmit={handleSearchSubmit} className="pt-2 max-w-2xl flex items-center gap-2">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 text-lg">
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
                placeholder="Search institution name or town (e.g. Legon, KNUST, Cape Coast)..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow transition-colors shrink-0"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 space-y-6">
        {/* Type Filter Pills & Region Filter */}
        <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Scrollable Type Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {INSTITUTION_TYPES.map((t) => {
              const active = activeType === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => handleTypeChange(t.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-stone-900 text-white shadow-sm'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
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
            <span className="text-xs font-semibold text-stone-500 hidden sm:inline">Region:</span>
            <select
              value={activeRegion}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="px-3 py-2 text-xs font-semibold bg-stone-100 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 text-stone-700"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Count Bar */}
        <div className="flex items-center justify-between text-xs text-stone-500 px-1">
          <span role="status">
            Showing <strong className="text-stone-800">{institutions.length}</strong> of {data?.count ?? institutions.length} institutions
            {activeType !== 'all' && ` in ${INSTITUTION_TYPES.find(t => t.key === activeType)?.label}`}
            {activeRegion !== 'All Regions' && ` (${activeRegion} Region)`}
          </span>
          {(activeType !== 'all' || activeRegion !== 'All Regions' || activeSearch) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-emerald-700 hover:text-emerald-800 font-semibold underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Institutions Grid */}
        {loading && data && <p role="status" className="mb-3 text-sm text-on-surface-variant">Updating institutions...</p>}
        {error && data && <p role="alert" className="mb-3 text-error">{error} <button onClick={reload} className="underline">Retry</button></p>}
        {loading && !data ? (
          <CardGridSkeleton count={6} variant="institution" className="gap-4" />
        ) : error && institutions.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-stone-200 text-center">
            <span className="material-symbols-outlined text-red-500 text-4xl mb-2">error</span>
            <p className="text-sm font-semibold text-stone-700">{error}</p>
            <button type="button" onClick={() => reload()} className="mt-4 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white">
              Try again
            </button>
          </div>
        ) : institutions.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center space-y-3">
            <span className="material-symbols-outlined text-stone-300 text-5xl">
              school
            </span>
            <h3 className="text-lg font-bold text-stone-800">
              No educational institutions found
            </h3>
            <p className="text-sm text-stone-500 max-w-sm mx-auto">
              We couldn't find any schools matching your search or filters. Try adjusting your parameters.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
          {error && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900" role="alert">
              <span>{error} Showing the last available results.</span>
              <button type="button" onClick={() => reload()} className="font-bold underline">Retry</button>
            </div>
          )}
          <div className="space-y-8">
            {institutionGroups.map((group) => (
              <section key={group.key} aria-labelledby={`institution-category-${group.key}`}>
                <div className="mb-3 flex items-center justify-between border-b border-stone-200 pb-2">
                  <h2 id={`institution-category-${group.key}`} className="text-lg font-bold text-stone-800">
                    {group.label}
                  </h2>
                  <span className="text-xs font-semibold text-stone-500">{group.institutions.length} on this page</span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {group.institutions.map((inst) => (
                    <div
                      key={inst.id}
                      className="bg-white rounded-2xl border border-stone-200/80 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden group"
                    >
                      <div className="p-5">
                        {/* Top Bar: Logo & Type */}
                        <div className="flex items-start gap-3.5 mb-3.5">
                          <InstitutionLogo src={inst.logo_url} />

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                                {formatType(inst.type)}
                              </span>
                              {inst.region && (
                                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-medium bg-stone-100 text-stone-600">
                                  {inst.region}
                                </span>
                              )}
                            </div>

                            <h3 className="break-words font-bold text-stone-900 group-hover:text-emerald-800 transition-colors text-base leading-snug">
                              {inst.name}
                            </h3>
                          </div>
                        </div>

                        {/* Location & Program Count */}
                        <div className="space-y-1 text-xs text-stone-500 mb-3">
                          {inst.location && (
                            <p className="flex items-center gap-1.5 text-stone-600 truncate">
                              <span className="material-symbols-outlined text-sm text-stone-400 shrink-0">place</span>
                              <span className="truncate">{inst.location}</span>
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-1">
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                              <span className="material-symbols-outlined text-[13px]">menu_book</span>
                              {inst.programme_count
                                ? `${inst.programme_count} listed ${inst.programme_count === 1 ? 'programme' : 'programmes'}`
                                : 'Programme information unavailable'}
                            </span>
                            {inst.verification_source && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-medium">
                                <span className="material-symbols-outlined text-[13px]">verified</span>
                                Source listed
                              </span>
                            )}
                          </div>
                          {inst.programme_count > 0 && (
                            <p className="text-xs text-stone-600">{inst.source_backed_programme_count} with recorded sources</p>
                          )}
                        </div>

                        {inst.programme_preview?.length > 0 && (
                          <ul aria-label="Selected programmes" className="mb-3 list-disc space-y-1 break-words pl-4 text-sm text-stone-700">
                            {inst.programme_preview.map(title => <li key={title}>{title}</li>)}
                          </ul>
                        )}

                        {/* Description snippet */}
                        {inst.description && (
                          <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                            {inst.description}
                          </p>
                        )}
                      </div>

                      {/* Footer Actions */}
                      <div className="border-t border-stone-100 bg-stone-50/70 p-3 px-5 flex items-center justify-between gap-2">
                        <Link
                          to={`/institutions/${inst.id}#institution-programmes`}
                          state={{ directorySearch: location.search, hasCourses: inst.courses_count > 0, school: inst.type === 'school' }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-stone-900 hover:bg-emerald-800 text-white text-xs font-bold transition-colors shadow-sm"
                        >
                          <span>View all programmes</span>
                          <span className="material-symbols-outlined text-sm">arrow_forward</span>
                        </Link>

                        {inst.application_url && (
                          <a
                            href={inst.application_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-white border border-stone-200 text-stone-700 hover:text-emerald-700 hover:bg-stone-50 transition-colors shrink-0"
                            title="Direct Application Link"
                          >
                            <span className="material-symbols-outlined text-sm">open_in_new</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          </>
        )}
        <nav aria-label="Institution pages" className="flex flex-wrap items-center justify-center gap-4 py-6">
          <button type="button" disabled={loading || page <= 1} onClick={() => { const next = new URLSearchParams(searchParams); next.set('page', String(page - 1)); setSearchParams(next) }} className="rounded-xl border px-4 py-2 disabled:opacity-40">Previous</button>
          <span className="text-sm">Page {page} of {Math.max(1, Math.ceil((data?.count ?? institutions.length) / 24))}</span>
          <button type="button" disabled={loading || !data?.next} onClick={() => { const next = new URLSearchParams(searchParams); next.set('page', String(page + 1)); setSearchParams(next) }} className="rounded-xl border px-4 py-2 disabled:opacity-40">Next</button>
          <Link to="/programmes" className="text-sm font-semibold text-emerald-800 underline">Browse all programmes</Link>
        </nav>
      </div>
    </div>
  )
}
