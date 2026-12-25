import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import PhotoHero from '../ui/PhotoHero'
import { primaryButton } from '../ui/buttonStyles'

export default function OverviewHeader({ photo, focus, title, description, to, action }) {
  return (
    <PhotoHero photo={photo} focus={focus} alt="" title={title} text={description} className="mb-8">
      {to && <Link to={to} className={primaryButton}>{action} <Icon name="arrow_forward" className="text-[20px]" /></Link>}
    </PhotoHero>
  )
}
