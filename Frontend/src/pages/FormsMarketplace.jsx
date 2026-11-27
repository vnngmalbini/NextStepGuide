import SafeImage from '../components/ui/SafeImage'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { apiGet } from '../services/apiClient'
import { CardGridSkeleton } from '../components/ui/Skeleton'

const ALL = 'all'

// Mirrors accounts.Institution.Type; also sets the filter order.
const TYPE_META = {
  university: { label: 'University', chip: 'bg-[#e3f0d6] text-[#285000]' },
  college_of_education: { label: 'College of Education', chip: 'bg-[#e3e9f5] text-[#2a3f66]' },
  nursing_training_college: { label: 'Nursing Training College', chip: 'bg-[#f8e1e6] text-[#7a2340]' },
  technical_university: { label: 'Technical University', chip: 'bg-[#fbecd2] text-[#7a4f00]' },
  tvet_centre: { label: 'TVET Centre', chip: 'bg-[#e6e1f2] text-[#45306b]' },
  school: { label: 'School', chip: 'bg-[#efefea] text-[#3a4232]' },
}

function typeLabel(type) {
  return TYPE_META[type]?.label ?? (type ?? '').replace(/_/g, ' ')
}

const INITIALS_SKIP = new Set(['of', 'and', 'the', 'for', 'st', 'st.', 'saint'])

// "Wiawso College of Education" -> "WCE". Used when there's no verified logo.
function initials(name = '') {
  const letters = name
    .split(',')[0]
    .split(/\s+/)
    .filter((word) => word && !INITIALS_SKIP.has(word.toLowerCase()))
    .map((word) => word.replace(/[^A-Za-z0-9]/g, '')[0])
    .filter(Boolean)
  return letters.slice(0, 3).join('').toUpperCase()
}

function InstitutionLogo({ institution }) {
  const [failed, setFailed] = useState(false)
  const logoUrl = institution?.logo_url

  if (!logoUrl || failed) {
    const badge = initials(institution?.name)
    return (
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold tracking-tight ${
          TYPE_META[institution?.type]?.chip ?? 'bg-[#f4f5f0] text-primary'
        }`}
        aria-hidden="true"
      >
        {badge || <Icon name="account_balance" className="text-[22px]" />}
      </div>
    )
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e3e5dc] bg-white p-1">
      <SafeImage
        src={logoUrl}
        alt={`${institution.name} logo`}
        loading="lazy"
        className="max-h-full max-w-full object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  )
}

function FormCard({ form }) {
  const institution = form.institution ?? {}
  const hasPrice = form.price_ghs !== null && form.price_ghs !== undefined
  const officialUrl = institution.application_url

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#e3e5dc] bg-white p-4 transition-shadow duration-300 hover:shadow-[0_12px_32px_rgba(26,38,20,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <InstitutionLogo institution={institution} />
        {institution.type && (
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${TYPE_META[institution.type]?.chip ?? 'bg-[#efefea] text-[#3a4232]'}`}
          >
            {typeLabel(institution.type)}
          </span>
        )}
      </div>

      {institution.id ? (
        <Link
          to={`/institutions/${institution.id}`}
          className="mt-4 font-headline-md text-[18px] font-semibold leading-snug text-[#1a2614] hover:text-primary transition-colors"
        >
          {institution.name}
        </Link>
      ) : (
        <h3 className="mt-4 font-headline-md text-[18px] font-semibold leading-snug text-[#1a2614]">{institution.name}</h3>
      )}
      <p className="mt-1 flex items-center gap-1 text-sm text-on-surface-variant">
        <Icon name="location_on" className="text-[15px]" />
        {institution.region ? `${institution.region} Region` : form.title}
      </p>

      <div className="mt-4 flex-1 space-y-2">
        {officialUrl ? (
          <p className="flex items-center gap-1.5 rounded-lg bg-[#f4f5f0] px-3 py-2 text-xs font-medium text-primary">
            <Icon name="verified_user" className="text-[15px]" />
            Links to the official admissions portal
          </p>
        ) : (
          <p className="flex items-center gap-1.5 rounded-lg bg-[#f4f5f0] px-3 py-2 text-xs text-on-surface-variant">
            <Icon name="schedule" className="text-[15px]" />
            Official portal link not yet verified
          </p>
        )}
        {hasPrice && (
          <p className="flex items-center justify-between px-1 text-sm">
            <span className="text-on-surface-variant">Application fee</span>
            <span className="font-semibold text-[#1a2614]">GHS {Number(form.price_ghs).toFixed(0)}</span>
          </p>
        )}
        {!hasPrice && officialUrl && (
          <p className="px-1 text-sm text-on-surface-variant">Check the official admissions page for the current application fee.</p>
        )}
      </div>

      <div className="mt-5 space-y-2">
        {institution.id && (
          <Link
            to={`/institutions/${institution.id}`}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/20 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-emerald-50"
          >
            <Icon name="school" className="text-[16px]" />
            View School & Programs
          </Link>
        )}
        {officialUrl && (
          <a
            href={officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2d5700] active:scale-[0.99]"
          >
            Apply on official portal <Icon name="arrow_outward" className="text-[16px]" />
          </a>
        )}
        <Link
          to={`/sponsorship/eligibility?form=${form.id}`}
          className="flex w-full items-center justify-center rounded-xl border border-[#d5d9cc] py-2.5 text-sm font-medium text-primary transition-colors hover:bg-[#f4f5f0]"
        >
          Request fee sponsorship
        </Link>
      </div>
    </article>
  )
}

