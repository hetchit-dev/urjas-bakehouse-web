import type { ImgHTMLAttributes } from 'react'
import { useCallback, useState } from 'react'

import { PlaceholderImage } from './PlaceholderImage'
import { resolveAspectRatio } from './aspectRatio'
import type { AspectRatioValue } from './aspectRatio'

import './media.css'

export type ObjectFit = 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'

type NativeImgProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'src' | 'srcSet' | 'alt' | 'loading' | 'className' | 'onLoad' | 'onError' | 'width' | 'height'
>

export interface AppImageProps extends NativeImgProps {
  /**
   * Image URL. `undefined` is expected and normal — no product has photography
   * yet, so the placeholder renders instead.
   */
  src?: string | undefined
  srcSet?: string | undefined
  /** e.g. `"(min-width: 768px) 33vw, 100vw"`. Pairs with `srcSet`. */
  sizes?: string | undefined
  /**
   * Describes the image for anyone who cannot see it. Required.
   *
   * Write what the picture shows, not what it is: "Kunafa Pistachio Cheesecake",
   * not "product photo". Pass an empty string only for purely decorative art,
   * which also sets `aria-hidden`.
   */
  alt: string
  ratio?: AspectRatioValue
  fit?: ObjectFit
  /** CSS `object-position`, e.g. `"center 30%"` to favour the top of a cake. */
  position?: string
  /**
   * Loads the image immediately and hints high priority. Use for above-the-fold
   * heroes only — marking everything priority is the same as marking nothing.
   */
  priority?: boolean
  rounded?: 'none' | 'sm' | 'md' | 'card' | 'lg' | 'circle'
  /** Caption shown on the placeholder when there is no image. */
  placeholderLabel?: string | false
  className?: string
  /** Applied to the `<img>` itself rather than the ratio box. */
  imgClassName?: string
}

/**
 * The single image primitive every other image component is built on.
 *
 * Three things it guarantees:
 *
 * 1. **No layout shift.** The wrapper owns the aspect ratio, so the slot is the
 *    right size before the file arrives — or if it never does.
 * 2. **A graceful fallback.** A missing `src`, or one that fails to load, falls
 *    back to the branded placeholder with the same dimensions and the same
 *    accessible description.
 * 3. **Swap-in-place.** Replacing placeholders with real photography means
 *    passing a `src`. No layout, no markup and no styling changes.
 */
export function AppImage({
  src,
  srcSet,
  sizes,
  alt,
  ratio = 'square',
  fit = 'cover',
  position,
  priority = false,
  rounded = 'md',
  placeholderLabel,
  className,
  imgClassName,
  ...rest
}: AppImageProps) {
  /*
   * Both states are stored as the URL they refer to rather than a boolean, so
   * they reset automatically when `src` changes — no effect needed, and no
   * chance of a new image inheriting the previous one's failed state.
   */
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  const hasFailed = src !== undefined && failedSrc === src
  const isLoaded = src !== undefined && loadedSrc === src

  /*
   * A cached image can finish loading before React attaches onLoad, which would
   * leave it stuck at opacity 0. Checking `complete` in the ref callback covers
   * that case.
   */
  const handleRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth > 0 && src !== undefined) {
        setLoadedSrc(src)
      }
    },
    [src],
  )

  if (src === undefined || hasFailed) {
    return (
      <PlaceholderImage
        alt={alt}
        ratio={ratio}
        rounded={rounded}
        {...(placeholderLabel !== undefined ? { label: placeholderLabel } : {})}
        {...(className !== undefined ? { className } : {})}
      />
    )
  }

  const wrapperClasses = ['media', `media--rounded-${rounded}`, className]
    .filter(Boolean)
    .join(' ')

  const imgClasses = [
    'media__img',
    `media__img--${fit}`,
    isLoaded ? 'media__img--loaded' : null,
    imgClassName,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={wrapperClasses} style={{ aspectRatio: String(resolveAspectRatio(ratio)) }}>
      <img
        {...rest}
        ref={handleRef}
        src={src}
        {...(srcSet !== undefined ? { srcSet } : {})}
        {...(sizes !== undefined ? { sizes } : {})}
        alt={alt}
        aria-hidden={alt === '' ? true : undefined}
        className={imgClasses}
        style={position ? { objectPosition: position } : undefined}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => {
          setLoadedSrc(src)
        }}
        onError={() => {
          setFailedSrc(src)
        }}
      />
    </div>
  )
}
