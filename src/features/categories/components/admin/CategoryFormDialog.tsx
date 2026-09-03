import { useState } from 'react'

import { Button, Checkbox, Input, Modal, Textarea } from '@/components/ui'
import { errorProp, fieldErrors } from '@/lib/forms/fieldErrors'

import { CategoryImageField } from './CategoryImageField'
import { categoryFormSchema, defaultImageAlt, slugify } from '../../adminSchema'
import type { CategoryFormValues } from '../../adminSchema'
import type { Category } from '../../types'

import './category-form-dialog.css'

interface CategoryFormDialogProps {
  open: boolean
  /** The category being edited, or `null` to create a new one. */
  category: Category | null
  onClose: () => void
  onSubmit: (values: CategoryFormValues) => Promise<void>
  /** Categories other than this one, for the duplicate-slug check. */
  siblings: readonly Category[]
  submitting: boolean
  error: string | null
}

function initialValues(category: Category | null): CategoryFormValues {
  if (category === null) {
    return { name: '', slug: '', description: '', imageFileId: '', imageAlt: '', isActive: true }
  }

  return {
    name: category.name,
    slug: category.slug,
    description: category.description ?? '',
    imageFileId: category.imageFileId ?? '',
    /*
     * `toCategory` substitutes a generated description when the column is
     * empty, so a stored blank arrives here looking like real text. Showing it
     * as-is would let somebody save the fallback as though they had written it.
     */
    imageAlt: category.imageAlt === defaultImageAlt(category.name) ? '' : category.imageAlt,
    isActive: category.isActive,
  }
}

/**
 * Create and edit a category.
 *
 * ## Why the slug stops following the name
 *
 * While creating, typing a name fills the web address in — nobody wants to type
 * "gift-hampers" by hand. That stops the moment the address is edited, and it
 * never happens at all when editing an existing category: a slug is a public
 * URL that customers may have bookmarked and search engines have indexed, and
 * silently rewriting it because somebody fixed a typo in the name would break
 * every one of those links without saying so.
 *
 * ## Validation
 *
 * The zod schema mirrors the live column limits, so a name that would be
 * rejected by the database is rejected here first, under the field that caused
 * it. Appwrite still decides — in particular the unique slug index, which no
 * amount of client-side checking can guarantee, because another admin may be
 * saving the same slug at the same moment. The duplicate check below catches
 * the common case early; the 409 handler catches the race.
 */
export function CategoryFormDialog({
  open,
  category,
  onClose,
  onSubmit,
  siblings,
  submitting,
  error,
}: CategoryFormDialogProps) {
  const isEdit = category !== null

  /*
   * Keyed remount rather than an effect that copies props into state: opening
   * the dialog on a different category has to reset every field, and syncing
   * that with an effect is how a half-edited form leaks into the next one.
   */
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${category.name}` : 'New category'}
      description={
        isEdit
          ? 'Changes appear on the storefront as soon as they are saved.'
          : 'A new category starts at the end of the list. You can move it afterwards.'
      }
      size="md"
      dismissible={!submitting}
    >
      <CategoryFormBody
        key={category?.id ?? 'new'}
        category={category}
        onClose={onClose}
        onSubmit={onSubmit}
        siblings={siblings}
        submitting={submitting}
        error={error}
      />
    </Modal>
  )
}

type BodyProps = Omit<CategoryFormDialogProps, 'open'>

function CategoryFormBody({
  category,
  onClose,
  onSubmit,
  siblings,
  submitting,
  error,
}: BodyProps) {
  const isEdit = category !== null

  const [values, setValues] = useState<CategoryFormValues>(() => initialValues(category))
  const [slugEdited, setSlugEdited] = useState(isEdit)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function patch(change: Partial<CategoryFormValues>) {
    setValues((current) => ({ ...current, ...change }))
  }

  function handleNameChange(name: string) {
    patch(slugEdited ? { name } : { name, slug: slugify(name) })
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = categoryFormSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }

    const clash = siblings.find((sibling) => sibling.slug === parsed.data.slug)
    if (clash) {
      setErrors({ slug: `${clash.name} already uses that web address.` })
      return
    }

    setErrors({})
    await onSubmit(parsed.data)
  }

  return (
    <form
      className="category-form"
      id="category-form"
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
    >
      <Input
        label="Name"
        name="name"
        required
        value={values.name}
        disabled={submitting}
        {...errorProp(errors, 'name')}
        onChange={(event) => {
          handleNameChange(event.target.value)
        }}
      />

      <Input
        label="Web address"
        name="slug"
        required
        value={values.slug}
        disabled={submitting}
        hint={`Customers see /shop/${values.slug || 'your-category'}.${
          isEdit ? ' Changing this breaks existing links to the category.' : ''
        }`}
        {...errorProp(errors, 'slug')}
        onChange={(event) => {
          setSlugEdited(true)
          patch({ slug: event.target.value })
        }}
      />

      <Textarea
        label="Description"
        name="description"
        optional
        rows={3}
        maxLength={500}
        showCount
        value={values.description}
        disabled={submitting}
        hint="One line shown under the name on the shop page."
        {...errorProp(errors, 'description')}
        onChange={(event) => {
          patch({ description: event.target.value })
        }}
      />

      <CategoryImageField
        fileId={values.imageFileId}
        alt={values.imageAlt}
        name={values.name}
        disabled={submitting}
        altError={errors['imageAlt']}
        onFileIdChange={(imageFileId) => {
          patch({ imageFileId })
        }}
        onAltChange={(imageAlt) => {
          patch({ imageAlt })
        }}
      />

      <Checkbox
        label="Show this category in the shop"
        description="Turn it off to hide the category from customers without deleting anything. Products in it stay where they are."
        checked={values.isActive}
        disabled={submitting}
        onChange={(event) => {
          patch({ isActive: event.target.checked })
        }}
      />

      {error ? (
        <p className="category-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="category-form__actions">
        <Button variant="ghost" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting} loadingLabel="Saving">
          {isEdit ? 'Save changes' : 'Create category'}
        </Button>
      </div>
    </form>
  )
}
