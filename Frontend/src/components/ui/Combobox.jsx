import { useEffect, useId, useRef, useState } from 'react'

const MAX_VISIBLE = 100

/**
 * Type-to-filter select: the user types into a text input and matching
 * options appear below it, instead of scrolling a long native <select>.
 * Fires onChange with the same {target:{value}} shape a native select
 * would, so it's a drop-in replacement wherever handleChange(field)
 * expects e.target.value.
 *
 * Follows the WAI-ARIA combobox pattern so it works without a mouse:
 * ArrowDown/ArrowUp move through matches, Enter picks the highlighted one,
 * Escape closes the list, and Tab picks an exact (or single) match before
 * moving on. Screen readers hear the highlighted option and the match count.
 */
export default function Combobox({
  id,
  label,
  required = false,
  value,
  onChange,
  error,
  options = [], // [{ value, label }]
  placeholder = 'Type to search...',
  disabled = false,
}) {
  const autoId = useId()
  const inputId = id || autoId
  const listboxId = `${inputId}-listbox`
  const errorId = `${inputId}-error`
  const selected = options.find((opt) => opt.value === value)
  const [inputText, setInputText] = useState(selected?.label ?? '')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const containerRef = useRef(null)
  const listRef = useRef(null)

  // Keep the displayed text in sync if the selected value changes from
  // outside (e.g. parent resets it when education level changes), or if the
  // options finish loading after mount (e.g. pre-filling an edit form before
  // the institutions/districts fetch has resolved). Depends on options.length
  // rather than the options array itself, since parent re-renders otherwise
  // recreate that array every time and would re-sync on every keystroke.
  useEffect(() => {
    const match = options.find((opt) => opt.value === value)
    setInputText(match?.label ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length])

  const filtered =
    inputText.trim() === ''
      ? options
      : options.filter((opt) => opt.label.toLowerCase().includes(inputText.trim().toLowerCase()))
  const visible = filtered.slice(0, MAX_VISIBLE)

  // Close and revert to the last confirmed selection if the typed text
  // doesn't match anything. Used for clicks outside and for focus leaving.
  function closeAndRevert() {
    setIsOpen(false)
    setActiveIndex(-1)
    const match = options.find((opt) => opt.value === value)
    setInputText(match?.label ?? '')
  }

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) closeAndRevert()
    }
    document.addEventListener('pointerdown', handleClickOutside)
    return () => document.removeEventListener('pointerdown', handleClickOutside)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options])

  // Keep the highlighted option scrolled into view while arrowing through.
  useEffect(() => {
    if (!isOpen || activeIndex < 0) return
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, isOpen])

  function selectOption(opt) {
    setInputText(opt.label)
    setIsOpen(false)
    setActiveIndex(-1)
    onChange({ target: { value: opt.value } })
  }

  function handleKeyDown(e) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!isOpen) {
          setIsOpen(true)
          setActiveIndex(visible.length ? 0 : -1)
        } else if (visible.length) {
          setActiveIndex((i) => (i + 1) % visible.length)
        }
        break
      case 'ArrowUp':
        e.preventDefault()
        if (!isOpen) setIsOpen(true)
        if (visible.length) setActiveIndex((i) => (i <= 0 ? visible.length - 1 : i - 1))
        break
      case 'Home':
        if (isOpen && visible.length) {
          e.preventDefault()
          setActiveIndex(0)
        }
        break
      case 'End':
        if (isOpen && visible.length) {
          e.preventDefault()
          setActiveIndex(visible.length - 1)
        }
        break
      case 'Enter':
        if (isOpen && activeIndex >= 0 && visible[activeIndex]) {
          // Stop Enter from submitting the surrounding form mid-selection.
          e.preventDefault()
          selectOption(visible[activeIndex])
        }
        break
      case 'Escape':
        if (isOpen) {
          e.preventDefault()
          closeAndRevert()
        }
        break
      case 'Tab': {
        if (!isOpen) break
        const typed = inputText.trim().toLowerCase()
        const exact = filtered.find((opt) => opt.label.toLowerCase() === typed)
        const pick = (activeIndex >= 0 && visible[activeIndex]) || exact || (filtered.length === 1 ? filtered[0] : null)
        if (pick && typed) selectOption(pick)
        else closeAndRevert()
        break
      }
      default:
        break
    }
  }

  const activeDescendant = isOpen && activeIndex >= 0 ? `${inputId}-option-${activeIndex}` : undefined
  const statusText = !isOpen
    ? ''
    : filtered.length === 0
      ? 'No matches found.'
      : `${filtered.length} ${filtered.length === 1 ? 'match' : 'matches'}. Use the up and down arrow keys to choose.`

  return (
    <div className="relative space-y-2" ref={containerRef}>
      <label className="block text-[15px] font-semibold text-[#14231a]" htmlFor={inputId}>
        {label} {required && <span className="text-error" aria-hidden="true">*</span>}
      </label>
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen && filtered.length > 0}
        aria-controls={listboxId}
        aria-activedescendant={activeDescendant}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        autoComplete="off"
        disabled={disabled}
        value={inputText}
        placeholder={placeholder}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        onChange={(e) => {
          setInputText(e.target.value)
          setIsOpen(true)
          setActiveIndex(-1)
          // Typing invalidates the previous confirmed selection until they pick again.
          if (value) onChange({ target: { value: '' } })
        }}
        className={`w-full min-h-12 rounded-xl border bg-white px-4 py-3 text-[16px] text-[#14231a] placeholder:text-[#666d5c] transition-colors focus:outline-none focus:ring-2 disabled:bg-[#f0f2ec] ${
          error
            ? 'border-error focus:border-error focus:ring-error/20'
            : 'border-outline focus:border-primary focus:ring-primary/20'
        }`}
      />
      <ul
        id={listboxId}
        ref={listRef}
        role="listbox"
        aria-label={label}
        hidden={!isOpen || filtered.length === 0}
        className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-2xl border border-outline-variant bg-white p-1.5 shadow-lg"
      >
        {visible.map((opt, index) => {
          const isSelected = opt.value === value
          const isActive = index === activeIndex
          return (
            <li
              key={opt.value}
              id={`${inputId}-option-${index}`}
              data-index={index}
              role="option"
              aria-selected={isSelected}
              // Keep focus in the input so typing can continue after a click.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectOption(opt)}
              onMouseEnter={() => setActiveIndex(index)}
              className={`cursor-pointer rounded-xl px-3 py-3 text-[16px] leading-snug ${isActive ? 'bg-secondary-container/50' : ''} ${
                isSelected ? 'font-semibold' : ''
              }`}
            >
              {opt.label}
            </li>
          )
        })}
        {filtered.length > MAX_VISIBLE && (
          <li role="presentation" className="px-md py-2 text-caption text-on-surface-variant italic">
            Keep typing to narrow down {filtered.length} matches…
          </li>
        )}
      </ul>
      {isOpen && filtered.length === 0 && (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-outline-variant bg-surface px-md py-2 text-caption text-on-surface-variant italic shadow-lg">
          No matches found.
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {statusText}
      </span>
      {error && (
        <p id={errorId} className="text-[15px] font-medium text-error">
          {error}
        </p>
      )}
    </div>
  )
}
