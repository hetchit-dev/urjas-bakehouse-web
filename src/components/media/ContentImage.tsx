import { buildAppwriteImageUrl, buildAppwriteSrcSet, imageBuckets } from '@/lib/appwrite/imageUrl'

import { AppImage } from './AppImage'
import type { AppImageProps } from './AppImage'

export interface ContentImageProps extends Omit<AppImageProps, 'src' | 'srcSet'> {
  /** Appwrite Storage file id from a CMS content block or page. */
  fileId?: string | undefined
  /** Escape hatch for a fully-formed URL. */
  src?: string | undefined
  /** Reads from the brand assets bucket instead of content images. */
  bucket?: 'content' | 'brand'
  maxWidth?: number
}

/**
 * Editorial and marketing imagery: hero art, the "Who's Urja?" portrait, the
 * storefront, category tiles, about-page photographs.
 *
 * Same contract as ProductImage but pointed at the content bucket and defaulting
 * to a wide ratio. Pass `priority` on the one image above the fold — typically
 * the homepage hero — and leave everything else to lazy loading.
 */
export function ContentImage({
  fileId,
  src,
  alt,
  ratio = 'wide',
  bucket = 'content',
  maxWidth = 1920,
  sizes,
  ...rest
}: ContentImageProps) {
  const bucketId = bucket === 'brand' ? imageBuckets.brand : imageBuckets.content

  const resolvedSrc = src ?? buildAppwriteImageUrl(bucketId, fileId, { width: maxWidth })
  const resolvedSrcSet = src ? undefined : buildAppwriteSrcSet(bucketId, fileId)

  return (
    <AppImage
      {...rest}
      alt={alt}
      ratio={ratio}
      src={resolvedSrc ?? undefined}
      srcSet={resolvedSrcSet ?? undefined}
      sizes={sizes ?? '100vw'}
    />
  )
}
