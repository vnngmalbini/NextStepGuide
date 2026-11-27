import { useNavigate } from 'react-router-dom'
import Icon from './Icon'

export default function BackButton({ to, children = 'Back', className = '', disabled = false }) {
  const navigate = useNavigate()

  function handleClick() {
    const historyIndex = window.history.state?.idx
    if (Number.isInteger(historyIndex) && historyIndex > 0) {
      navigate(-1)
      return
    }
    navigate(to)
  }

  return (
    <button type="button" onClick={handleClick} disabled={disabled} className={className}>
      <Icon name="arrow_back" className="text-xl" aria-hidden="true" />
      {children}
    </button>
  )
}
