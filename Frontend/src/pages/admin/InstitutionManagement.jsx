import { Link } from 'react-router-dom'
import RecordPage from '../../components/admin/RecordPage'
import { GHANA_REGIONS } from '../../data/ghanaRegions'

const TYPE_LABELS = {
  school: 'School',
  university: 'University',
  technical_university: 'Technical university',
  college_of_education: 'College of education',
  nursing_training_college: 'Nursing college',
  tvet_centre: 'Skills training centre',
}

const FIELDS = [
  { name: 'name', label: 'Name', required: true },
  { name: 'type', label: 'Kind of school', required: true, initial: 'school', options: Object.entries(TYPE_LABELS), half: true },
  { name: 'region', label: 'Region', options: GHANA_REGIONS.map((r) => [r, r]), half: true },
]

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'universities', label: 'Universities', test: (i) => ['university', 'technical_university'].includes(i.type) },
  { key: 'colleges', label: 'Colleges', test: (i) => ['college_of_education', 'nursing_training_college'].includes(i.type) },
  { key: 'skills', label: 'Skills training', test: (i) => i.type === 'tvet_centre' },
  { key: 'schools', label: 'Schools', test: (i) => i.type === 'school' },
]

export default function InstitutionManagement() {
  return (
    <RecordPage
      title="Schools"
      description="Every school and university on the site."
      path="/institutions/"
      one="school"
      noun="schools"
      nameOf={(i) => i.name}
      fields={FIELDS}
      emptyText="Add the first school."
      searchLabel="Search by name or region"
      searchText={(i) => [i.name, TYPE_LABELS[i.type], i.region].join(' ')}
      filters={FILTERS}
      columns={[
        { label: 'Name', render: (i) => <Link to={`/institutions/${i.id}`} className="underline-offset-4 hover:text-primary hover:underline">{i.name}</Link> },
        { label: 'Kind', render: (i) => TYPE_LABELS[i.type] ?? i.type },
        { label: 'Region', render: (i) => i.region },
      ]}
    />
  )
}
