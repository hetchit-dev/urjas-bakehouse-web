import { useId, useState } from 'react'

import { ContentImage } from '@/components/media'
import { Button, Input } from '@/components/ui'
import {
  CATEGORY_IMAGE_MAX_BYTES,
  CATEGORY_IMAGE_TYPES,
  uploadCategoryImage,
} from '../../api/adminCategoryRepository'

import './category-image-field.css'

interface CategoryImageFieldProps {
  fileId: string
  alt: string
  /** The category name, used to suggest alt text. */
  name: string
  onFileIdChange: (fileId: string) => void
  onAltChange: (alt: string) => void
  altError?: string | undefined
  disabled?: boolean
}

/**
 * The category picture and its description.
 *
 * ## Why the two are one field
 *
 * An image and its alt text are a single piece of information, and separating
 * them across a form is how alt text ends up empty. Here the description sits
 * directly under the picture it describes, appears only once there is a picture
 * to describe, and is what the preview above actually uses — so somebody
 * writing it can see immediately whether it makes sense.
 *
 * ## Where the description is used
 *
 * Not on the shop's category tiles. There the whole tile is one link that
 * already announces the category by name, so the image is decorative inside it
 * and correctly carries `alt=""` — describing it again would make a screen
 * reader say "Cheesecakes" twice. The stored description is used wherever the
 * picture appears *without* that surrounding name, which today means this
 * editor and the admin list. The hint says so, because a person asked to write
 * alt text deserves to know where it will be read.
 *
 * ## Uploading
 *
 * The file goes to Appwrite as soon as it is chosen, and the form holds the
 * resulting id. Waiting until Save would mean a slow upload happening behind a
 * button that looks like it is saving text.
 *
 * Replacing or removing an image does **not** delete the old file from storage.
 * A file another row might reference is not this form's to delete, and an
 * orphaned image costs a few kilobytes where a missing one breaks a page.
 */
export function CategoryImageField({
  fileId,
  alt,
  name,
  onFileIdChange,
  onAltChange,
  altError,
  disabled = false,
}: CategoryImageFieldProps) {
  const inputId = `category-image-${useId()}`
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const hasImage = fileId.length > 0
  const previewAlt = alt.trim().length > 0 ? alt : 'Category picture with no description yet'

  async function handleFile(file: File | undefined) {
    if (!file) return

    setUploadError(null)
    setUploading(true)

    try {
      onFileIdChange(await uploadCategoryImage(file))
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'That upload did not work.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="category-image-field">
      <p className="category-image-field__label">Picture</p>

      <div className="category-image-field__preview">
        <ContentImage
          {...(hasImage ? { fileId } : {})}
          alt={hasImage ? previewAlt : ''}
          ratio="square"
          rounded="md"
          placeholderLabel={hasImage ? false : 'No picture yet'}
        />
      </div>

      <p className="category-image-field__note">
        {hasImage
          ? 'Replacing a picture leaves the old file in storage — it can be removed in the Appwrite console.'
          : 'Until a picture is added, the shop shows the branded placeholder in its place.'}
      </p>

      <div className="category-image-field__controls">
        {/*
          A real, labelled file input rather than a hidden input behind a styled
          button. The button pattern looks tidier and is a reliable way to lose
          keyboard access to the control.
        */}
        <label className="category-image-field__file-label" htmlFor={inputId}>
          {hasImage ? 'Replace picture' : 'Choose a picture'}
        </label>
        <input
          id={inputId}
          type="file"
          className="category-image-field__file"
          accept={CATEGORY_IMAGE_TYPES.join(',')}
          disabled={disabled || uploading}
          onChange={(event) => {
            void handleFile(event.target.files?.[0])
            // Clear the input so choosing the same file twice still fires.
            event.target.value = ''
          }}
        />

        {hasImage ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled || uploading}
            onClick={() => {
              // The description is kept. If the picture is being swapped, it
              // very likely still describes the new one, and retyping it is
              // exactly the friction that produces empty alt text.
              onFileIdChange('')
              setUploadError(null)
            }}
          >
            Remove picture
          </Button>
        ) : null}
      </div>

      <p className="category-image-field__hint">
        JPG, PNG, WebP or AVIF, up to {String(CATEGORY_IMAGE_MAX_BYTES / 1_000_000)} MB.
      </p>

      {uploading ? (
        <p className="category-image-field__status" role="status">
          Uploading…
        </p>
      ) : null}

      {uploadError ? (
        <p className="category-image-field__error" role="alert">
          {uploadError}
        </p>
      ) : null}

      {hasImage ? (
        <Input
          label="Picture description"
          name="imageAlt"
          required
          value={alt}
          disabled={disabled}
          hint="What the picture shows, for anyone who cannot see it. Read out in the admin list and used wherever the picture appears without the category name beside it."
          placeholder={`A tray of ${name.trim().length > 0 ? name.trim().toLowerCase() : 'bakes'}`}
          {...(altError !== undefined ? { error: altError } : {})}
          onChange={(event) => {
            onAltChange(event.target.value)
          }}
        />
      ) : null}
    </div>
  )
}
