# Tree

Use Tree to show nested items, such as grouped checks or workflow steps, in
branches that people can open and close. To display JavaScript objects or
parsed JSON, use [Inspector](./inspector.md) instead.

## Showing nested items

Pass your top-level items to the `items` prop, and give each item a `label`.
To make an item a branch, list the items nested inside it in its `children`
array. An item without `children` is a leaf, with nothing nested inside it.

Tree opens and closes branches itself. List the items that start opened in
`defaultOpen`. To set the open items from your application, pass the `open`
prop. You can read more about this in the
[Controlling open branches](#controlling-open-branches) section.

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

Tree identifies each item by an ID. The `defaultOpen`, `open`, and `current`
props all refer to items by their IDs, and so do the callbacks. If you leave
out an item's `id`, Tree generates one by joining the labels from the top
level down with `/`. In the example above, `Tests/Integration` is the
Integration branch inside Tests.

Set `id` yourself when a label can change or repeat, or when you want to use a
key from your data. A generated ID changes whenever the item's label or parent
changes. When that happens, a branch that was open can close, and the item
passed to `current` is no longer found. Tree uses your ID exactly as given,
and the generated IDs of the items below it start with your ID. When an ID is
already taken by another item, Tree adds `~2`, `~3`, and so on. For example, a
second top-level `Lint` gets the ID `Lint~2`.

<a id="render-labels-from-your-data"></a>

### Rendering labels

Use the `renderLabel` function to stipulate what each row shows, such as a
`name` field from your data. Tree calls it with the item and the item's
state, which tells you whether a branch is opened and how deep the item sits
in the tree.

When you use `renderLabel`, items don't need a `label` field. Tree still reads
the fields defined by the `TreeItem` type, such as `id`, `indicator`,
`actions`, and `disabled`, so give your own fields different names. Because
these items have no string `label`, Tree gives them IDs based on their
positions, so `defaultOpen={['Build']}` wouldn't open anything. To open or
mark items by name, set an `id` on each one.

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

The indicator is the icon beside each label that shows whether a branch is
opened or closed. To change it for every row, set the `indicator` prop on
Tree. To use a different icon for each state, pass an object with a `closed`
icon and an `open` icon. To give a specific row its own icon, such as a file
icon for a leaf, set `indicator` on that item.

The folder and file shapes in this example are custom icons, each wrapped in
an `Icon`, such as `<Icon shape="folder-close" />`. A row action takes a
custom shape name directly, such as `icon: 'folder-close'`. See the
[Adding and replacing icons](./icon.md#adding-and-replacing-icons) section of
the Icon docs for more information on custom icons.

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

By default, the indicator is a chevron, as in the first tree of this example.
Tree has two other built-in shapes, `triangle` and `plus`, shown in the second
and third trees. To put the indicator after the label instead of before it,
set `indicatorPlacement="end"`, as the third tree does. Leaves keep space for
an indicator even when they don't show one, so labels at the same level line
up.

The `indicator` prop accepts a `TreeIndicator` value, in one of three forms:
a built-in shape name (`chevron`, `triangle`, or `plus`), a node such as
`<Icon shape="file" />` to show the same icon in every state, or a
`{ closed, open }` object with a node for each state. To use a custom icon,
pass it as a node; a custom shape name on its own isn't accepted. Expander's
`indicator` prop accepts the same values.

To choose each row's indicator based on the item or its state, use the
`renderIndicator` function. It behaves similarly to the `renderLabel`
function, which the [Rendering labels](#rendering-labels) section describes,
and receives the same two arguments.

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

## Setting row size and shape

The `size` prop sets the text size and line height of every row. Set it to
`small`, `medium`, or `large` to use Anta's matching text sizes. Without
`size`, rows inherit the typography of the text around the tree.

Row corners follow your theme's default radius. Without a theme, rows have a
4 px radius, the same as Button. See our [Theming](../theming.md) docs to read more
about themes in Anta.

To change the corners in any theme, set the `round` prop. On its own, `round`
gives rows a pill shape. You can also pass a number of pixels or a CSS length
for a custom radius, or `0` for square corners.

```tsx
<>
  <Tree aria-label="Small build checks" items={items} size="small" round current="Tests" />
  <Tree aria-label="Medium build checks" items={items} size="medium" current="Tests" />
  <Tree aria-label="Large build checks" items={items} size="large" round={6} current="Tests" />
</>
```

<a id="add-actions-and-a-context-menu"></a>

## Actions and menus

Actions are buttons for commands that apply to one row, such as copying a
file's path. To add them, set the `actions` field on an item. Give each action
an `icon` and a `label`. The button shows only the icon, and screen readers
announce the label. To show the label as text when someone hovers over
or focuses the button, add a `tooltip`.

Actions stay hidden until someone hovers over or focuses the row. On touch
screens, they're always visible. To reach the first action with the keyboard,
press Right from an opened branch or a leaf.

To add a menu that every row shares, place a `Menu` component with the `context`
prop immediately after `Tree`. You can open the menu by
right-clicking a row, by pressing Shift+F10 or the Menu key, or by clicking
an action button that has `opensMenu`. Before the menu opens, Tree calls
`onItemMenu` with the row's ID, which determines what the menu shows.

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

### Aligning row actions

By default, actions sit right after the label. To line them up at the end of
each row instead, set `actionsPlacement="end"`. Selecting the empty space
next to the actions opens or closes the branch.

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

### Deferring opening the menu

By default, a context menu opens as soon as `onItemMenu` is called, so it
shows your last render's items. If those items depend on the row, such as a
value to copy, the menu can open with the previous row's content still in it,
and a quick selection can act on the wrong row. The menu in the
[Actions and menus](#actions-and-menus) example avoids this by looking up the
row only when someone selects a command.

To make the menu wait, pass the `deferItemMenu` prop. Tree then calls
`onItemMenu` with a `request` value. Render that row's commands and pass the
same value to `data-menu-ready` on `Menu`, and the menu opens once the two
values match. A newer request replaces a waiting one.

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

## Controlling open branches

When your application needs to decide which branches are opened, for example
to add a **Close all** button, pass the IDs of the opened branches to the
`open` prop. These are the same IDs that `defaultOpen` uses, which the
[Item IDs](#item-ids) section describes.

With `open` set, Tree shows exactly those branches as opened and never changes
them on its own. Instead, each click or key press that would open or close a
branch calls `onStateChange` with a request. The request has these fields:

- `ids`: the items to open or close, starting with the item that was
  requested.
- `state`: `'open'` or `'closed'`.
- `scope`: `'subtree'` when the request comes from Alt+click or Alt+Enter,
  and `'item'` otherwise.
- `next`: the opened IDs after this request, based on the last render.
- `prev`: the opened IDs at the last render.

To update your list, pass it and the request to the `applyOpenRequest`
function. It adds or removes only the IDs in the request's `ids`. This is
safer than setting `open` to the request's `next` value. Two requests can
arrive before your next render, and both carry the same `prev`, so setting
`open` to `next` would drop the first request.

```tsx
import { Tree, applyOpenRequest } from '@antadesign/anta/bundle'

<Tree
  aria-label="Test runs"
  items={items}
  open={open}
  onStateChange={(_event, detail) => setOpen(current => applyOpenRequest(current, detail))}
/>
```

You can also stop a branch from opening or closing. How you do this depends
on who applies the request. Without the `open` prop, Tree applies each request
itself, so call `event.preventDefault()` in `onStateChange`. With the `open`
prop, leave the request out of your list.

Alt+click and Alt+Enter open or close a branch together with every branch
inside it. For this `subtree` request, `ids` lists the branch and every
branch below it in `items`, skipping disabled branches and their descendants.
A branch with `children: []` is included, but the branches inside it that
haven't loaded yet aren't. Without the `open` prop, Tree applies these IDs
for you. With the `open` prop, you apply them. If the whole subtree should
stay opened, also add the branches you load later.

### Load children on demand

When a branch's children come from a server, give the branch an empty
`children: []` array until they arrive, so it shows as a branch. Load its
children when it opens. In this example, `onStateChange` starts each load.

Keep track of the IDs you've requested, so that reopening a branch reuses a
load that's in progress or finished instead of starting a new one. If a load
fails, remove its ID, so the branch tries again the next time it opens. The
**Close all** button sets `open` to an empty list.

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

To highlight an item, such as a search match, pass its ID to the `current`
prop. A row is visible only when all of its ancestors are opened, so add their
IDs to `open` as well. When `current` changes, Tree scrolls the row into view
without moving focus. Someone typing in a search field can keep typing.

To find an item's ancestors, use the `treeSearch` function. Each match it
returns includes an `ancestors` list, outermost first. To look up any item
this way, search by ID:

```tsx
const [match] = treeSearch(items, id => id === target, { getText: item => item.id })
setOpen(open => [...new Set([...open, ...(match?.ancestors ?? [])])])
```

If Tree generated every ID on the path, you can also read the ancestors from
the ID itself: they're the parts before each `/`. For example, the ancestors
of `src/ledger/transfer.ts` are `src` and `src/ledger`. This doesn't work for
IDs you set yourself.

To move keyboard focus to a visible item, pass `{ id, n }` to the
`focusRequest` prop. To focus the same item again later, change `n`. Tree
doesn't scroll or move focus on its first render. It responds only when
`current` or `focusRequest` changes after that.

## Search

To let people search a tree, put a `TreeSearchBar` component before it. This
example uses a `Box` to space the two. Find the matches with the `treeSearch`
function, which returns them in the order they appear in the tree, including
matches inside closed branches. To reveal a match, add its `ancestors` to
`open` and pass its `id` to `current`. To mark the matching text in each
label, use the `treeHighlight` function.

In the search field, people can press Enter for the next match, Shift+Enter
for the previous match, or Escape to clear the field. They can also select
**Next match** or **Previous match**.

`treeSearch` always returns every match. If you use your own search that
stops early, for example at a result limit, set the `partial` prop on
`TreeSearchBar` so the count reads like `120+ matches`. Inspector shows a
count like this too, as its [Search results](./inspector.md#search-results)
section describes.

A string query matches literal text and ignores case. For other kinds of
matching, pass a `RegExp` or a function. To skip searching, for example when
someone has typed a pattern that isn't valid, pass `null`. `treeSearch`
returns an empty array for `null` and for an empty string.

By default, `treeSearch` searches string labels. To search a different field,
or to give it the text of a label written in JSX, pass a `getText` function.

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

Pass a matcher function when you want to decide what counts as a match. This
example matches file extensions. Enter `ts` or `md` in its search field to
find the files of that type.

```tsx
const extension = query.trim().replace(/^\./, '')
const matcher = extension ? (name: string) => name.endsWith(`.${extension}`) : null
const matches = treeSearch(items, matcher)
// Use treeHighlight(name, matcher) to mark the matching labels.
```

`treeSearch` covers only the data you've passed to `items`, so it can't find
children that haven't loaded yet. To search data that loads on demand, search
on the server. Then load the branches that lead to the match before you
reveal it. To search Inspector data instead, see the Inspector page's
[Search a value](./inspector.md#search-a-value) section.

<a id="keyboard-accessibility"></a>

## Keyboard and accessibility

Give each tree an `aria-label`, so people using a screen reader can tell what
the tree contains. Screen readers announce each item's label, its level, and
whether it's opened or closed.

Press Tab to move focus into the tree, then use the arrow keys to move between
visible rows. When focus leaves the tree and comes back, it returns to the row
that was last active.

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

When focus is on a row's actions, press Right and Left to move between them.
To return to the row, press Escape, or press Left on the first action. Down
and Up move to the next or previous row, and Enter or Space activates the
focused action.

When someone activates a leaf by clicking it or pressing Enter or Space, Tree
calls the item's `onClick` handler, if it has one. Disabled items can still
receive focus, but they can't be activated, opened, or closed.

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | readonly TreeItem[] \| readonly TreeRenderData[] | — | Nested data. Supply a `label` for each item or pass `renderLabel`. [Rendering labels](./tree.md#rendering-labels) |
| `actionsPlacement?` | 'start' \| 'end' | 'start' | Place row actions after the label or at the end of the row. |
| `aria-label?` | string | — | Accessible name. Give every tree one. |
| `current?` | string | — | The current item, such as a search match: it's marked `data-current` and scrolled into view after rendering, without moving focus or the keyboard's cursor. The first render doesn't scroll; only a change does. |
| `defaultOpen?` | string[] | — | IDs of items to reveal on first render. Tree opens their ancestors and any listed items that can open. |
| `deferItemMenu?` | boolean | — | Opens the context menu only after your `<Menu context>` confirms it has rendered that item's commands. [Deferring opening the menu](./tree.md#deferring-opening-the-menu) |
| `focusRequest?` | — | — | Moves focus to an item and scrolls it into view. Pass `{ id: string; n: number }`; a new `n` repeats the request, so the same item can be focused again. The first render never focuses; only a change does. The item must be shown: every ancestor open. |
| `indicator?` | TreeIndicator | 'chevron' | The open/closed indicator for every item that can open. |
| `indicatorPlacement?` | 'start' \| 'end' | 'start' | Put the indicator before the label or after it. |
| `onItemMenu?` | (event, detail) => void | — | Fired when a context menu opens on an item, with that item's ID. [Actions and menus](./tree.md#actions-and-menus) |
| `onStateChange?` | (event, detail) => void | — | Fired before items open or close, with the requested change. [Controlling open branches](./tree.md#controlling-open-branches) |
| `open?` | string[] | — | Controlled open items, by ID. Tree shows exactly these as open and reports each request through `onStateChange`. `[]` is controlled with nothing open. [Controlling open branches](./tree.md#controlling-open-branches) |
| `renderIndicator?` | (item, state) => ReactNode | — | Replaces each row's indicator. |
| `renderLabel?` | (item, state) => ReactNode | — | Renders each row's label from the item and its state. |
| `round?` | boolean \| number \| string | — | Rounds each row into a pill. Pass a number in pixels or a CSS length for a custom radius. |
| `size?` | 'small' \| 'medium' \| 'large' | — | Sets the text size and line height for all rows. Omit to inherit them. |

### TreeItemState

The item state that `renderLabel` and `renderIndicator` receive as their
second argument.

| Field | Type | Default | Description |
|------|------|---------|-------------|
| `depth` | number | — | 0 for top-level items. |
| `open` | boolean | — | The item is open. Always false for a leaf. |

### TreeIndicator

The values that the `indicator` prop accepts, both on Tree and on each item:

- `chevron`, `triangle`, or `plus`: a built-in shape.
- Any node, such as `<Icon shape="file" />`, shown in every state.
- `{ closed, open }`: a node for each state.

On a leaf, only a node renders, such as a file icon.

### TreeStateChangeDetail

The request that `onStateChange` receives. You can read how to use it in the
[Controlling open branches](#controlling-open-branches) section.

| Field | Type | Default | Description |
|------|------|---------|-------------|
| `ids` | string[] | — | The ids this request opens or closes, the requested item first. |
| `next` | string[] | — | The requested open ids, from the open ids of the last render. |
| `prev` | string[] | — | The open ids of the last render. |
| `scope` | 'item' \| 'subtree' | — | `'subtree'` for Alt+click and Alt+Enter, else `'item'`. |
| `state` | 'open' \| 'closed' | — | What the request asks `ids` to become. |

### TreeItemMenuDetail

The details that `onItemMenu` receives. You can read when Tree calls it in
the [Actions and menus](#actions-and-menus) section.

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
buttons. You can read how to connect it to Tree in the [Search](#search)
section.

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
| `applyOpenRequest(open, request)` | `string[]` | Applies a request's `ids` and `state` to a list of opened IDs. It also works with Inspector's path keys. For an example, see [Controlling open branches](#controlling-open-branches). |
| `treeSearch(items, query, options?)` | `TreeSearchMatch[]` | Finds the items whose text matches `query`, in the order Tree shows them with every branch opened. `query` is a string, a `RegExp`, a function that receives each item's text, or `null`. Pass `options.getText` to choose each item's text. For an example, see [Search](#search). |
| `treeHighlight(text, query)` | Node | Wraps each match of `query` in `text` in `<mark>`. Returns `text` unchanged when nothing matches. |

### TreeSearchMatch

One match that `treeSearch` returns.

| Field | Type | Default | Description |
|------|------|---------|-------------|
| `ancestors` | string[] | — | The ids of the items above it, outermost first. Open them to show the match. |
| `id` | string | — | The item's id. |

## Web component

To build a tree in HTML without the JSX component, use the `a-tree` and
`a-tree-item` elements, and put each branch's child items in an `a-tree-group`
element. To let the element open and close a branch on its own, set the
branch's `default-state` attribute to `open` or `closed`. If your application
controls the branch, use the `state` attribute instead. Leave out both
attributes for a leaf.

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

In this markup, `tabindex="0"` on `a-tree` makes the tree itself the Tab
stop. The JSX component works differently: it moves `tabindex="0"` to the
active item.

To size the rows, set the `size` attribute on `a-tree` to `small`, `medium`,
or `large`. For pill-shaped rows, add the `round` attribute.

Put a row's buttons inside an `a-tree-actions` element, as a child of
`a-tree-row`. Give each button `tabindex="-1"`, so people reach it with the
arrow keys instead of Tab. To give a native `button` the same styling and size
as a JSX Tree action, add the `data-anta` attribute. To place the buttons at
the end of the row, set `actions-placement="end"` on `a-tree`.

```html
<a-tree-actions>
  <button type="button" data-anta priority="tertiary" tabindex="-1" aria-label="New file">
    <a-icon shape="plus" aria-hidden="true"></a-icon>
  </button>
</a-tree-actions>
```

To make an action open the `<a-menu context>` that follows the tree, add the
`data-opens-menu` attribute to the button. Also set `aria-haspopup="menu"`, so
screen readers announce that the button opens a menu.

```html
<button type="button" data-anta priority="tertiary" tabindex="-1"
  aria-label="More actions" aria-haspopup="menu" data-opens-menu>
  <a-icon shape="more" aria-hidden="true"></a-icon>
</button>
```

To disable a row, set both the `disabled` and `aria-disabled="true"`
attributes on its `a-tree-item`.

The HTML and JSX versions treat closed branches differently. An HTML tree
hides a closed branch's descendants with CSS, so they keep their state. The
JSX component removes them from the page when the branch closes. If
descendants need to keep state, store it in your application.

Subtree requests skip every disabled item and its descendants. If an update
hides or removes the active item, its nearest remaining ancestor becomes
active instead. If focus was inside the tree, it moves to that ancestor too.

If you register elements individually instead of loading them all, also
register `a-button`, `a-icon`, and `a-tooltip` for JSX row actions.

The elements send these events when people interact with the tree:

| Event | Fired on | Detail | Sent when |
| --- | --- | --- | --- |
| `statechange` | `a-tree-item` | `{ next, prev, scope }` | When an item is asked to open or close. Cancelable. |
| `activate` | `a-tree-item` | | When a leaf is activated. |
| `itemstatechange` | `a-tree` | `{ id, next, prev, scope }` | Before the item's own `statechange`. Cancel it to prevent the request. |
| `itemactivate` | `a-tree` | `{ id }` | When a leaf emits `activate`. |
| `navigate` | `a-tree` | `{ id }` | When navigation moves to another item. Bubbles. |
| `itemmenu` | `a-tree` | `{ id, request }` | When the tree requests a context menu. Includes `request` when using `data-defer-menu`. |

To handle an item's `itemstatechange` and `itemactivate` events on `a-tree`,
give the item an `item-id` attribute.

To focus an item, set `data-focus="<item-id>#<n>"` on `a-tree`. To scroll an
item into view without moving focus, set `data-reveal="<item-id>#<n>"`. Both
attributes take effect only when they change after the tree is added to the
page.

To make the context menu wait for its contents, as `deferItemMenu` does in
JSX, set `data-defer-menu` on `a-tree`. Read the `request` from the
`itemmenu` event. When the menu's contents are ready, set `data-menu-ready`
on the `a-menu` that follows the tree to the same value. You can read why
this is needed in the
[Deferring opening the menu](#deferring-opening-the-menu) section.

## Styling

Give Tree a `className` so your CSS applies only to that tree. You can then
style the tree's parts by selecting these elements:

- `a-tree-row`: set `padding-inline-start` to change the padding at the start
  of each row, which is the left side in a left-to-right layout.
- `a-tree-value`: set `color` to change the label color without changing the
  indicator or the actions.
- `a-tree-group`: change the indent at each level.
- `a-tree-indicator` and `a-tree-actions`: style the indicator and the row's
  actions.

To style the current row, select `[data-current] > a-tree-row`. To style
branches by state, or the active item, use `:state(open)`, `:state(closed)`,
or `:state(active)` on `a-tree-item`.

Anta's styles sit in cascade layers, so any CSS you write outside a layer
overrides them without `!important`. You can read more about this in the
[Cascade layers](../install-config.md#cascade-layers) section of Install and configure.

This example gives the tree `className="tree-compact"`. Its CSS uses that
class to set a smaller font size, indent each level by `1em`, remove the
rows' vertical padding, add padding at the start of each row, and color the
labels of enabled items.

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
