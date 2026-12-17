/** `rangechange` detail: the rows to mount, from `start` up to but not including `end`. */
export interface VirtualScrollRange {
  start: number
  /** Index after the last row to mount. */
  end: number
}

/** `positionchange` detail, sent once scrolling settles. Feed it back through `initial-position` to restore. */
export interface VirtualScrollPosition {
  /** Row the position is anchored to. */
  anchorIndex: number
  /** Pixels from the top edge to the top of the anchor row; negative once the row's top has scrolled past. */
  deltaPixels: number
  scrollX: number
  maxScrollX: number
  stickToBottom: boolean
  /** The end of the last row is in view. */
  atEnd: boolean
  /** Fractional index of the row at the top edge. */
  firstVisibleIndex: number
}

/** The part of a position `initial-position` restores. */
export type VirtualScrollRestorePosition = Pick<VirtualScrollPosition, 'anchorIndex' | 'deltaPixels' | 'scrollX' | 'stickToBottom'>

/** `contentsizechange` detail. `height` is null until every row has been measured. */
export interface VirtualScrollContentSize {
  /** The row count the report describes. A listener that reads it later, after `count` may have changed, can tell
   *  a report about the previous rows. */
  count: number
  /** Height of every row, plus the horizontal scrollbar when it shows. */
  height: number | null
  /** The `content-width` the rows share. */
  width: number
}

/** A horizontal span to bring into view, in content pixels, clear of insets such as pinned columns. */
export interface VirtualScrollRevealX {
  /** Start of the span, from the left edge of the content. */
  left: number
  width: number
  /** Width covered at the start, such as by left-pinned columns. */
  insetStart?: number
  /** Width covered at the end, such as by right-pinned columns. */
  insetEnd?: number
}

/**
 * When an unmodified wheel starts scrolling the list instead of the page: `hover` at once, `settled` after the
 * pointer rests 150ms, `focus` once the list has focus, or `settled-or-focus` on either.
 */
export type VirtualScrollWheelActivation = 'hover' | 'settled' | 'focus' | 'settled-or-focus'

/**
 * A data source that hands over a contiguous range of rows, for rows built or
 * fetched on demand. Rows are read as one range, never one index at a time.
 */
export interface VirtualScrollRangeSource<T> {
  readonly length: number
  slice(start: number, end: number): { toArray(): T[] }
}

/** Rows a virtual scroll can read: an array, or a range source. */
export type VirtualScrollSource<T> = readonly T[] | VirtualScrollRangeSource<T>

/** The row type of a source: `VirtualScrollItem<VirtualScrollRangeSource<Event>>` is `Event`. */
export type VirtualScrollItem<S> = S extends readonly (infer T)[]
  ? T
  : S extends VirtualScrollRangeSource<infer T> ? T : never

/** `initial-position`: anchor row, pixels from the top edge, horizontal offset, and `1` to keep following. */
export type VirtualScrollPositionAttribute = `${number} ${number} ${number} ${0 | 1}`

/** Row indices marked on the scrollbar track in a color of their own. */
export interface VirtualScrollMarkLayer {
  /** Names the layer: its marks container is the part `marks-<key>`. Letters, digits, `-` and `_`. */
  key: string
  /** Row indices to mark. */
  marks: Iterable<number>
  /** Any CSS color, such as `var(--text-2-brand)`. Defaults to a muted color, `--virtual-scroll-layer-mark-bg`. */
  color?: string
}

/** `mark-layers`: JSON of `{ key, marks, color? }[]`. Build it with `virtualScrollMarkLayersAttribute`. */
export type VirtualScrollMarkLayersAttribute = string

/** `reveal-x`: left, width, start inset, and end inset, in content pixels. */
export type VirtualScrollRevealXAttribute = `${number} ${number} ${number} ${number}`
