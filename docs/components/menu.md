# Menu

`Menu` presents actions or choices from a trigger. Use it for actions on a
file, display settings, or a context menu in a log viewer.

## Dropdown from a button

Place `Menu` immediately after a focusable trigger. Give the trigger a visible
label or an accessible name and add `aria-haspopup="menu"` to identify its popup.
Open **Actions** to see items with icons, shortcut hints, and a destructive action.
`kbd` displays a shortcut hint. Your application handles the shortcut.

Selecting an item calls its `onSelect` handler and closes the menu by default.
Give each item a `value` to share one handler across several actions. Press
Escape or select outside the menu to dismiss it without choosing an item.

```tsx
const onSelect = (_event, { value }) => runAction(value)

<Button aria-haspopup="menu">Actions</Button>
<Menu>
  <MenuItem icon="edit" label="Edit" kbd="⌘E" value="edit" onSelect={onSelect} />
  <MenuItem icon="copy" label="Duplicate" kbd="⌘D" value="duplicate" onSelect={onSelect} />
  <MenuItem icon="download" label="Export" value="export" onSelect={onSelect} />
  <MenuSeparator />
  <MenuItem tone="critical" icon="trash" label="Delete" kbd="⌘⌫" value="delete" onSelect={onSelect} />
</Menu>
```

## Tone

`tone` colors the row's content, interaction fills, and selection indicator.
Use `critical` for a destructive action such as **Delete**. Omit `tone` for a
neutral row or pass a CSS color to match a category. Both named and custom
tones adapt to the current color scheme.

