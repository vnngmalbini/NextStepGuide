export default function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  required = false,
  placeholder,
  options = [],
}) {
  const inputClasses = `w-full min-h-12 rounded-xl border bg-white px-4 py-3 text-[16px] text-[#14231a] placeholder:text-[#666d5c] transition-colors focus:outline-none focus:ring-2 ${
    error ? 'border-error focus:border-error focus:ring-error/20' : 'border-outline focus:border-primary focus:ring-primary/20'
  }`
  const describe = { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined }

  return (
    <div className="space-y-2">
      <label className="block text-[15px] font-semibold text-[#14231a]" htmlFor={id}>
        {label} {required && <span className="text-error" aria-hidden="true">*</span>}
      </label>

      {type === 'select' ? (
        <select id={id} value={value} onChange={onChange} className={inputClasses} {...describe}>
          <option value="" disabled>
            Choose one
          </option>
          {options.map((opt) => {
            const isObject = typeof opt === 'object' && opt !== null
            const optValue = isObject ? opt.value : opt
            const optLabel = isObject ? opt.label : opt
            return (
              <option key={optValue} value={optValue} disabled={isObject && Boolean(opt.disabled)}>
                {optLabel}
              </option>
            )
          })}
        </select>
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={inputClasses}
          {...describe}
        />
      )}

      {error && <p id={`${id}-error`} className="text-[15px] font-medium text-error">{error}</p>}
    </div>
  )
}
