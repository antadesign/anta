import type { BaseAttributes } from '@antadesign/anta/general_types'
import type {
  VirtualScrollContentSize, VirtualScrollPosition, VirtualScrollPositionAttribute, VirtualScrollRange,
  VirtualScrollRevealXAttribute, VirtualScrollWheelActivation,
} from '../core/virtual-scroll-types'

/**
 * Attributes for the virtualized list. Rows are its direct children, each with
 * `data-index`; it mounts nothing itself and asks for rows through `rangechange`.
 */
export interface AVirtualScrollAttributes extends BaseAttributes {
  count?: number | string
  /** Minimum row height in pixels; also the estimate for rows not measured yet. Defaults to 22. */
  'item-min-height'?: number | string
  /** Up to this many rows, every row stays mounted and the scrollbar uses real heights. Defaults to 500. */
  'max-non-virtual'?: number | string
  /** Vertical scrollbar width and horizontal scrollbar thickness, in pixels. Defaults to 16. */
  'scrollbar-width'?: number | string
  /** Width every row shares, and the only source of horizontal scrolling. Without it, rows wrap at the list's width. */
  'content-width'?: number | string
  height?: number | string
  'max-height'?: number | string
  /** Start at the end and keep following new rows until the reader scrolls up. */
  follow?: boolean | ''
  /** Change when rows move to different indices, so measured heights no longer apply. */
  'content-key'?: string
  /** Read once, on first connect. Build it with `virtualScrollPositionAttribute`. */
  'initial-position'?: VirtualScrollPositionAttribute
  /** Row to bring to the middle of the viewport. */
  'reveal-index'?: number | string
  /** Reveal again when this changes. Defaults to the index. */
  'reveal-key'?: string
  /** Selector for the element inside the revealed row to center. */
  'reveal-target'?: string
  /** Build it with `virtualScrollRevealXAttribute`. */
  'reveal-x'?: VirtualScrollRevealXAttribute
  /** Space-separated row indices. Build it with `virtualScrollMarksAttribute`. */
  marks?: string
  /** Row indices marked in colors of their own under `marks`, such as rows the application flagged, later layers on
   * top. Build it with `virtualScrollMarkLayersAttribute`. */
  'mark-layers'?: string
  /** Every row is exactly `item-min-height` tall; rows are not measured. */
  'item-height-fixed'?: boolean | ''
  /** Space-separated key combinations such as `Mod+f Alt+r`; `Mod` is Cmd on macOS and Ctrl elsewhere. */
  'intercept-keys'?: string
  /** When an unmodified wheel starts scrolling the list. Defaults to `hover`. */
  'wheel-activation'?: VirtualScrollWheelActivation
  /** Show the keyboard-shortcut hint on the scrollbars. */
  'scrollbar-hint'?: boolean | ''
  onrangechange?: (event: CustomEvent<VirtualScrollRange> | { nativeEvent: CustomEvent<VirtualScrollRange> }) => void
  /** The position, 150ms after it last changed. */
  onpositionchange?: (event: CustomEvent<VirtualScrollPosition> | { nativeEvent: CustomEvent<VirtualScrollPosition> }) => void
  oncontentsizechange?: (event: CustomEvent<VirtualScrollContentSize> | { nativeEvent: CustomEvent<VirtualScrollContentSize> }) => void
}

declare module '@antadesign/anta/jsx-runtime' {
  interface AntaIntrinsicElements {
    'a-virtual-scroll': AVirtualScrollAttributes
  }
}
