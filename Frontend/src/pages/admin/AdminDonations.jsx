import { useMemo } from 'react'
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader'
import DashboardStatCard from '../../components/dashboard/DashboardStatCard'
import AdminList from '../../components/admin/AdminList'
import { Badge } from '../../components/admin/AdminUi'
import { useAdminList } from '../../hooks/useAdminList'

const STATUS = {
  success: { label: 'Paid', tone: 'good', icon: 'check_circle' },
  pending: { label: 'Waiting', tone: 'wait', icon: 'schedule' },
  failed: { label: 'Did not go through', tone: 'bad', icon: 'error' },
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'success', label: 'Paid', test: (d) => d.status === 'success' },
  { key: 'pending', label: 'Waiting', test: (d) => d.status === 'pending' },
  { key: 'failed', label: 'Did not go through', test: (d) => d.status === 'failed' },
]

const cedis = (amount) => `₵${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function AdminDonations() {
  const list = useAdminList('/donations/')
  const { items, loading, failed } = list

  const totals = useMemo(() => {
    const paid = items.filter((d) => d.status === 'success')
    return { amount: paid.reduce((sum, d) => sum + Number(d.amount), 0), donors: new Set(paid.map((d) => d.donor_email)).size, count: items.length }
  }, [items])
  const show = (value) => (loading ? '…' : value)

  return (
    <>
      <DashboardPageHeader title="Donations" description="Money people have given to help students." />
      {!failed && (
        <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 max-lg:[&>*:first-child]:col-span-2">
          <DashboardStatCard icon="volunteer_activism" value={show(cedis(totals.amount))} label="Given so far" />
          <DashboardStatCard icon="groups" value={show(totals.donors)} label="People who gave" />
          <DashboardStatCard icon="receipt_long" value={show(totals.count)} label="All donations" />
        </div>
      )}
      <AdminList
        list={list}
        noun="donations"
        emptyText="When someone gives, it will show here."
        searchLabel="Search by name, email or receipt number"
        searchText={(d) => [d.donor_name, d.donor_email, d.reference].join(' ')}
        filters={FILTERS}
        columns={[
          { label: 'From', render: (d) => <>{d.donor_name || d.donor_email}{d.donor_name && <span className="block text-[15px] font-normal text-[#4a5142]">{d.donor_email}</span>}</> },
          { label: 'Amount', render: (d) => <strong className="tabular-nums">{cedis(d.amount)}</strong> },
          { label: 'For', render: (d) => d.project?.title || 'Any student' },
          { label: 'Date', render: (d) => new Date(d.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) },
          { label: 'Receipt number', render: (d) => <span className="break-all text-[15px]">{d.reference}</span> },
          { label: 'Status', render: (d) => { const s = STATUS[d.status] ?? { label: d.status }; return <Badge tone={s.tone} icon={s.icon}>{s.label}</Badge> } },
        ]}
      />
    </>
  )
}
