import { buildAppwriteImageUrl, buildAppwriteSrcSet, imageBuckets } from '@/lib/appwrite/imageUrl'

import { AppImage } from './AppImage'
import type { AppImageProps } from './AppImage'

export interface ProductImageProps extends Omit<AppImageProps, 'src' | 'srcSet'> {
  /**
   * Appwrite Storage file id from `product.imageFileIds`. Undefined while a
   * product has no photography, which is every product today.
   */
  fileId?: string | undefined
  /** Escape hatch for a fully-formed URL, e.g. a local asset in a test. */
  src?: string | undefined
  /** Largest width the slot is ever rendered at. Drives the `srcSet`. */
  maxWidth?: number
}

/**
 * A product photograph.
 *
 * Takes the Appwrite file id straight off a product document and resolves it to
 * a responsive, WebP-encoded URL. When the id is missing — or Appwrite is not
 * configured yet — it falls back to the branded placeholder at the same size.
 *
 * Replacing placeholders with real photography is therefore an entirely
 * data-side change: upload the file, store its id on the product, and every
 * card, gallery and cart line updates with no code change.
 */
export function ProductImage({
  fileId,
  src,
  alt,
  ratio = 'square',
  maxWidth = 960,
  sizes,
  ...rest
}: ProductImageProps) {
  const resolvedSrc = src ?? buildAppwriteImageUrl(imageBuckets.product, fileId, { width: maxWidth })
  const resolvedSrcSet = src ? undefined : buildAppwriteSrcSet(imageBuckets.product, fileId)

  return (
    <AppImage
      {...rest}
      alt={alt}
      ratio={ratio}
      src={resolvedSrc ?? undefined}
      srcSet={resolvedSrcSet ?? undefined}
      sizes={sizes ?? '(min-width: 900px) 320px, (min-width: 600px) 45vw, 90vw'}
    />
  )
}
