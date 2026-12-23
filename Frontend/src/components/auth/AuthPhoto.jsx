import { AuthLogo } from './AuthUi'
import { photoSources } from '../ui/PhotoHero'

/** Photo side of the log in and sign up pages. */
export default function AuthPhoto({ photo, focus, title, text }) {
  return (
    <aside className="relative isolate flex flex-col justify-between overflow-hidden px-6 pt-5 md:sticky md:top-0 md:h-screen md:w-1/2 md:p-8">
      <img {...photoSources(photo)} sizes="(min-width: 768px) 50vw, 1px" alt="" decoding="async" style={{ objectPosition: focus }} className="absolute inset-0 -z-10 hidden h-full w-full max-w-none object-cover md:block" />
      <AuthLogo />
      <div className="glass hidden max-w-[460px] rounded-[22px] p-7 md:block">
        <h2 className="font-headline-lg text-[36px] font-bold leading-[1.08] tracking-[-0.025em] text-[#14231a] lg:text-[44px]">{title}</h2>
        <p className="mt-3 text-[18px] leading-relaxed text-[#2f3b30]">{text}</p>
      </div>
    </aside>
  )
}
