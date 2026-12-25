import RecordPage from '../../components/admin/RecordPage'
import { Badge } from '../../components/admin/AdminUi'
import { formatShortDate } from '../../utils/scholarships'

const FIELDS = [
  { name: 'title', label: 'Name', required: true },
  { name: 'subtitle', label: 'What it is', hint: 'For example: Internship, Accra', half: true },
  { name: 'tag', label: 'Label', hint: 'One or two words shown on the card', half: true },
  { name: 'region', label: 'Where', hint: 'For example: All of Ghana', half: true },
  { name: 'deadline', label: 'Last day to apply', type: 'date', half: true },
  { name: 'url', label: 'Web link to apply', type: 'url', hint: 'Starts with https://' },
  { name: 'description', label: 'About it', type: 'textarea' },
]

const today = () => new Date().toLocaleDateString('en-CA')
const isClosed = (o) => Boolean(o.deadline) && o.deadline < today()

export default function AdminOpportunities() {
  return (
    <RecordPage
      title="Internships and more"
      description="Internships, training and competitions that young people can join."
      path="/opportunities/"
      one="opportunity"
      noun="opportunities"
      nameOf={(o) => o.title}
      fields={FIELDS}
      emptyText="Add the first one so young people can apply."
      searchLabel="Search by name or place"
      searchText={(o) => [o.title, o.subtitle, o.region, o.tag].join(' ')}
      filters={[{ key: 'all', label: 'All' }, { key: 'open', label: 'Open', test: (o) => !isClosed(o) }, { key: 'closed', label: 'Closed', test: isClosed }]}
      columns={[
        { label: 'Name', render: (o) => o.title },
        { label: 'Where', render: (o) => o.region },
        { label: 'Last day', render: (o) => o.deadline && formatShortDate(o.deadline) },
        { label: 'Status', render: (o) => (isClosed(o) ? <Badge tone="bad">Closed</Badge> : <Badge tone="good">Open</Badge>) },
      ]}
    />
  )
}
