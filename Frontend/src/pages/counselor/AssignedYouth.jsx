import { Link } from 'react-router-dom'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import AdminList from '../../components/admin/AdminList'
import { Badge } from '../../components/admin/AdminUi'
import Avatar from '../../components/ui/Avatar'
import { secondaryButton } from '../../components/ui/buttonStyles'
import { useAdminList } from '../../hooks/useAdminList'

const LEVELS = { primary: 'Primary', jhs: 'JHS', shs: 'SHS', shs_graduate: 'Finished SHS', tertiary: 'University or college' }

const RISKS = {
  Low: { label: 'Doing well', tone: 'good', icon: 'check_circle' },
  Moderate: { label: 'Keep watch', tone: 'wait', icon: 'visibility' },
  High: { label: 'High risk', tone: 'bad', icon: 'warning' },
  Critical: { label: 'Help now', tone: 'bad', icon: 'warning' },
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'risk', label: 'Need help', test: (s) => ['High', 'Critical'].includes(s.risk_level) },
  { key: 'watch', label: 'Keep watch', test: (s) => s.risk_level === 'Moderate' },
  { key: 'well', label: 'Doing well', test: (s) => s.risk_level === 'Low' },
  { key: 'unchecked', label: 'Not checked', test: (s) => !s.risk_level },
]

export default function AssignedYouth() {
  const list = useAdminList('/counselor-roster/')
  return (
    <>
      <DashboardPageHeader title="Students" description="The young people you look after." />
      <AdminList
        list={list}
        noun="students"
        emptyText="When a student is given to you, they will show here."
        searchLabel="Search by name"
        searchText={(s) => s.full_name}
        filters={FILTERS}
        media={(s) => <Avatar name={s.full_name} />}
        columns={[
          { label: 'Name', render: (s) => s.full_name },
          { label: 'School level', render: (s) => LEVELS[s.education_level] },
          { label: 'How they are doing', render: (s) => { const r = RISKS[s.risk_level]; return r ? <Badge tone={r.tone} icon={r.icon}>{r.label}</Badge> : <Badge>Not checked yet</Badge> } },
          { label: 'In school, last 30 days', render: (s) => (s.attendance_rate_30d == null ? '' : `${s.attendance_rate_30d}%`) },
        ]}
        actions={(s) => <Link to={`/dashboard/counselor/youth/${s.id}`} aria-label={`See ${s.full_name}`} className={`${secondaryButton} !min-h-11 !px-5 !py-2`}>See more</Link>}
      />
    </>
  )
}
