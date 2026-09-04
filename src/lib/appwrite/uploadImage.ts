import { getStorage } from './client'
import { appwriteConfig } from './config'

/**
 * Uploading an image to the media bucket.
 *
 * ## One bucket, prefixed ids
 *
 * The Appwrite free plan allows a single storage bucket, so product, content
 * and brand files share `bakehouse-media` and are told apart by a prefix on the
 * file id — `prod-`, `cont-`, `brand-`. See docs/APPWRITE_SETUP.md §7.
 *
 * ## Permissions
 *
 * Nothing here grants anything. The bucket is `read("any")` with create, update
 * and delete restricted to `Team:admins`, and Appwrite enforces that on every
 * request, so an upload from a customer's browser is refused regardless of what
 * this code does. Files carry no per-file permissions because the bucket has
 * `fileSecurity` off — passing a `permissions` array here would be ignored at
 * best and misleading at worst.
 */

/** What the bucket accepts, narrowed to what a browser can actually display. */
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

/** The bucket's own ceiling. Verified against the live configuration. */
export const IMAGE_MAX_BYTES = 10_000_000

/**
 * Above this a picture is worth a word of warning — not a refusal.
 *
 * Appwrite's resizing endpoint is a paid feature and this project is on the free
 * plan, so files are served to customers exactly as uploaded. This is roughly
 * where one image starts to dominate the page weight on a phone.
 */
export const COMFORTABLE_BYTES = 300_000

export type ImageRole = 'prod' | 'cont' | 'brand'

export interface UploadOptions {
  /** Reports 0–100 as the file goes up. */
  onProgress?: (percent: number) => void
}

/**
 * Checks a file before it is sent.
 *
 * A courtesy, not a control — the bucket enforces both rules itself, and does
 * so for anyone who bypasses this. But a rejection that arrives after a nine
 * megabyte upload is a poor way to learn the limit.
 *
 * Returns the problem, or `null` when the file is fine.
 */
export function checkImageFile(file: File): string | null {
  if (!IMAGE_MIME_TYPES.includes(file.type)) {
    return 'Choose a JPG, PNG, WebP or AVIF image.'
  }

  if (file.size > IMAGE_MAX_BYTES) {
    return `That image is larger than ${String(IMAGE_MAX_BYTES / 1_000_000)} MB. Please use a smaller file.`
  }

  return null
}

/**
 * Builds a file id.
 *
 * Appwrite caps ids at 36 characters and allows letters, digits, `.`, `-` and
 * `_`, not starting with a special character. A five-character role prefix plus
 * 24 hex characters leaves room to spare and stays collision-proof.
 */
export function newImageFileId(role: ImageRole): string {
  return `${role}-${crypto.randomUUID().replaceAll('-', '').slice(0, 24)}`
}

/** Uploads an image and returns its file id. */
export async function uploadImage(
  role: ImageRole,
  file: File,
  options: UploadOptions = {},
): Promise<string> {
  const problem = checkImageFile(file)
  if (problem !== null) throw new Error(problem)

  const created = await getStorage().createFile({
    bucketId: appwriteConfig.buckets.media,
    fileId: newImageFileId(role),
    file,
    ...(options.onProgress
      ? {
          onProgress: (progress: { progress: number }) => {
            options.onProgress?.(Math.round(progress.progress))
          },
        }
      : {}),
  })

  return created.$id
}

/**
 * Removes a stored file.
 *
 * Callers should delete the **row that references it first**. A row pointing at
 * a missing file renders as a broken image; a file with no row is a few
 * kilobytes nobody sees. If the two cannot both succeed, the harmless failure
 * is the one to be left with.
 */
export async function deleteImageFile(fileId: string): Promise<void> {
  if (fileId.length === 0) return
  await getStorage().deleteFile({ bucketId: appwriteConfig.buckets.media, fileId })
}
