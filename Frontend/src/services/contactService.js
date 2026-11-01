import { apiPostAnonymous } from './apiClient'

// `website` is the form's hidden anti-spam honeypot; real visitors leave it
// empty, and the backend quietly drops any submission where it's filled in.
export function submitContactMessage({ name, email, message, website = '' }) {
  return apiPostAnonymous('/contact-messages/', { name, email, message, website })
}
