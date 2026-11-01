import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import { ASSISTANT_NAME } from './assistantContent'

// Links come from the backend's page catalogue, but stay defensive: only
// ever render same-site paths as router links.
function isInternalPath(to) {
  return typeof to === 'string' && to.startsWith('/') && !to.startsWith('//')
}

export default function AssistantMessage({ message, onNavigate }) {
  const fromUser = message.from === 'user'
  const links = (message.links || []).filter((link) => isInternalPath(link.to))

  return (
    <div className={`flex flex-col gap-1.5 ${fromUser ? 'items-end' : 'items-start'}`}>
      <span className="sr-only">{fromUser ? 'You said:' : `${ASSISTANT_NAME} said:`}</span>
      <div
        className={`max-w-[88%] whitespace-pre-wrap break-words px-3.5 py-2.5 font-body-sm text-body-sm leading-relaxed ${
          fromUser
            ? 'rounded-2xl rounded-br-sm bg-primary text-on-primary'
            : message.isError
              ? 'rounded-2xl rounded-bl-sm border border-error/30 bg-error-container/40 text-on-surface'
              : 'rounded-2xl rounded-bl-sm border border-outline-variant/50 bg-surface-container-lowest text-on-surface'
        }`}
      >
        {message.text}
        {message.streaming && (
          <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-primary" aria-hidden="true" />
        )}
      </div>

      {links.length > 0 && (
        <div className="flex max-w-[88%] flex-wrap gap-1.5">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={onNavigate}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-primary/30 bg-secondary-container/40 px-3 py-1.5 font-label-sm text-label-sm text-on-secondary-container hover:border-primary hover:bg-secondary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {link.label}
              <Icon name="arrow_forward" className="text-sm" aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
