import { useId, useState } from 'react'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ProductImage as ProductImageView } from '@/components/media'
import { Button, ConfirmDialog, Input, Skeleton, StatusBadge } from '@/components/ui'
import { toProductErrorMessage } from '../../api/adminProductRepository'
import {
  useAddProductImage,
  useDeleteProductImage,
  useProductImages,
  useReorderProductImages,
  useSetPrimaryImage,
  useUpdateImageAlt,
} from '../../api/adminImageQueries'
import type { ProductImage } from '../../types'
import {
  COMFORTABLE_BYTES,
  IMAGE_MAX_BYTES,
  IMAGE_MIME_TYPES,
  checkImageFile,
} from '@/lib/appwrite/uploadImage'
import { imageTransformsEnabled } from '@/lib/appwrite/imageUrl'
import { moveInList } from '@/features/admin/components/moveInList'

import './product-image-manager.css'

interface ProductImageManagerProps {
  productId: string
  productName: string
}

/**
 * Photography for one product.
 *
 * ## The placeholder system stays
 *
 * Nothing here removes it. Most products have no photography yet and some may
 * never get any, so `ProductImage` keeps falling back to the branded
 * placeholder whenever a product has no images — or when an image fails to
 * load. This screen adds a way to replace that fallback, not a requirement to.
 * The empty state says so plainly rather than implying something is broken.
 *
 * ## Alt text is asked for before the upload, not after
 *
 * The field sits above the file picker and the upload is refused without it.
 * Alt text collected afterwards is alt text written to dismiss a warning; asked
 * for first, while the person still has the picture in mind, it describes what
 * the picture actually shows. A product photograph is never decorative — it is
 * usually the only thing distinguishing two cakes.
 *
 * ## Ordering is buttons, not dragging
 *
 * Same reasoning as every other ordered list in the panel: drag-and-drop needs
 * a keyboard equivalent to be usable at all, and that equivalent is these
 * buttons. Building both means maintaining two ways to do one thing.
 */
