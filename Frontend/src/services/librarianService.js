import { apiDelete, apiGet, apiPost } from './apiClient'

export function fetchLibrarianHistory() {
  return apiGet('/librarian-messages/')
}

export function sendLibrarianMessage(content) {
  return apiPost('/librarian-messages/', { content })
}

export function resetLibrarianConversation() {
  return apiDelete('/librarian-messages/reset/')
}
