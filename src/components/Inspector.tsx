import { useValueMirror, yieldToBrowser } from "../anta_helpers"
import type { BaseProps } from "../general_types"
import { copyText, deepOpen, describe, expandToPath, inspectorPathKey, jsonText, label, matcherTest, nodeAt, openIds, searchCursor, visibleTree, type InspectNode, type InspectorMatcher, type InspectorPath, type InspectTreeRow, type NodeKind, type Token } from "../inspector-core"
import { canRunLayoutEffects, useMemo, useOptionalLayoutEffect, useRef, useState } from "../jsx-runtime"
import { Menu } from "./Menu"
import { MenuItemCopy } from "./MenuItemCopy"
import { matchQueryRegex } from "../match-query"
import { applyOpenRequest, Tree, type TreeAction, type TreeItem } from "./Tree"
import { treeHighlight } from "./tree-search"
import { TreeSearchBar } from "./TreeSearchBar"
import { Tooltip } from "./Tooltip"

/** A request to open or close Inspector rows. */
export type InspectorStateChangeDetail = {
  /** Path keys affected by the request, starting with the requested row. */
  ids: string[]
  /** The requested state for the rows in `ids`. */
  state: "open" | "closed"
  /** The result of applying this request to the open keys from the last render. */
  next: string[]
  /** The open path keys of the last render. */
  prev: string[]
  /** `'subtree'` for Alt+click or Alt+Enter, `'reveal'` when search opens a
   *  match's ancestors, or `'item'` for a single row. */
  scope: "item" | "subtree" | "reveal"
}

/** Public props for the `<Inspector>` tree. */
export interface InspectorProps extends Omit<BaseProps, "children"> {
  /** Any JavaScript value to inspect, including parsed JSON. Inspector caches
   *  what it reads. Pass a new object to show changes made in place. */
  data: unknown
  /** Sets row typography. Small uses 11px text with 16px line height, medium
   *  uses 12px with 18px, and large uses 14px with 22px.
   *  @defaultValue 'medium' */
  size?: "small" | "medium" | "large"
  /** Sets the radius of each row. Use `true` for a pill, or pass a number in
   *  pixels or a CSS length. Omit to use the theme's Tree radius. */
  round?: boolean | number | string
  /** `block` shows the tree on its own lines. `inline` fits a closed summary
   *  into surrounding content and displays the tree as a block when opened.
   *  @defaultValue 'block' */
  layout?: "block" | "inline"
  /** Number of levels to open on first render. Use `0` to show a closed
   *  summary. Strings start closed when using `expandDepth`.
   *  @defaultValue 1 in block layout, 0 in inline layout */
  expandDepth?: number
  /** Maximum children in the smallest range. Arrays, objects, Maps, and
   *  Sets with more children use ranges, which nest by powers of ten. A
   *  custom list from `iterable_like` uses this many items per page.
   *  @defaultValue 100 */
  chunkSize?: number
  /** Character limit for closed summaries, including spaces after commas and
   *  colons. Pass `Infinity` to remove this limit. Block summaries also
   *  truncate at the row's edge. A string can open if it contains a newline
   *  or exceeds this limit, with an 80-character threshold when omitted.
   *  @defaultValue 80 in inline layout, unset in block layout */
  previewBudget?: number
  /** Characters to show per page when a string is open.
   *  @defaultValue 5000 */
  textPageSize?: number
  /** Number base used when displaying numbers.
   *  @defaultValue 'decimal' */
  numericBase?: "binary" | "octal" | "decimal" | "hex"
  /** Show strings without quotes. */
  unquotedStrings?: boolean
  /** Place the copy menu button after the value or at the end of the row.
   *  @defaultValue 'start' */
  actionsPlacement?: "start" | "end"
  /** Path keys of open rows in controlled mode. Update them in `onStateChange`
   *  to accept a request. Inspector ignores keys for missing rows. Range keys
   *  depend on list length and `chunkSize`. Omit for uncontrolled state. */
  open?: string[]
  /** Initial open rows in uncontrolled mode, as path keys. Include the keys
   *  of each row's ancestors. Omit to use `expandDepth`. */
  defaultOpen?: string[]
  /** Runs when a row requests an open or close. In controlled mode, pass
   *  `detail` and the latest open keys to `applyOpenRequest` so requests
   *  that arrive before a render can all apply. In uncontrolled mode, call
   *  `event.preventDefault()` to cancel the change. */
  onStateChange?: (event: CustomEvent, detail: InspectorStateChangeDetail) => void
  /** Highlights the row at this path. When the current row changes, Inspector
   *  scrolls it into view and leaves focus in place. Use `inspectorExpandToPath`
   *  to open its ancestors. A selected search match takes precedence. */
  current?: InspectorPath
  /** Adds a search field for row keys and values. Navigating to a match opens
   *  its ancestors and scrolls it into view. */
  searchable?: boolean
  /** Creates a matcher from the search query. Return a RegExp to highlight
   *  matching text or a predicate to highlight entire matching fields. The
   *  default ignores case and matches whitespace flexibly. Define the
   *  function outside the component or memoize it to reuse search results. */
  searchMatcher?: (query: string) => InspectorMatcher
  /** Accessible name for the tree, such as `"Test result"`. Inspector uses it
   *  to name the search field as well. */
  "aria-label"?: string
}

