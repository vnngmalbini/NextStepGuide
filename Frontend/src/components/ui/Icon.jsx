import { ICON_NAMES } from './iconNames'

export default function Icon({ name, className = '', filled = false, style, ...props }) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1", ...style } : style}
      {...props}
    >
      {ICON_NAMES.has(name) ? name : 'category'}
    </span>
  )
}
