import Icon from '../ui/Icon'

export default function ActivityFeed({ items = [], title = 'What happened lately' }) {
  return (
    <section className="h-full rounded-3xl border border-outline-variant/50 bg-white p-5 shadow-[0_8px_24px_rgba(20,35,26,0.06)] sm:p-6">
      <h2 className="mb-3 text-[22px] font-bold tracking-tight text-[#14231a]">{title}</h2>
      {items.length === 0 ? <p className="text-[16px] text-[#4a5142]">Nothing yet. New things will show here.</p> : (
        <ul className="divide-y divide-[#e9ebe3]">
          {items.map((item, i) => (
            <li key={i} className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e3f0d6] text-primary"><Icon name={item.icon} className="text-[22px]" /></span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-[16px] font-semibold leading-snug text-[#14231a]">{item.title}</p>
                <p className="mt-0.5 break-words text-[15px] text-[#4a5142]">{item.detail} · {item.time}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
