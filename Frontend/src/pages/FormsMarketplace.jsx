import SafeImage from '../components/ui/SafeImage'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useApiResource } from '../hooks/useApiResource'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import PhotoHero from '../components/ui/PhotoHero'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'
import { CardGridSkeleton } from '../components/ui/Skeleton'

const ALL = 'all'
const PAGE_SIZE = 12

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
    <article className="flex h-full flex-col rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.06)]">
      <div className="flex items-start gap-4">
        <InstitutionLogo institution={institution} />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-headline-md text-[19px] font-bold leading-snug text-[#14231a]">
            {institution.id ? <Link to={`/institutions/${institution.id}`} className="hover:text-primary">{institution.name}</Link> : institution.name}
          </h3>
          <p className="mt-1 text-[15px] text-on-surface-variant">{institution.region ? `${institution.region} Region` : form.title}</p>
        </div>
      </div>
      <p className="mb-5 mt-4 flex items-center gap-2.5 text-[16px] text-[#2f3b30]">
        <Icon name="payments" className="text-[22px] text-primary" />
        {hasPrice ? <span>Form costs <strong>GHS {Number(form.price_ghs).toFixed(0)}</strong></span> : 'Check the fee on the school’s website'}
      </p>
      <div className="mt-auto grid gap-2.5">
        {officialUrl ? (
          <a href={officialUrl} target="_blank" rel="noopener noreferrer" className={primaryButton} aria-label={`Apply to ${institution.name} on its own website`}>
            Apply on school website <Icon name="open_in_new" className="text-[20px]" />
          </a>
        ) : (
          <p className="text-[15px] text-on-surface-variant">We have not confirmed this school’s website yet.</p>
        )}
        <Link to={`/sponsorship/eligibility?form=${form.id}`} className={secondaryButton}>I need help to pay</Link>
      </div>
    </article>
  )
}

export default function FormsMarketplace() {
  const { data, loading, error: loadError, reload } = useApiResource('/application-forms/')
  const forms = useMemo(() => data?.results ?? data ?? [], [data])
  const [activeType, setActiveType] = useState(ALL)
  const [search, setSearch] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)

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
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="step-discover" focus="60% 50%" title="Get your school form" text="We send you to the school’s own website. Check the fee there before you pay." className="mb-8" />

      {/* Institutions */}
      <section>
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-headline-md text-[24px] font-semibold text-[#1a2614]">Choose a school</h2>
                      </div>
          <div className="relative w-full sm:w-[260px]">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setVisible(PAGE_SIZE) }}
              placeholder="Search schools"
              aria-label="Search schools"
              className="w-full rounded-xl border border-[#dfe2d8] bg-white py-3 pl-11 pr-4 text-[16px] text-[#1a2614] placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e5dc] pb-4">
          <div className="chip-row w-full" role="group" aria-label="Filter by institution type">
            <button type="button" onClick={() => { setActiveType(ALL); setVisible(PAGE_SIZE) }} aria-pressed={activeType === ALL} className={pillClass(activeType === ALL)}>
              All types
            </button>
            {types.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => { setActiveType(type); setVisible(PAGE_SIZE) }}
                aria-pressed={activeType === type}
                className={`${pillClass(activeType === type)} capitalize`}
              >
                {typeLabel(type)}
              </button>
            ))}
          </div>
          {!loading && !loadError && (
            <span className="text-sm text-on-surface-variant">
              {filteredForms.length} {filteredForms.length === 1 ? 'school' : 'schools'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <CardGridSkeleton count={6} className="col-span-full" />
          ) : loadError ? (
            <ErrorState className="col-span-full" title="We couldn't load the forms" message={loadError} onRetry={reload} />
          ) : filteredForms.length > 0 ? (
            filteredForms.slice(0, visible).map((form) => <FormCard key={form.id} form={form} />)
          ) : (
            <EmptyState className="col-span-full" photo="student-laptop" title="No school found" text="Try another name or choose All types." />
          )}
        </div>
        {!loading && !loadError && filteredForms.length > visible && (
          <div className="mt-6 text-center">
            <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE)} className={secondaryButton}>Show more schools</button>
          </div>
        )}
      </section>
    </div>
  )
}
