# Tree

Tree displays hierarchies you can expand and collapse, such as grouped checks
or the steps in a workflow. To explore JavaScript objects or parsed JSON, use
[Inspector](./inspector.md).

## Show nested items

Pass an array to `items` and give each item a `label`. Put nested items in a
branch's `children` array. Omit `children` for a leaf.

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

### Render labels from your data

When your data already has `children` arrays, pass it to `items` and use
`renderLabel` to choose what each row displays. The callback receives the
item with its `id`, plus the row's `open` state and `depth`.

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

## Item indicators

For a file browser, use folder icons on branches and document icons on leaves.
Pass the `closed` and `open` folder icons to the tree's `indicator`. Give each
document its own `indicator`. Load these shapes from a custom icon stylesheet.
[Add custom icons](./icon.md#adding-and-replacing-icons)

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

Tree uses a chevron to show whether a branch is open. Set `indicator` to
`triangle` or `plus` to change its shape. Use `indicatorPlacement="end"` to
place it after the label. Leaves reserve space for an indicator so their labels
line up with branch labels at the same depth.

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

Use `renderIndicator` to choose an indicator from the item and its state.

## Add actions and a context menu

Use an item's `actions` for commands such as copying a path. Give each button
an `icon` and a `label` that names it for screen readers. Set `tooltip` to display
text on hover and focus.

Actions appear when you hover or focus the row and stay visible on touch
screens. Press Right from an open branch or a leaf to reach the first action.

Place `<Menu context>` immediately after Tree to share a context menu across
its items. Open it with a right-click, Shift+F10, the Menu key, or a button
with `opensMenu`. Use the ID from `onItemMenu` to choose the menu items or
apply an action to the right row. The example reports which command you choose.

```tsx
import { useState } from 'react'
import { Icon, Menu, MenuItem, Text, Tree, type TreeItem } from '@antadesign/anta'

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

### Defer opening the menu

Set `deferItemMenu` when the menu needs to wait for the selected item's
commands, as with Inspector's copy menu or a tree rendered from a worker.
Each attempt closes any open menu and gives `onItemMenu` a `request`. Render
`data-menu-ready={request}` on `<Menu context>` in the same update as its
commands. The menu opens for the latest request. Escape, a press outside the
tree and menu, or removal of the item cancels the request.

```tsx
import { useState } from 'react'
import { Menu, MenuItem, Tree, type TreeItem } from '@antadesign/anta'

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

### Align row actions

Actions sit after the label by default. Set `actionsPlacement="end"` to put
them at the end of the row. The buttons are square and fit the row's
line height, with a minimum size of 24 px on touch screens. Selecting the empty
space next to the buttons still opens or closes the branch.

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

## Control the open items

Pass `open` when the application controls which branches are open. Update it
in `onStateChange`. The request includes the affected IDs in `detail.ids`,
the requested `detail.state`, and the resulting list in `detail.next`.

When requests can arrive before the next render, apply each request to the
latest state with `applyOpenRequest`. This preserves earlier changes when
several requests start from the same rendered state, as can happen in a worker.

```tsx
import { Tree, applyOpenRequest } from '@antadesign/anta'

<Tree
  aria-label="Test runs"
  items={items}
  open={open}
  onStateChange={(_event, detail) => setOpen(current => applyOpenRequest(current, detail))}
/>
```

Alt+click and Alt+Enter request a change for the whole branch with
`detail.scope === 'subtree'`. An uncontrolled tree changes the descendants it
has. When you control `open`, you can decide how to handle descendants your
application has yet to load.

### Load children on demand

Pass `children: []` to show a branch before its children load. Start the load
when the branch opens. Record each ID before starting its load so reopening the
branch can reuse a pending or completed request. If a load fails, clear its ID
so the next open can retry.

```tsx
import { useRef, useState } from 'react'
import { Button, Tree, applyOpenRequest, type TreeItem } from '@antadesign/anta'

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

Set `current` to mark an item, such as the active search match. Open its
ancestors to show it. When `current` changes, Tree marks the row with
`data-current` and scrolls it into view. Focus stays where it is, so you can
keep typing in a search field.

To focus a visible item, pass its ID and a counter `n` to `focusRequest`. Change
`n` to focus the same item again. Both props act on changes after the first render.

Use `toolbar` to place controls such as a search field before the tree. Tree
renders it in `a-tree-toolbar`, outside `role="tree"`.

## Search

Use `TreeSearchBar` in the `toolbar` to enter a query and show its match count.
`treeSearch` returns matches in tree order, including collapsed branches.
To reveal a match, add its `ancestors` to `open` and pass its `id` to `current`.
Use `treeHighlight` to wrap matching label text in `<mark>`. Tree emphasizes
the marks in the current row.

Enter and Shift+Enter move between matches, as do **Next match** and
**Previous match**. Escape clears the field. When a search stops early, pass
`partial` to show a count such as `120+ matches`.

String queries match literal text and ignore case. You can also pass a
`RegExp`, a function that tests the item's text, or `null` to match nothing.
`treeSearch` uses string labels by default. Supply `getText` to search another
field or to search text in a label rendered as JSX.

```tsx
import { useState } from 'react'
import { Tree, TreeSearchBar, treeHighlight, treeSearch, type TreeItem } from '@antadesign/anta'

type FileEntry = { path: string; name: string; entries?: FileEntry[] }

function FileSearch({ files }: { files: FileEntry[] }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState<number | null>(null)
  const [open, setOpen] = useState<string[]>(['src'])

  const toItems = (entries: FileEntry[], label: (name: string) => React.ReactNode): TreeItem[] => entries.map(entry => ({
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
    <Tree
      aria-label="Repository"
      items={toItems(files, name => treeHighlight(name, query))}
      open={open}
      onStateChange={(_event, { next }) => setOpen(next)}
      current={index === null ? undefined : matches[index]?.id}
      toolbar={
        <TreeSearchBar
          query={query}
          onQueryChange={next => { setQuery(next); setIndex(null) }}
          count={matches.length}
          index={index}
          onStep={step}
          aria-label="Search files"
        />
      }
    />
  )
}
```

Use a matcher function to search by a rule. This example matches file
extensions such as `ts` or `md`.

```tsx
const extension = query.trim().replace(/^\./, '')
const matcher = extension ? (name: string) => name.endsWith(`.${extension}`) : null
const matches = treeSearch(items, matcher)
// Use treeHighlight(name, matcher) to mark the matching labels.
```

Search covers the data in `items`. To find descendants your application has
yet to load, search on the server, load the matching item's ancestors, then
reveal it. Inspector uses the same search field. [Search Inspector data](./inspector.md#search-a-value)

<a id="keyboard-accessibility"></a>

## Keyboard and accessibility

Give each tree an `aria-label`. Screen readers announce each item's label,
level, and open state.

The tree has one Tab stop. Use the arrow keys to move between visible rows.
When you Tab back to the tree, focus returns to its last active row.

| Key | Action |
| --- | --- |
| Down / Up | Next or previous row |
| Home / End | First or last row |
| Page Down / Page Up | Ten rows down or up |
| Right | Open a closed branch. On an open branch or a leaf, focus its first action if present. An open branch without actions moves focus to its first child. |
| Left | Close an open item, or move to its parent |
| Enter / Space | Open or close a branch, or activate a leaf |
| Alt+Enter or Alt+click | Open or close a branch and its descendants |
| Shift+F10 / Menu key | Open the context menu for the row |

Right and Left move between actions. Press Escape from any action or Left from
the first action to return to the row. Down and Up move from an action to the
next or previous row. Enter and Space activate the focused action.

If you supply an `onClick` handler for a leaf, Tree calls it when someone
clicks the row or activates it with Enter or Space. Disabled items stay
available for navigation and block activation and expansion.

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | readonly TreeItem[] \| readonly TreeRenderData[] | — | Nested data. Supply a `label` for each item or pass `renderLabel`. |
| `actionsPlacement?` | 'start' \| 'end' | 'start' | Place row actions after the label or at the end of the row. |
| `aria-label?` | string | — | Accessible name. Give every tree one. |
| `className?` | string | — | Adds CSS classes to the root element and preserves its existing classes. |
| `current?` | string | — | The current item, such as a search match: it's marked `data-current` and scrolled into view after rendering, without moving focus or the keyboard's cursor. The first render doesn't scroll; only a change does. |
| `defaultOpen?` | string[] | — | IDs of items to reveal on first render. Tree opens their ancestors and any listed items that can open. |
| `deferItemMenu?` | boolean | — | The context menu waits for its content, for a menu whose items depend on the item, such as Inspector's. A right-click, Shift+F10, the Menu key or an `opensMenu` action closes the open menu and fires `onItemMenu` with a `request`; the menu opens once your `<Menu context>` renders `data-menu-ready={request}` in the same update as that item's menu items. Only the latest request opens; Escape, a press outside the tree and its menu, or removing the item cancels it. Leave it off for a menu whose items don't change, which opens at once. |
| `focusRequest?` | — | — | Moves focus to an item and scrolls it into view. A new `n` repeats the request, so the same item can be focused again. The first render never focuses; only a change does. The item must be shown: every ancestor open. |
| `id?` | string | — | HTML `id` attribute. |
| `indicator?` | TreeIndicator | 'chevron' | The open/closed mark for every item that can open. |
| `indicatorPlacement?` | 'start' \| 'end' | 'start' | Put the mark before the label or after it. |
| `onItemMenu?` | (event, detail) => void | — | Fired when a context menu opens on an item: a right-click, Shift+F10, the Menu key, or an action with `opensMenu`. `detail.id` is that item. Put your own `<Menu context>` right after the Tree: it opens by itself, since a root Menu's trigger region is the element before it. From a worker, the menu can open before this reaches you, so render its items for "no item yet" until it does, or set `deferItemMenu`. With `deferItemMenu`, `detail.request` names the request your menu acknowledges. |
| `onStateChange?` | (event, detail) => void | — | Fired before items open or close. `detail.ids` are the items the request changes, the requested item first, and `detail.state` is what it asks them to become. `detail.next` is the requested list of open ids and `detail.prev` the current one, both as of the last render. `scope` is `'subtree'` for Alt+click and Alt+Enter, which open or close the item and everything under it, and `'item'` otherwise. An uncontrolled Tree applies a subtree request to the `items` it has; a controlled caller with children it hasn't loaded yet works out the rest. `event.preventDefault()` vetoes an uncontrolled change. In controlled mode, apply `ids` and `state` to your latest `open` to accept, as `applyOpenRequest` does: two requests can arrive before a render lands, as when the tree renders from a worker, and both carry the same `prev`, so setting `open` to `next` would drop the first. |
| `open?` | string[] | — | Controlled open items, by id. When set, you own open and close: the tree shows exactly this, and a click or key only requests a change through `onStateChange`. `[]` is controlled with nothing open. Leave it undefined (and use `defaultOpen`) for uncontrolled. |
| `renderIndicator?` | (item, state) => ReactNode | — | Replaces each row's mark. |
| `renderLabel?` | (item, state) => ReactNode | — | Renders each row's label from the item and its state. |
| `slot?` | string | — | Named slot in a parent web component, such as `slot="header"` in a `<Dialog>`. |
| `style?` | CSSProperties | — | Inline CSS styles on the root element. |
| `tabIndex?` | number | — | Tab order. Set to `-1` to skip the element when tabbing. |
| `title?` | string | — | HTML `title` attribute, shown as a browser tooltip on hover. |
| `toolbar?` | ReactNode | — | Content shown before the tree, outside it, such as a search field. |

## Item props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | ReactNode | — | The row's content. A string gets the default styling; a node is rendered as given. The Tree's `renderLabel` overrides both. |
| `actions?` | TreeAction[] | — | Buttons at the end of the row, in their own container. They show on hover and on the focused row. Right from the row reaches the first one; they're never Tab stops. |
| `children?` | TreeItem[] | — | Child items. Use `[]` for a branch whose children haven't loaded. |
| `className?` | string | — | CSS class on the option's rendered row. |
| `disabled?` | boolean | — | Can't open or be selected; still focusable, as a disabled tab is. |
| `id?` | string | — | The item's ID, unique across the tree. Supply one to keep it stable when the label or parent changes. Supplied IDs take precedence. When omitted, Tree joins the parent's ID and the label with `/`, as in `src/ledger`. It escapes `/`, `%`, and `~` in generated IDs and displays labels as written. A missing, empty, or non-string label uses its sibling position, such as `~1` for the first item. If a generated ID is taken, Tree appends `~2`, `~3`, and so on. |
| `indicator?` | TreeIndicator | — | This item's mark, overriding the Tree's `indicator`. On a leaf, only a node renders (a file icon, say); a leaf without one keeps the mark's space, so labels line up. |
| `onClick?` | (event) => void | — | Selecting a leaf, by click, Enter, or Space. An item that can open opens instead. |
| `style?` | CSSProperties | — | Inline styles on the option's rendered row. |

## Action props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | IconShape | — | The button's icon. |
| `label` | string | — | Accessible name, announced by screen readers. |
| `disabled?` | boolean | — | Shows the button but can't be pressed, and the arrow keys skip it. |
| `onClick?` | (event) => void | — | Pressing the button, by pointer, Enter, or Space. It doesn't open or close the row. |
| `opensMenu?` | boolean | — | Opens the `<Menu context>` that follows the Tree, at this button, for this item: `onItemMenu` fires, then the menu opens. |
| `tooltip?` | ReactNode | — | Tooltip shown on hover and focus. Leave it out for none. |

## Web component

Use `a-tree` and `a-tree-item` to build a tree in HTML. Set `default-state` to
`open` or `closed` to let the element manage a branch. Set `state` to control
it from application code. Omit both attributes for a leaf. Put child items
inside `a-tree-group`.

This tree opens and closes with the element's built-in behavior.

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

Add `data-opens-menu` to open the following `<a-menu context>` from an action.
Add `aria-haspopup="menu"` to announce the menu. Use `disabled` to block a row
from opening or activating, and `aria-disabled="true"` to announce that state.
The ARIA attributes give assistive technology the same information as the
behavior attributes.

```html
<button type="button" data-anta priority="tertiary" tabindex="-1"
  aria-label="More actions" aria-haspopup="menu" data-opens-menu>
  <a-icon shape="more" aria-hidden="true"></a-icon>
</button>
```

Closing a branch in an HTML tree hides its descendants with CSS and keeps
their state. In JSX, closing the branch unmounts those descendants. Keep state
that needs to survive a collapse in the application.

Subtree requests skip each disabled item and its descendants. When an update
hides or removes the active item, the cursor moves to its nearest remaining
ancestor. Focus follows if it was inside the tree.

When registering elements individually for JSX row actions, register
`a-button`, `a-icon`, and `a-tooltip`.

The element reports interactions through events, so an application can
render the tree and update it from a worker.

| Event | Fired on | Detail | Sent when |
| --- | --- | --- | --- |
| `statechange` | `a-tree-item` | `{ next, prev, scope }` | When an item is asked to open or close. Cancelable. |
| `activate` | `a-tree-item` | | When a leaf is activated. |
| `itemstatechange` | `a-tree` | `{ id, next, prev, scope }` | Before the item's own `statechange`. Cancel it to prevent the request. |
| `itemactivate` | `a-tree` | `{ id }` | When a leaf emits `activate`. |
| `navigate` | `a-tree` | `{ id }` | When navigation moves to another item. Bubbles. |
| `itemmenu` | `a-tree` | `{ id, request }` | When the tree requests a context menu. Includes `request` when using `data-defer-menu`. |

To handle all items from the tree, listen for `itemstatechange` and
`itemactivate` on `a-tree` and give each item an `item-id`.

Set `data-focus="<item-id>#<n>"` on `a-tree` to focus an item. Set
`data-reveal="<item-id>#<n>"` to scroll the item into view while keeping focus
where it is. Both attributes act when they change after the tree connects.

Set `data-defer-menu` on `a-tree` to wait for the context menu's contents.
Read the `request` from `itemmenu` and set the following menu's
`data-menu-ready` to that value when its contents are ready.

## Styling

Tree inherits the surrounding font. Each row reserves 16 px for its indicator
before and after custom element registration. Use `--tree-indicator-size` to
change that space.

Rows have a 1 px gap. Set `--tree-indent` for the indent per level,
`--tree-row-padding` for vertical padding, and `--tree-gap` for space between
parts of a row. Use `--tree-action-size` to size the actions, which default to
the row's line height.

The hover tint fades out more slowly than it appears. The current row
uses the pressed tint. Set `--tree-row-hover` for the hovered or
keyboard-focused row background and `--tree-row-current` for the current row
background. Target `[data-current]` for the current item, `:state(open)` and
`:state(closed)` for branches, or `:state(active)` for the active item.

Style `a-tree-item`, `a-tree-row`, `a-tree-value`, `a-tree-indicator`,
`a-tree-actions`, `a-tree-group`, and `a-tree-toolbar` with plain CSS.
Unlayered CSS takes precedence over Anta's default styles.

For a compact sidebar tree, reduce the font size, indent, and vertical padding.

```css
a-tree.tree-compact {
  --tree-indent: 1em;
  --tree-row-padding: 0;
  font-size: 13px;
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
