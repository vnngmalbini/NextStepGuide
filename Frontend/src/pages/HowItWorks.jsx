import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import PhotoHero from '../components/ui/PhotoHero'
import PhotoCard from '../components/ui/PhotoCard'
import { primaryButton } from '../components/ui/buttonStyles'

const STEPS = [
  { photo: 'step-discover', title: '1. Answer questions', text: 'Tell us what you like.', to: '/career-quiz', icon: 'psychology' },
  { photo: 'nurse-care', title: '2. See jobs and schools', text: 'Find what fits you.', to: '/career-fields', icon: 'work' },
  { photo: 'step-scholarships', title: '3. Find school money', text: 'Get scholarships.', to: '/scholarships', icon: 'emoji_events' },
]

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-7xl px-margin-mobile py-4 md:px-8 md:py-8">
      <PhotoHero photo="mentor-laptop" focus="55% 40%" title="Three easy steps" text="It is free. You don’t need an account to start.">
        <Link to="/career-quiz" className={primaryButton}>Start now <Icon name="arrow_forward" className="text-[20px]" /></Link>
      </PhotoHero>
      <ol className="mt-8 grid auto-rows-fr gap-4 md:grid-cols-3 md:gap-5">
        {STEPS.map((step) => (
          <li key={step.title} className="grid"><PhotoCard {...step} className="md:min-h-[380px]" /></li>
        ))}
      </ol>
      <div className="mt-8 grid auto-rows-fr gap-4 md:grid-cols-2 md:gap-5">
        <PhotoCard photo="guidance-counsellor" title="Need to talk?" text="Ask a real person." to="/help" icon="support_agent" />
        <PhotoCard photo="woman-speaker" title="Hear real stories" text="People who found their way." to="/stories" icon="play_circle" />
      </div>
    </div>
  )
}