type View = {
  root: InspectNode
  /** The row the open context menu is for. Null while it's closed, and until
   *  `onItemMenu` names the row, so the copy items never hold another row's text. */
  menuRow: string | null
  /** The Tree's request for the menu on `menuRow`. Rendered as the Menu's
   *  `data-menu-ready` with that row's items, so the menu opens only once
   *  they're in the DOM. */
  menuRequest: string | null
  /** Keys for the copy items. A new key remounts an item, which clears its ✓
   *  feedback; MenuItemCopy otherwise keeps it for two seconds, across menus. */
  copyKeys: CopyKeys
  /** The last jump from a cycle to the row it refers to. CSS highlights the
   *  row and fades it; `n` alternates its animation so a repeat jump replays. */
  reveal: { id: string; n: number } | null
}
// Search collects this many matches, then more as users step past them.
const SEARCH_MATCH_LIMIT = 1_000

type CopyKeys = { value: number; json: number; path: number }
const NO_COPY_KEYS: CopyKeys = { value: 0, json: 0, path: 0 }
// New keys for every copy item except `keep`, the one just used, so only it shows its ✓.
const remount = (keys: CopyKeys, keep?: keyof CopyKeys): CopyKeys => ({
  value: keep === "value" ? keys.value : keys.value + 1,
  json: keep === "json" ? keys.json : keys.json + 1,
  path: keep === "path" ? keys.path : keys.path + 1,
})
// Block rows without a previewBudget render this much of a summary; CSS cuts
// it at the row's edge.
const BLOCK_SUMMARY_LIMIT = 300
const NO_PAGES: ReadonlyMap<string, number> = new Map()
const NO_OPEN: ReadonlySet<string> = new Set()
// A search step needs an event to cancel, as a click's request has.
const revealEvent = () => new CustomEvent("statechange", { cancelable: true })

/** How a row's text is highlighted: hits of a RegExp, or all of it. */
type Marker = { regex: RegExp } | { all: true } | undefined

// Every node row has the ⋯ button, which opens the copy menu.
const ROW_ACTIONS: TreeAction[] = [{ icon: "more", label: "More actions", opensMenu: true }]

// The copy item's label names the value's type, as DevTools does.
function copyLabel(kind: NodeKind): string {
  switch (kind) {
    case "string": return "Copy string"
    case "number": case "bigint": return "Copy number"
    case "boolean": return "Copy boolean"
    case "null": case "undefined": case "symbol": return "Copy value"
    case "function": return "Copy function"
    default: return "Copy object"
  }
}

