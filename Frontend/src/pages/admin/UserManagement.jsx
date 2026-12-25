import { useState } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import AdminList from '../../components/admin/AdminList'
import { Badge, ConfirmDialog, RowButton } from '../../components/admin/AdminUi'
import Avatar from '../../components/ui/Avatar'
import { useAuth } from '../../context/AuthContext'
import { useAdminList } from '../../hooks/useAdminList'
import { apiPatch } from '../../services/apiClient'

const ROLE_LABELS = { youth: 'Young person', counselor: 'Counsellor', donor: 'Sponsor', admin: 'Admin' }

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'youth', label: 'Young people', test: (u) => u.role === 'youth' },
  { key: 'counselor', label: 'Counsellors', test: (u) => u.role === 'counselor' },
  { key: 'donor', label: 'Sponsors', test: (u) => u.role === 'donor' },
  { key: 'admin', label: 'Admins', test: (u) => u.role === 'admin' },
  { key: 'off', label: 'Turned off', test: (u) => !u.is_active },
]

function nameOf(user) {
  const profile = user.youth_profile || user.counselor_profile || user.donor_profile
  return profile?.full_name || user.email
}

export default function UserManagement() {
  const { user: me } = useAuth()
  const list = useAdminList('/users/')
  const [ask, setAsk] = useState(null)

  function askToggle(user) {
    const turnOff = user.is_active
    setAsk({
      title: turnOff ? 'Turn off this account?' : 'Turn this account back on?',
      text: turnOff ? `${nameOf(user)} will not be able to log in. You can turn it back on later.` : `${nameOf(user)} will be able to log in again.`,
      action: turnOff ? 'Turn off' : 'Turn on',
      danger: turnOff,
      onConfirm: async () => list.save(await apiPatch(`/users/${user.id}/`, { is_active: !turnOff })),
    })
  }

  return (
    <>
      <DashboardPageHeader title="Users" description="Everyone with an account." />
      <AdminList
        list={list}
        noun="people"
        emptyText="New accounts will show here."
        searchLabel="Search by name or email"
        searchText={(u) => [nameOf(u), u.email].join(' ')}
        filters={FILTERS}
        media={(u) => <Avatar name={nameOf(u)} />}
        columns={[
          { label: 'Name', render: nameOf },
          { label: 'Email', render: (u) => u.email },
          { label: 'Who they are', render: (u) => ROLE_LABELS[u.role] ?? u.role },
          { label: 'Account', render: (u) => (u.is_active ? <Badge tone="good" icon="check_circle">On</Badge> : <Badge tone="bad" icon="block">Off</Badge>) },
        ]}
        actions={(u) => (u.email === me?.email ? <span className="px-2 py-2 text-[15px] text-[#4a5142]">This is you</span> : (
          <RowButton tone={u.is_active ? 'danger' : 'plain'} icon={u.is_active ? 'block' : 'check_circle'} onClick={() => askToggle(u)} aria-label={`${u.is_active ? 'Turn off' : 'Turn on'} ${nameOf(u)}`}>
            {u.is_active ? 'Turn off' : 'Turn on'}
          </RowButton>
        ))}
      />
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </>
  )
}