export function ProductImageManager({ productId, productName }: ProductImageManagerProps) {
  const images = useProductImages(productId)
  const add = useAddProductImage()
  const setPrimary = useSetPrimaryImage()
  const reorder = useReorderProductImages()
  const remove = useDeleteProductImage()
  const updateAlt = useUpdateImageAlt()

  const fileInputId = `product-image-${useId()}`

  const [alt, setAlt] = useState('')
  const [altError, setAltError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sizeWarning, setSizeWarning] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<ProductImage | null>(null)

  const rows = images.data ?? []
  const busy = add.isPending || setPrimary.isPending || reorder.isPending || remove.isPending

  async function run(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
      return true
    } catch (cause) {
      setError(toProductErrorMessage(cause))
      return false
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return

    if (alt.trim().length === 0) {
      setAltError('Describe the picture first, so the upload has a description to save with it.')
      return
    }

    const problem = checkImageFile(file)
    if (problem !== null) {
      setError(problem)
      return
    }

    setAltError(null)
    setError(null)
    setSizeWarning(null)
    setProgress(0)

    const ok = await run(() =>
      add.mutateAsync({
        productId,
        file,
        alt: alt.trim(),
        onProgress: (percent) => {
          setProgress(percent)
        },
      }),
    )

    setProgress(null)

    if (ok) {
      setAlt('')
      if (!imageTransformsEnabled && file.size > COMFORTABLE_BYTES) {
        setSizeWarning(
          `That file is ${String(Math.round(file.size / 1000))} KB, and customers download it at ` +
            'full size because this plan cannot resize images. Under 300 KB is kinder on a phone.',
        )
      }
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const next = moveInList(rows, index, direction)
    if (next === null) return
    await run(() => reorder.mutateAsync({ productId, orderedIds: next.map((row) => row.id) }))
  }

  return (
    <section className="product-images" aria-labelledby="product-images-heading">
      <h2 id="product-images-heading" className="product-images__heading">
        Photography
      </h2>

      <p className="product-images__lede">
        Until a product has a picture, the shop shows the branded placeholder in its place —
        that is expected, and nothing here has to be filled in.
        {imageTransformsEnabled
          ? ' Customers are served a version scaled to their screen.'
          : ' Customers are served these exact files, so upload them close to the size they will be shown at.'}
      </p>

      <div className="product-images__upload">
        <Input
          label="Describe the picture"
          required
          value={alt}
          disabled={busy}
          placeholder={`${productName} on a cake stand`}
          hint="What the picture shows, for anyone who cannot see it. Written before choosing a file, so it describes the picture rather than the requirement."
          {...(altError !== null ? { error: altError } : {})}
          onChange={(event) => {
            setAlt(event.target.value)
            if (altError !== null) setAltError(null)
          }}
        />

        <div className="product-images__file">
          {/* A real, labelled file input. The hidden-input-behind-a-button
              pattern looks tidier and reliably loses keyboard access. */}
          <label className="product-images__file-label" htmlFor={fileInputId}>
            Add a picture
          </label>
          <input
            id={fileInputId}
            type="file"
            accept={IMAGE_MIME_TYPES.join(',')}
            disabled={busy}
            onChange={(event) => {
              void handleFile(event.target.files?.[0])
              // Cleared so choosing the same file twice still fires.
              event.target.value = ''
            }}
          />
        </div>

        <p className="product-images__hint">
          JPG, PNG, WebP or AVIF, up to {String(IMAGE_MAX_BYTES / 1_000_000)} MB.
        </p>

        {progress !== null ? (
          <div className="product-images__progress">
            {/*
              A real progress element, so the percentage is announced rather
              than only drawn. Appwrite reports progress per chunk, so this can
              sit at 0 for a moment on a slow connection before it moves.
            */}
            <progress max={100} value={progress} aria-label="Upload progress">
              {progress}%
            </progress>
            <span>{progress}%</span>
          </div>
        ) : null}

        {error ? (
          <p className="product-images__error" role="alert">
            {error}
          </p>
        ) : null}

        {sizeWarning ? (
          <p className="product-images__warning" role="status">
            {sizeWarning}
          </p>
        ) : null}
      </div>

      {images.isPending ? (
        <div className="product-images__grid" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} shape="rect" height="160px" radius="md" />
          ))}
        </div>
      ) : images.isError ? (
        <ErrorState
          error={images.error}
          title="The pictures didn't load"
          description="Nothing has been changed. The product itself is fine."
          bare
          size="sm"
          showHomeLink={false}
          onRetry={() => {
            void images.refetch()
          }}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          bordered
          size="sm"
          title="No pictures yet"
          description="The shop is showing the placeholder for this product. Add a picture above whenever you have one."
        />
      ) : (
        <ul className="product-images__grid" role="list">
          {rows.map((image, index) => (
            <li key={image.id} className="product-images__item">
              <div className="product-images__preview">
                <ProductImageView fileId={image.fileId} alt={image.alt} ratio="square" />
              </div>

              <div className="product-images__meta">
                {image.isPrimary ? (
                  <StatusBadge intent="success" size="sm">
                    Main picture
                  </StatusBadge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      void run(() => setPrimary.mutateAsync({ productId, imageId: image.id }))
                    }}
                  >
                    Make main
                  </Button>
                )}

                <div className="product-images__order">
                  <button
                    type="button"
                    className="product-images__move"
                    disabled={busy || index === 0}
                    aria-label={`Move picture ${String(index + 1)} earlier`}
                    onClick={() => {
                      void handleMove(index, -1)
                    }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="product-images__move"
                    disabled={busy || index === rows.length - 1}
                    aria-label={`Move picture ${String(index + 1)} later`}
                    onClick={() => {
                      void handleMove(index, 1)
                    }}
                  >
                    ↓
                  </button>
                </div>
              </div>

              <Input
                label={`Description for picture ${String(index + 1)}`}
                hideLabel
                size="sm"
                defaultValue={image.alt}
                disabled={busy}
                onBlur={(event) => {
                  const next = event.target.value.trim()
                  if (next.length === 0 || next === image.alt) return
                  void run(() => updateAlt.mutateAsync({ imageId: image.id, alt: next }))
                }}
              />

              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setError(null)
                  setDeleting(image)
                }}
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this picture?"
        description="The file is removed from storage as well. This cannot be undone."
        confirmLabel="Delete picture"
        busyLabel="Deleting"
        tone="danger"
        busy={remove.isPending}
        error={error}
        onCancel={() => {
          setDeleting(null)
        }}
        onConfirm={() => {
          const image = deleting
          if (!image) return

          void (async () => {
            const ok = await run(() => remove.mutateAsync({ productId, imageId: image.id }))
            if (ok) setDeleting(null)
          })()
        }}
      >
        <p>
          {deleting?.isPrimary === true && rows.length > 1
            ? 'It is the main picture, so the next one takes over.'
            : rows.length === 1
              ? 'It is the only picture, so the shop goes back to showing the placeholder.'
              : 'The other pictures are unaffected.'}
        </p>
      </ConfirmDialog>
    </section>
  )
}
