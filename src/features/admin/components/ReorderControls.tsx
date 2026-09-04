import './reorder-controls.css'

interface ReorderControlsProps {
  /** Zero-based position in the list. Displayed as `index + 1`. */
  index: number
  total: number
  /** Names the row, so the buttons read as "Move Brownies up". */
  label: string
  disabled?: boolean
  onMove: (direction: -1 | 1) => void
}

/**
 * Move-up / move-down for a row in an ordered admin list.
 *
 * ## Why buttons rather than drag-and-drop
 *
 * Drag-and-drop is the obvious answer and the wrong one here. It needs a
 * keyboard equivalent to be usable at all, that equivalent is almost always
 * these same two buttons, and building both means maintaining two ways to do
 * one thing. Two buttons work with a mouse, a keyboard, a touchscreen and a
 * screen reader without any of them being an afterthought — and these lists are
 * five or six rows long, where dragging saves nobody any time.
 *
 * ## Why each button names its row
 *
 * Forty identical "Move up" buttons are forty identical announcements. The
 * label makes each one say what it moves, which is the difference between a
 * usable list and an unusable one for anybody navigating by control.
 */
export function ReorderControls({
  index,
  total,
  label,
  disabled = false,
  onMove,
}: ReorderControlsProps) {
  return (
    <div className="reorder">
      <button
        type="button"
        className="reorder__button"
        disabled={disabled || index === 0}
        aria-label={`Move ${label} up`}
        onClick={() => {
          onMove(-1)
        }}
      >
        ↑
      </button>

      <span className="reorder__position">{index + 1}</span>

      <button
        type="button"
        className="reorder__button"
        disabled={disabled || index === total - 1}
        aria-label={`Move ${label} down`}
        onClick={() => {
          onMove(1)
        }}
      >
        ↓
      </button>
    </div>
  )
}
