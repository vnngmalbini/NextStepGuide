import RecordPage from '../../components/admin/RecordPage'
import { Badge } from '../../components/admin/AdminUi'
import Avatar from '../../components/ui/Avatar'

const FIELDS = [
  { name: 'title', label: 'Name', required: true },
  { name: 'subtitle', label: 'Job and town', hint: 'For example: Nurse, Tamale', half: true },
  { name: 'tag', label: 'Label', hint: 'One or two words shown on the card', half: true },
  { name: 'description', label: 'How they can help', type: 'textarea' },
]

export default function AdminMentors() {
  return (
    <RecordPage
      title="Mentors"
      description="The people young people can learn from."
      path="/mentors/"
      one="mentor"
      noun="mentors"
      nameOf={(m) => m.title}
      fields={FIELDS}
      emptyText="Add the first mentor so young people have someone to talk to."
      searchLabel="Search by name or job"
      searchText={(m) => [m.title, m.subtitle, m.tag].join(' ')}
      media={(m) => <Avatar name={m.title} />}
      columns={[
        { label: 'Name', render: (m) => m.title },
        { label: 'Job and town', render: (m) => m.subtitle },
        { label: 'Label', render: (m) => m.tag && <Badge>{m.tag}</Badge> },
      ]}
    />
  )
}
