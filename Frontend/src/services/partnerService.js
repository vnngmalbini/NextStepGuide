import { apiGet, apiPostAnonymous } from './apiClient'

export async function getPartners() {
  const data = await apiGet('/partners/')
  return data.results ?? data
}

// `website` is the form's hidden anti-spam honeypot; real visitors leave it empty.
export function submitPartnershipApplication({
  fullName,
  phone,
  email,
  partnerType,
  organisationName = '',
  message = '',
  website = '',
}) {
  return apiPostAnonymous('/partnership-applications/', {
    full_name: fullName,
    phone,
    email,
    partner_type: partnerType,
    organisation_name: organisationName,
    message,
    website,
  })
}
