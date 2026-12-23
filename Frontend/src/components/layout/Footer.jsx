import { Link } from 'react-router-dom'
import { BrandLogoFull } from '../ui/BrandLogo'
import Icon from '../ui/Icon'
import { FOOTER_GROUPS } from '../../config/publicNav'

const CONTACT = [
  { label: 'deravee2602@gmail.com', href: 'mailto:deravee2602@gmail.com' },
  { label: '053 502 2447', href: 'whatsapp://send?phone=233535022447' },
  { label: 'Kumasi, Ghana' },
]

const linkClass = 'font-body-md text-body-md text-on-surface-variant transition-colors hover:text-primary'

export default function Footer() {
  return (
    <footer className="border-t border-outline-variant/40 bg-[#f8f8f5] px-margin-mobile md:px-margin-desktop">
      {/* Phones: one short row per group, opened with a tap. */}
      <div className="pt-4 md:hidden">
        {FOOTER_GROUPS.map((group) => (
          <details key={group.title} className="group border-b border-outline-variant/40">
            <summary className="flex min-h-[52px] list-none items-center justify-between text-[16px] font-semibold text-[#14231a] [&::-webkit-details-marker]:hidden">
              {group.title} <Icon name="expand_more" className="text-[22px] text-primary transition-transform group-open:rotate-180" />
            </summary>
            <ul className="grid grid-cols-2 gap-x-4 pb-3">
              {group.links.map((link) => (
                <li key={link.label}><Link className="flex min-h-11 items-center text-[16px] text-on-surface-variant" to={link.to}>{link.label}</Link></li>
              ))}
            </ul>
          </details>
        ))}
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 pb-14 pt-16 max-md:hidden lg:grid-cols-5">
        <div className="col-span-2 lg:col-span-1">
          <Link to="/" className="inline-block" aria-label="NextStepGuide home">
            <BrandLogoFull className="w-52" />
          </Link>
        </div>

        {FOOTER_GROUPS.map((group) => (
          <div key={group.title}>
            <h2 className="mb-4 font-label-lg text-[16px] font-semibold text-[#14231a]">{group.title}</h2>
            <ul className="space-y-2.5">
              {group.links.map((link) => (
                <li key={link.label}>
                  <Link className={linkClass} to={link.to}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-3 border-outline-variant/40 pb-24 pt-5 md:gap-4 md:border-t md:pt-6 font-label-sm text-[14px] md:pb-6 text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 NextStepGuide. All rights reserved.</p>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <Link className="transition-colors hover:text-primary" to="/information-standards">Sources & information standards</Link>
          {CONTACT.map((item) =>
            item.href ? (
              <a key={item.label} className="transition-colors hover:text-primary" href={item.href}>
                {item.label}
              </a>
            ) : (
              <span key={item.label}>{item.label}</span>
            )
          )}
          <Link className="transition-colors hover:text-primary" to="/help">
            Help Centre
          </Link>
          <Link className="transition-colors hover:text-primary" to="/image-credits">
            Image credits
          </Link>
        </div>
      </div>
    </footer>
  )
}
