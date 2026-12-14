# Tree

Use Tree to show nested items in branches you can open and close, such as
grouped checks or workflow steps. For JavaScript objects and parsed JSON, use
[Inspector](./inspector.md).

## Show nested items

Give each item a `label` and pass the top-level items to `items`. To make a
branch, list its nested items in `children`. Leave out `children` for a leaf.

Tree opens and closes branches itself. List the items that start opened in
`defaultOpen`. To set the open items from your application, pass the `open` prop.
You can read more about this in the [Control the open items](#control-the-open-items)
section.

```tsx
import { Tree, type TreeItem } from '@antadesign/anta/bundle'

const items: TreeItem[] = [
  {
    label: 'Tests',
    children: [
      { label: 'Unit tests' },
      { label: 'Integration', children: [{ label: 'API requests' }] },
    ],
  },
  { label: 'Lint' },
]

export function BuildChecks() {
  return <Tree aria-label="Build checks" items={items} defaultOpen={['Tests/Integration']} />
}
```

### Item IDs

Tree identifies each item by an ID. `defaultOpen`, `open`, `current`, and the
callbacks all use it. When you leave out `id`, Tree joins the labels from the
top level down with `/`. In the example above, `Tests/Integration` is the
Integration branch inside Tests.

Set `id` yourself when a label can change or repeat, or when you want to use a
key from your data. A generated ID changes when its label or parent changes,
which can close the branch or lose the current item. Tree uses your ID as
given, and generated IDs below that item start with it.

Generated IDs follow these rules:

- Tree escapes `%`, `/`, and `~` in a label as `%25`, `%2F`, and `%7E`. The
  label still displays as written.
- An item without a string label, or with an empty one, uses its position
  among its siblings, such as `~1` for the first.
- When an ID is already taken, Tree adds `~2`, `~3`, and so on. A second
  top-level `Lint` gets `Lint~2`.

<a id="render-labels-from-your-data"></a>

### Render labels

If your data already has `children` arrays, pass it directly to `items`. Use
`renderLabel` to display a field such as `name` or to build a custom label.
It receives the item, with its `id`, and the item's state: `open`, which is
always false for a leaf, and `depth`, which is 0 for top-level items.

```tsx
import { Tree } from '@antadesign/anta/bundle'

type Step = { name: string; children?: Step[] }

const steps: Step[] = [
  { name: 'Build', children: [{ name: 'Compile TypeScript' }] },
  { name: 'Publish' },
]

export function ReleaseSteps() {
  return <Tree aria-label="Release steps" items={steps} renderLabel={step => step.name} />
}
```

With `renderLabel`, items don't need a `label`. Each item can be any object
with an optional `children` array. This is the `TreeRenderData` type in
`items`: your item type plus Tree's item fields. Tree reads the fields it
knows, such as `id`, `indicator`, `actions`, and `disabled`, so give your own
fields other names. [Item props](#item-props)

Items without a string `label` get IDs from their positions. In this example,
Compile TypeScript is `~1/~1`, so `defaultOpen={['Build']}` finds nothing. Set
`id` on each item to open or mark items by name. [Item IDs](#item-ids)

## Item indicators

Use `indicator` to show whether a branch is open. Pass `{ closed, open }` to
use a different icon for each state. Set `indicator` on an item to give that
row its own icon. Load a custom icon stylesheet for the shapes in this
example. [Add custom icons](./icon.md#adding-and-replacing-icons)

```tsx
import { Icon, Tree, type TreeItem } from '@antadesign/anta/bundle'

const folderIcons = { closed: <Icon shape="folder-close" />, open: <Icon shape="folder-open" /> }
const file = (label: string): TreeItem => ({ label, indicator: <Icon shape="file" /> })

const items: TreeItem[] = [
  {
    label: 'src',
    children: [file('index.ts'), { label: 'ledger', children: [file('transfer.ts')] }],
  },
  file('README.md'),
]

export function ProjectFiles() {
  return <Tree aria-label="Project files" items={items} defaultOpen={['src']} indicator={folderIcons} />
}
```

Tree uses a chevron by default. Try `triangle` or `plus`, or set
`indicatorPlacement="end"` to put the indicator after the label. Leaves
reserve the same space so labels line up at each level.

`indicator` takes a `TreeIndicator`: `chevron`, `triangle`, `plus`, any node,
or `{ closed, open }` with a node for each state. These are the same values as
Expander's `indicator`.

```tsx
<>
  <Tree aria-label="Chevron" items={checks} defaultOpen={['safety']} />
  <Tree aria-label="Triangle" items={checks} defaultOpen={['safety']} indicator="triangle" />
  <Tree
    aria-label="Plus after the label"
    items={checks}
    defaultOpen={['safety']}
    indicator="plus"
    indicatorPlacement="end"
  />
</>
```

Use `renderIndicator` to choose an indicator based on the item or its state.
It receives the same arguments as `renderLabel`. [Render labels](#render-labels)

## Set row size and shape

Set `size` to `small`, `medium`, or `large` to use Anta's text size and line
height for every row. Leave out `size` to inherit the surrounding typography.

Your theme sets the default row radius. Without a theme, rows have the same
4 px radius as Button. [Theming](../theming.md) Use `round` for pill-shaped rows in
any theme. Pass a number in pixels or a CSS length for a custom radius, or `0`
for square corners.

```tsx
<>
  <Tree aria-label="Small build checks" items={items} size="small" round current="Tests" />
  <Tree aria-label="Medium build checks" items={items} size="medium" current="Tests" />
  <Tree aria-label="Large build checks" items={items} size="large" round={6} current="Tests" />
</>
```

<a id="add-actions-and-a-context-menu"></a>

## Actions and a menu

Add `actions` for commands a reader can use on a row. Give each button an
`icon` and a `label` for screen readers. Add a `tooltip` for text on hover and
focus.

Actions appear when you hover or focus a row. On touch screens, they stay
visible. Press Right from an open branch or a leaf to reach the first action.

To share a context menu across rows, place `<Menu context>` immediately after
`<Tree>`. A Menu uses the element just before it as its trigger, so the tree
becomes the menu's trigger. Open it with a right-click, Shift+F10, the Menu
key, or an action with `opensMenu`. Before the menu opens, Tree calls
`onItemMenu` with the row's ID. Use the ID to build the menu or run a command
for that row.

```tsx
import { useState } from 'react'
import { Icon, Menu, MenuItem, Text, Tree, type TreeItem } from '@antadesign/anta/bundle'

type Entry = { path: string; name: string; entries?: Entry[] }

export function ProjectActions({ entries }: { entries: Entry[] }) {
  const [menuItem, setMenuItem] = useState<string | null>(null)
  const [log, setLog] = useState('Select an action.')
  const folderIcons = { closed: <Icon shape="folder-close" />, open: <Icon shape="folder-open" /> }
  const toItems = (entries: Entry[]): TreeItem[] => entries.map(entry => ({
    id: entry.path,
    label: entry.name,
    children: entry.entries && toItems(entry.entries),
    indicator: entry.entries ? undefined : <Icon shape="file" />,
    actions: [
      entry.entries
        ? { icon: 'plus', label: 'New file', tooltip: 'New file', onClick: () => setLog(`New file in ${entry.path}`) }
        : { icon: 'copy', label: 'Copy path', tooltip: 'Copy path', onClick: () => setLog(`Copied ${entry.path}`) },
      { icon: 'more', label: 'More actions', opensMenu: true },
    ],
  }))

  return (
    <>
      <Tree
        aria-label="Project files"
        className="tree-actions-near"
        items={toItems(entries)}
        defaultOpen={['src']}
        indicator={folderIcons}
        onItemMenu={(_event, { id }) => setMenuItem(id)}
      />
      <Menu context>
        <MenuItem label="Rename" disabled={menuItem === null} onSelect={() => setLog(`Rename ${menuItem}`)} />
        <MenuItem label="Delete" tone="critical" disabled={menuItem === null} onSelect={() => setLog(`Delete ${menuItem}`)} />
      </Menu>
      <Text size="small">{log}</Text>
    </>
  )
}
```

```css
a-tree.tree-actions-near a-tree-actions {
  padding-inline-start: 1em;
}
```

### Align row actions

Actions sit after the label by default. Set `actionsPlacement="end"` to put
them at the end of the row. The square buttons match the row's line height
and are at least 24 px on touch screens. Select the space next to them to
open or close a branch.

```tsx
const items = services.map(service => ({
  ...service,
  actions: [
    { icon: 'refresh' as const, label: `Restart ${service.label}`, onClick: () => restart(service) },
    { icon: 'copy' as const, label: `Copy ${service.label}`, onClick: () => copy(service) },
  ],
}))

export function ServiceActions() {
  return (
    <>
      <Tree aria-label="Services, actions after the label" items={items} defaultOpen={['api']} />
      <Tree aria-label="Services, actions at the end" items={items} defaultOpen={['api']} actionsPlacement="end" />
    </>
  )
}
```

### Defer opening the menu

Without `deferItemMenu`, the menu opens in the same event as `onItemMenu`.
Your handler runs first, but the menu shows the items from your last render
until your update renders. If you render from a worker, the handler runs after
the menu opens.

The example above works this way because its commands read the row when you
select them. When the menu shows content for the row, such as a value to copy,
it can show the previous row's content. A quick selection can then act on the
wrong row.

Set `deferItemMenu` to wait for your content. Tree closes any open menu and
calls `onItemMenu` with a `request`. Render that row's commands and pass the
same value to `data-menu-ready` on `<Menu context>` in the same update. The
menu opens when `data-menu-ready` matches the latest request.

A new request replaces the one waiting to open. Pressing Escape, pressing
outside the tree and menu, or removing the row cancels it.

```tsx
import { useState } from 'react'
import { Menu, MenuItem, Tree, type TreeItem } from '@antadesign/anta/bundle'

export function DeferredMenu({ items, rename }: { items: TreeItem[]; rename: (id: string) => void }) {
  const [menu, setMenu] = useState<{ id: string; request?: string }>()

  return (
    <>
      <Tree
        aria-label="Project files"
        items={items}
        deferItemMenu
        onItemMenu={(_event, { id, request }) => setMenu({ id, request })}
      />
      <Menu context data-menu-ready={menu?.request}>
        {menu && <MenuItem label={`Rename ${menu.id}`} onSelect={() => rename(menu.id)} />}
      </Menu>
    </>
  )
}
```

## Control the open items

Pass the IDs of open branches to `open` when your application needs to
control them. These are the same IDs `defaultOpen` uses.
[Item IDs](#item-ids) Tree shows exactly these branches as open and doesn't
change them itself. Each click or key press calls `onStateChange` with a
request instead:

- `ids`: the items to open or close, the requested item first.
- `state`: `'open'` or `'closed'`.
- `scope`: `'subtree'` for Alt+click and Alt+Enter, otherwise `'item'`.
- `next`: the open IDs after this request, based on the last render.
- `prev`: the open IDs of the last render.

Apply each request to your latest list with `applyOpenRequest`. It adds or
removes only the request's `ids`. Two requests can arrive before your next
render, and both carry the same `prev`. Setting `open` to `next` would then
drop the first request.

```tsx
import { Tree, applyOpenRequest } from '@antadesign/anta/bundle'

<Tree
  aria-label="Test runs"
  items={items}
  open={open}
  onStateChange={(_event, detail) => setOpen(current => applyOpenRequest(current, detail))}
/>
```

Without `open`, Tree applies each request itself. Call
`event.preventDefault()` in `onStateChange` to stop it. When you control
`open`, leave the request out of your list to stop it.

Use Alt+click or Alt+Enter to open or close a branch and its descendants.
For this `subtree` request, `ids` lists the branch and every branch below it
in `items`. It skips disabled branches and their descendants. A branch with
`children: []` is included, but the branches it hasn't loaded yet aren't.
Without `open`, Tree applies these IDs. When you control `open`, apply them,
and add the branches you load later if the whole subtree should stay open.

### Load children on demand

Give a branch `children: []` while it waits for data. Load its children when
it opens. Track each request by ID so reopening the branch reuses a pending
or completed load. If a load fails, clear its ID so the next open can retry.

```tsx
import { useRef, useState } from 'react'
import { Button, Tree, applyOpenRequest, type TreeItem } from '@antadesign/anta/bundle'

type TestRunsProps = {
  roots: { id: string; name: string }[]
  load: (id: string) => Promise<TreeItem[]>
}

export function TestRuns({ roots, load }: TestRunsProps) {
  const [open, setOpen] = useState<string[]>([])
  const [loaded, setLoaded] = useState<Record<string, TreeItem[]>>({})
  const requested = useRef(new Set<string>())

  return (
    <>
      <Button size="small" label="Close all" onClick={() => setOpen([])} />
      <Tree
        aria-label="Test runs"
        items={roots.map(root => ({ id: root.id, label: root.name, children: loaded[root.id] ?? [] }))}
        open={open}
        onStateChange={(_event, detail) => {
          setOpen(current => applyOpenRequest(current, detail))
          if (detail.state !== 'open') return
          for (const id of detail.ids) {
            if (requested.current.has(id)) continue
            requested.current.add(id)
            load(id).then(
              children => setLoaded(current => ({ ...current, [id]: children })),
              () => { requested.current.delete(id) },
            )
          }
        }}
      />
    </>
  )
}
```

## Mark the current item

Pass an item's ID to `current` to highlight it. [Item IDs](#item-ids) The row
is visible only when its ancestors are open, so add their IDs to `open`. When
`current` changes, Tree scrolls to the row and keeps focus where it is, so you
can keep typing in a search field.

A search match includes its `ancestors`. To find them for any item, search by
ID. The result lists them outermost first:

```tsx
const [match] = treeSearch(items, id => id === target, { getText: item => item.id })
setOpen(open => [...new Set([...open, ...(match?.ancestors ?? [])])])
```

When every ID in the path is generated, the ancestors are also the parts of
the ID before each `/`, such as `src` and `src/ledger` for
`src/ledger/transfer.ts`. IDs you set don't follow this pattern.

To move focus to a visible item, pass `{ id, n }` to `focusRequest`. Change
`n` to focus the same item again. Scrolling and focus respond to changes
after the first render.

## Search

To add search, put `TreeSearchBar` before Tree. Use a `Box` to space them.
`treeSearch` finds matches in tree order, including inside collapsed branches.
To show a match, add its `ancestors` to `open` and pass its `id` to `current`.
Use `treeHighlight` to mark the matching text in each label.

Press Enter for the next match, Shift+Enter for the previous match, or Escape
to clear the field. You can also select **Next match** or **Previous match**.
`treeSearch` returns every match. If your own search stops early, such as at
a result limit, pass `partial` to `TreeSearchBar` to show a count like
`120+ matches`. [Inspector search results](./inspector.md#search-results)

String queries look for literal text and ignore case. Pass a `RegExp` or a
function for custom matching. Pass `null` to skip the search, such as when
typed input isn't a valid pattern. `treeSearch` returns an empty array for
`null` and for an empty string. By default,
`treeSearch` reads string labels. Pass `getText` to search another field or
provide the text of a JSX label.

```tsx
import { useState, type ReactNode } from 'react'
import { Box, Tree, TreeSearchBar, treeHighlight, treeSearch, type TreeItem } from '@antadesign/anta/bundle'

type FileEntry = { path: string; name: string; entries?: FileEntry[] }

function FileSearch({ files }: { files: FileEntry[] }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState<number | null>(null)
  const [open, setOpen] = useState<string[]>(['src'])

  const toItems = (entries: FileEntry[], label: (name: string) => ReactNode): TreeItem[] => entries.map(entry => ({
    id: entry.path,
    label: label(entry.name),
    children: entry.entries && toItems(entry.entries, label),
  }))
  // Search the plain names, then render the same items with the hits marked.
  const matches = treeSearch(toItems(files, name => name), query)

  const step = (direction: 1 | -1) => {
    if (!matches.length) return
    const next = index === null ? (direction === 1 ? 0 : matches.length - 1) : (index + direction + matches.length) % matches.length
    setIndex(next)
    setOpen(keys => [...new Set([...keys, ...matches[next].ancestors])])
  }

  return (
    <Box display="grid" gap={8}>
      <TreeSearchBar
        query={query}
        onQueryChange={next => { setQuery(next); setIndex(null) }}
        count={matches.length}
        index={index}
        onStep={step}
        aria-label="Search files"
      />
      <Tree
        aria-label="Repository"
        items={toItems(files, name => treeHighlight(name, query))}
        open={open}
        onStateChange={(_event, { next }) => setOpen(next)}
        current={index === null ? undefined : matches[index]?.id}
      />
    </Box>
  )
}
```

Use a matcher function when you want to decide what counts as a match. Try
entering `ts` or `md` to search by file extension.

```tsx
const extension = query.trim().replace(/^\./, '')
const matcher = extension ? (name: string) => name.endsWith(`.${extension}`) : null
const matches = treeSearch(items, matcher)
// Use treeHighlight(name, matcher) to mark the matching labels.
```

Search covers the data you pass to `items`. To find a match in data that
loads on demand, search on the server and load the branches leading to the
match before revealing it. [Search Inspector data](./inspector.md#search-a-value)

<a id="keyboard-accessibility"></a>

## Keyboard and accessibility

Give each tree an `aria-label` so screen reader users can identify it. Screen
readers announce each item's label, level, and open state.

Press Tab to enter the tree and use the arrow keys to move between visible
rows. When you Tab back, focus returns to the last active row.

| Key | Action |
| --- | --- |
| Down / Up | Next or previous row |
| Home / End | First or last row |
| Page Down / Page Up | Ten rows down or up |
| Right | Open a closed branch. On an open branch or a leaf, focus its first action if present. On an open branch without actions, focus its first child. |
| Left | Close an open item, or move to its parent |
| Enter / Space | Open or close a branch, or activate a leaf |
| Alt+Enter or Alt+click | Open or close a branch and its descendants |
| Shift+F10 / Menu key | Open the context menu for the row |

Use Right and Left to move between actions. Press Escape or press Left from
the first action to return to the row. Down and Up move to the next or
previous row. Enter and Space activate the focused action.

When someone activates a leaf by clicking it or pressing Enter or Space,
Tree calls its `onClick` handler if supplied. Disabled items stay focusable
and block activation and expansion.

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | readonly TreeItem[] \| readonly TreeRenderData[] | — | Nested data. Supply a `label` for each item or pass `renderLabel`. [Render labels](./tree.md#render-labels) |
| `actionsPlacement?` | 'start' \| 'end' | 'start' | Place row actions after the label or at the end of the row. |
| `aria-label?` | string | — | Accessible name. Give every tree one. |
| `current?` | string | — | The current item, such as a search match: it's marked `data-current` and scrolled into view after rendering, without moving focus or the keyboard's cursor. The first render doesn't scroll; only a change does. |
| `defaultOpen?` | string[] | — | IDs of items to reveal on first render. Tree opens their ancestors and any listed items that can open. |
| `deferItemMenu?` | boolean | — | Opens the context menu only after your `<Menu context>` confirms it has rendered that item's commands. [Defer opening the menu](./tree.md#defer-opening-the-menu) |
| `focusRequest?` | — | — | Moves focus to an item and scrolls it into view. Pass `{ id: string; n: number }`; a new `n` repeats the request, so the same item can be focused again. The first render never focuses; only a change does. The item must be shown: every ancestor open. |
| `indicator?` | TreeIndicator | 'chevron' | The open/closed indicator for every item that can open. |
| `indicatorPlacement?` | 'start' \| 'end' | 'start' | Put the indicator before the label or after it. |
| `onItemMenu?` | (event, detail) => void | — | Fired when a context menu opens on an item, with that item's ID. [Actions and a menu](./tree.md#actions-and-a-menu) |
| `onStateChange?` | (event, detail) => void | — | Fired before items open or close, with the requested change. [Control the open items](./tree.md#control-the-open-items) |
| `open?` | string[] | — | Controlled open items, by ID. Tree shows exactly these as open and reports each request through `onStateChange`. `[]` is controlled with nothing open. [Control the open items](./tree.md#control-the-open-items) |
| `renderIndicator?` | (item, state) => ReactNode | — | Replaces each row's indicator. |
| `renderLabel?` | (item, state) => ReactNode | — | Renders each row's label from the item and its state. |
| `round?` | boolean \| number \| string | — | Rounds each row into a pill. Pass a number in pixels or a CSS length for a custom radius. |
| `size?` | 'small' \| 'medium' \| 'large' | — | Sets the text size and line height for all rows. Omit to inherit them. |

### TreeItemState

The second argument of `renderLabel` and `renderIndicator`.

| Field | Type | Default | Description |
|------|------|---------|-------------|
| `depth` | number | — | 0 for top-level items. |
| `open` | boolean | — | The item is open. Always false for a leaf. |

### TreeIndicator

The values of `indicator`, on Tree and on each item:

- `chevron`, `triangle`, or `plus`: a built-in shape.
- Any node, such as `<Icon shape="file" />`, shown in every state.
- `{ closed, open }`: a node for each state.

On a leaf, only a node renders.

### TreeStateChangeDetail

The request `onStateChange` receives. [Control the open items](#control-the-open-items)

| Field | Type | Default | Description |
|------|------|---------|-------------|
| `ids` | string[] | — | The ids this request opens or closes, the requested item first. |
| `next` | string[] | — | The requested open ids, from the open ids of the last render. |
| `prev` | string[] | — | The open ids of the last render. |
| `scope` | 'item' \| 'subtree' | — | `'subtree'` for Alt+click and Alt+Enter, else `'item'`. |
| `state` | 'open' \| 'closed' | — | What the request asks `ids` to become. |

### TreeItemMenuDetail

What `onItemMenu` receives. [Actions and a menu](#actions-and-a-menu)

| Field | Type | Default | Description |
|------|------|---------|-------------|
| `id` | string | — | The item the context menu is for. |
| `request?` | string | — | With `deferItemMenu`: render it as your `<Menu context>`'s `data-menu-ready` once that item's menu items are rendered. |

## Item props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | ReactNode | — | The row's content. A string gets the default styling; a node is rendered as given. The Tree's `renderLabel` overrides both. |
| `actions?` | TreeAction[] | — | Buttons after the label, or at the end of the row with the Tree's `actionsPlacement="end"`. They show on hover and on the focused row. Right from the row reaches the first one; they're never Tab stops. |
| `children?` | TreeItem[] | — | Child items. Use `[]` for a branch whose children haven't loaded. |
| `className?` | string | — | CSS class on the item's `a-tree-item`, which holds its row and its nested items. |
| `disabled?` | boolean | — | Can't open or be selected; still focusable, as a disabled tab is. |
| `id?` | string | — | The item's ID, unique across the tree. When omitted, Tree builds one from the labels, as in `src/ledger`. [Item IDs](./tree.md#item-ids) |
| `indicator?` | TreeIndicator | — | This item's indicator, overriding the Tree's `indicator`. On a leaf, only a node renders, such as a file icon. A leaf without one keeps the indicator's space, so labels line up. |
| `onClick?` | (event) => void | — | Selecting a leaf, by click, Enter, or Space. An item that can open opens instead. |
| `style?` | CSSProperties | — | Inline styles on the item's `a-tree-item`, which holds its row and its nested items. |

## Action props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | IconShape | — | The button's icon. |
| `label` | string | — | Accessible name, announced by screen readers. |
| `disabled?` | boolean | — | Shows the button but can't be pressed, and the arrow keys skip it. |
| `onClick?` | (event) => void | — | Pressing the button, by pointer, Enter, or Space. It doesn't open or close the row. |
| `opensMenu?` | boolean | — | Opens the `<Menu context>` that follows the Tree, at this button, for this item: `onItemMenu` fires, then the menu opens. |
| `tooltip?` | ReactNode | — | Tooltip shown on hover and focus. Leave it out for none. |

## TreeSearchBar props

A search field with a match count and **Previous match** and **Next match**
buttons. [Search](#search)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `count` | number | — | How many matches the query has. |
| `index` | number \| null | — | The current match, from 0, or null before the first step. |
| `onQueryChange` | (query) => void | — | Fired as the text changes, and with `''` when it's cleared. |
| `onStep` | (direction) => void | — | Fired by Enter and the next button (`1`), and by Shift+Enter and the previous button (`-1`). |
| `query` | string | — | The text typed. |
| `aria-label?` | string | 'Search' | Accessible name for the field. |
| `partial?` | boolean | — | The search stopped early, so more matches may exist past `count`. The count shows as `10+ matches` and `2 of 10+`. |
| `placeholder?` | string | — |  |

## Helper functions

| Function | Returns | Use |
| --- | --- | --- |
| `applyOpenRequest(open, request)` | `string[]` | Applies a request's `ids` and `state` to a list of open IDs. Works with Inspector's path keys too. [Control the open items](#control-the-open-items) |
| `treeSearch(items, query, options?)` | `TreeSearchMatch[]` | Finds the items whose text matches `query`, in the order Tree shows them with every branch open. `query` is a string, a `RegExp`, a function that receives each item's text, or `null`. Pass `options.getText` to choose each item's text. [Search](#search) |
| `treeHighlight(text, query)` | Node | Wraps each match of `query` in `text` in `<mark>`. Returns `text` unchanged when nothing matches. |

### TreeSearchMatch

One item that `treeSearch` found.

| Field | Type | Default | Description |
|------|------|---------|-------------|
| `ancestors` | string[] | — | The ids of the items above it, outermost first. Open them to show the match. |
| `id` | string | — | The item's id. |

## Web component

Build an HTML tree with `a-tree` and `a-tree-item`. Put child items in an
`a-tree-group`. Set `default-state` to `open` or `closed` to let the element
manage a branch. Use `state` if your application controls it. Leave both
attributes out for a leaf.

```html
<a-tree role="tree" tabindex="0" aria-label="Project files">
  <a-tree-item role="treeitem" item-id="src" default-state="open" aria-labelledby="src-label">
    <a-tree-row>
      <a-tree-indicator shape="chevron" aria-hidden="true"></a-tree-indicator>
      <a-tree-value id="src-label">src</a-tree-value>
    </a-tree-row>
    <a-tree-group role="group">
      <a-tree-item role="treeitem" item-id="src/index.ts" aria-labelledby="index-label">
        <a-tree-row><a-tree-value id="index-label">index.ts</a-tree-value></a-tree-row>
      </a-tree-item>
    </a-tree-group>
  </a-tree-item>
</a-tree>
```

Set `tabindex="0"` on `a-tree` to make the tree itself the Tab stop. The JSX
component moves `tabindex="0"` to the active item.

Set `size="small"`, `size="medium"`, or `size="large"` on `a-tree` to size
the rows. Add `round` for pill-shaped rows.

Put row buttons inside `a-tree-actions`, a child of `a-tree-row`. Give them
`tabindex="-1"` so users reach them with the arrow keys. Add `data-anta` to a
native button for the same styling and sizing as a JSX Tree action. Set
`actions-placement="end"` on `a-tree` to place the buttons at the end of the row.

```html
<a-tree-actions>
  <button type="button" data-anta priority="tertiary" tabindex="-1" aria-label="New file">
    <a-icon shape="plus" aria-hidden="true"></a-icon>
  </button>
</a-tree-actions>
```

To open the following `<a-menu context>` from an action, add `data-opens-menu`
and set `aria-haspopup="menu"` so screen readers announce it. To disable a row,
set `disabled` and `aria-disabled="true"`.

```html
<button type="button" data-anta priority="tertiary" tabindex="-1"
  aria-label="More actions" aria-haspopup="menu" data-opens-menu>
  <a-icon shape="more" aria-hidden="true"></a-icon>
</button>
```

An HTML tree hides a closed branch's descendants with CSS, so they keep their
state. In JSX, closing a branch unmounts its descendants. Store any state you
want to keep in your application.

Subtree requests skip each disabled item and its descendants. When an update
hides or removes the active item, the cursor moves to its nearest remaining
ancestor. Focus follows if it was inside the tree.

When registering elements individually for JSX row actions, register
`a-button`, `a-icon`, and `a-tooltip`.

Listen for these events to respond to interactions.

| Event | Fired on | Detail | Sent when |
| --- | --- | --- | --- |
| `statechange` | `a-tree-item` | `{ next, prev, scope }` | When an item is asked to open or close. Cancelable. |
| `activate` | `a-tree-item` | | When a leaf is activated. |
| `itemstatechange` | `a-tree` | `{ id, next, prev, scope }` | Before the item's own `statechange`. Cancel it to prevent the request. |
| `itemactivate` | `a-tree` | `{ id }` | When a leaf emits `activate`. |
| `navigate` | `a-tree` | `{ id }` | When navigation moves to another item. Bubbles. |
| `itemmenu` | `a-tree` | `{ id, request }` | When the tree requests a context menu. Includes `request` when using `data-defer-menu`. |

Give each item an `item-id` to handle its `itemstatechange` and `itemactivate`
from `a-tree`.

Set `data-focus="<item-id>#<n>"` on `a-tree` to focus an item. Set
`data-reveal="<item-id>#<n>"` to scroll the item into view while keeping focus
where it is. Both attributes act when they change after the tree connects.

Set `data-defer-menu` on `a-tree` to wait for the context menu's contents.
Read the `request` from `itemmenu` and set the following menu's
`data-menu-ready` to that value when its contents are ready.

## Styling

Give Tree a `className` to scope your CSS. Set `padding-inline-start` on
`a-tree-row` to adjust the left padding in a left-to-right layout. Set
`color` on `a-tree-value` to change the label color independently of its
indicator and actions. Use `a-tree-group` to adjust the indent at each level.

Use `a-tree-indicator` and `a-tree-actions` to style those parts of the row.
Target `[data-current] > a-tree-row` to style the current row. Use
`:state(open)`, `:state(closed)`, or `:state(active)` on `a-tree-item` to
style branches and the active item. Anta's styles sit in cascade layers, so
your CSS outside a layer overrides them without `!important`.
[Cascade layers](../install-config.md#cascade-layers)

This example uses `className="tree-compact"` to add leading space, tighten
the vertical spacing, and color enabled labels.

```css
a-tree.tree-compact {
  font-size: 13px;
}

a-tree.tree-compact a-tree-group {
  padding-inline-start: 1em;
}

a-tree.tree-compact a-tree-row {
  padding-block: 0;
  padding-inline-start: 12px;
}

a-tree.tree-compact a-tree-item:not([disabled]) > a-tree-row > a-tree-value {
  color: light-dark(#24528a, #9ec5ff);
}
```

## Example

```tsx
import { Icon, Menu, MenuItem, Tree } from '@antadesign/anta'

function Demo() {
  const file = label => ({ label, indicator: <Icon shape="file" /> })
  const items = [
    {
      label: 'src',
      actions: [{ icon: 'more', label: 'More actions', opensMenu: true }],
      children: [
        file('index.ts'),
        { label: 'ledger', children: [file('transfer.ts'), file('balance.ts')] },
        { label: 'fixtures', children: [] },
      ],
    },
    { label: 'workload', children: [file('driver.ts')] },
    file('README.md'),
  ]
  return (
    <>
      <Tree
        aria-label="Project files"
        items={items}
        defaultOpen={['src/ledger']}
        indicator={{ closed: <Icon shape="folder-close" />, open: <Icon shape="folder-open" /> }}
      />
      <Menu context>
        <MenuItem label="Rename" />
        <MenuItem label="Delete" tone="critical" />
      </Menu>
    </>
  )
}
```
