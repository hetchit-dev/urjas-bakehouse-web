/**
 * Image architecture.
 *
 * Nothing in the app should render a bare `<img>` for content imagery. Going
 * through these components is what guarantees a reserved aspect ratio, a
 * required description, lazy loading by default and a graceful fallback — and
 * it is what makes swapping in real photography a data change rather than a
 * markup change.
 */

export { AppImage } from './AppImage'
export type { AppImageProps, ObjectFit } from './AppImage'

export { ContentImage } from './ContentImage'
export type { ContentImageProps } from './ContentImage'

export { PlaceholderImage } from './PlaceholderImage'
export type { PlaceholderImageProps } from './PlaceholderImage'

export { ProductImage } from './ProductImage'
export type { ProductImageProps } from './ProductImage'

export { ASPECT_RATIOS, resolveAspectRatio } from './aspectRatio'
export type { AspectRatioName, AspectRatioValue } from './aspectRatio'
