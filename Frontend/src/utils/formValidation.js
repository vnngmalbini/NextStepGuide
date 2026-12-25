export function validateRequiredFields(values, requiredFields) {
  const errors = {}
  requiredFields.forEach((field) => {
    if (!String(values[field] ?? '').trim()) {
      errors[field] = 'Please fill this in.'
    }
  })
  return errors
}
