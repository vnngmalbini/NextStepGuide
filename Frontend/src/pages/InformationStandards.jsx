import { Link } from 'react-router-dom'

export default function InformationStandards() {
  return (
    <article className="mx-auto max-w-3xl space-y-7 px-5 py-12 text-stone-700">
      <h1 className="text-3xl font-bold text-stone-900">Sources & information standards</h1>
      <p>NextStepGuide is an independent education and career guidance platform. A listing does not establish accreditation, endorsement, or a partnership with an institution.</p>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-stone-900">Admissions information</h2>
        <p>Cut-off records distinguish a supplied document from a publisher website. A source link identifies where to check; it does not mean every detail has been independently verified. Cut-off figures without a recorded source are withheld from public listings while they await review.</p>
        <p>Academic years and applicant categories apply only as stated. Historical cut-offs do not predict future admission. Missing years, unexplained notation, and unpublished subject requirements must be confirmed with the institution.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-stone-900">Funding and career guidance</h2>
        <p>Check scholarship sources, review dates, eligibility, and deadlines with the provider. Sponsorship depends on review and available funding. Career matches are suggestions; earnings figures without a dated source are unverified estimates. Admission, funding, employment, and earnings are not guaranteed.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-stone-900">AI and personal information</h2>
        <p>AI responses may contain errors and are not professional, medical, legal, or admissions advice. Help Centre messages are processed by an external AI service. Do not share identifying or sensitive details. We do not claim end-to-end encryption or professional review of each response.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-stone-900">Corrections and ongoing review</h2>
        <p>Not every listing has been independently checked. Sources and current validity remain under review. If you find an error, send the page address, the disputed detail, and the publisher’s source through our contact page.</p>
        <Link to="/contact" className="inline-block font-semibold text-emerald-800 underline">Report an information error</Link>
      </section>
    </article>
  )
}
