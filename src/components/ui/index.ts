/**
 * Public surface of the design system.
 *
 * Import primitives from '@/components/ui' rather than reaching into
 * individual files, so the set stays discoverable and easy to refactor.
 */

export { Badge } from './Badge'
export type { BadgeSize, BadgeTone } from './Badge'

export { Button } from './Button'
export { buttonClassName } from './buttonStyles'
export type { ButtonSize, ButtonVariant } from './buttonStyles'

export { Card, CardFooter, CardHeader } from './Card'
export type { CardPadding, CardTone } from './Card'

export { DataTable } from './DataTable'
export type { DataTableColumn } from './DataTable'

export { Checkbox } from './Checkbox'
export { ConfirmDialog } from './ConfirmDialog'
export { Divider } from './Divider'
export { FormField } from './FormField'
export type { FieldAccessibilityProps } from './FormField'
export { FormLabel } from './FormLabel'
export { IconButton } from './IconButton'
export type { IconButtonSize } from './IconButton'
export { Input } from './Input'
export { Modal } from './Modal'
export { Radio, RadioGroup } from './Radio'
export { Select } from './Select'
export { Skeleton, SkeletonGroup } from './Skeleton'
export type { SkeletonShape } from './Skeleton'
export { StatusBadge } from './StatusBadge'
export type { StatusIntent } from './StatusBadge'
export { Textarea } from './Textarea'
