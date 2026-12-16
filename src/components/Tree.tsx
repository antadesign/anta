// Hooks come from the jsx-runtime indirection (configurable via `configure()`),
// not a hard `react` import. Tree renders every item from `items` data, as Tabs
// renders from `options`, so it never inspects children and keeps the roving Tab
// stop private. The `a-tree` element handles every click and key and writes no
// DOM; this wrapper renders what it reports. See src/elements/a-tree.ts.
import { nativeStateChange, optionPresentationAttrs, roundAttr, roundStyle, useValueMirror } from "../anta_helpers"
import type { ATreeItemStateChangeDetail, BaseProps, OptionPresentationProps } from "../general_types"
import type { IconShape } from "../elements/a-icon.shapes"
import { useId, useMemo, useState } from "../jsx-runtime"
import { useNativeEventProps } from "../native-event-props"
import { resolveTreeItems, type TreeNode } from "../tree-items"
import { Button } from "./Button"
import { Tooltip } from "./Tooltip"

/** One item in a `<Tree>` that supplies its own label. */
export interface TreeItem extends TreeData {
  /** The row's content. A string gets the default styling; a node is rendered
   *  as given. The Tree's `renderLabel` overrides both. */
  label: React.ReactNode
  /** Child items. Use `[]` for a branch whose children haven't loaded. */
  children?: TreeItem[]
}

/** Common fields for Tree items, including items labeled by `renderLabel`. */
export interface TreeData extends TreeItemFields {
  /** Child items. Use `[]` for a branch whose children haven't loaded. */
  children?: readonly TreeData[]
}

interface TreeItemFields extends OptionPresentationProps {
  /** The item's ID, unique across the tree. Supply one to keep it stable when
   *  the label or parent changes. Supplied IDs take precedence.
   *
   *  When omitted, Tree joins the parent's ID and the label with `/`, as in
   *  `src/ledger`. It escapes `/`, `%`, and `~` in generated IDs and displays
   *  labels as written. A missing, empty, or non-string label uses its sibling
   *  position, such as `~1` for the first item. If a generated ID is taken,
   *  Tree appends `~2`, `~3`, and so on. */
  id?: string
  /** The row's content. A string gets the default styling; a node is rendered
   *  as given. The Tree's `renderLabel` overrides both. */
  label?: React.ReactNode
  /** This item's indicator, overriding the Tree's `indicator`. On a leaf, only
   *  a node renders (a file icon, say); a leaf without one keeps the
   *  indicator's space, so labels line up. */
  indicator?: TreeIndicator
  /** Buttons after the label, or at the end of the row with the Tree's
   *  `actionsPlacement="end"`, in their own container. They show on hover and
   *  on the focused row. Right from the row reaches the first one; they're
   *  never Tab stops. */
  actions?: TreeAction[]
  /** Selecting a leaf, by click, Enter, or Space. An item that can open opens
   *  instead. */
  onClick?: (event: Event) => void
  /** Can't open or be selected; still focusable, as a disabled tab is. */
  disabled?: boolean
  /** CSS class on the item's `a-tree-item`, which holds its row and its
   *  nested items. */
  className?: string
  /** Inline styles on the item's `a-tree-item`, which holds its row and its
   *  nested items. */
  style?: React.CSSProperties
}

/** A Tree item with its supplied or generated ID. */
export type TreeItemWithId = TreeItem & { id: string }

// Infer data attributes from the item so named interfaces need no index signature.
type TreeRenderData<Item extends object> = Item & Omit<TreeItemFields, `data-${string}`> & {
  children?: readonly TreeRenderData<Item>[]
}
type TreeRender<Item> = (item: Item & { id: string }, state: TreeItemState) => React.ReactNode

/** A button in a row's actions. */
export interface TreeAction {
  /** The button's icon. */
  icon: IconShape
  /** Accessible name, announced by screen readers. */
  label: string
  /** Tooltip shown on hover and focus. Leave it out for none. */
  tooltip?: React.ReactNode
  /** Pressing the button, by pointer, Enter, or Space. It doesn't open or
   *  close the row. */
  onClick?: (event: Event) => void
  /** Opens the `<Menu context>` that follows the Tree, at this button, for this
   *  item: `onItemMenu` fires, then the menu opens. */
  opensMenu?: boolean
  /** Shows the button but can't be pressed, and the arrow keys skip it. */
  disabled?: boolean
}