`toneScope="selected"` colors a selected row's background and selection
indicator where present. Labels, hints, and ordinary icons keep their neutral
colors. Try the [selected row styles](#selected).

```tsx
<Menu>
  <MenuItem label="Neutral" />
  <MenuItem tone="brand" icon="sparkles" label="Brand" />
  <MenuItem tone="info" icon="info" label="Info" />
  <MenuItem tone="success" icon="circle-check" label="Success" />
  <MenuItem tone="warning" icon="warning-triangle" label="Warning" />
  <MenuItem tone="critical" icon="trash" label="Critical" />
</Menu>
```

## Placement

`placement` sets the preferred side and alignment. The default `bottom-start`
aligns the menu to the start edge of the trigger. Use `-end` to align the far
edge or omit the suffix to center it. Use `left` or `right` to open beside a
trigger. The menu can flip to the opposite side when space is limited.

```tsx
const placements = ['bottom-start', 'bottom-end', 'top-start', 'top-end'] as const

function PlacementExamples() {
  return placements.map((placement) => (
    <div key={placement}>
      <Button>{placement}</Button>
      <Menu placement={placement}>
        <MenuItem label="One" />
        <MenuItem label="Two" />
      </Menu>
    </div>
  ))
}
```

The menu aligns to the trigger's border box by default. A custom trigger can
implement `getAnchorRect(): DOMRect` to supply a different box. `Input` uses
that method to align the menu to the field itself when there is a label or hint.

## Open at the pointer

Pass `context` to show actions at the pointer when someone opens the trigger
region's context menu. Use `coord` on a regular click-triggered menu to position
it at the pointer too.

```tsx
<div className="canvas">Right-click the log preview</div>
<Menu context>
  <MenuItem icon="link" label="Share log" onSelect={share} />
  <MenuItem icon="copy" label="Copy moment" onSelect={copy} />
</Menu>
```

## Submenus

Set `submenu` on a `MenuItem` and nest a `Menu` inside it to group related
actions under one choice. The parent gets a chevron and `aria-haspopup="menu"`.
Use `iconTrailing` to replace the chevron. Choosing the parent opens its
submenu. The leaf item's own `onSelect` handles a selection.

Submenus can open with the keyboard, on click or tap, and after a short hover
delay. Set `nohover` on the nested `Menu` to disable hover opening. Moving the
pointer away leaves an open submenu in place. Opening a sibling closes the
previous branch and its descendants. A submenu opens beside its parent item
and flips to the other side if needed.

Open **More**, **View**, **Columns**, and **Visible columns** to see a
submenu with controls. Select **Only** to keep one column visible, or use
**Select all** to toggle every column. The submenu stays open so you can
make several changes.

```tsx
const COLUMNS = ['Name', 'Status', 'Owner', 'Created', 'Modified']
const [on, setOn] = useState(() => Object.fromEntries(COLUMNS.map((c) => [c, true])))
const allOn = COLUMNS.every((c) => on[c])
const someOn = COLUMNS.some((c) => on[c])
const only = (c) => setOn(Object.fromEntries(COLUMNS.map((k) => [k, k === c])))
const toggle = (column) => setOn((previous) => ({ ...previous, [column]: !previous[column] }))
const toggleAll = () => setOn((previous) => {
  const next = !COLUMNS.every((column) => previous[column])
  return Object.fromEntries(COLUMNS.map((column) => [column, next]))
})

<Button>More</Button>
<Menu>
  <MenuItem icon="edit" label="Rename" />
  <MenuItem label="Move to" submenu>
    <Menu>
      <MenuItem icon="folder-open" label="Projects" />
      <MenuItem icon="folder-open" label="Archive" />
    </Menu>
  </MenuItem>
  <MenuItem label="View" submenu>
    <Menu>
      <MenuItem label="Columns" submenu>
        <Menu>
          <MenuItem label="Visible columns" submenu>
            <Menu>
              <div class="menu-check-row" data-menu-open>
                <Checkbox
                  className="menu-check"
                  label="Select all"
                  checked={allOn ? true : someOn ? 'indeterminate' : false}
                  onStateChange={toggleAll}
                />
              </div>
              <MenuSeparator />
              {COLUMNS.map((c) => (
                <div class="menu-check-row" data-menu-open key={c}>
                  <Checkbox className="menu-check" label={c} checked={on[c]} onStateChange={() => toggle(c)} />
                  <Button priority="tertiary" size="small" onClick={() => only(c)}>Only</Button>
                </div>
              ))}
            </Menu>
          </MenuItem>
        </Menu>
      </MenuItem>
    </Menu>
  </MenuItem>
</Menu>
```

## Groups

Wrap related items in a `MenuGroup` with a `label` to give the group a heading.
Arrow keys move between items across groups and skip the headings.

Use an empty `MenuSeparator` to divide items. Give it text for a status such
as **No results**. Assistive technology announces changes to that status
politely.

```tsx
<Menu>
  <MenuGroup label="Sort by">
    <MenuItem icon="check" label="Name" />
    <MenuItem label="Date modified" />
  </MenuGroup>
  <MenuSeparator />
  <MenuGroup label="Show">
    <MenuItem label="Hidden files" data-menu-open />
  </MenuGroup>
</Menu>
```

## Pinned header and footer

Use the `header` and `footer` slots to keep a field or action visible while
menu items scroll. Wrap each region in `a-menu-header` or `a-menu-footer` for
the standard spacing. Put a `MenuSeparator` in the footer slot to pin the
divider with the footer. For a composed Select, the same slots accept
`a-select-header` and `a-select-footer`.

```tsx
<Button>Filter</Button>
<Menu inset={8}>
  <a-menu-header slot="header" data-menu-open>
    <Input size="small" placeholder="Filter…" aria-label="Filter items" />
  </a-menu-header>
  <MenuItem label="Design" />
  <MenuItem label="Engineering" />
  <MenuSeparator slot="footer" />
  <a-menu-footer slot="footer">
    <MenuItem icon="x" label="Clear filters" data-menu-open />
  </a-menu-footer>
</Menu>
```

## Custom content and the close behavior

Selecting a `MenuItem` closes the menu by default. Put `data-menu-open` on
each item people should be able to choose while the menu stays open.
Custom controls, such as `Slider`, leave it open. Put `data-menu-close` on an
action such as **Done** to dismiss the menu from inside a custom region.

Menu checks the target and its ancestors for these rules. The closest
applicable marker takes precedence. To veto a requested open or close,
[cancel the state-change event](#controlled-and-uncontrolled-menus).

```tsx
<Button>Settings</Button>
<Menu>
  <MenuItem label="Profile" onSelect={openProfile} />
  <MenuItem label="Notifications" data-menu-open onSelect={toggleNotifications} />
  <MenuSeparator />
  <div data-menu-open className="zoom">
    <Slider label="Zoom" size="small" defaultValue={50} valueSuffix="%" trackClick="jump" />
    <Button data-menu-close size="small">Done</Button>
  </div>
</Menu>
```

## Inside a clickable row

Menu contains clicks on its action items. To keep opening the menu from also
activating an enclosing row, stop propagation on the trigger. Try **File actions**
and select **Rename**. The row counter only changes when you activate the row itself.

Pass `stopPropagation` to contain clicks on other menu content, including links
and custom controls. Pass event names such as `"click pointerdown"` to contain
additional events.

```tsx
<div className="row" onClick={openRow}>
  <span>Quarterly report.pdf</span>
  <Button
    icon="dots-vertical"
    aria-label="File actions"
    onClick={(e) => e.stopPropagation()}
  />
  <Menu>
    <MenuItem icon="edit" label="Rename" onSelect={rename} />
    <MenuItem icon="copy" label="Duplicate" onSelect={duplicate} />
    <MenuSeparator />
    <MenuItem icon="trash" tone="critical" label="Delete" onSelect={confirmDelete} />
  </Menu>
</div>
```

## Links

Pass `href` when an item should navigate or download a file. The row renders
a native link and supports browser actions such as opening a new tab and copying
its address. It still participates in menu navigation and calls `onSelect`
alongside navigation.

Use `target` and `rel` as you would on a link. Pass `download` to use the
resource's filename or give it a string to suggest a filename. Set `selected`
to mark the current link with `aria-current`. Set `disabled` to remove its
navigation target. Link rows support the same browser actions as
[Button links](./button.md#link-mode).

```tsx
<Button>Resources</Button>
<Menu>
  <MenuItem icon="file" label="Documentation" href="/menu/" target="_blank" iconTrailing="external-link" />
  <MenuItem icon="download" label="Download menu guide" href="/menu/" download="menu-guide.html" />
  <MenuSeparator />
  <MenuItem icon="settings" label="Preferences" onSelect={openPrefs} />
</Menu>
```

## Selected

Use `selected` to show the current choice. A plain item uses a persistent
background tint. Add a `selectionIndicator` when the row should expose its
checked state. Open **Display settings** to try each style.

- Use `radio` for one choice within a group or `check` for a checkmark alongside
  the selected background.
- Use `checkbox` for independent choices.
- Use `switch` for a setting that takes effect immediately. Toggling it keeps
  the menu open.

The row carries `aria-checked` and receives focus. The indicator is decorative.
The example puts `data-menu-open` on each choice so you can compare styles
without reopening the menu. Use [Select](./select.md) when you want a field that
manages and summarizes choices.

```tsx
import { useState } from 'preact/hooks'
import { Button, Menu, MenuGroup, MenuItem } from '@antadesign/anta'

const rowProps = { tone: 'brand', toneScope: 'selected', 'data-menu-open': '' } as const

export default function MenuSelectionDemo() {
  const [sort, setSort] = useState('Relevance')
  const [layout, setLayout] = useState('List')
  const [density, setDensity] = useState('Comfortable')
  const [archived, setArchived] = useState(true)
  const [notifications, setNotifications] = useState(true)

  const groups = [
    { label: 'Sort by', indicator: undefined, options: ['Relevance', 'Newest'], value: sort, setValue: setSort },
    { label: 'Layout', indicator: 'radio', options: ['List', 'Grid'], value: layout, setValue: setLayout },
    { label: 'Density', indicator: 'check', options: ['Comfortable', 'Compact'], value: density, setValue: setDensity },
  ] as const

  return (
    <>
      <Button>Display settings</Button>
      <Menu>
        {groups.map(({ label, indicator, options, value, setValue }) => (
          <MenuGroup key={label} label={label}>
            {options.map((option) => (
              <MenuItem
                key={option}
                {...rowProps}
                label={option}
                selectionIndicator={indicator}
                selected={value === option}
                onSelect={() => setValue(option)}
              />
            ))}
          </MenuGroup>
        ))}
        <MenuGroup label="Options">
          <MenuItem
            {...rowProps}
            selectionIndicator="checkbox"
            label="Show archived"
            selected={archived}
            onSelect={() => setArchived((value) => !value)}
          />
          <MenuItem
            {...rowProps}
            selectionIndicator="switch"
            label="Notifications"
            selected={notifications}
            onSelect={() => setNotifications((value) => !value)}
          />
        </MenuGroup>
      </Menu>
    </>
  )
}
```

## Badges, counters, and hints

Add a small `Tag` as a child of a labeled `MenuItem` to show a badge or count.
The tag sits between the label and any shortcut hint or trailing icon.
Use `hint` for supporting text under the label, such as **Read-only**.

```tsx
<Button>Folders</Button>
<Menu>
  <MenuItem icon="folder-open" label="Active" hint="12 open items"><Tag size="small" tone="info">12</Tag></MenuItem>
  <MenuItem icon="folder-close" label="Archived" hint="Read-only" />
  <MenuItem icon="trash" label="Trash"><Tag size="small">3</Tag></MenuItem>
</Menu>
```

## MenuItemCopy

Use `MenuItemCopy` for a clipboard action in a menu such as **Share**. Pass
`copy` for a string, `copyNode` for content from a DOM region, or `copyUrl`
for the current URL. The menu stays open to show the copy result.

Use `iconPlacement="trailing"` to show the feedback icon at the end of the row.
Set `iconPlacement="none"` to show a separate confirmation near the pointer.
`onCopied(ok)` reports whether the copy succeeded.

```tsx
<Button icon="share" iconTrailing="chevron-down" label="Share" />
<Menu>
  <MenuItemCopy copy={pageUrl} label="Copy link" kbd="⌘C" />
  <MenuItemCopy copy={embedHtml} icon="braces" label="Copy embed" />
  <MenuSeparator />
  <MenuItem icon="external-link" label="Open in new tab" href="/menu" target="_blank" />
</Menu>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children?` | ReactNode | — | Item content. With `label` set, children are extra content — most notably the nested `<Menu>` for a submenu parent. |
| `copiedLabel?` | string | Copied | Text in the successful no-icon confirmation. |
| `copy?` | string | — | Text copied to the clipboard on activation. |
| `copyNode?` | boolean \| string | — | Copy a DOM node as rich text (`text/html`) + plain text. `true` copies the nearest ancestor marked `data-copy-source`; a string is a CSS selector for an ancestor region (`closest`). The copy control is stripped from the copied output. |
| `copyUrl?` | true | — | Copy the current page URL (`location.href`). |
| `copyWithUrl?` | boolean | — | Prefix the copied text with `// URL: <current page URL>`. |
| `disabled?` | boolean | — | Disable the item: greyed out, not focusable for activation, no close. A disabled link also drops its `href`, so it can't navigate. |
| `hint?` | ReactNode | — | Secondary text under the label — explanatory copy, like `RadioGroup`'s option `hint`. Requires `label` (it stacks in a column beneath it). Muted (`--text-3`) and tracks the row's `tone`. A string, or any node. |
| `icon?` | IconShape | — | Leading icon shape. |
| `iconPlacement?` | 'leading' \| 'trailing' \| 'none' | 'leading' | Where the copy glyph sits relative to the label — or `'none'` to omit it. Without a glyph, a successful copy shows a confirmation label near the pointer and leaves the row unchanged. |
| `iconTrailing?` | IconShape | — | A trailing icon. On a `submenu` item this **overrides** the default chevron (omit it to keep the chevron); on a normal item it's the trailing glyph (omit for none). |
| `indeterminate?` | boolean | — | Only meaningful with `selectionIndicator="checkbox"`: render the box in the mixed state (`aria-checked="mixed"`) — e.g. a "Select all" row when some but not all of its options are selected. |
| `indicator?` | React.ReactNode | — | Replace the built-in selection-indicator *visual* with your own node, rendered at the **leading** edge (where the checkbox / radio sit). Pair with `selectionIndicator` to keep the semantics — the row stays the control and carries `role` + `aria-checked`; only the drawn mark changes. Suppresses the built-in checkbox / radio and the trailing `check` glyph. The node is made passive (aria-hidden, no pointer events) so the row receives the click. |
| `kbd?` | string | — | Trailing shortcut hint, e.g. `"⌘E"`. Anta translates it to `aria-keyshortcuts` and hides the visual glyphs from assistive technology. Use `+` within a chord and spaces between shortcuts (`"⌘K ⌘S"` becomes `"Meta+K Meta+S"`). Pass `aria-keyshortcuts` to override the translation. This does not bind the shortcut. |
| `label?` | ReactNode | — | The item's text. Usually a string, but any node is accepted — e.g. a filtered `Select` bolds the matched substring. Omit and pass `children` for richer content. |
| `onCopied?` | (ok) => void | — | Fires after the copy attempt with whether it succeeded. |
| `onCopyRequest?` | () => void | — | Refresh a dynamic `copy` value before activation. Set the new string in application state so the next render updates `copy`. Return values are ignored. Fires on pointerdown and Enter/Space keydown. |
| `onMouseDown?` | (event) => void | — | Raw `mousedown` on the row. Mainly to `preventDefault()` so the row doesn't take focus on a mouse press — e.g. a combobox option keeping focus in its input field while the click still selects. |
| `onSelect?` | (event, detail) => void | — | Activation handler — fires when *this* item is chosen (click / Enter / Space), unless it's `disabled`. It does **not** fire for a submenu parent (clicking that opens the flyout, which isn't a selection) nor for a selection bubbling up from a nested submenu. On a link item it fires alongside the navigation. Receives the event plus a `{ value, label }` detail. |
| `role?` | string | — | ARIA role override. Defaults to the role implied by `selectionIndicator` (`menuitem` / `menuitemcheckbox` / `menuitemradio`); set it to reparent the row under a different container role — e.g. `option` inside a `listbox`. |
| `selected?` | boolean | — | Mark the item as selected. On a plain row (no `selectionIndicator`) this is a persistent background tint, the same resting fill a pressed row shows — also the way to flag the current page on a link item. On a checkable row (`selectionIndicator` set) it instead drives the indicator and the row's `aria-checked`. |
| `selectionIndicator?` | 'checkbox' \| 'radio' \| 'check' \| 'switch' | — | Turn the row into a checkable item, driven by `selected` (the row stays the control and carries `aria-checked`): - `'checkbox'` → `role="menuitemcheckbox"`, a leading passive `<a-checkbox>` (before `icon`); the tint is dropped (the box carries state). - `'radio'` → `role="menuitemradio"`, a leading passive `<a-radio>`; tint dropped. - `'check'` → `role="menuitemradio"`, a trailing check glyph on the selected row *and* the background tint (the canonical single-select look). - `'switch'` → `role="menuitemcheckbox"`, a trailing passive `<a-switch>`; selecting the row keeps its menu open. Omit for a plain row (the default). |
| `submenu?` | boolean | — | Marks this item as a submenu parent: adds the trailing chevron and `aria-haspopup="menu"`. Nest the flyout as a `<Menu>` child. |
| `tone?` | 'neutral' \| 'brand' \| 'info' \| 'success' \| 'warning' \| 'critical' \| (string & {}) | neutral | Semantic tone — colors the label, icon, hover/selected tint, and selection indicator. A named tone, or any literal CSS color (`'#ff1493'`, `'rebeccapurple'`) for a one-off custom tone whose hue + chroma are kept while the lightness is pinned to match the brand text. `critical` is the destructive action; `neutral` (the default) is the standard gray. |
| `toneScope?` | 'all' \| 'selected' | 'all' | Apply `tone` to the whole row in every state, or only to the selected background and selection indicator where present. In `selected` scope, the label, hint, and ordinary icons keep their neutral colors. |
| `value?` | string \| number | — | An opaque value identifying this item, handed back in `onSelect`'s detail so a shared handler can tell which row was chosen without a per-item closure. |

## Keyboard

Press Enter or Space on the trigger to open the menu and
focus its first item.

- Press ↑ or ↓ to move between items. Focus wraps and
  skips separators, headings, and disabled items.
- Press Home or End to move to the first or last item.
- Type a label's first letters to move to a matching item.
- Press → or Enter on a submenu item to open it and focus
  its first item. Press ← to close it and return to the parent item.
- Press Enter or Space to activate the focused item.
- Press Tab or Shift + Tab to cycle through items
  and nested controls. A focused control can use the arrow keys itself.
- Press Escape to close the topmost menu and return focus to its
  parent item or trigger.

<a id="controlled-vs-uncontrolled"></a>

## Controlled and uncontrolled menus

Omit `open` to let the menu manage its own state. Use
`onStateChange(event, { next, prev })` to observe a request to open or close.
In an uncontrolled menu, call `event.preventDefault()` to cancel it. You can
also call `open()`, `close()`, or `toggle()` through a ref.

Pass `open` when your application owns the state. Apply `next` in
`onStateChange` to accept a request. Submenus manage their own open state.
If you replace the trigger as the layout changes, keep the Menu immediately
after the replacement to preserve its open state.

A controlled `context` menu opens at the pointer of its last open request, even
when you set `open` later, for example after asking a worker what the menu
should show. Ignore the request to keep it closed.

| State interface | JSX | Web component |
|---|---|---|
| Uncontrolled | Omit `open`. | Omit `state`. |
| Controlled | Pass a boolean to `open` and handle `onStateChange`. | Set `state` to `"open"` or `"closed"` and listen for `statechange`. |
| Event details | `next` and `prev` are booleans. | `next` and `prev` are `"open"` or `"closed"`. The event can include `coord` and `originEvent`. |

## Menu props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `autoWidth?` | boolean | — | Size the menu to its content instead of flooring its width to the trigger. A root menu is never narrower than its trigger by default; set this for a content menu under a wide trigger (e.g. a calendar below a full-width field) so it wraps its content and left-aligns under the trigger. |
| `children?` | ReactNode | — | The menu's contents: `MenuItem`, `MenuSeparator`, `MenuGroup`, or any custom element. |
| `context?` | boolean | — | Open on right-click (the `contextmenu` event) of the trigger region instead of a left click, positioned at the pointer. |
| `coord?` | boolean | — | Open at the pointer coordinates rather than aligned to the trigger box. Pairs naturally with `context`; on its own it positions a left-click menu at the cursor. |
| `inset?` | number \| string | 4 | Inner inset for the scroll body and named header/footer content. A number is pixels; a CSS length string is used as written. |
| `nohover?` | boolean | — | Submenu-only (a `<Menu>` nested inside a `MenuItem`); ignored on a root menu. Submenus open on hover by default (with intent timing) as well as on click — set `nohover` to make this submenu click-only. Hover-intent is mouse-only regardless: on touch (and pen) a submenu always opens on tap and stays open until dismissed. |
| `offset?` | number | 4 | Gap in pixels between the trigger and the menu. |
| `onactivedescendant?` | (e) => void | — | Combobox-mode cursor report (raw element event). Fires when the active option changes as arrow keys move the cursor while focus stays in a `[data-menu-search]` filter field; `detail.id` is an authored option `id`, or `null`. Built-in Anta Inputs receive the active option through a direct ARIA element relationship; this remains available to custom fields and observers. Passed straight through to the element. |
| `onStateChange?` | (event, detail) => void | — | Fired before the open state changes — on open, and on every dismiss (Esc, outside-click, scroll, selecting an item). `event` is the cancelable `statechange`; `detail.next`/`detail.prev` are the requested/previous open state (booleans). It's the declarative way to observe a menu, and the handler you pair with `open` to drive a controlled menu (apply `detail.next` to `open`). Uncontrolled, `event.preventDefault()` vetoes the transition (e.g. keep the menu open). |
| `open?` | boolean | — | Controlled open state. Omit for the default **uncontrolled** menu (it opens/closes itself via its triggers). Pass a boolean to **control** it: the menu's visibility follows `open`, and user dismiss (Esc, outside-click, select) fires `onStateChange` *without* self-closing — you update `open` in response. Submenus are always uncontrolled regardless of this. See STATEFUL-COMPONENTS.md. |
| `placement?` | 'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end' \| 'bottom' \| 'top' \| 'right-start' \| 'right-end' \| 'left-start' \| 'left-end' \| 'right' \| 'left' | bottom-start | Preferred placement relative to the trigger. `bottom` / `top` place the menu below / above; `right` / `left` place it beside (like a submenu flyout). The cross-axis suffix (`-start` / `-end`) aligns the near / far edges, and no suffix centers on the trigger. The menu flips to the opposite side when the preferred one lacks room, and clamps to the viewport. |
| `role?` | string | menu | ARIA role of the menu surface. |
| `round?` | boolean \| number \| string | — | Round the menu container to a 20px radius. A `number` (px) or CSS length string sets a custom container radius. Items use the container radius minus `inset`, clamped to zero. Nested submenus inherit the container radius unless they set their own `round` value. |
| `stopPropagation?` | boolean \| string \| string[] | — | Contain events so they don't bubble out of the menu to ancestor handlers (e.g. a clickable row the menu sits in). Selecting an item is always contained; this extends it to whole event types. `true` contains `click`; pass an event name or list (`"click pointerdown"`) to contain those. |

## MenuItem props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children?` | ReactNode | — | Item content. With `label` set, children are extra content — most notably the nested `<Menu>` for a submenu parent. |
| `disabled?` | boolean | — | Disable the item: greyed out, not focusable for activation, no close. A disabled link also drops its `href`, so it can't navigate. |
| `download?` | string \| boolean | — | Download the resource instead of navigating: `true` / `''` uses the resource's default filename, a string overrides it. |
| `hint?` | ReactNode | — | Secondary text under the label — explanatory copy, like `RadioGroup`'s option `hint`. Requires `label` (it stacks in a column beneath it). Muted (`--text-3`) and tracks the row's `tone`. A string, or any node. |
| `href?` | string | — | Renders the item as `<a role="menuitem" data-anta-menu-item href>`. |
| `icon?` | IconShape | — | Leading icon shape. |
| `iconTrailing?` | IconShape | — | A trailing icon. On a `submenu` item this **overrides** the default chevron (omit it to keep the chevron); on a normal item it's the trailing glyph (omit for none). |
| `indeterminate?` | boolean | — | Only meaningful with `selectionIndicator="checkbox"`: render the box in the mixed state (`aria-checked="mixed"`) — e.g. a "Select all" row when some but not all of its options are selected. |
| `indicator?` | React.ReactNode | — | Replace the built-in selection-indicator *visual* with your own node, rendered at the **leading** edge (where the checkbox / radio sit). Pair with `selectionIndicator` to keep the semantics — the row stays the control and carries `role` + `aria-checked`; only the drawn mark changes. Suppresses the built-in checkbox / radio and the trailing `check` glyph. The node is made passive (aria-hidden, no pointer events) so the row receives the click. |
| `kbd?` | string | — | Trailing shortcut hint, e.g. `"⌘E"`. Anta translates it to `aria-keyshortcuts` and hides the visual glyphs from assistive technology. Use `+` within a chord and spaces between shortcuts (`"⌘K ⌘S"` becomes `"Meta+K Meta+S"`). Pass `aria-keyshortcuts` to override the translation. This does not bind the shortcut. |
| `label?` | ReactNode | — | The item's text. Usually a string, but any node is accepted — e.g. a filtered `Select` bolds the matched substring. Omit and pass `children` for richer content. |
| `onMouseDown?` | (event) => void | — | Raw `mousedown` on the row. Mainly to `preventDefault()` so the row doesn't take focus on a mouse press — e.g. a combobox option keeping focus in its input field while the click still selects. |
| `onSelect?` | (event, detail) => void | — | Activation handler — fires when *this* item is chosen (click / Enter / Space), unless it's `disabled`. It does **not** fire for a submenu parent (clicking that opens the flyout, which isn't a selection) nor for a selection bubbling up from a nested submenu. On a link item it fires alongside the navigation. Receives the event plus a `{ value, label }` detail. |
| `ping?` | string | — | Space-separated URLs the browser pings on navigation. |
| `rel?` | string | — | Anchor rel. |
| `role?` | string | — | ARIA role override. Defaults to the role implied by `selectionIndicator` (`menuitem` / `menuitemcheckbox` / `menuitemradio`); set it to reparent the row under a different container role — e.g. `option` inside a `listbox`. |
| `selected?` | boolean | — | Mark the item as selected. On a plain row (no `selectionIndicator`) this is a persistent background tint, the same resting fill a pressed row shows — also the way to flag the current page on a link item. On a checkable row (`selectionIndicator` set) it instead drives the indicator and the row's `aria-checked`. |
| `selectionIndicator?` | 'checkbox' \| 'radio' \| 'check' \| 'switch' | — | Turn the row into a checkable item, driven by `selected` (the row stays the control and carries `aria-checked`): - `'checkbox'` → `role="menuitemcheckbox"`, a leading passive `<a-checkbox>` (before `icon`); the tint is dropped (the box carries state). - `'radio'` → `role="menuitemradio"`, a leading passive `<a-radio>`; tint dropped. - `'check'` → `role="menuitemradio"`, a trailing check glyph on the selected row *and* the background tint (the canonical single-select look). - `'switch'` → `role="menuitemcheckbox"`, a trailing passive `<a-switch>`; selecting the row keeps its menu open. Omit for a plain row (the default). |
| `submenu?` | boolean | — | Marks this item as a submenu parent: adds the trailing chevron and `aria-haspopup="menu"`. Nest the flyout as a `<Menu>` child. |
| `target?` | string | — | Anchor target, e.g. `'_blank'`. |
| `tone?` | 'neutral' \| 'brand' \| 'info' \| 'success' \| 'warning' \| 'critical' \| (string & {}) | neutral | Semantic tone — colors the label, icon, hover/selected tint, and selection indicator. A named tone, or any literal CSS color (`'#ff1493'`, `'rebeccapurple'`) for a one-off custom tone whose hue + chroma are kept while the lightness is pinned to match the brand text. `critical` is the destructive action; `neutral` (the default) is the standard gray. |
| `toneScope?` | 'all' \| 'selected' | 'all' | Apply `tone` to the whole row in every state, or only to the selected background and selection indicator where present. In `selected` scope, the label, hint, and ordinary icons keep their neutral colors. |
| `value?` | string \| number | — | An opaque value identifying this item, handed back in `onSelect`'s detail so a shared handler can tell which row was chosen without a per-item closure. |

## Web Component

Use `<a-menu>` and `<a-menu-item>` in HTML. Place a focusable trigger immediately
before the menu. Give each row `role="menuitem"` and `tabindex="0"`. For a link
row, use `<a data-anta-menu-item role="menuitem" href="/menu/">`.

Set `tone-scope="selected"` to apply an item's `tone` to its `selected`
background while keeping its text neutral.

Follow [Install and configure](../install-config.md) to load styles and browser behavior.
For server-rendered applications, also follow
[Browser hydration](../install-config.md#browser-hydration).

```html
<a-button role="button" tabindex="0" aria-haspopup="menu">
  <a-button-label>Actions</a-button-label>
</a-button>
<a-menu role="menu">
  <a-menu-item role="menuitem" tabindex="0" value="settings"><a-menu-item-label>Settings</a-menu-item-label></a-menu-item>
  <a-menu-item role="menuitem" tabindex="0" value="members"><a-menu-item-label>Members</a-menu-item-label></a-menu-item>
</a-menu>
```

## Styling

Use `round` for the menu's corner radius and `inset` for the space around its
items. Item radii follow the menu radius minus the inset, down to zero.
Submenus inherit the menu radius and use their own inset. Set `round` on a
submenu to give it a different radius.

Use `::part(menu)` to style the popup surface, `::part(scroll)` for the scrolling
body, and `::part(header)` and `::part(footer)` for the pinned regions. Scope
`display` overrides to `::part(menu):popover-open` so closed menus stay hidden.
Overrides to position, transforms, or transitions can interfere with placement
and dismissal.

Put overrides in `components`, `utilities`, or unlayered CSS. If older part
overrides are in `base`, move them to a later layer so they take precedence over
Anta's defaults. See [Cascade layers](../install-config.md#cascade-layers).

Style menu rows and their children with regular selectors. To match both item
types, use `:is(a-menu-item, a[data-anta-menu-item])`. Open **Actions** to see
custom padding and radii on both types. Replace the example's `.fancy` class
with your own selector.

```css
a-menu.fancy::part(menu) {
  border-radius: 22px;
  min-width: 240px;
  padding: 8px;
  background: light-dark(color-mix(in oklch, white 55%, transparent), color-mix(in oklch, rgb(28,26,32) 50%, transparent));
  backdrop-filter: blur(28px) saturate(180%);
  -webkit-backdrop-filter: blur(28px) saturate(180%);
}

a-menu.fancy :is(a-menu-item, a[data-anta-menu-item]) {
  border-radius: 999px;
  padding: 10px 16px;
  font-size: 15px;
  --icon-size: 18px;
}
```
