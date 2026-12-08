# Select

`Select` lets people choose one or more values from a list. Use it to set a
default field, filter a view, or choose which columns to show.

Give the field a visible `label`. If you omit it, provide `aria-label` or
`aria-labelledby` so people using assistive technology can identify the control.
Include any meaningful prefix in the accessible name. Leading content and the
chevron are decorative.

## Options

Pass an array of strings for a simple list. Use option objects when the
displayed `label` differs from the stored `value` or when a `hint` or `icon`
helps people choose. In the **Field** example, each hint describes what the
field contains.

Set `disabled` to keep an unavailable option visible. Keyboard navigation skips
disabled options.

```tsx
<Select
  label="Field"
  defaultValue="stream"
  options={[
    { value: 'output_text', hint: 'Raw log message or event payload', icon: 'file' },
    { value: 'stream', hint: 'Log level: error · info · internal', icon: 'braces' },
    { value: 'container', hint: 'Host where the event occurred', icon: 'cube' },
    { value: 'archived', hint: 'Read-only snapshot', icon: 'folder-close', disabled: true },
    { value: 'flagged', hint: 'Needs review', icon: 'warning-triangle', tone: 'warning' },
    { value: 'custom', hint: 'Your own field path', icon: 'asterisk', tone: '#c026d3' },
  ]}
/>
```

### Groups and submenus

Use a group to show related options under a heading. Use a submenu when a
category needs its own list. In the examples, **Log** is a group and
**Metadata** opens a submenu.

Group and submenu headings organize options. People select the options
themselves. Keep each option's value unique across the list and its nested
groups and submenus. Disabling a group or submenu disables its options.

With search enabled, matching options appear together under group headings
so people can find them without opening each submenu.

```tsx
const [one, setOne] = useState<string | null>('stream')
const [many, setMany] = useState(['stream', 'tag.env'])
const fields = [
  'output_text',                                         // a plain option
  { label: 'Log', options: ['stream', 'message', 'severity'] }, // an inline group
  {
    label: 'Metadata',                                   // a submenu (flyout)
    icon: 'braces',
    submenu: [
      'metadata.host',
      'metadata.region',
      { label: 'Tags', options: ['tag.env', 'tag.team'] }, // group inside submenu
      { label: 'Custom', submenu: ['custom.a', 'custom.b'] }, // submenu inside submenu
    ],
  },
  { label: 'Time', submenu: ['vtime', 'wall_clock'], disabled: true }, // disabled → cascades
]

<Select label="Field · single" filter options={fields} value={one} onValueChange={setOne} />

<Select label="Fields · multiple" selection="multiple" filter options={fields} value={many} onValueChange={setMany} />
```

## Selection modes

Use the default single-selection mode for a choice such as a default field.
Choosing an option closes the menu. Use `selection="multiple"` for independent
choices, such as fields to show in a table. The menu stays open as people choose.