/** An item's open/closed indicator: a built-in shape, any node, or a node for
 *  each state. The same values as Expander's `indicator`. */
export type TreeIndicator =
  | "chevron" | "triangle" | "plus"
  | React.ReactNode
  | { closed: React.ReactNode; open: React.ReactNode }

/** What `renderLabel` and `renderIndicator` know about an item. */
export interface TreeItemState {
  /** The item is open. Always false for a leaf. */
  open: boolean
  /** 0 for top-level items. */
  depth: number
}

/** Props shared by both Tree label modes. */
export interface TreeCommonProps extends Omit<BaseProps, "children"> {
  /** Sets the text size and line height for all rows. Omit to inherit them. */
  size?: "small" | "medium" | "large"
  /** Rounds each row into a pill. Pass a number in pixels or a CSS length for
   *  a custom radius. */
  round?: boolean | number | string
  /** Controlled open items, by id. When set, you own open and close: the tree
   *  shows exactly this, and a click or key only requests a change through
   *  `onStateChange`. `[]` is controlled with nothing open. Leave it undefined
   *  (and use `defaultOpen`) for uncontrolled. */
  open?: string[]
  /** IDs of items to reveal on first render. Tree opens their ancestors and
   *  any listed items that can open. */
  defaultOpen?: string[]
  /** Fired before items open or close. `detail.ids` are the items the request
   *  changes, the requested item first, and `detail.state` is what it asks
   *  them to become. `detail.next` is the requested list of open ids and
   *  `detail.prev` the current one, both as of the last render. `scope` is
   *  `'subtree'` for Alt+click and Alt+Enter, which open or close the item and
   *  everything under it, and `'item'` otherwise. An uncontrolled Tree applies
   *  a subtree request to the `items` it has; a controlled caller with children
   *  it hasn't loaded yet works out the rest. `event.preventDefault()` vetoes
   *  an uncontrolled change. In controlled mode, apply `ids` and `state` to
   *  your latest `open` to accept, as `applyOpenRequest` does: two requests can arrive before a render
   *  lands, as when the tree renders from a worker, and both carry the same
   *  `prev`, so setting `open` to `next` would drop the first. */
  onStateChange?: (event: CustomEvent, detail: TreeStateChangeDetail) => void
  /** The open/closed indicator for every item that can open.
   *  @defaultValue 'chevron' */
  indicator?: TreeIndicator
  /** Put the indicator before the label or after it.
   *  @defaultValue 'start' */
  indicatorPlacement?: "start" | "end"
  /** Place row actions after the label or at the end of the row.
   *  @defaultValue 'start' */
  actionsPlacement?: "start" | "end"
  /** Fired when a context menu opens on an item: a right-click, Shift+F10, the
   *  Menu key, or an action with `opensMenu`. `detail.id` is that item. Put your
   *  own `<Menu context>` right after the Tree: it opens by itself, since a root
   *  Menu's trigger region is the element before it. From a worker, the menu
   *  can open before this reaches you, so render its items for "no item yet"
   *  until it does, or set `deferItemMenu`. With `deferItemMenu`,
   *  `detail.request` names the request your menu acknowledges. */
  onItemMenu?: (event: CustomEvent, detail: TreeItemMenuDetail) => void
  /** The context menu waits for its content, for a menu whose items depend on
   *  the item, such as Inspector's. A right-click, Shift+F10, the Menu key or
   *  an `opensMenu` action closes the open menu and fires `onItemMenu` with a
   *  `request`; the menu opens once your `<Menu context>` renders
   *  `data-menu-ready={request}` in the same update as that item's menu items.
   *  Only the latest request opens; Escape, a press outside the tree and its
   *  menu, or removing the item cancels it. Leave it off for a menu whose
   *  items don't change, which opens at once. */
  deferItemMenu?: boolean
  /** Moves focus to an item and scrolls it into view. A new `n` repeats the
   *  request, so the same item can be focused again. The first render never
   *  focuses; only a change does. The item must be shown: every ancestor open. */
  focusRequest?: { id: string; n: number }
  /** The current item, such as a search match: it's marked `data-current` and
   *  scrolled into view after rendering, without moving focus or the keyboard's
   *  cursor. The first render doesn't scroll; only a change does. */
  current?: string
  /** Accessible name. Give every tree one. */
  "aria-label"?: string
}

