import { apiGet, apiPatch, apiPost } from './apiClient'

export const fetchDropoutRiskSummary = () => apiGet('/dropout/summary/')

// Every assessment on the requester's roster, newest first (the list
// endpoint is paginated).
export async function fetchAllDropoutAssessments() {
  const all = []
  for (let page = 1; ; page++) {
    const data = await apiGet(`/dropout/assessments/?page=${page}`)
    if (!data.results) return data
    all.push(...data.results)
    if (!data.next) return all
  }
}

// Per education level: whether assessments come from an approved model,
// the preliminary checklist, or are unavailable.
export const fetchDropoutModelStatus = () => apiGet('/dropout/models/')

export const predictDropoutRisk = ({ youthId, educationLevel, data }) =>
  apiPost('/dropout/predict/', {
    youth_id: youthId,
    education_level: educationLevel,
    data,
  })

export const recordDropoutFollowUp = (assessmentId, { counselorNotes, interventionAppropriate }) =>
  apiPatch(`/dropout/assessments/${assessmentId}/`, {
    counselor_notes: counselorNotes,
    intervention_appropriate: interventionAppropriate,
  })
