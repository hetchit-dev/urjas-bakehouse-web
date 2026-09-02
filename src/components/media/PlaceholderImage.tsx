import { resolveAspectRatio } from './aspectRatio'
import type { AspectRatioValue } from './aspectRatio'

import './media.css'

export interface PlaceholderImageProps {
  /**
   * What the finished image will show, e.g. "Kunafa Pistachio Cheesecake".
   *
   * Required even though nothing is displayed yet: the placeholder stands in
   * for real content, so it must announce that content. When the photograph
   * arrives this same string becomes the `alt` of the real `<img>`.
   *
   * Pass an empty string only when the image is decorative and the surrounding
   * control already carries the name — the slot is then hidden entirely rather
   * than exposed as an unlabelled image.
   */
  alt: string
  ratio?: AspectRatioValue
  /** Caption under the mark. Set to `false` to show the mark alone. */
  label?: string | false
  rounded?: 'none' | 'sm' | 'md' | 'card' | 'lg' | 'circle'
  className?: string
}

/**
 * The stand-in shown wherever final imagery does not exist yet.
 *
 * It reserves exactly the space the real image will occupy, so swapping in
 * photography later causes no layout shift. The mark and caption are hidden
 * from assistive technology; the wrapper carries `role="img"` with the intended
 * description, so a screen reader hears what the image will be rather than
 * "image coming soon" fifteen times.
 */
export function PlaceholderImage({
  alt,
  ratio = 'square',
  label = 'Image coming soon',
  rounded = 'md',
  className,
}: PlaceholderImageProps) {
  const classes = ['media', 'media--placeholder', `media--rounded-${rounded}`, className]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={classes}
      style={{ aspectRatio: String(resolveAspectRatio(ratio)) }}
      {...(alt === '' ? { 'aria-hidden': true } : { role: 'img', 'aria-label': alt })}
    >
      <div className="media__placeholder-inner" aria-hidden="true">
        <img
          src="/placeholders/bakehouse-mark.svg"
          alt=""
          className="media__placeholder-mark"
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
        />
        {label === false ? null : <span className="media__placeholder-label">{label}</span>}
      </div>
    </div>
  )
}
