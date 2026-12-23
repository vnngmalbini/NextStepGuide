import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import PhotoHero from '../components/ui/PhotoHero'
import PhotoCard from '../components/ui/PhotoCard'
import { primaryButton, secondaryButton } from '../components/ui/buttonStyles'

const VALUES = [
  { photo: 'step-discover', title: 'We help you see your strengths' },
  { photo: 'agric-team', title: 'When you grow, your community grows' },
  { photo: 'step-next', title: 'We show where facts come from' },
]

const CONTACT = [
  { icon: 'call', label: '053 502 2447', href: 'tel:+233535022447' },
  { icon: 'mail', label: 'deravee2602@gmail.com', href: 'mailto:deravee2602@gmail.com' },
]

function Statement({ icon, title, short, full }) {
  return (
    <div className="rounded-3xl border border-outline-variant/50 bg-white p-6 md:p-8">
      <Icon name={icon} className="text-[32px] text-primary" />
      <h2 className="mt-3 text-[24px] font-bold text-[#14231a]">{title}</h2>
      <p className="mt-2 text-[18px] leading-relaxed text-[#2f3b30]">{short}</p>
      <details className="mt-2">
        <summary className="inline-flex items-center text-[16px] font-semibold text-primary">Read more</summary>
        <p className="mt-1 text-[16px] leading-relaxed text-on-surface-variant">{full}</p>
      </details>
    </div>
  )
}

export default function About() {
  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="teacher-outdoor" focus="35% 70%" title="Every young person can find a way" text="We help young people in Ghana find a career, a school and support.">
        <Link to="/how-it-works" className={primaryButton}>See how it works <Icon name="arrow_forward" className="text-[20px]" /></Link>
      </PhotoHero>

      <div className="mt-8 grid auto-rows-fr gap-4 md:grid-cols-3 md:gap-5">
        {VALUES.map((value) => <PhotoCard key={value.title} {...value} />)}
      </div>

      <div className="mt-8 grid auto-rows-fr gap-4 md:grid-cols-2 md:gap-5">
        <Statement
          icon="flag"
          title="Our mission"
          short="Turn information into opportunity."
          full="To transform information into opportunity by equipping young people with the knowledge, guidance, resources, and connections they need to discover their potential, access education and career opportunities, secure scholarships, and find hope because no dream should die simply because the right opportunity was out of reach."
        />
        <Statement
          icon="visibility"
          title="Our vision"
          short="A future where every young person can build a good life."
          full="To create a future where every young person, regardless of their background, location, or circumstances, can discover their potential, access the opportunities they need, and confidently build a meaningful future."
        />
      </div>

      <section className="mt-8 rounded-3xl bg-[#f1f4ee] p-6 md:p-8">
        <h2 className="text-[24px] font-bold text-[#14231a]">Talk to us</h2>
        <p className="mt-1 text-[16px] text-on-surface-variant">We are in Kumasi, Ghana.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {CONTACT.map((item) => (
            <a key={item.href} href={item.href} className={`${secondaryButton} max-w-full break-all`}><Icon name={item.icon} className="text-[22px] text-primary" />{item.label}</a>
          ))}
        </div>
      </section>
    </div>
  )
}
