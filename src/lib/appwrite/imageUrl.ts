/**
 * Builds Appwrite Storage image URLs.
 *
 * This is deliberately a pure string builder rather than a wrapper around the
 * Appwrite SDK: image URLs end up in `src` and `srcSet` attributes, so they
 * must be cheap to produce during render and must not require a configured
 * client. Nothing here performs a request.
 *
 * Every value used is public — the endpoint, the project id and a file id. See
 * docs/APPWRITE_SETUP.md §12.
 */

import { appwriteConfig, isAppwriteConfigured } from './config'

export type ImageOutputFormat = 'webp' | 'jpg' | 'png' | 'avif'

export interface AppwriteImageOptions {
  /** Requested width in CSS pixels. Appwrite scales and caches per size. */
  width?: number
  /** Requested height. Omit to let the width drive the aspect ratio. */
  height?: number
  /** 0–100. Defaults to 80, which is a sensible balance for food photography. */
  quality?: number
  /** Defaults to webp — broadly supported and much smaller than jpg. */
  output?: ImageOutputFormat
  /** How the image is fitted when both dimensions are given. */
  gravity?: 'center' | 'top' | 'bottom' | 'left' | 'right'
}

/** Default responsive widths. Covers a product card through a full-bleed hero. */
export const DEFAULT_IMAGE_WIDTHS = [320, 480, 640, 960, 1280, 1920] as const

function getConfig(): { endpoint: string; projectId: string } | null {
  if (!isAppwriteConfigured()) return null

  return {
    endpoint: appwriteConfig.endpoint.replace(/\/+$/, ''),
    projectId: appwriteConfig.projectId,
  }
}

/**
 * Returns a URL for a stored file, or `null` when Appwrite is not configured or
 * no file id was given.
 *
 * `null` is a normal result, not an error — during development no bucket is
 * configured and no product has images yet, so callers fall back to the
 * placeholder.
 *
 * ## Two endpoints, and why
 *
 * Appwrite serves stored images two ways. `/preview` resizes, re-encodes and
 * crops; `/view` returns the file exactly as uploaded.
 *
 * **`/preview` is a paid feature.** On the free plan every request to it
 * returns 403 `storage_image_transformations_blocked` — verified against this
 * project with no parameters at all, and with a privileged API key, so it is
 * the endpoint that is gated rather than any particular transformation. Because
 * `AppImage` falls back to the placeholder when an image fails to load, using
 * `/preview` there would not have produced an error anybody could see: the
 * storefront would simply have shown branded placeholders forever, and real
 * photography would never have appeared no matter how much of it was uploaded.
 *
 * So when `imageTransforms` is off — the default — this returns a `/view` URL
 * and the sizing options are dropped, because they cannot be honoured. Turning
 * the flag on after a plan upgrade restores resizing with no code change.
 */
export function buildAppwriteImageUrl(
  bucketId: string | undefined,
  fileId: string | undefined,
  options: AppwriteImageOptions = {},
): string | null {
  if (!bucketId || !fileId) return null

  const config = getConfig()
  if (!config) return null

  const base = `${config.endpoint}/storage/buckets/${encodeURIComponent(bucketId)}/files/${encodeURIComponent(fileId)}`

  if (!appwriteConfig.imageTransforms) {
    const url = new URL(`${base}/view`)
    url.searchParams.set('project', config.projectId)
    return url.toString()
  }

  const { width, height, quality = 80, output = 'webp', gravity } = options

  const url = new URL(`${base}/preview`)

  url.searchParams.set('project', config.projectId)
  if (width !== undefined) url.searchParams.set('width', String(Math.round(width)))
  if (height !== undefined) url.searchParams.set('height', String(Math.round(height)))
  if (gravity !== undefined) url.searchParams.set('gravity', gravity)
  url.searchParams.set('quality', String(quality))
  url.searchParams.set('output', output)

  return url.toString()
}

/**
 * True when the plan can resize images, so a caller can tell the difference
 * between "this will be scaled for the device" and "this file is served exactly
 * as uploaded". The admin uploader uses it to say so.
 */
export const imageTransformsEnabled = appwriteConfig.imageTransforms

/**
 * Builds a `srcSet` across the given widths so the browser can pick the
 * cheapest image that fits. Returns `null` when a URL cannot be built.
 *
 * Also `null` when the plan cannot resize: every width would resolve to the
 * same `/view` URL, and a `srcSet` of six identical candidates is bytes on the
 * wire that tell the browser nothing. A plain `src` is the honest markup for a
 * single available size.
 */
export function buildAppwriteSrcSet(
  bucketId: string | undefined,
  fileId: string | undefined,
  widths: readonly number[] = DEFAULT_IMAGE_WIDTHS,
  options: Omit<AppwriteImageOptions, 'width'> = {},
): string | null {
  if (!bucketId || !fileId) return null
  if (!appwriteConfig.imageTransforms) return null

  const entries = widths
    .map((width) => {
      const url = buildAppwriteImageUrl(bucketId, fileId, { ...options, width })
      return url ? `${url} ${width}w` : null
    })
    .filter((entry): entry is string => entry !== null)

  return entries.length > 0 ? entries.join(', ') : null
}

/**
 * Bucket id per logical role, from the central configuration.
 *
 * On the free plan all three are the same bucket. Components keep asking for
 * the role they mean, so splitting the storage later is a configuration change
 * rather than a code change.
 */
export const imageBuckets = {
  product: appwriteConfig.buckets.productImages,
  content: appwriteConfig.buckets.contentImages,
  brand: appwriteConfig.buckets.brandAssets,
} as const