const HERO_POINTS = [
  ['open_in_new', 'Official admissions portals'],
  ['block', 'No third-party forms'],
  ['volunteer_activism', 'Sponsorship on any listing'],
]

export default function FormsMarketplace() {
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [activeType, setActiveType] = useState(ALL)
  const [search, setSearch] = useState('')

  useEffect(() => {
    apiGet('/application-forms/')
      .then((data) => setForms(data.results ?? data))
      .catch(() => setLoadError('Could not load application forms right now. Please try again later.'))
      .finally(() => setLoading(false))
  }, [])

  const types = useMemo(() => {
    const present = new Set(forms.map((f) => f.institution?.type).filter(Boolean))
    const known = Object.keys(TYPE_META).filter((t) => present.has(t))
    return [...known, ...[...present].filter((t) => !TYPE_META[t])]
  }, [forms])

  const q = search.trim().toLowerCase()
  const filteredForms = useMemo(
    () =>
      forms.filter((form) => {
        const inst = form.institution ?? {}
        const matchesType = activeType === ALL || inst.type === activeType
        const matchesSearch =
          !q || [inst.name, inst.region, form.title].filter(Boolean).some((text) => text.toLowerCase().includes(q))
        return matchesType && matchesSearch
      }),
    [forms, activeType, q],
  )

  const pillClass = (active) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
      active ? 'border-[#1a2614] bg-[#1a2614] text-white' : 'border-[#dfe2d8] bg-white text-[#1a2614] hover:border-[#1a2614]/40'
    }`

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-8 md:px-10 md:py-10">
      {/* Hero */}
      <section className="relative mb-8 overflow-hidden rounded-3xl bg-[#1a2614] px-6 py-8 text-white md:px-9 md:py-10">
        <svg
          aria-hidden="true"
          viewBox="0 0 120 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="pointer-events-none absolute bottom-0 right-0 hidden h-[75%] text-[#22351a] lg:block"
        >
          <path d="M60 200V40c0-18 14-30 32-30h40" />
          <path d="M60 120c0-18 14-30 32-30h40" />
        </svg>
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/85">
              <Icon name="verified_user" className="text-[14px]" />
              Institution application listings
            </span>
            <h1 className="mt-4 font-headline-lg text-[30px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[38px]">
              Apply directly to Ghana&apos;s top institutions.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-white/75">
              Check each listing for the institution’s application link and fee information. Confirm the destination and current fee before paying. Sponsorship requests are subject to review and available funding.
            </p>
          </div>
          <ul className="space-y-2 lg:w-[230px] lg:shrink-0">
            {HERO_POINTS.map(([icon, text]) => (
              <li key={text} className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm font-medium">
                <Icon name={icon} className="text-[17px] text-white/80" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Institutions */}
      <section>
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-headline-md text-[24px] font-semibold text-[#1a2614]">Institutions</h2>
            <p className="mt-0.5 text-sm text-on-surface-variant">Real institutions, real official application links.</p>
          </div>
          <div className="relative w-full sm:w-[260px]">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search institutions"
              aria-label="Search institutions"
              className="w-full rounded-xl border border-[#dfe2d8] bg-white py-2.5 pl-11 pr-4 text-sm text-[#1a2614] placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e5dc] pb-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by institution type">
            <button type="button" onClick={() => setActiveType(ALL)} aria-pressed={activeType === ALL} className={pillClass(activeType === ALL)}>
              All types
            </button>
            {types.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setActiveType(type)}
                aria-pressed={activeType === type}
                className={`${pillClass(activeType === type)} capitalize`}
              >
                {typeLabel(type)}
              </button>
            ))}
          </div>
          {!loading && !loadError && (
            <span className="text-sm text-on-surface-variant">
              {filteredForms.length} {filteredForms.length === 1 ? 'institution' : 'institutions'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <CardGridSkeleton count={6} className="col-span-full" />
          ) : loadError ? (
            <p className="col-span-full py-8 text-center text-sm font-medium text-error">{loadError}</p>
          ) : filteredForms.length > 0 ? (
            filteredForms.map((form) => <FormCard key={form.id} form={form} />)
          ) : (
            <p className="col-span-full py-8 text-center text-sm text-on-surface-variant">
              {q ? 'No institutions match your search.' : 'No forms found in this category yet.'}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
