import { useId, useState } from 'react'

import { ContentImage } from '@/components/media'
import { Button, Input } from '@/components/ui'
import { imageTransformsEnabled } from '@/lib/appwrite/imageUrl'
import {
  CATEGORY_IMAGE_MAX_BYTES,
  CATEGORY_IMAGE_TYPES,
  uploadCategoryImage,
} from '../../api/adminCategoryRepository'

import './category-image-field.css'

/**
 * Above this, a picture is worth a word of warning — not a refusal.
 *
 * It is not the bucket's limit, which is ten times larger. It is roughly where
 * a single image starts to dominate the page weight on a phone, given that the
 * free plan serves the original bytes.
 */
const COMFORTABLE_BYTES = 300_000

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
 *
 * ## Size matters more than it should
 *
 * Appwrite's resizing endpoint is a paid feature, and this project is on the
 * free plan, so the file is served to customers **exactly as uploaded** — a
 * 4 MB photograph is a 4 MB download on a phone. Nothing here can fix that, so
 * it says so plainly and warns when a chosen file is large enough to hurt. The
 * warning is advisory, not a block: the person choosing knows things about the
 * picture that the byte count does not.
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
  const [sizeWarning, setSizeWarning] = useState<string | null>(null)

  const hasImage = fileId.length > 0
  const previewAlt = alt.trim().length > 0 ? alt : 'Category picture with no description yet'

  async function handleFile(file: File | undefined) {
    if (!file) return

    setUploadError(null)
    setSizeWarning(null)
    setUploading(true)

    try {
      onFileIdChange(await uploadCategoryImage(file))

      if (!imageTransformsEnabled && file.size > COMFORTABLE_BYTES) {
        setSizeWarning(
          `That file is ${String(Math.round(file.size / 1000))} KB, and customers download it at ` +
            'full size because this plan cannot resize images. Under 300 KB is kinder on a phone.',
        )
      }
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
        {imageTransformsEnabled
          ? ' Customers are served a version scaled to their screen.'
          : ' Customers are served this exact file — resizing needs a paid Appwrite plan — so please upload it close to the size it will be shown at.'}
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

      {sizeWarning ? (
        <p className="category-image-field__warning" role="status">
          {sizeWarning}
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
