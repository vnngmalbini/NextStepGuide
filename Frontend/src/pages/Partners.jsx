import SafeImage from '../components/ui/SafeImage'
import { useEffect, useState } from 'react'
import Icon from '../components/ui/Icon'
import { Link } from 'react-router-dom'
import EmptyState from '../components/ui/EmptyState'
import ErrorState from '../components/ui/ErrorState'
import PhotoCard from '../components/ui/PhotoCard'
import PhotoHero from '../components/ui/PhotoHero'
import { primaryButton } from '../components/ui/buttonStyles'
import { getPartners } from '../services/partnerService'

const TYPE_LABELS = { individual: 'Individual', family: 'Family', ngo: 'NGO' }

const WAYS_TO_HELP = [
  { photo: 'step-discover', title: 'Pay for a student', text: 'Cover a form or school fee.' },
  { photo: 'step-next', title: 'Be a mentor', text: 'Share what you know.' },
  { photo: 'computer-class', title: 'Fund a programme', text: 'Workshops and internet.' },
]

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function PartnerCard({ partner }) {
  const content = (
    <>
      <div className="flex h-16 w-16 shrink-0 items-center justify-center">
        {partner.logo ? (
          <SafeImage src={partner.logo} alt={partner.name} loading="lazy" className="max-h-16 max-w-full object-contain" />
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary-container font-headline-sm text-headline-sm text-on-secondary-container">
            {initials(partner.name)}
          </span>
        )}
      </div>
      <div>
        <p className="text-[14px] text-on-surface-variant">
          {TYPE_LABELS[partner.partner_type] ?? partner.partner_type}
        </p>
        <h3 className="break-words text-[17px] font-bold text-[#14231a]">{partner.name}</h3>
        {partner.description && (
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">{partner.description}</p>
        )}
      </div>
    </>
  )
  const className =
    'flex h-full min-w-0 items-center gap-4 rounded-3xl border border-outline-variant/50 bg-white p-4 shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:p-5'
  return partner.website ? (
    <a href={partner.website} target="_blank" rel="noopener noreferrer" className={`${className} transition-transform hover:-translate-y-1`}>
      {content}
    </a>
  ) : (
    <div className={className}>{content}</div>
  )
}

export default function Partners() {
  const [partners, setPartners] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error

  function load() {
    setStatus('loading')
    getPartners()
      .then((data) => {
        setPartners(data)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }

  useEffect(load, [])

  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="agric-team" focus="50% 45%" title="Help a young person" text="People, families and groups who support students in Ghana.">
        <Link to="/partners/apply" className={primaryButton}><Icon name="handshake" className="text-[22px]" />Become a partner</Link>
      </PhotoHero>

      <section className="mt-8">
        {status === 'loading' && (
          <p className="flex items-center gap-2 font-body-md text-on-surface-variant">
            <Icon name="sync" className="animate-spin" /> Loading partners...
          </p>
        )}
        {status === 'error' && <ErrorState title="We couldn't load our partners" message="Please check your internet and try again." onRetry={load} />}
        {status === 'ready' && partners.length === 0 && (
          <EmptyState photo="policy-meeting" title="Be our first partner" text="Your name will be the first one here." />
        )}
        {status === 'ready' && partners.length > 0 && (
          <div className="card-grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((partner) => (
              <PartnerCard key={partner.id} partner={partner} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-[24px] font-bold text-[#14231a]">Ways to help</h2>
        <div className="grid auto-rows-fr gap-4 md:grid-cols-3 md:gap-5">
          {WAYS_TO_HELP.map((way) => <PhotoCard key={way.title} {...way} to="/partners/apply" />)}
        </div>
      </section>
    </div>
  )
}
