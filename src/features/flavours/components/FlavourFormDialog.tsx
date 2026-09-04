import { useState } from 'react'

import { Button, Checkbox, Input, Modal, Textarea } from '@/components/ui'
import { slugify } from '@/features/categories/adminSchema'
import { errorProp, fieldErrors } from '@/lib/forms/fieldErrors'

import '@/features/admin/components/admin-form.css'

import { flavourFormSchema } from '../adminSchema'
import type { FlavourFormValues } from '../adminSchema'
import type { CakeFlavour } from '@/features/products/types'

interface FlavourFormDialogProps {
  open: boolean
  flavour: CakeFlavour | null
  onClose: () => void
  onSubmit: (values: FlavourFormValues) => Promise<void>
  siblings: readonly CakeFlavour[]
  submitting: boolean
  error: string | null
}

/**
 * Create or edit a flavour in the global library.
 *
 * Four fields, so this uses `useState` rather than React Hook Form — the same
 * line the sign-up form sits on. React Hook Form earns its place on the product
 * editor, which has seventeen fields and two long prose inputs; here it would
 * be ceremony.
 */
export function FlavourFormDialog({
  open,
  flavour,
  onClose,
  onSubmit,
  siblings,
  submitting,
  error,
}: FlavourFormDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={flavour ? `Edit ${flavour.name}` : 'New flavour'}
      description={
        flavour
          ? 'Changes apply to every cake that offers this flavour.'
          : 'Flavours are shared. Each cake then chooses which of them it offers, and what each one costs on that cake.'
      }
      size="sm"
      dismissible={!submitting}
    >
      <FlavourFormBody
        key={flavour?.id ?? 'new'}
        flavour={flavour}
        onClose={onClose}
        onSubmit={onSubmit}
        siblings={siblings}
        submitting={submitting}
        error={error}
      />
    </Modal>
  )
}

function FlavourFormBody({
  flavour,
  onClose,
  onSubmit,
  siblings,
  submitting,
  error,
}: Omit<FlavourFormDialogProps, 'open'>) {
  const isEdit = flavour !== null

  const [values, setValues] = useState<FlavourFormValues>(() => ({
    name: flavour?.name ?? '',
    slug: flavour?.slug ?? '',
    description: flavour?.description ?? '',
    isActive: flavour?.isActive ?? true,
  }))
  const [slugEdited, setSlugEdited] = useState(isEdit)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function patch(change: Partial<FlavourFormValues>) {
    setValues((current) => ({ ...current, ...change }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = flavourFormSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }

    const clash = siblings.find((sibling) => sibling.slug === parsed.data.slug)
    if (clash) {
      setErrors({ slug: `${clash.name} already uses that code.` })
      return
    }

    setErrors({})
    await onSubmit(parsed.data)
  }

  return (
    <form
      className="admin-form"
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
    >
      <Input
        label="Name"
        required
        value={values.name}
        disabled={submitting}
        hint="What customers choose from, e.g. “Belgian Chocolate”."
        {...errorProp(errors, 'name')}
        onChange={(event) => {
          const name = event.target.value
          patch(slugEdited ? { name } : { name, slug: slugify(name) })
        }}
      />

      <Input
        label="Short code"
        required
        value={values.slug}
        disabled={submitting}
        hint="Used internally and in links. Lowercase, hyphenated."
        {...errorProp(errors, 'slug')}
        onChange={(event) => {
          setSlugEdited(true)
          patch({ slug: event.target.value })
        }}
      />

      <Textarea
        label="Description"
        optional
        rows={2}
        maxLength={300}
        showCount
        value={values.description}
        disabled={submitting}
        {...errorProp(errors, 'description')}
        onChange={(event) => {
          patch({ description: event.target.value })
        }}
      />

      <Checkbox
        label="Offer this flavour"
        description="Turn it off to retire a flavour. Cakes that already offer it keep it until you remove it from them."
        checked={values.isActive}
        disabled={submitting}
        onChange={(event) => {
          patch({ isActive: event.target.checked })
        }}
      />

      {error ? (
        <p className="admin-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="admin-form__actions">
        <Button variant="ghost" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting} loadingLabel="Saving">
          {isEdit ? 'Save changes' : 'Create flavour'}
        </Button>
      </div>
    </form>
  )
}
