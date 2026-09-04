import { useState } from 'react'

import { Button, ConfirmDialog, DataTable, StatusBadge } from '@/components/ui'
import type { DataTableColumn } from '@/components/ui'
import {
  toFlavourErrorMessage,
} from '@/features/flavours/api/adminFlavourRepository'
import {
  useAdminFlavours,
  useCreateFlavour,
  useDeleteFlavour,
  useFlavourUsage,
  useReorderFlavours,
  useSetFlavourActive,
  useUpdateFlavour,
} from '@/features/flavours/api/adminQueries'
import { FlavourFormDialog } from '@/features/flavours/components/FlavourFormDialog'
import type { FlavourFormValues } from '@/features/flavours/adminSchema'
import type { CakeFlavour } from '@/features/products/types'

import { AdminPageHeader } from '../components/AdminPageHeader'
import { ReorderControls } from '../components/ReorderControls'
import { moveInList } from '../components/moveInList'

import './admin-flavours.css'

/**
 * `/admin/flavours` — the shared cake-flavour library.
 *
 * A flavour is defined once here and offered by whichever cakes want it. What
 * is *not* shared is the pairing: each cake picks its own subset, sets its own
 * surcharge, and chooses its own default. Nothing on this screen forces two
 * cakes to offer the same flavours.
 *
 * Retiring a flavour is the safe operation and deleting is refused while any
 * cake still offers it — deleting would leave those pairings resolving to a
 * flavour that no longer exists, and a cake would quietly offer a nameless
 * option.
 */
export function AdminFlavoursPage() {
  const flavours = useAdminFlavours()
  const create = useCreateFlavour()
  const update = useUpdateFlavour()
  const setActive = useSetFlavourActive()
  const reorder = useReorderFlavours()
  const remove = useDeleteFlavour()

  const [editing, setEditing] = useState<CakeFlavour | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<CakeFlavour | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const rows = flavours.data ?? []
  const usage = useFlavourUsage(deleting?.id ?? null)
  const deleteBlocked = (usage.data ?? 0) > 0
  const busy = reorder.isPending || setActive.isPending || remove.isPending

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleSubmit(values: FlavourFormValues) {
    setFormError(null)
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, values, sortOrder: editing.sortOrder })
      } else {
        await create.mutateAsync(values)
      }
      setFormOpen(false)
    } catch (error) {
      setFormError(toFlavourErrorMessage(error))
    }
  }

  async function run(action: () => Promise<unknown>) {
    setActionError(null)
    try {
      await action()
      return true
    } catch (error) {
      setActionError(toFlavourErrorMessage(error))
      return false
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const next = moveInList(rows, index, direction)
    if (next === null) return
    await run(() => reorder.mutateAsync(next.map((flavour) => flavour.id)))
  }

  const columns: readonly DataTableColumn<CakeFlavour>[] = [
    {
      key: 'name',
      header: 'Flavour',
      render: (flavour) => (
        <div className="admin-flavours__identity">
          <span className="admin-flavours__name">{flavour.name}</span>
          <span className="admin-flavours__slug">{flavour.slug}</span>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      priority: 'secondary',
      render: (flavour) =>
        flavour.description ?? <span className="admin-flavours__muted">None</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (flavour) => (
        <StatusBadge intent={flavour.isActive ? 'success' : 'neutral'} size="sm">
          {flavour.isActive ? 'Offered' : 'Retired'}
        </StatusBadge>
      ),
    },
    {
      key: 'order',
      header: 'Order',
      align: 'end',
      render: (flavour) => {
        const index = rows.indexOf(flavour)
        return (
          <ReorderControls
            index={index}
            total={rows.length}
            label={flavour.name}
            disabled={busy}
            onMove={(direction) => {
              void handleMove(index, direction)
            }}
          />
        )
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'end',
      render: (flavour) => (
        <div className="admin-flavours__actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditing(flavour)
              setFormError(null)
              setFormOpen(true)
            }}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => {
              void run(() =>
                setActive.mutateAsync({ id: flavour.id, isActive: !flavour.isActive }),
              )
            }}
          >
            {flavour.isActive ? 'Retire' : 'Offer'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => {
              setActionError(null)
              setDeleting(flavour)
            }}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <AdminPageHeader
        title="Cake flavours"
        description="Defined once here, then offered by whichever cakes want them. Each cake sets its own surcharge for a flavour."
        actions={<Button onClick={openCreate}>New flavour</Button>}
      />

      {actionError ? (
        <p className="admin-flavours__error" role="alert">
          {actionError}
        </p>
      ) : null}

      <DataTable
        caption="Cake flavours"
        columns={columns}
        rows={rows}
        getRowId={(flavour) => flavour.id}
        isPending={flavours.isPending}
        isError={flavours.isError}
        error={flavours.error}
        onRetry={() => {
          void flavours.refetch()
        }}
        emptyTitle="No flavours yet"
        emptyDescription="Add the flavours the bakehouse makes. Cakes can then be built from them."
        emptyAction={<Button onClick={openCreate}>New flavour</Button>}
      />

      <FlavourFormDialog
        open={formOpen}
        flavour={editing}
        siblings={rows.filter((flavour) => flavour.id !== editing?.id)}
        submitting={create.isPending || update.isPending}
        error={formError}
        onClose={() => {
          setFormOpen(false)
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={deleting !== null}
        title={
          deleteBlocked
            ? `${deleting?.name ?? 'This flavour'} is still offered`
            : `Delete ${deleting?.name ?? 'this flavour'}?`
        }
        description={
          deleteBlocked
            ? 'Retiring it hides it from the shop and from new cakes, without breaking the cakes that offer it.'
            : 'This cannot be undone.'
        }
        confirmLabel={deleteBlocked ? 'Retire it instead' : 'Delete flavour'}
        busyLabel={deleteBlocked ? 'Retiring' : 'Deleting'}
        tone={deleteBlocked ? 'primary' : 'danger'}
        busy={remove.isPending || setActive.isPending}
        error={actionError}
        onCancel={() => {
          setDeleting(null)
        }}
        onConfirm={() => {
          const flavour = deleting
          if (!flavour) return

          void (async () => {
            const ok = deleteBlocked
              ? await run(() => setActive.mutateAsync({ id: flavour.id, isActive: false }))
              : await run(() => remove.mutateAsync(flavour.id))
            if (ok) setDeleting(null)
          })()
        }}
      >
        {usage.isPending ? (
          <p>Checking whether any cake offers this flavour…</p>
        ) : deleteBlocked ? (
          <p>
            {usage.data === 1
              ? 'One cake offers it.'
              : `${String(usage.data)} cakes offer it.`}{' '}
            Deleting it would leave those cakes offering an option with no name.
          </p>
        ) : (
          <p>No cake offers this flavour, so nothing else is affected.</p>
        )}
      </ConfirmDialog>
    </>
  )
}
