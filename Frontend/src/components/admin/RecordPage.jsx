import { useState } from 'react'
import DashboardPageHeader from '../dashboard/DashboardPageHeader'
import { useAdminList } from '../../hooks/useAdminList'
import { apiDelete } from '../../services/apiClient'
import AdminList from './AdminList'
import { AddButton, ConfirmDialog, RowButton } from './AdminUi'
import RecordForm from './RecordForm'

/** A whole admin page for a simple kind of record: list, add, change, delete. */
export default function RecordPage({ title, description, path, one, noun, nameOf, fields, canEdit = true, emptyText, ...listProps }) {
  const list = useAdminList(path)
  const [editing, setEditing] = useState(null) // null | 'new' | record
  const [ask, setAsk] = useState(null)

  function askDelete(record) {
    setAsk({
      title: `Delete this ${one}?`,
      text: `“${nameOf(record)}” will be gone for good. You cannot undo it.`,
      action: 'Delete',
      onConfirm: async () => {
        await apiDelete(`${path}${record.id}/`)
        list.remove(record.id)
      },
    })
  }

  return (
    <>
      <DashboardPageHeader title={title} description={description} action={<AddButton onClick={() => setEditing('new')}>Add {one}</AddButton>} />
      <AdminList
        list={list}
        noun={noun}
        emptyText={emptyText}
        actions={(record) => (
          <>
            {canEdit && <RowButton icon="edit" onClick={() => setEditing(record)} aria-label={`Edit ${nameOf(record)}`}>Edit</RowButton>}
            <RowButton tone="danger" icon="delete" onClick={() => askDelete(record)} aria-label={`Delete ${nameOf(record)}`}>Delete</RowButton>
          </>
        )}
        {...listProps}
      />
      {editing && (
        <RecordForm
          title={editing === 'new' ? `Add ${one}` : `Edit ${one}`}
          path={path}
          record={editing === 'new' ? null : editing}
          fields={fields}
          onClose={() => setEditing(null)}
          onSaved={(record) => { list.save(record); setEditing(null) }}
        />
      )}
      <ConfirmDialog ask={ask} onClose={() => setAsk(null)} />
    </>
  )
}