Multiple selection uses checkboxes and summarizes the choices in the field.
Use `verbose` to list their labels. See [Selection summary](#selection-summary)
for custom text.

### Indicators and selection colors

In single selection, use `indicator="none"` for a row highlight, `"check"` for
a highlight with a trailing checkmark, or `"radio"` for radio indicators.

Use `tone` with `toneScope="selected"` to color the selected row's highlight or
mark. A checkmark row can use both. Radio and checkbox rows color the mark.
Labels, hints, and ordinary icons keep their neutral colors.

### Select all and selection shortcuts

Use **Select all** to select or clear the enabled options. The checkbox shows
a mixed state when some options are selected. When a search is active,
**Select all** applies to the matching options.

Alt-click an option to select it and clear every other choice. On macOS, use
Option instead of Alt. The default row tooltip explains
the shortcut and prefers the right side. Pass an option's `tooltip` to replace
it or use `''` to hide it. Set `selectAll={false}` to remove **Select all**
and disable the shortcut.

```tsx
const options = [
  { value: 'output_text', hint: 'Raw log message or event payload', icon: 'file' },
  { value: 'stream', hint: 'Log level: error · info · internal', icon: 'braces' },
  { value: 'container', hint: 'Host where the event occurred', icon: 'cube' },
  'vtime',
  'custom',
]
const [check, setCheck] = useState<string | null>('stream')
const [radio, setRadio] = useState<string | null>('stream')
const [many, setMany] = useState(['stream', 'container'])

<Select label="Checkmark · brand tone" indicator="check" tone="brand"
  toneScope="selected" options={options} value={check} onValueChange={setCheck} />

<Select label="Radio · custom tone" indicator="radio" tone="#c026d3"
  toneScope="selected" options={options} value={radio} onValueChange={setRadio} />

<Select label="Multiple · brand tone" selection="multiple" tone="brand"
  toneScope="selected" placeholder="Select fields…"
  options={options} value={many} onValueChange={setMany} />
```

<a id="filter"></a>

## Filtering options

Add `filter` to help people find an option in a long list. Enter `log` to
see a match in a hint. Search ignores capitalization and matches option values,
labels, and hints. Select highlights matches in its standard option layout.

Pass a function to `filter` when the application needs different matching rules.
With a function, handle highlighting yourself if needed. Use
[an empty state](#empty-and-loading-states) to explain when no options match.

### Keyboard interaction

Opening a searchable Select focuses the search field. Press ↑ or
↓ to move through matching options, then Enter to select
the active option. Focus stays in the search field while you navigate.

The search field stays visible while results scroll. Press Escape
or select outside the popup to dismiss it and reset the query.

```tsx
const options = [
  { value: 'output_text', hint: 'Raw log message or event payload' },
  { value: 'stream', hint: 'Log level: error · info · internal' },
  { value: 'container', hint: 'Host where the event occurred' },
  { value: 'vtime', hint: 'Simulation time in seconds' },
  { value: 'source', hint: 'Emitting system or process' },
  { value: 'message', hint: 'Assertion description' },
  { value: 'condition', hint: 'Passing or failing' },
  { value: 'fault', hint: 'Injected fault type and name' },
]
const [one, setOne] = useState<string | null>('stream')
const [many, setMany] = useState(['stream'])

<Select label="Single · filter" filter indicator="check"
  options={options} value={one} onValueChange={setOne} />

<Select label="Multiple · filter" filter selection="multiple"
  placeholder="Fields…" options={options} value={many} onValueChange={setMany} />
```

Match the start of an option's value with a custom filter.

```tsx
<Select label="Field" options={options}
  filter={(option, query) => String(option.value).startsWith(query)} />
```

<a id="value-and-changes"></a>

## Managing the value

Pass `value` and update it in `onValueChange` when the application manages the
selection. Use one value for single selection or an array for multiple selection.
To clear a controlled selection, use `null` for one choice or `[]` for several.
Try **Reset selection** in the example.

Use `defaultValue` to initialize a Select that manages its own state. Pass
`undefined` or omit `value` to release control and retain the current selection.

Select preserves string, number, and boolean values. For richer data, use a
stable primitive key and attach the record to the option so the callback can
read it.

```tsx
<Select
  label="Run"
  options={runs.map((run) => ({ value: run.id, label: run.name, run }))}
  onValueChange={(id, attrs) => {
    if (!('all' in attrs)) openRun(attrs.option.run)
  }}
/>
```

For dates, use an ISO string as the option value and convert it in the callback.
See [Change details](#change-details) for the rest of the callback data.

```tsx
const [field, setField] = useState<string | null>('stream')

<Select
  label="Field"
  options={['output_text', 'stream', 'container', 'vtime', 'custom']}
  placeholder="Select a field…"
  value={field}
  onValueChange={setField}
  clearable
/>
<Button label="Reset selection" size="small" priority="tertiary"
  onClick={() => setField(null)} />
```

<a id="deriving-the-selection-tree"></a>

### Building a grouped selection summary

Use `optionsWithSelection(options, values)` when a summary needs to show how
many options are selected in each group. The returned tree marks selected
options and gives each group a `selectionState` of `all`, `some`, or `none`.
Choose permissions in the example to update the summary.

```tsx
import { Select, optionsWithSelection } from '@antadesign/anta'

const [values, setValues] = useState<string[]>(['repo.read', 'billing.view', 'billing.manage'])

// `values` drives the Select; the tree is derived from it and rendered read-only.
const tree = optionsWithSelection(scopes, values)

<Select label="Scopes" selection="multiple" filter placeholder="Select scopes…"
  options={scopes} value={values} onValueChange={setValues} />
{/* render `tree` however you like — a summary, section indicators, a diff */}
```

Pass `value` to control the selection. Use the annotated tree to render the
summary.

## Size and status

Choose `size` to match nearby fields. Pair `status` with a `hint` that explains
the feedback or tells people how to correct an error. Use `statusIcon` to
replace the icon or set it to `false` to hide it.

A `critical` status marks the field as invalid for assistive technology.
Set `disabled` to make the field and its options, search, and bulk actions
unavailable. The current selection is retained.

### Using Select in forms

Pass `name` to submit the chosen option's value with the form. The field shows
the label. Use `form` to associate the field with a form elsewhere on the page.

```tsx
<Select name="country" label="Country" options={[
  { value: 'us', label: 'United States' },
  { value: 'ca', label: 'Canada' },
]} defaultValue="us" />
```

The example submits `country=us`. Multiple selection submits repeated entries
under one name. Read them with `formData.getAll(name)`. Numbers and booleans are
serialized as strings. Empty selections and disabled fields contribute no entry
to native form data.

Pass `required` to prevent submission with an empty selection. Reset restores
`defaultValue` for an uncontrolled field. A controlled field follows `value`.
In Button's `submitdetailed.formData`, multiple selection is always an array,
including when empty or when one option is selected. Single selection is a
scalar.

For a custom `Input button` trigger, spread `state.formProps` onto the Input
to preserve submission and reset. Other custom triggers must provide their
own form integration.

```tsx
<Select label="Small · info"    size="small"  status="info"     hint="Lowercase & dashes only" options={OPTIONS} defaultValue="stream" />
<Select label="Medium · success" size="medium" status="success"  hint="Field is valid" options={OPTIONS} defaultValue="stream" />
<Select label="Large · critical" size="large"  status="critical" hint="Pick a field" options={OPTIONS} placeholder="Required…" />
{/* statusIcon overrides the per-status glyph, or `false` drops it, as on Input */}
<Select label="Small · custom icon" size="small" status="info" statusIcon="sparkles" hint="statusIcon override" options={OPTIONS} defaultValue="stream" />
```

<a id="build-it-from-elements"></a>

## Customization

Use the rendering props to change what people see in the field or menu.
Use `placement` to prefer a position and `offset` to set the gap between the
field and menu.

```tsx
<Select placement="top-end" offset={8} options={OPTIONS} label="Field" />
```

For field and menu appearance, use the supported hooks in [Styling](#styling).

<a id="custom-option-rendering"></a>

### Custom option content

Use `renderOption` to show information people need before choosing, such as a
test run's time and status. Keep a meaningful `label` on each option. Select
uses it in the closed field and includes it in search.

The renderer supplies the row content. Select handles selection, the indicator,
and keyboard navigation. Give your content `flex: 1` and `min-width: 0` if it
needs to fill the row and shrink when space is limited. If you need matching
text highlighted, add that to your renderer. For the selection mark, see
[Custom indicators](#custom-indicators).

```tsx
const TONE = { in_progress: 'info', completed: 'neutral', incomplete: 'critical' }
const LABEL = { in_progress: 'In progress', completed: 'Completed', incomplete: 'Incomplete' }

<div style={{ width: 260 }}>
  <Select
    label="Test run"
    filter
    options={runs}
    value={run}
    onValueChange={setRun}
    renderOption={(option) => {
      const run = option as Run
      return (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, gap: 2 }}>
          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {run.name}
            <Tooltip truncatedOnly>{run.name}</Tooltip>
          </span>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-3)', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>{run.ranAt}</span>
            <Tag size="small" tone={TONE[run.status]} style={{ marginInlineStart: 'auto' }}>{LABEL[run.status]}</Tag>
          </div>
        </div>
      )
    }}
  />
</div>
```

<a id="limiting-the-width"></a>

### Menu width and long labels

Built-in option labels wrap. For a custom single-line label, set `max-width`
on `::part(menu)` and give the label `min-width: 0` and ellipsis styles.
Use `Tooltip truncatedOnly` to reveal the full label when it is clipped.

Open **No cap · grows to fit** and **Capped · ellipsizes** to compare the same
paths.

```tsx
// Same ellipsis-ready row for both; it truncates once the menu is capped.
const renderPath = (o) => (
  <span style={{ display: 'block', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
    {o.label}
    <Tooltip truncatedOnly>{o.label}</Tooltip>   {/* reveals the full path when clipped */}
  </span>
)

// First: no cap, so the widest row stretches the menu past the trigger.
<div style={{ width: 220 }}>
  <Select label="No cap · grows to fit" options={paths} value={a} onValueChange={setA} renderOption={renderPath} />
</div>

// Second: cap the popover so the same rows truncate to the trigger width.
<style>{`.path-capped a-menu::part(menu) { max-width: 220px }`}</style>
<div className="path-capped" style={{ width: 220 }}>
  <Select label="Capped · ellipsizes" options={paths} value={b} onValueChange={setB} renderOption={renderPath} />
</div>
```

### Custom indicators

Use `renderIndicator` to replace the selection mark. In the example, a
filled circle identifies the chosen log level.

Keep `indicator="check"`, `indicator="radio"`, or `selection="multiple"` so
the row exposes its checked state to assistive technology. Keep the mark
decorative and let the row receive focus. Use `renderOption` to customize the
rest of the row as well.

```tsx
<Select
  label="Log level"
  indicator="check"                     // keeps the semantics (role + aria-checked)
  options={levels}                       // { value, label, dot }[]
  value={level}
  onValueChange={setLevel}
  renderIndicator={(state) => {
    const dot = levels.find((l) => l.value === state.value).dot
    return (
      <span style={{
        width: 10, height: 10, borderRadius: '50%', display: 'inline-block',
        boxShadow: `inset 0 0 0 2px ${dot}`,
        background: state.selected ? dot : 'transparent',
      }} />
    )
  }}
/>
```

### Selection summary

Use `verbose` to show the count and labels when several options are selected.
Long summaries truncate to the width of the field.

Use `renderSummary` for text such as “All teams” or “2 teams”. Return
`undefined` when the standard summary fits. An empty selection shows the
placeholder. For chips or other rich content, use a
[custom trigger](#custom-trigger).

```tsx
const teams = [
  { value: 'eng', label: 'Engineering' },
  { value: 'design', label: 'Design' },
  { value: 'ops', label: 'Operations' },
  { value: 'sales', label: 'Sales' },
  { value: 'support', label: 'Support' },
]
const [a, setA] = useState(['eng', 'design', 'ops'])
const [b, setB] = useState(['eng', 'design'])

// verbose: the count summary lists the picks
<Select label="verbose" selection="multiple" placeholder="Pick teams" options={teams} value={a} onValueChange={setA} verbose />

// renderSummary: build the text yourself
<Select
  label="renderSummary"
  selection="multiple"
  placeholder="Pick teams"
  options={teams}
  value={b}
  onValueChange={setB}
  // one label; a count past that; every option → "All teams"
  renderSummary={(selected) =>
    selected.length === teams.length
      ? 'All teams'
      : selected.length > 1
        ? `${selected.length} teams`
        : undefined // fall back to the single label
  }
/>
```

### Custom trigger

Use `renderTrigger` to open Select from a control such as a button with a
selection count. **Configure columns** uses each selected value to identify a
hidden column. Its eye icon reflects whether that column is visible.

Return one focusable element with a visible label or accessible name. Add
`aria-expanded={open}` and set `aria-haspopup` to `"menu"`, or to `"dialog"`
for a searchable Select.

Style and label the returned control directly. Use the renderer's `disabled`
state to set whether that control is available. The menu reconnects when the
application replaces the trigger, including when it restores the default field.

```tsx
const [value, setValue] = useState(['stream', 'message'])

<Select
  selection="multiple"
  options={fields}
  value={value}
  onValueChange={setValue}
  renderTrigger={({ open, selected }) => (
    // Return one focusable element. It supplies the required ARIA attributes.
    <Button icon="filter" label="Filter" priority="secondary"
      aria-haspopup="menu" aria-expanded={open ? 'true' : 'false'}>
      {selected.length > 0 && (
        <Tag size="small" priority="primary" tone="brand">
          {selected.length === fields.length ? 'All' : selected.length}
        </Tag>
      )}
    </Button>
  )}
/>
```

```tsx
const columns = ['Name', 'Status', 'Owner', 'Created', 'Duration', 'Environment', 'Branch', 'Commit']
const [hidden, setHidden] = useState([])

<Select
  selection="multiple"
  options={columns}
  value={hidden}
  onValueChange={setHidden}
  // selecting a column hides it: eye by default, eye-closed once hidden
  renderIndicator={({ selected }) => (
    <Icon shape={selected ? 'eye-closed' : 'eye'} />
  )}
  renderTrigger={({ open, selected }) => (
    <Button icon="columns-3-cog" priority="tertiary" aria-label="Configure columns"
      aria-haspopup="menu" aria-expanded={open ? 'true' : 'false'}>
      {selected.length > 0 && (
        <Tag size="small" priority="secondary" tone="neutral">{selected.length}</Tag>
      )}
    </Button>
  )}
/>
```

<a id="empty-state"></a>

### Empty and loading states

Use `renderEmpty` to explain why no options appear or offer a next step.
When the application is loading, pass an empty options list to show its
loading message in place of the rows.

Use `MenuSeparator` for a status that assistive technology announces politely.
Use `MenuItem` for a keyboard-accessible action. In the example, enter a new
tag name to see a **Create** action. Validate the query before creating a tag
in your application.

```tsx
const [options, setOptions] = useState(['bug', 'feature', 'chore', 'docs'])
const [value, setValue] = useState<string | null>(null)
const [loading, setLoading] = useState(false) // application fetch state

<Select
  label="Tag"
  filter
  placeholder="Filter or create…"
  options={loading ? [] : options}
  value={value}
  onValueChange={setValue}
  renderEmpty={({ query }) =>
    loading ? (
      <MenuSeparator>Loading…</MenuSeparator>
    ) : (
      <>
        <MenuSeparator>No options are matching the filter</MenuSeparator>
        <MenuItem
          icon="plus"
          label={`Create "${query}"`}
          onSelect={() => { setOptions((o) => [...o, query]); setValue(query) }}
        />
      </>
    )
  }
/>
```

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `options` | SelectItem[] | — | The options to choose from — bare strings, `SelectOption` objects, `SelectGroup`s (inline titled sections), or `SelectSubmenu`s (flyout branches). Groups and submenus nest and mix with plain options. Selection stays global (one `value`, leaf options only); a filter query flattens the tree into grouped results. `Select` infers its value type `V` from these options: `{ value: 365 }` makes `onValueChange` report `number`. A mix of value types widens `V` to the union. Each leaf `value` is the option's identity and must be **unique across the whole tree** (selection is value-keyed, so a value repeated in two sections is one logical pick: both rows toggle together, the trigger resolves to the last). Values that stringify alike (`365` and `"365"`) also collide as row keys; dev builds `console.warn` on either. |
| `clearable?` | boolean | — | Add a "Clear" row pinned in the menu **footer** that empties the selection (single → `null`, multiple → `[]`). Shown only while something is selected, so it never scrolls away in a long or filtered list. |
| `clearLabel?` | string | Clear | Label for the `clearable` footer row. |
| `defaultValue?` | V \| null \| V[] | — | Initial option value for uncontrolled use. `null` starts empty. |
| `dimActions?` | boolean | true | Dim the default trigger's leading content and chevron at rest. They brighten on hover or focus. Ignored by `renderTrigger`. |
| `disabled?` | boolean | — | Disable the whole select. |
| `filter?` | boolean \| (option, query) => boolean | — | Add a search field that filters option values, labels, and hints. `true` uses case-insensitive substring matching. A space in the trimmed query matches a run of whitespace. Built-in row text highlights matches. A custom `(option, query) => boolean` receives the trimmed query and returns whether to keep the option, without automatic highlighting. It runs once per option on each render, including for an empty query. Rows, empty content, and filtered Select all use the same results. A query flattens groups and submenus into grouped results. Closing the popup resets the query. |
| `form?` | string | — | ID of the associated form when outside it. |
| `hint?` | string | — | Helper text under the field. |
| `icon?` | IconShape | — | Leading icon shown at the left of the field. With a custom `renderTrigger`, it's passed through as `state.icon` instead — the consumer places it. |
| `indicator?` | 'none' \| 'check' \| 'radio' | none | The per-row mark for **single**-select: `'none'` (a tint-only highlight), `'check'` (a trailing checkmark on the selected row, keeping the tint — the canonical Select look), or `'radio'` (a leading radio on every row). Multi-select always uses checkboxes. |
| `label?` | string | — | Visible field label and accessible name for the default trigger. If omitted, provide `aria-label` or `aria-labelledby` that identifies the field. Leading content and the chevron are hidden from assistive technologies and do not label the trigger. |
| `leading?` | ReactNode | — | Content before the default trigger's value, such as a key prefix before the value. It replaces the icon derived from `icon`. Include an `<Icon>` in this content when both are needed. Hidden from assistive technologies. Include any meaningful prefix in `label` or `aria-label`. Ignored by `renderTrigger`. |
| `name?` | string | — | Form field name. The default Input trigger submits option values rather than labels. Multiple selections submit repeated entries. Empty selections submit nothing. With `renderTrigger`, spread `state.formProps` onto an Input trigger to retain submission and reset. |
| `offset?` | number | 4 | Gap in pixels between the trigger and the options menu. |
| `onValueChange?` | (value, attrs) => void | — | Reports the new value and a `{ value, option }` snapshot after a pick. Clear reports `null` with `{ all: true, selected: false }`. Narrow on `'all' in attrs` before reading `option`. Update `value` to accept a controlled change. There is no cancelable `onStateChange`; see the Input event-model note. |
| `placeholder?` | string | — | Text shown when nothing is selected. |
| `placement?` | 'left' \| 'right' \| 'bottom' \| 'top' \| 'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end' \| 'right-start' \| 'right-end' \| 'left-start' \| 'left-end' | bottom-start | Preferred placement of the options menu relative to the trigger. The menu auto-flips vertically and clamps horizontally when needed. |
| `renderEmpty?` | (state) => ReactNode | — | Render content in the menu body when the (filtered) option list is empty — a "no results" message, a loading indicator (gated on your own external loading state), or a "create from the query" row. Receives an `EmptyState` (`query`, trimmed). There is no built-in empty message: when omitted, an empty list renders nothing. Whatever you return goes where the option rows would — a plain node is inert; return a `MenuItem` (e.g. a "Create" row) to make it focusable and selectable. |
| `renderIndicator?` | (state) => ReactNode | — | Replace each row's selection **mark** with your own node, drawn at the leading edge. The row stays the control (`role` + `aria-checked` from `indicator` / `selection`); only the drawn mark changes, so pair it with an `indicator` (`'check'` / `'radio'`) or `selection="multiple"` for the semantics. Composes with `renderOption`. |
| `renderOption?` | (option, state) => ReactNode | — | Replaces the built-in `label`, `hint`, and `icon` layout for each option row. Select still supplies the row container, click handling, ARIA attributes, and selection indicator. Read extra option fields through `SelectOption`'s index signature. `state` contains `value`, `selected`, and `disabled`. Filtering still matches the option's `value`, `label`, and `hint`, but Select cannot highlight matches within the returned content. |
| `renderSummary?` | (selected) => string \| undefined | — | `multiple` only: build the trigger's selection summary text yourself, replacing the built-in "`All` / one label / `N selected`" logic. Receives the resolved selected options (`selected.length` is the count) and runs only while something is selected — an empty selection still shows the `placeholder`. Return a **string**: it becomes the default trigger's value, so a long summary ellipsizes at the field's width just like a long value (`Engineering, Design, … `). Return `undefined` to fall back to the default for that case (e.g. customize only the count, keeping the single-label case built-in). For rich content (chips, multiple nodes) use `renderTrigger`, which replaces the whole field. |
| `renderTrigger?` | (state) => ReactNode | — | Replaces the default field with a trigger returned from this function. Receives `open`, `value`, `selected`, `disabled`, and `icon`. Return exactly one focusable element, such as an Anta `Button`. The menu is positioned relative to that element and opens when it is clicked. Do not return a fragment, multiple siblings, or a non-focusable wrapper. Add `aria-haspopup={filter ? 'dialog' : 'menu'}` and `aria-expanded={state.open}` to the returned button. An Anta `Button` already carries the correct role. Field props (`label`, `hint`, `size`, `status`, `placeholder`, and `round`) and `className` / `style` apply only to the default field. Add styling and attributes to the returned element instead. |
| `required?` | boolean | — | Require a nonempty selection before the associated form can submit. |
| `round?` | boolean \| number \| string | — | Round the field corners — `true` for fully round, or a number / CSS length. |
| `selectAll?` | boolean | true | `multiple` only: shows a "Select all" row that toggles every enabled option, or only the visible options when a filter query is active. Its checkbox is mixed when some options are selected. It is on by default. Set it to `false` to remove the row and the Alt/Option-click shortcut that selects only one row. |
| `selectAllLabel?` | string | Select all | Label for the `selectAll` row. |
| `selection?` | 'single' \| 'multiple' | single | Selection mode. `'single'` (the default) keeps `value` a single value and closes the menu on pick. Switch to `'multiple'` for checkboxes + an array value. |
| `size?` | 'small' \| 'medium' \| 'large' | medium | Field size. |
| `status?` | 'neutral' \| 'brand' \| 'info' \| 'success' \| 'warning' \| 'critical' | neutral | Validation/feedback tone for the field. |
| `statusIcon?` | (string & {}) \| false \| IconShape | — | Glyph shown before the `hint` when `status` is set. Each status has a default; pass a shape to override, or `false` to drop it. |
| `tone?` | 'neutral' \| 'brand' \| 'info' \| 'success' \| 'warning' \| 'critical' \| (string & {}) | — | Default option-row tone. An option's own `tone` wins. A named tone or a custom CSS color. Most visible with tint-based marks (`indicator` `'none'` / `'check'`); with `'radio'` / `'checkbox'` it also tones the indicator. |
| `toneScope?` | 'all' \| 'selected' | 'all' | Apply the default tone to the whole row in every state, or to the selected background and indicator where present. An option's own `toneScope` wins. |
| `value?` | V \| null \| V[] | — | Controlled option value. Use `null` for an empty selection; clearing to `null` keeps the Select controlled. Omit or pass `undefined` for uncontrolled use; release retains the latest selection. Empty strings, `0`, and `false` remain option values. |
| `verbose?` | boolean | — | `multiple` only: spell the picks out in the count summary — `3 selected: A, B, C` (labels comma-joined) in place of the bare `3 selected`. Applies to the multi-count case only: `All` stays `All`, a single pick stays its own label, and an empty selection stays the `placeholder`. The list flows into the default trigger's value, so it ellipsizes at the field's width when long (`3 selected: Engineering, Des… `). `renderSummary` overrides this. |

### Change details

`onValueChange(value, attrs)` reports the requested value and which action
produced it.

| Change | Snapshot |
| --- | --- |
| One option | `value` and the resolved `option`. Multiple selection also includes `selected`. |
| Select all or Clear | `all: true` and `selected`. |

Single-selection callbacks receive `V | null`. Multiple-selection callbacks
receive `V[]`. Clear reports `null` or `[]`, respectively. Changing the
controlled `value` from the application leaves the callback silent.

Check `'all' in attrs` before reading `attrs.option`, including when a single
Select can be cleared. In controlled mode, update `value` to accept a request.
See the [Input event model](./input.md#events) for the shared approach.

<a id="the-selectitem-type"></a>

### Option types

`options` takes a `SelectItem[]`. Mix these four shapes in one list.

| Shape | Renders as |
|---|---|
| `string` | One option with the same value and label. |
| `SelectOption` | One option with a label, hint, icon, tone, tooltip, or your own fields. |
| `SelectGroup` | Items shown inline under a heading. |
| `SelectSubmenu` | Items shown in a submenu. |

For a simple list, an option object only needs a `value`.

```tsx
<Select
  label="Priority"
  options={[
    { value: 'low' },
    { value: 'medium' },
    { value: 'high' },
  ]}
/>
// equivalent: options={['low', 'medium', 'high']}
```

`SelectOption` defines a selectable row.

| Field | Type | Description |
|---|---|---|
| `value` | `OptionValue` | Required string, number, or boolean. It must be unique across groups and submenus. Select compares values with `===`. |
| `label` | `string` | Visible label. Defaults to `value`. |
| `hint` | `string` | Secondary line under the label. |
| `icon` | `IconShape` | Leading icon, after the selection indicator. |
| `disabled` | `boolean` | Makes this option unavailable. |
| `tone` | `string` | A named tone or CSS color for this row. Overrides the field's tone. |
| `toneScope` | `'all' \| 'selected'` | Sets where tone applies. Omit it to inherit the field's scope. |
| `tooltip` | `React.ReactNode` | Custom row tooltip. Pass `''` to suppress the [select-only shortcut hint](#select-all-and-selection-shortcuts). |
| `className` | `string` | CSS class on the rendered menu row. |
| `style` | `React.CSSProperties` | Inline styles on the rendered menu row. |
| `data-*` | `unknown` | Data attributes on the rendered menu row. `data-menu-*` is reserved for Select's selection and keyboard behavior. |
| `[key: string]` | `unknown` | Application data available to `renderOption`. |

`SelectGroup` renders items beneath a heading.

| Field | Type | Description |
|---|---|---|
| `label` | `string` | The section heading. |
| `options` | `SelectItem[]` | Options and nested groups or submenus. |
| `disabled` | `boolean` | Disables every option in the group. |

`SelectSubmenu` renders a parent row that opens a list of items.

| Field | Type | Description |
|---|---|---|
| `label` | `string` | The parent row's label. Also used as the group heading in search results. |
| `icon` | `IconShape` | Leading icon on the parent row. |
| `submenu` | `SelectItem[]` | Options and nested groups or submenus. |
| `disabled` | `boolean` | Disables every option in the submenu. |

This example combines standalone options with a **Metadata** group and an
**Advanced** submenu.

```tsx
<Select
  label="Field"
  options={[
    'output_text',
    { value: 'stream', label: 'Stream', hint: 'Log level', icon: 'braces' },
    {
      label: 'Metadata',
      options: [
        { value: 'container', icon: 'cube' },
        { value: 'file_path', icon: 'file' },
      ],
    },
    {
      label: 'Advanced',
      icon: 'folder-close',
      submenu: [
        'raw_bytes',
        { value: 'custom', hint: 'Your own field path', icon: 'asterisk', disabled: true },
      ],
    },
  ]}
/>
```

## Web Component

To build a Select in HTML, put an `<a-menu>` of options immediately after an
`<a-input button>` trigger. Register Input and Menu. The menu handles opening,
dismissal, and the trigger relationship. Handle `menuselect` to update the
field and mark the chosen row. The example also reflects the menu's open state
on the trigger with `aria-expanded`.

```html
<div data-anta-composition="select" style="display: grid; gap: 4px; width: 280px">
  <a-input button value="stream" aria-haspopup="menu" aria-expanded="false">
    <span slot="label">Output</span>
    <a-icon slot="trailing" shape="chevron-down" aria-hidden="true"></a-icon>
  </a-input>
  <a-menu role="menu">
    <a-menu-item role="menuitem" tabindex="0" value="output_text"><a-menu-item-label>output_text</a-menu-item-label></a-menu-item>
    <a-menu-item role="menuitem" tabindex="0" value="stream" selected><a-menu-item-label>stream</a-menu-item-label></a-menu-item>
  </a-menu>
</div>
<script type="module">
  import '@antadesign/anta/elements'

  const root = document.querySelector('[data-anta-composition="select"]')
  const field = root.querySelector('a-input')
  const menu = root.querySelector('a-menu')
  menu.addEventListener('statechange', (event) => {
    field.setAttribute('aria-expanded', String(event.detail.next === 'open'))
  })

  menu.addEventListener('menuselect', (event) => {
    const item = event.target instanceof Element ? event.target.closest('a-menu-item') : null
    if (!item || item.closest('a-menu') !== menu) return
    menu.querySelectorAll(':scope > a-menu-item').forEach((option) => {
      const selected = option === item
      option.toggleAttribute('selected', selected)
    })
    field.value = item.querySelector('a-menu-item-label').textContent.trim()
  }, true)
</script>
```

### Native HTML select

Add `data-anta` to a native `<select>` for Anta styling with the browser's own
selection, keyboard navigation, validation, and form submission. For granular
imports, load `@antadesign/anta/elements/a-select` with Anta's tokens and reset.

```html
<label for="output">Output</label>
<select id="output" data-anta name="output">
  <option value="stream">Stream</option>
  <option value="output_text">Output text</option>
  <optgroup label="Metadata">
    <option value="container">Container</option>
    <option value="file_path">File path</option>
    <option value="archived" disabled>Archived (unavailable)</option>
  </optgroup>
</select>
```

Use `data-anta-size="small"` or `"large"` to size the field and `round` to
round its corners. Standard `size` and `multiple` still control native listbox
behavior.

#### Rich native options

Browsers that support [customizable selects](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select)
can show icons and supporting text in an option. Use `a-menu-item-text`,
`a-menu-item-label`, and `a-menu-item-hint` for the layout. Keep `<option>` as
the selectable row and use only passive content inside it.

To show rich content in the closed field, put `<selectedcontent>` inside the
select's first `<button type="button">`. The browser copies the chosen option's
content there. Anta supplies a chevron. You can also add an `a-icon` chevron
in the markup.

```html
<label for="recipient">Send invoice to</label>
<select id="recipient" data-anta name="recipient">
  <button type="button"><selectedcontent></selectedcontent></button>
  <option value="alex-finance">
    <a-menu-item-text>
      <a-menu-item-label>Alex Morgan</a-menu-item-label>
      <a-menu-item-hint>Accountant · Finance</a-menu-item-hint>
    </a-menu-item-text>
  </option>
  <option value="alex-design">
    <a-menu-item-text>
      <a-menu-item-label>Alex Morgan</a-menu-item-label>
      <a-menu-item-hint>Designer · Product</a-menu-item-hint>
    </a-menu-item-text>
  </option>
  <option value="sam-operations" disabled>
    <a-menu-item-text>
      <a-menu-item-label>Sam Rivera</a-menu-item-label>
      <a-menu-item-hint>Operations · Unavailable</a-menu-item-hint>
    </a-menu-item-text>
  </option>
</select>
```

Give each option an explicit `value` and keep whitespace between the label
and hint. In browsers with the plain native picker, that text remains readable
without the custom layout. Customizable selects open in the page, including
on touch devices.

The examples build on [Ahmad Alfy's contextual select examples](https://alfy.blog/2026/10/27/a-select-should-tell-you-something.html).
Use `Select` for filtering, nested menus, or coordinated multiple selection.

## Styling

Use `size`, `status`, and `round` to style the field. Set `tone` on the Select
to color its options or on an individual option to override it. See
[Indicators and selection colors](#indicators-and-selection-colors) for the
effect of `toneScope`.

Select forwards `className` and `style` to `<a-input>`. Use those props to set
the field width. Use `::part(field)` for the field's surface, `::part(input-label)`
for its selected text, and `::part(input)` for the native button. Use Menu's
`::part(menu)` to style the popup.

Set `dimActions={false}` to keep the leading content and chevron fully
visible at rest. Style the leading content through Input's parts and the
chevron through `a-select-chevron`. Style custom triggers directly.

`style` props, custom colors and radii, and rendered option content can
produce inline styles. Follow the [content security policy guidance](../install-config.md#content-security-policy)
when working with a restricted policy.

### Migrate field styles

If your CSS targets the previous Button-based field, move the class to
Select's `className` prop and update the selectors to Input's parts.
This example rounds the visible field and emphasizes the selected text.

```tsx
<Select className="my-select" label="Team" options={['Design', 'Engineering']} />
```

```css
.my-select::part(field) {
  border-radius: 6px;
}
.my-select::part(input-label) {
  font-weight: 600;
}
```

With `className="my-select"`, update existing selectors as follows:

| Previous selector | Input field selector |
| --- | --- |
| `.my-select > a-button` | `.my-select::part(field)` |
| `.my-select > a-button > a-button-label` | `.my-select::part(input-label)` |
| `.my-select > a-select-label` | `.my-select::part(label)` |
| `.my-select > a-select-hint` | `.my-select::part(hint)` |
| `.my-select a-select-leading` | `.my-select::part(leading)` |

```tsx
// Tone the selection; give the trigger a width.
<Select tone="brand" toneScope="selected" style={{ width: '220px' }} options={OPTIONS} />
```

**Borderless trigger.** Remove the inset shadow at rest to give the field
the appearance of plain text. Target `a-select-chevron` to hide the icon.
The hover border and keyboard focus outline remain visible.

```css
/* Hide the border off hover; keep the standard keyboard focus outline. */
.ghost-select a-input:not(:hover)::part(field) {
  box-shadow: none;
}
/* Center the chosen label in the field. */
.ghost-select a-input::part(input) { text-align: center; }
/* Hide the chevron. */
.ghost-select a-select-chevron { display: none; }
```