/** @inline */
interface TreeLabelProps {
  /** @hidden */
  items: readonly TreeItem[]
  /** Renders each row's label from the item and its state. */
  renderLabel?: (item: TreeItemWithId, state: TreeItemState) => React.ReactNode
  /** Replaces each row's indicator. */
  renderIndicator?: (item: TreeItemWithId, state: TreeItemState) => React.ReactNode
}

interface TreeRenderLabelProps<Item extends object> {
  renderLabel: TreeRender<TreeRenderData<Item>>
  renderIndicator?: TreeRender<TreeRenderData<Item>>
  items: readonly TreeRenderData<Item>[]
}

/** Public props for `<Tree>`. Supply a label per item or render labels from the data. */
export type TreeProps<Item extends object = object> = TreeCommonProps & {
  /** Nested data. Supply a `label` for each item or pass `renderLabel`. */
  items: readonly TreeItem[] | readonly TreeRenderData<Item>[]
} & (TreeLabelProps | TreeRenderLabelProps<Item>)

type TreeRenderProps = TreeCommonProps & {
  items: readonly TreeData[]
  // The public props tie both renderers to the item type supplied in `items`.
  renderLabel?(item: TreeData & { id: string }, state: TreeItemState): React.ReactNode
  renderIndicator?(item: TreeData & { id: string }, state: TreeItemState): React.ReactNode
}

type ElementEvent<D> = CustomEvent<D> | { nativeEvent: CustomEvent<D> }
/** What a Tree's `onItemMenu` receives. */
export type TreeItemMenuDetail = {
  /** The item the context menu is for. */
  id: string
  /** With `deferItemMenu`: render it as your `<Menu context>`'s
   *  `data-menu-ready` once that item's menu items are rendered. */
  request?: string
}
/** The request a Tree's `onStateChange` receives. */
export type TreeStateChangeDetail = {
  /** The ids this request opens or closes, the requested item first. */
  ids: string[]
  /** What the request asks `ids` to become. */
  state: "open" | "closed"
  /** The requested open ids, from the open ids of the last render. */
  next: string[]
  /** The open ids of the last render. */
  prev: string[]
  /** `'subtree'` for Alt+click and Alt+Enter, else `'item'`. */
  scope: "item" | "subtree"
}

/**
 * Applies an `onStateChange` request to a list of open ids: `open` with the
 * request's `ids` set to its `state`. Pass the latest list, so two requests
 * that arrive before a render both hold:
 * `setOpen(open => applyOpenRequest(open, detail))`. Works with a Tree's ids
 * and an Inspector's path keys alike.
 */
export function applyOpenRequest(open: readonly string[], { ids, state }: { ids: readonly string[]; state: "open" | "closed" }): string[] {
  if (state === "closed") return open.filter(id => !ids.includes(id))
  const have = new Set(open)
  return [...open, ...ids.filter(id => !have.has(id))]
}

const PRESETS = new Set(["chevron", "triangle", "plus"])
const NO_IDS: string[] = []
// Each duplicate id warns once, not on every render.
const warnedDuplicateIds = new Set<string>()

const isPaired = (indicator: TreeIndicator): indicator is { closed: React.ReactNode; open: React.ReactNode } =>
  indicator != null && typeof indicator === "object" && "closed" in indicator && "open" in indicator

// Ids of an item and every item under it that can open and isn't disabled.
function subtreeIds({ item, children }: TreeNode, into: string[] = []): string[] {
  if (children === undefined || item.disabled) return into
  into.push(item.id)
  for (const child of children) subtreeIds(child, into)
  return into
}

function withOpenAncestors(nodes: TreeNode[], ids: string[]): string[] {
  if (!ids.length) return ids
  const expanded = new Set(ids)
  const visit = (list: TreeNode[]): boolean => {
    let containsOpenItem = false
    for (const { item, children } of list) {
      if (children && visit(children)) expanded.add(item.id)
      if (expanded.has(item.id)) containsOpenItem = true
    }
    return containsOpenItem
  }
  visit(nodes)
  return [...expanded]
}