// Adjacent tokens of one type share a tag, which keeps the DOM small. A
// marker highlights the first `marked` tokens (all by default) apart from colons.
function renderTokens(tokens: readonly Token[], wrap: boolean, marker?: Marker, marked = tokens.length) {
  const merged: (Token & { marked: boolean })[] = []
  tokens.forEach((token, i) => {
    const last = merged.at(-1)
    const mark = !!marker && i < marked && token.type !== "field_colon"
    if (last && last.type === token.type && last.marked === mark) last.text += token.text
    else merged.push({ ...token, marked: mark })
  })
  // Spacing is CSS, so a summary has no spaces; in the inline layout, <wbr>
  // after each comma lets it wrap within its sentence without changing the
  // copied text. Block rows stay on one line.
  return merged.flatMap((token, i) => {
    const text = !token.marked || !marker ? token.text
      : "regex" in marker ? treeHighlight(token.text, marker.regex) : <mark>{token.text}</mark>
    const tag = <a-inspector-token key={i} type={token.type}>{text}</a-inspector-token>
    return wrap && token.type === "comma" ? [tag, <wbr key={`${i}b`} />] : [tag]
  })
}

// How many leading tokens a closed container's summary shares with its type
// label, which is what search matched: a preview's children never highlight.
function sharedPrefix(summary: readonly Token[], label: readonly Token[]): number {
  let n = 0
  while (n < summary.length && n < label.length && summary[n].text === label[n].text && summary[n].type === label[n].type) n++
  return n
}

// Find a row by id among the rows shown.
function findRow(rows: readonly InspectTreeRow[], id: string): InspectTreeRow | undefined {
  for (const row of rows) {
    if (row.id === id) return row
    const found = row.children && findRow(row.children, id)
    if (found) return found
  }
  return undefined
}

/**
 * Shows JavaScript data or parsed JSON in an expandable tree. Use it to
 * explore test output, errors, and logs.
 *
 * Open a row to inspect its children. Use its **More actions** menu to copy
 * the value, JSON, or path. Set `layout="inline"` to place a summary in
 * surrounding text. Use `inspectorRepr` to customize a class's representation.
 *
 * @example
 * ```tsx
 * <Inspector data={testResult} aria-label="Test result" />
 * <Text>Failed with <Inspector layout="inline" data={error} aria-label="Error" /></Text>
 * ```
 */
