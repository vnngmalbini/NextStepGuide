import RecordPage from '../../components/admin/RecordPage'
import { Badge } from '../../components/admin/AdminUi'

const FIELDS = [
  { name: 'title', label: 'Name', required: true },
  { name: 'subtitle', label: 'Kind of lesson', hint: 'For example: Video, 20 minutes', half: true },
  { name: 'tag', label: 'Label', hint: 'One or two words shown on the card', half: true },
  { name: 'url', label: 'Web link to the lesson', type: 'url', hint: 'Starts with https://' },
  { name: 'description', label: 'What they will learn', type: 'textarea' },
]

export default function AdminLearningResources() {
  return (
    <RecordPage
      title="Free lessons"
      description="Lessons and study help shown to young people."
      path="/learning-resources/"
      one="lesson"
      noun="lessons"
      nameOf={(r) => r.title}
      fields={FIELDS}
      emptyText="Add the first lesson so young people can start learning."
      searchLabel="Search by name"
      searchText={(r) => [r.title, r.subtitle, r.tag].join(' ')}
      columns={[
        { label: 'Name', render: (r) => r.title },
        { label: 'Kind', render: (r) => r.subtitle },
        { label: 'Label', render: (r) => r.tag && <Badge>{r.tag}</Badge> },
        { label: 'Link', render: (r) => r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">Open lesson</a> },
      ]}
    />
  )
}
