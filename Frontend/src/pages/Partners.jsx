import SafeImage from '../components/ui/SafeImage'
import { useEffect, useState } from 'react'
import Icon from '../components/ui/Icon'
import Button from '../components/ui/Button'
import { getPartners } from '../services/partnerService'

const TYPE_LABELS = { individual: 'Individual', family: 'Family', ngo: 'NGO' }

const WAYS_TO_HELP = [
  { icon: 'school', title: 'Sponsor a student', body: 'Cover application form fees or school costs for a student who needs it.' },
  { icon: 'record_voice_over', title: 'Mentor', body: 'Share your career experience with young people choosing what to study.' },
  { icon: 'volunteer_activism', title: 'Fund a programme', body: 'Support career workshops and internet access in rural communities.' },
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
      <div className="flex h-20 items-center justify-center rounded-lg bg-white">
        {partner.logo ? (
          <SafeImage src={partner.logo} alt={partner.name} loading="lazy" className="max-h-14 max-w-[80%] object-contain" />
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary-container font-headline-sm text-headline-sm text-on-secondary-container">
            {initials(partner.name)}
          </span>
        )}
      </div>
      <div>
        <p className="font-label-sm text-label-sm uppercase tracking-wide text-secondary">
          {TYPE_LABELS[partner.partner_type] ?? partner.partner_type}
        </p>
        <h3 className="font-headline-sm text-[20px] font-semibold text-primary">{partner.name}</h3>
        {partner.description && (
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">{partner.description}</p>
        )}
      </div>
    </>
  )
  const className =
    'flex h-full min-w-0 flex-col gap-md rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-md shadow-[0px_4px_20px_rgba(13,31,8,0.05)]'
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

  useEffect(() => {
    getPartners()
      .then((data) => {
        setPartners(data)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  return (
    <div className="mx-auto max-w-[1280px] px-margin-mobile md:px-margin-desktop">
      <section className="py-lg text-center md:text-left">
        <h1 className="mb-sm font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg">
          Our Partners
        </h1>
        <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
          Individuals, families and NGOs who help young people in Ghana get to school, choose a career and keep going.
        </p>
        <Button to="/partners/apply" icon="handshake" className="mt-md !rounded-lg bg-secondary text-on-secondary hover:opacity-90">
          Become a partner
        </Button>
      </section>

      <section className="mb-xl">
        {status === 'loading' && (
          <p className="flex items-center gap-2 font-body-md text-on-surface-variant">
            <Icon name="sync" className="animate-spin" /> Loading partners...
          </p>
        )}
        {status === 'error' && (
          <p className="font-body-md text-on-surface-variant">We couldn&apos;t load our partners right now. Please try again later.</p>
        )}
        {status === 'ready' && partners.length === 0 && (
          <div className="flex flex-col items-center rounded-xl bg-secondary-container p-lg text-center text-on-secondary-container">
            <Icon name="handshake" className="mb-sm text-[48px]" />
            <h2 className="font-headline-sm text-headline-sm">Be our first partner</h2>
            <p className="mt-xs max-w-md font-body-md text-body-md">
              We&apos;re just getting started. Partner with NextStepGuide and your name will be the first one here.
            </p>
          </div>
        )}
        {status === 'ready' && partners.length > 0 && (
          <div className="card-grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((partner) => (
              <PartnerCard key={partner.id} partner={partner} />
            ))}
          </div>
        )}
      </section>

      <section className="mb-xl">
        <h2 className="mb-md font-headline-sm text-headline-sm text-primary">Ways to partner with us</h2>
        <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
          {WAYS_TO_HELP.map((way) => (
            <div key={way.title} className="flex flex-col gap-sm rounded-xl bg-surface-container-lowest p-md shadow-[0px_4px_20px_rgba(13,31,8,0.05)]">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary-container">
                <Icon name={way.icon} className="text-secondary" />
              </span>
              <h3 className="font-label-lg text-[18px] font-semibold text-primary">{way.title}</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">{way.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