export const Inspector = ({
  data,
  size,
  round,
  layout = "block",
  expandDepth = layout === "inline" ? 0 : 1,
  chunkSize,
  previewBudget,
  textPageSize,
  numericBase,
  unquotedStrings,
  actionsPlacement,
  open,
  defaultOpen,
  onStateChange,
  current: currentPath,
  searchable,
  searchMatcher,
  className,
  style,
  ...rest
}: InspectorProps) => {
  const root = useMemo(
    () => describe(data, { numeric_base: numericBase, unquoted_strings: unquotedStrings, symbol_keys: true, iterator_labels: true, map_entry_rows: true, function_labels: true, cycle_labels: true }),
    [data, numericBase, unquotedStrings],
  )
  const inline = layout === "inline"
  const summaryLimit = inline ? undefined : previewBudget ?? BLOCK_SUMMARY_LIMIT
  const rowState = { style: "tree" as const, expandDepth, chunkSize, previewBudget, summaryLimit, textPageSize }
  // Open rows are path keys, so they outlive the value: replacing it keeps the
  // rows whose paths still exist open. `expandDepth` applies to the first value.
  // Releasing `open` keeps the last keys it applied, as other controlled props do.
  const [initialOpen] = useState(() => defaultOpen ?? openIds(root, rowState))
  const [openKeys, setOwnOpen] = useValueMirror<string[]>(open, initialOpen)
  // Every open or close goes through here: `apply` turns open keys into the
  // requested ones. The caller hears the request; an uncontrolled Inspector
  // applies it to its latest keys, so requests sent before a render lands, as
  // from a worker, all hold.
  const requestOpen = (
    event: CustomEvent,
    { id, state, scope }: { id: string; state: "open" | "closed"; scope: InspectorStateChangeDetail["scope"] },
    apply: (open: readonly string[]) => string[],
  ) => {
    const next = apply(openKeys)
    const before = new Set(openKeys)
    const after = new Set(next)
    // The requested row first, then the others the request changes.
    const changed = state === "open" ? next.filter(key => !before.has(key)) : openKeys.filter(key => !after.has(key))
    const ids = [id, ...changed.filter(key => key !== id)]
    onStateChange?.(event, { ids, state, next, prev: openKeys, scope })
    if (open === undefined && !event.defaultPrevented) setOwnOpen(list => apply(list))
  }
  const [pages, setPages] = useState<ReadonlyMap<string, number>>(NO_PAGES)
  // The copy menu and a cycle's jump belong to one value; a new value starts fresh.
  const fresh: View = { root, menuRow: null, menuRequest: null, copyKeys: NO_COPY_KEYS, reveal: null }
  const [view, setView] = useState<View>(fresh)
  const current = view.root === root ? view : fresh
  const update = (change: (view: View) => Partial<View>) =>
    setView(prev => {
      const base = prev.root === root ? prev : fresh
      return { ...base, ...change(base) }
    })


  // Search: the matches are recomputed when the query or the value changes.
  // `searchIndex` is the current match, null until the first step.
  const [query, setQuery] = useState("")
  const [searchIndex, setSearchIndex] = useState<number | null>(null)
  // Clear the query when search turns off.
  if (!searchable && query) { setQuery(""); setSearchIndex(null) }
  const matcher = useMemo<InspectorMatcher | null>(
    () => !searchable || !query.trim() ? null : searchMatcher ? searchMatcher(query) : matchQueryRegex(query),
    [searchable, query, searchMatcher],
  )
  // A custom type's list is searched only as far as its pages are shown.
  const listPages = [...pages].filter(([key]) => /~g\d+$/.test(key))
  const listPagesKey = JSON.stringify(listPages)
  const searchPages = useMemo(() => new Map(listPages), [listPagesKey])
  // Search runs in render for up to 12ms. A longer search goes on in slices
  // between frames, where effects can run it, and the next query cancels it.
  const slicing = canRunLayoutEffects()
  const cursor = useMemo(() => {
    if (!matcher) return null
    const next = searchCursor(root, matcher, undefined, { pages: searchPages, chunkSize })
    next.run({ matches: SEARCH_MATCH_LIMIT, deadline: slicing ? performance.now() + 12 : undefined })
    return next
  }, [root, matcher, searchPages, chunkSize])
  // Without effects, the last search is closed when a new one replaces it.
  const lastCursor = useRef<typeof cursor>(null)
  if (!slicing && lastCursor.current !== cursor) {
    lastCursor.current?.close()
    lastCursor.current = cursor
  }
  // How many matches users need: more when they step past the last one found.
  const [want, setWant] = useState<{ cursor: typeof cursor; count: number } | null>(null)
  const wanted = want?.cursor === cursor ? want.count : SEARCH_MATCH_LIMIT
  // Bumped when the cursor finds more matches or finishes.
  const [version, setVersion] = useState(0)
  const matches = useMemo(() => cursor ? cursor.matches.slice() : [], [cursor, version])
  const busy = !!cursor && !cursor.done && cursor.matches.length < wanted
  const partial = !!cursor && (!cursor.done || !cursor.complete)
  const matchFields = useMemo(
    () => new Map(matches.map(match => [inspectorPathKey(match.path), match.field])),
    [matches],
  )
  // A RegExp marks its hits; a function marks a matched field whole.
  const marker = useMemo<Marker>(() => {
    if (!matcher) return undefined
    if (typeof matcher === "function") return { all: true }
    return { regex: new RegExp(matcher.source, matcher.flags.includes("g") ? matcher.flags : `${matcher.flags}g`) }
  }, [matcher])
  const test = useMemo(() => matcher ? matcherTest(matcher) : undefined, [matcher])
  const lineTest = matcher && typeof matcher === "function" ? test : undefined
  // A new value can have fewer matches; past the end, stepping starts again.
  const matchIndex = searchIndex !== null && searchIndex < matches.length ? searchIndex : null
  const currentKey = matchIndex !== null
    ? inspectorPathKey(matches[matchIndex].path)
    : currentPath && inspectorPathKey(currentPath)
  // A key added to the value in place can match without a row to show it.
  // Stepping skips such a match, moving on in the same direction, until it
  // has passed every match.
  const goTo = (index: number, direction: 1 | -1, skipped = 0) => {
    const found = cursor?.matches[index]
    if (!found) return
    if (nodeAt(root, inspectorPathKey(found.path)) === undefined) {
      if (skipped < cursor.matches.length) step(direction, index, skipped + 1)
      return
    }
    setSearchIndex(index)
    // Open the rows above the match, as a request, so a controlled Inspector decides.
    const path = found.path
    const result = expandToPath(root, openKeys, path, chunkSize)
    if (result.length === openKeys.length) return
    // expandToPath appends, so the keys past the current ones are the ancestors
    // it opens; the outermost is the requested row.
    requestOpen(revealEvent(), { id: result[openKeys.length], state: "open", scope: "reveal" },
      open => expandToPath(root, open, path, chunkSize))
  }
  // A step past the matches found waits for the search to find more. It
  // applies once they're found: `next` at its index, `last` once the search ends.
  const pending = useRef<{ cursor: NonNullable<typeof cursor>; to: "next" | "last"; index: number; skipped: number } | null>(null)
  const settle = (live: NonNullable<typeof cursor>) => {
    const step = pending.current
    if (!step || step.cursor !== live) return
    const count = live.matches.length
    if (step.to === "next" && (count > step.index || live.done)) {
      pending.current = null
      if (count) goTo(count > step.index ? step.index : 0, 1, step.skipped)
    } else if (step.to === "last" && live.done) {
      pending.current = null
      if (count) goTo(count - 1, -1, step.skipped)
    }
  }
  const latest = useRef({ settle })
  latest.current = { settle }
  // `from` is the match to step from, the current one unless skipping.
  const step = (direction: 1 | -1, from = matchIndex, skipped = 0) => {
    if (!cursor) return
    const count = cursor.matches.length
    if (direction === 1) {
      const index = from === null ? 0 : from + 1
      if (index < count) return goTo(index, 1, skipped)
      if (cursor.done) return goTo(0, 1, skipped)
      pending.current = { cursor, to: "next", index, skipped }
    } else {
      if (from !== null && from > 0) return goTo(from - 1, -1, skipped)
      if (cursor.done) return goTo(count - 1, -1, skipped)
      pending.current = { cursor, to: "last", index: 0, skipped }
    }
    const more = direction === 1 ? count + SEARCH_MATCH_LIMIT : Infinity
    if (slicing) setWant({ cursor, count: more })
    else {
      cursor.run({ matches: more })
      setVersion(v => v + 1)
      settle(cursor)
    }
  }
  // The background search. Each slice gives the thread back first, so input
  // and paint come between slices, and renders only when there's news.
  const live = useRef<typeof cursor>(null)
  useOptionalLayoutEffect(() => {
    if (!cursor) return
    live.current = cursor
    let cancelled = false
    if (!cursor.done && cursor.matches.length < wanted) {
      void (async () => {
        while (!cancelled && !cursor.done && cursor.matches.length < wanted) {
          await yieldToBrowser()
          if (cancelled) return
          const before = cursor.matches.length
          cursor.run({ deadline: performance.now() + 8, matches: wanted })
          if (cursor.matches.length > before || cursor.done) {
            setVersion(v => v + 1)
            latest.current.settle(cursor)
          }
        }
      })()
    }
    return () => {
      cancelled = true
      live.current = null
      // Strict Mode runs the effect again at once; only a replaced search closes.
      queueMicrotask(() => { if (live.current !== cursor) cursor.close() })
    }
  }, [cursor, wanted])

  const openSet = useMemo(() => new Set(openKeys), [openKeys])
  const state = { ...rowState, open: openSet, pages }
  // Until the search ends, shown rows test themselves, so a match past the
  // ones found is still highlighted.
  const rows = visibleTree(current.root, partial && test ? { ...state, searchTest: test } : state)
  const shownFields = new Map<string, "key" | "value">()
  const collect = (list: InspectTreeRow[]) => list.forEach(row => {
    if (row.type === "node" && row.searchField) shownFields.set(row.id, row.searchField)
    if (row.children) collect(row.children)
  })
  if (partial) collect(rows)
  const fieldOf = (id: string) => matchFields.get(id) ?? shownFields.get(id)

  const toItem = (row: InspectTreeRow): TreeItem => {
    const revealed = current.reveal?.id === row.id ? (current.reveal.n % 2 ? "odd" : "even") : undefined
    if (row.type === "more") {
      const { group } = row
      return {
        id: row.id,
        label: `Show more (${row.shown.toLocaleString("en-US")} ${row.unit === "characters" ? "characters" : "shown"})`,
        onClick: () => setPages(pages => new Map(pages).set(group, (pages.get(group) ?? 1) + 1)),
        "data-type": "more",
      }
    }
    if (row.type === "chunk") {
      // A range of a long group: display only, so it has nothing to copy.
      return {
        id: row.id,
        label: `[${row.start.toLocaleString("en-US")}…${row.end.toLocaleString("en-US")}]`,
        children: row.children?.map(toItem),
        "data-type": "chunk",
      }
    }
    if (row.type !== "node") {
      // A line of an open string highlights when the string matched.
      const owner = row.type === "text" ? row.id.slice(0, row.id.lastIndexOf("~line:")) : undefined
      const lineMarker = owner !== undefined && fieldOf(owner) === "value"
        && (!lineTest || lineTest(row.tokens.map(token => token.text).join(""))) ? marker : undefined
      return { id: row.id, label: renderTokens(row.tokens, inline, lineMarker), "data-type": row.type }
    }
    const target = row.target
    const field = fieldOf(row.id)
    // A closed container shows a preview, of which only its type matched.
    const valueMarked = field === "value" && !row.open && row.expandable && row.kind !== "string"
      ? sharedPrefix(row.tokens, label(nodeAt(current.root, row.id)!))
      : undefined
    return {
      id: row.id,
      label: (
        <>
          {row.key.length
            ? <a-inspector-key>{renderTokens(row.key, inline, field === "key" ? marker : undefined)}</a-inspector-key>
            : null}
          <a-inspector-value>
            {renderTokens(row.tokens, inline, field === "value" ? marker : undefined, valueMarked)}
          </a-inspector-value>
        </>
      ),
      children: row.children?.map(toItem),
      actions: ROW_ACTIONS,
      // A cycle jumps to the row it refers to and highlights it briefly.
      onClick: target === undefined ? undefined : () =>
        update(({ reveal }) => ({ reveal: { id: target, n: (reveal?.n ?? 0) + 1 } })),
      "data-type": "node",
      "data-kind": row.kind,
      "data-target": target,
      "data-revealed": revealed,
      "data-match": field === undefined ? undefined : "",
    }
  }
  const items = rows.map(toItem)
  // An open inline Inspector keeps its closed summary's width, hidden, so a
  // table column or other container sized to its content stays the same when
  // users open it. The open tree itself adds no width; see a-inspector.css.
  const rootOpen = rows[0]?.type === "node" && rows[0].open
  const closedLabel = inline && rootOpen
    ? toItem(visibleTree(current.root, { ...state, open: NO_OPEN })[0]).label
    : null

  const menuRow = current.menuRow === null ? undefined : findRow(rows, current.menuRow)
  const path = menuRow?.type === "node" ? menuRow.pathText : undefined
  // Copy text is the whole value, so it's built only for the row a menu opened on.
  const menuNode = useMemo(
    () => current.menuRow === null ? undefined : nodeAt(current.root, current.menuRow),
    [current.root, current.menuRow],
  )
  const valueText = useMemo(() => menuNode && copyText(menuNode), [menuNode])
  const json = useMemo(() => menuNode && jsonText(menuNode), [menuNode])
  const waiting = current.menuRow === null

  return (
    <a-inspector
      size={size}
      layout={inline ? "inline" : undefined}
      open={rootOpen ? "" : undefined}
      class={className}
      style={style}
    >
      {searchable && (
        <TreeSearchBar
          query={query}
          onQueryChange={next => { setQuery(next); setSearchIndex(null) }}
          count={matches.length}
          partial={partial}
          busy={busy}
          index={matchIndex}
          onStep={direction => step(direction)}
          aria-label={rest["aria-label"] ? `Search ${rest["aria-label"]}` : "Search"}
        />
      )}
      {closedLabel && <a-inspector-sizer aria-hidden="true">{closedLabel}</a-inspector-sizer>}
      <Tree
        items={items}
        round={round}
        actionsPlacement={actionsPlacement}
        open={openKeys}
        current={currentKey}
        onStateChange={(event, { ids: [id], state: requested, scope }) => {
          if (id === undefined) return
          // Alt+click opens the whole subtree, reading it from the value, not
          // just its loaded rows.
          requestOpen(event, { id, state: requested, scope }, open => scope === "subtree"
            ? [...deepOpen(current.root, { ...state, open: new Set(open) }, id, requested === "open")]
            : applyOpenRequest(open, { ids: [id], state: requested }))
        }}
        // The Tree closes the menu and waits: this update renders the row's copy
        // items with its request as the Menu's `data-menu-ready`, and only then
        // does the menu open. From a worker, that's a round trip later, and a
        // right-click on another row can never show this row's text.
        // Each opening starts with no copy feedback showing.
        deferItemMenu
        onItemMenu={(_event, { id, request }) =>
          update(({ copyKeys }) => ({ menuRow: id, menuRequest: request ?? null, copyKeys: remount(copyKeys) }))}
        focusRequest={current.reveal ?? undefined}
        {...rest}
      />
      <Menu
        context
        data-menu-ready={current.menuRequest ?? undefined}
        onStateChange={(_event, { next }) => {
          // Closing clears the feedback, so it can't reappear in the next menu,
          // and forgets the row, so the next opening waits for its own.
          if (!next) update(({ copyKeys }) => ({ menuRow: null, menuRequest: null, copyKeys: remount(copyKeys) }))
        }}
      >
        <MenuItemCopy
          key={`value-${current.copyKeys.value}`}
          label={menuNode ? copyLabel(menuNode.kind) : "Copy value"}
          copy={valueText && "text" in valueText ? valueText.text : ""}
          disabled={waiting || !valueText || "reason" in valueText}
          hint={valueText && "reason" in valueText ? valueText.reason : undefined}
          onCopied={() => update(({ copyKeys }) => ({ copyKeys: remount(copyKeys, "value") }))}
        />
        <MenuItemCopy
          key={`json-${current.copyKeys.json}`}
          label="Copy JSON"
          copy={json && "text" in json ? json.text : ""}
          disabled={waiting || !json || "reason" in json}
          // What JSON.stringify would drop or change shows as a warning; the copy still works.
          // The hint only counts the changes, so long paths can't widen the menu;
          // the tooltip names them.
          tone={json && "warning" in json && json.warning ? "warning" : undefined}
          hint={json ? ("reason" in json ? json.reason : json.warning) : undefined}
          onCopied={() => update(({ copyKeys }) => ({ copyKeys: remount(copyKeys, "json") }))}
        >
          {json && "warningDetails" in json && json.warningDetails
            ? <Tooltip placement="right">{json.warningDetails.map(({ why, paths, more }, i) => (
              // Each path is code, so it reads apart from the sentence before it.
              <div key={i}>
                {why}
                {paths.length ? ": " : null}
                {paths.flatMap((path, j) => j ? [", ", <code key={j}>{path}</code>] : [<code key={j}>{path}</code>])}
                {more ? `, and ${more.toLocaleString("en-US")} more` : null}
              </div>
            ))}</Tooltip>
            : null}
        </MenuItemCopy>
        <MenuItemCopy
          key={`path-${current.copyKeys.path}`}
          label="Copy path"
          copy={path ?? ""}
          disabled={waiting || !path}
          onCopied={() => update(({ copyKeys }) => ({ copyKeys: remount(copyKeys, "path") }))}
        />
      </Menu>
    </a-inspector>
  )
}
