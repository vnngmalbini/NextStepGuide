import { Link } from 'react-router-dom'

export default function CareerRoleLinks({ careers = [], headingAs: Heading = 'h4' }) {
  const pathways = careers.filter(career => career.source_url)
  return (
    <section className="mt-3 border-t border-stone-100 pt-3">
      <Heading className="text-sm font-bold text-stone-900">Career pathways</Heading>
      {pathways.length ? (
        <ul className="mt-2 space-y-3">
          {pathways.map(career => (
            <li key={career.id} className="min-w-0 text-sm">
              <Link to={`/careers/${career.id}`} className="break-words font-semibold text-emerald-800 underline hover:text-emerald-950">
                {career.title}
              </Link>
              {career.requirement && (
                <p className="mt-1 text-stone-700">
                  {career.requirement}{' '}
                  <a href={career.requirement_url} className="text-emerald-800 underline">Requirements source</a>
                </p>
              )}
              <a href={career.source_url} className="mt-1 inline-block text-emerald-800 underline">Pathway source</a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-stone-600">Career pathways are being verified</p>
      )}
    </section>
  )
}
