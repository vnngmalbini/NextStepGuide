import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { secondaryButton } from '../components/ui/buttonStyles'

export default function InformationStandards() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-margin-mobile py-6 text-[16px] leading-relaxed text-on-surface-variant md:py-12">
      <h1 className="text-[32px] font-bold leading-tight text-[#14231a] md:text-[44px]">Where our facts come from</h1>
      <ul className="space-y-3 rounded-3xl bg-[#f1f4ee] p-6 text-[17px] text-[#14231a]">
        <li className="flex gap-3"><Icon name="verified" className="text-[24px] text-primary" />We show where information comes from.</li>
        <li className="flex gap-3"><Icon name="info" className="text-[24px] text-primary" />Always check with the school or provider before you pay or apply.</li>
        <li className="flex gap-3"><Icon name="lock" className="text-[24px] text-primary" />Don’t share private details with the AI helper.</li>
      </ul>
      <p>NextStepGuide is independent. A school on our list is not a partner or approved by us.</p>
      <details className="rounded-3xl border border-outline-variant/60 bg-white px-6 py-3 [&>p]:mb-3">
        <summary className="flex items-center text-[18px] font-semibold text-[#14231a]">Admissions information</summary>
        <p>Cut-off records distinguish a supplied document from a publisher website. A source link identifies where to check; it does not mean every detail has been independently verified. Cut-off figures without a recorded source are withheld from public listings while they await review.</p>
        <p>Academic years and applicant categories apply only as stated. Historical cut-offs do not predict future admission. Missing years, unexplained notation, and unpublished subject requirements must be confirmed with the institution.</p>
      </details>
      <details className="rounded-3xl border border-outline-variant/60 bg-white px-6 py-3 [&>p]:mb-3">
        <summary className="flex items-center text-[18px] font-semibold text-[#14231a]">Funding and career guidance</summary>
        <p>Check scholarship sources, review dates, eligibility, and deadlines with the provider. Sponsorship depends on review and available funding. Career matches are suggestions; earnings figures without a dated source are unverified estimates. Admission, funding, employment, and earnings are not guaranteed.</p>
      </details>
      <details className="rounded-3xl border border-outline-variant/60 bg-white px-6 py-3 [&>p]:mb-3">
        <summary className="flex items-center text-[18px] font-semibold text-[#14231a]">AI and personal information</summary>
        <p>AI responses may contain errors and are not professional, medical, legal, or admissions advice. Help Centre messages are processed by an external AI service. Do not share identifying or sensitive details. We do not claim end-to-end encryption or professional review of each response.</p>
      </details>
      <details className="rounded-3xl border border-outline-variant/60 bg-white px-6 py-3 [&>p]:mb-3">
        <summary className="flex items-center text-[18px] font-semibold text-[#14231a]">Corrections and ongoing review</summary>
        <p>Not every listing has been independently checked. Sources and current validity remain under review. If you find an error, send the page address, the disputed detail, and the publisher’s source through our contact page.</p>
      </details>
      <Link to="/contact" className={secondaryButton}>Tell us about a mistake</Link>
    </article>
  )
}
