import { Link } from 'react-router-dom'

export default function CareerRoleLinks({ careers = [], headingAs: Heading = 'h4' }) {
  const pathways = careers.filter(career => career.source_url)
  return (
    <section className="mt-3 border-t border-outline-variant/60 pt-3">
      <Heading className="text-sm font-bold text-[#14231a]">Career pathways</Heading>
      {pathways.length ? (
        <ul className="mt-2 space-y-3">
          {pathways.map(career => (
            <li key={career.id} className="min-w-0 text-sm">
              <Link to={`/careers/${career.id}`} className="break-words font-semibold text-primary underline hover:text-[#2f5c00]">
                {career.title}
              </Link>
              {career.requirement && (
                <p className="mt-1 text-on-surface-variant">
                  {career.requirement}{' '}
                  <a href={career.requirement_url} className="text-primary underline">Requirements source</a>
                </p>
              )}
              <a href={career.source_url} className="mt-1 inline-block text-primary underline">Pathway source</a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-on-surface-variant">Career pathways are being verified</p>
      )}
    </section>
  )
}
