export default function DashboardPageHeader({ title, description, action }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end lg:mb-8">
      <div className="min-w-0">
        <h1 className="break-words font-headline-lg text-[32px] font-bold leading-[1.1] tracking-[-0.025em] text-[#14231a] md:text-[40px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[17px] leading-relaxed text-[#4a5142]">{description}</p>}
      </div>
      {action && <div className="shrink-0 max-md:[&>*]:w-full">{action}</div>}
    </div>
  )
}