/**
 * A tree of items that open and close, from a folder browser to a value
 * inspector. Every row is rendered from `items`. Select a row, or use the arrow
 * keys, to open it. Rows can carry actions, and a `<Menu context>` placed right
 * after the Tree becomes its context menu.
 *
 * Open state follows the usual contract: controlled `open` with `onStateChange`,
 * or uncontrolled `defaultOpen`. The tree is one Tab stop.
 *
 * This example uses folder shapes from a custom icon stylesheet.
 *
 * @example
 * ```tsx
 * <Tree
 *   aria-label="Files"
 *   defaultOpen={["src"]}
 *   indicator={{ closed: <Icon shape="folder-close" />, open: <Icon shape="folder-open" /> }}
 *   items={[{ label: "src", children: [{ label: "index.ts" }] }]}
 * />
 * ```
 */
export const Tree: {
  <Item extends object>(props: TreeCommonProps & TreeRenderLabelProps<Item>): React.ReactElement
  (props: TreeCommonProps & TreeLabelProps): React.ReactElement
  <Item extends object>(props: TreeProps<Item>): React.ReactElement
} = ({
  items,
  size,
  round,
  open,
  defaultOpen,
  onStateChange,
  indicator = "chevron",
  indicatorPlacement = "start",
  actionsPlacement,
  renderLabel,
  renderIndicator,
  onItemMenu,
  deferItemMenu,
  focusRequest,
  current,
  className,
  style,
  ...rest
}: TreeRenderProps) => {
  const nodes = resolveTreeItems(items)
  const [initialOpen] = useState(() => open === undefined ? withOpenAncestors(nodes, defaultOpen ?? NO_IDS) : NO_IDS)
  // Releasing `open` keeps the last list it applied, as other controlled props do.
  const [openIds, setOwnOpen] = useValueMirror<string[]>(open, initialOpen)
  const openSet = useMemo(() => new Set(openIds), [openIds])
  // The roving Tab stop, kept current from the element's `navigate`.
  const [active, setActive] = useState<string | null>(null)
  // The newest deferred menu request seen. Requests count up, so one that
  // arrives after a newer one, as from a worker, is stale and never reported.
  const [menuRequests] = useState(() => ({ latest: 0 }))
  const baseId = useId()

  // Every open or close goes through here: the caller hears the request, and
  // an uncontrolled Tree applies it to its latest list, so a second request
  // before the render lands keeps the first.
  const requestOpen = (event: CustomEvent, request: { ids: string[]; state: "open" | "closed"; scope: "item" | "subtree" }) => {
    onStateChange?.(event, { ...request, next: applyOpenRequest(openIds, request), prev: openIds })
    if (open === undefined && !event.defaultPrevented) setOwnOpen(list => applyOpenRequest(list, request))
  }

  // Ids are an item's identity, so duplicates make open state ambiguous.
  const byId = new Map<string, TreeNode>()
  const visible: string[] = []
  const walk = (list: TreeNode[], shown: boolean) => {
    for (const node of list) {
      const { item, children } = node
      if (byId.has(item.id) && !warnedDuplicateIds.has(item.id)) {
        warnedDuplicateIds.add(item.id)
        console.warn(`[anta] <Tree> duplicate item id=${JSON.stringify(item.id)}: ids must be unique.`)
      }
      if (!byId.has(item.id)) byId.set(item.id, node)
      if (shown) visible.push(item.id)
      if (children) walk(children, shown && openSet.has(item.id))
    }
  }
  walk(nodes, true)
  const tabStop = active !== null && visible.includes(active) ? active : visible[0]

  // Listeners sit on the tree alone: the element reports every item's request
  // there, by id, so rows carry no listeners. One shared hydration gate covers them.
  const events = useNativeEventProps({
    onnavigate: (e: ElementEvent<{ id: string }>) => {
      const { detail, isOwn } = nativeStateChange(e)
      if (isOwn && detail) setActive(detail.id)
    },
    onitemmenu: (e: ElementEvent<TreeItemMenuDetail>) => {
      const { event, detail } = nativeStateChange(e)
      if (!detail) return
      if (detail.request !== undefined) {
        const n = Number(detail.request)
        if (n < menuRequests.latest) return
        menuRequests.latest = n
      }
      onItemMenu?.(event, detail)
    },
    onitemstatechange: (e: ElementEvent<ATreeItemStateChangeDetail>) => {
      const { event, detail, isOwn } = nativeStateChange(e)
      const node = detail && byId.get(detail.id)
      if (!isOwn || !detail || !node?.children) return
      requestOpen(event, {
        ids: detail.scope === "subtree" ? subtreeIds(node) : [node.item.id],
        state: detail.next,
        scope: detail.scope,
      })
    },
    onitemactivate: (e: ElementEvent<{ id: string }>) => {
      const { event, detail, isOwn } = nativeStateChange(e)
      const node = detail && byId.get(detail.id)
      if (isOwn && node && node.children === undefined) node.item.onClick?.(event)
    },
  })

  const indicatorNodes = (item: TreeData & { id: string }, state: TreeItemState, expandable: boolean) => {
    if (renderIndicator)
      return [<a-tree-indicator key="indicator" aria-hidden="true" inert>{renderIndicator(item, state)}</a-tree-indicator>]
    const own = item.indicator
    const mark = own ?? indicator
    if (!expandable) {
      // A leaf shows only a node of its own; otherwise an empty mark keeps the space.
      const node = own != null && !PRESETS.has(own as string) && !isPaired(own) ? own as React.ReactNode : null
      return [<a-tree-indicator key="indicator" aria-hidden="true" inert>{node}</a-tree-indicator>]
    }
    if (isPaired(mark))
      return [
        <a-tree-indicator key="indicator-closed" data-when="closed" aria-hidden="true" inert>{mark.closed}</a-tree-indicator>,
        <a-tree-indicator key="indicator-open" data-when="open" aria-hidden="true" inert>{mark.open}</a-tree-indicator>,
      ]
    if (typeof mark === "string" && PRESETS.has(mark))
      return [<a-tree-indicator key="indicator" shape={mark as "chevron" | "triangle" | "plus"} aria-hidden="true" inert />]
    return [<a-tree-indicator key="indicator" aria-hidden="true" inert>{mark as React.ReactNode}</a-tree-indicator>]
  }

  const renderItem = ({ item, children }: TreeNode, depth: number, path: string): React.ReactNode => {
    const expandable = children !== undefined
    const isOpen = expandable && openSet.has(item.id)
    const state: TreeItemState = { open: isOpen, depth }
    const valueId = `${baseId}-${path}`
    const { className: itemClassName, style: itemStyle, ...itemAttrs } = optionPresentationAttrs(item)
    const label = renderLabel ? renderLabel(item, state) : item.label
    const value = <a-tree-value key="value" id={valueId}>{label}</a-tree-value>
    const actions = item.actions?.length
      ? (
        <a-tree-actions key="actions">
          {item.actions.map((action, i) => (
            <Button
              key={i}
              size="small"
              priority="tertiary"
              icon={action.icon}
              aria-label={action.label}
              aria-haspopup={action.opensMenu ? "menu" : undefined}
              data-opens-menu={action.opensMenu ? "" : undefined}
              tabIndex={-1}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.tooltip != null && <Tooltip>{action.tooltip}</Tooltip>}
            </Button>
          ))}
        </a-tree-actions>
      )
      : null
    const marks = indicatorNodes(item, state, expandable)
    return (
      <a-tree-item
        key={item.id}
        {...itemAttrs}
        role="treeitem"
        item-id={item.id}
        state={expandable ? (isOpen ? "open" : "closed") : undefined}
        disabled={item.disabled ? "" : undefined}
        aria-disabled={item.disabled ? "true" : undefined}
        aria-labelledby={valueId}
        data-current={item.id === current ? "" : undefined}
        tabIndex={item.id === tabStop ? 0 : -1}
        class={itemClassName}
        style={itemStyle}
      >
        <a-tree-row>
          {indicatorPlacement === "end"
            ? [value, ...marks, actions]
            : [...marks, value, actions]}
        </a-tree-row>
        {isOpen && children?.length
          ? <a-tree-group role="group">{children.map((child, i) => renderItem(child, depth + 1, `${path}-${i}`))}</a-tree-group>
          : null}
      </a-tree-item>
    )
  }

  return (
    <a-tree
      role="tree"
      size={size}
      round={roundAttr(round)}
      actions-placement={actionsPlacement}
      // The element skips the values it starts with, so the first render never
      // focuses or scrolls; each later change does.
      data-focus={focusRequest && `${focusRequest.id}#${focusRequest.n}`}
      data-reveal={current === undefined ? undefined : `${current}#0`}
      data-defer-menu={deferItemMenu ? "" : undefined}
      {...events}
      class={className}
      style={roundStyle(round, "--_tree-row-radius", style)}
      {...rest}
    >
      {nodes.map((node, i) => renderItem(node, 0, String(i)))}
    </a-tree>
  )
}
