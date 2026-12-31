# Inspector

Use Inspector to explore JavaScript values, such as test results, errors, and
logs, in a tree that users can open and close. Pass the value to the `data`
prop, whether it's an object, a single value, or parsed JSON. To show nested
items that aren't JavaScript values, such as workflow steps, use
[Tree](./tree.md) instead.

## Opening rows

Inspector opens the root by default, so users see its immediate children. To
open more levels in the initial render, pass the number of levels you want
open to the `expandDepth` prop. To open specific rows instead, pass their
keys to the `defaultOpen` prop, which the
[Controlling open rows](#controlling-open-rows) section describes.

In the example below, open `balances` to see the recorded values, grouped
into ranges, or `stack` to read the stack trace. Long and multiline strings,
such as `stack`, open as plain text. An open string shows 5,000 characters at
a time, and users can select **Show more** to read the rest. To change how
many characters each page shows, pass the `textPageSize` prop.

```tsx
import { Inspector } from '@antadesign/anta'

function stackTrace(message: string) {
  return [
    `TransferError: ${message}`,
    '    at Ledger.transfer (src/ledger/transfer.ts:88:11)',
    '    at Driver.step (workload/driver.ts:42:5)',
    '    at async run (workload/main.ts:17:3)',
  ].join('\n')
}

function Demo() {
  const result = {
    property: 'Ledger total is conserved',
    status: 'failing',
    failures: 3,
    balances: Array.from({ length: 250 }, (_, i) => Math.round(1000 + Math.sin(i / 7) * 400) / 100),
    stack: stackTrace('total mismatch'),
  }
  return <Inspector data={result} aria-label="Test result" />
}
```

## Showing long lists

Inspector groups the children of large arrays, objects, Maps, and Sets into
ranges, such as `[0…99]`, to optimize rendering performance. A range's
children only render when users open the parent range.

To set the number of items in the smallest range, use the `chunkSize` prop.
Longer lists nest their ranges by powers of ten, so users can reach a distant
item in a few steps. The example below shows 1,500 samples with the default
size of 100, and 100,000 events with `chunkSize={50}`.

```tsx
import { Box, Inspector } from '@antadesign/anta'

function Demo() {
  const samples = Array.from({ length: 1500 }, (_, i) => Math.round(Math.sin(i / 40) * 1000) / 10)
  const events = Array.from({ length: 100000 }, (_, i) => ({ seq: i, kind: i % 7 === 0 ? 'retry' : 'ok' }))
  return (
    <Box display="grid" gap={16} style={{ width: '100%' }}>
      {/* 1,500 items: ranges of 1,000, then 100. */}
      <Inspector data={{ samples }} expandDepth={2} aria-label="1,500 samples" />
      {/* 100,000 items with chunkSize 50: ranges of 50,000, 5,000, 500, then 50. */}
      <Inspector data={{ events }} expandDepth={2} chunkSize={50} aria-label="100,000 events" />
    </Box>
  )
}
```

## Controlling open rows

Inspector identifies each row by a path key, which you create from the row's
`InspectorPath` with the `inspectorPathKey` function. To show rows as opened
in the initial render, pass their keys to the `defaultOpen` prop, including
the keys of their ancestors.

When your application needs to decide which rows are opened, such as for a
**Collapse all** button, pass their keys to the `open` prop. Inspector will
then call `onStateChange` with a request for each change instead of applying
it. To update your list, pass your current list and the request to the
`applyOpenRequest` function in a state updater, as the example below does, so
requests that arrive before your next render all apply.

To reveal a nested row, such as an error, pass the value, your list, and the
row's path to the `inspectorExpandToPath` function. It returns your list with
the row's ancestors added, including any ranges that contain it. To highlight
the row and scroll to it without moving focus, also pass its path to the
`current` prop. In the example below, select
**Expand to results[1].error** to do both.

```tsx
import { useState } from 'react'
import { Box, Button, Inspector, applyOpenRequest, inspectorExpandToPath, inspectorPathKey, inspectorSearch, type InspectorPath } from '@antadesign/anta'

const run = {
  id: 'run_4f2a',
  results: [
    { test: 'transfer', ok: true },
    { test: 'withdraw', ok: false, error: { code: 'E_BALANCE', account: 'acct_2', balance: -12.5 } },
  ],
}
const errorPath: InspectorPath = [
  { type: 'property', key: 'results' }, { type: 'index', index: 1 }, { type: 'property', key: 'error' },
]

function Demo() {
  const rootKey = inspectorPathKey([])
  const [open, setOpen] = useState<string[]>([rootKey])
  const [current, setCurrent] = useState<InspectorPath>()
  // Every row's ancestors, from a search that matches everything.
  const all = () => inspectorSearch(run, () => true).matches.reduce((keys, match) => inspectorExpandToPath(run, keys, match.path), [rootKey])
  return (
    <Box display="grid" gap={12} style={{ width: '100%' }}>
      <Box display="flex" gap={8} style={{ flexWrap: 'wrap' }}>
        <Button size="small" priority="secondary" label="Expand to results[1].error"
          onClick={() => { setOpen(keys => inspectorExpandToPath(run, keys, errorPath)); setCurrent(errorPath) }} />
        <Button size="small" priority="secondary" label="Expand all" onClick={() => setOpen(all())} />
        <Button size="small" priority="secondary" label="Collapse all" onClick={() => { setOpen([]); setCurrent(undefined) }} />
      </Box>
      <Inspector
        data={run}
        open={open}
        onStateChange={(_event, detail) => setOpen(keys => applyOpenRequest(keys, detail))}
        current={current}
        aria-label="Run"
      />
    </Box>
  )
}
```

## Replacing the value

To compare two snapshots in the same tree, such as two runs of a test, pass a
new value to the `data` prop. Inspector keeps rows opened wherever their paths
still exist. In the example below, select **Show seed 43** to switch runs. The
`nodes` and `api-2` rows stay opened because both runs have them.

Inspector caches what it reads from `data`, so it doesn't show changes made
to the same object in place. To show those changes, pass a new value to the
`data` prop. Search matches the rows as they show the value. Past the rows
read so far, it reads the current value, so it can count a key added in place
that no row shows. Stepping through matches skips that key. If the value
contains a Proxy, its traps run on every change to the query. Getters never
run. A search of a large value runs in the background, so a change made in
place while it runs can show in some of its results and not others.

```tsx
import { useState } from 'react'
import { Box, Button, Inspector, inspectorPathKey, type InspectorPath } from '@antadesign/anta'

const runs = [
  { seed: 42, status: 'failing', nodes: { 'api-1': { role: 'leader', term: 7 }, 'api-2': { role: 'follower', term: 7 } } },
  { seed: 43, status: 'passing', nodes: { 'api-2': { role: 'leader', term: 8 }, 'api-3': { role: 'follower', term: 8 } } },
]
const nodesPath: InspectorPath = [{ type: 'property', key: 'nodes' }]
const peerPath: InspectorPath = [...nodesPath, { type: 'property', key: 'api-2' }]
const defaultOpen = [[], nodesPath, peerPath].map(inspectorPathKey)

function Demo() {
  const [index, setIndex] = useState(0)
  return (
    <Box display="grid" gap={12} style={{ width: '100%' }}>
      <Box>
        <Button size="small" priority="secondary" label={`Show seed ${runs[1 - index].seed}`} onClick={() => setIndex(1 - index)} />
      </Box>
      <Inspector data={runs[index]} defaultOpen={defaultOpen} aria-label="Run" />
    </Box>
  )
}
```

When a list's length or the `chunkSize` prop changes, its ranges get new keys
and close, which hides any rows opened inside them. To keep those rows opened,
save their paths instead of their keys. When you restore them, use the
`inspectorExpandToPath` function to find the new ranges, and the
`inspectorPathKey` function to open each saved row.

## Copying values and paths

Each row has a copy menu, which users can open by selecting the row's
**More actions** button, by right-clicking the row, or by pressing Shift+F10
with the row focused. Right-clicking selected text opens the browser's menu
instead, so users can copy only that selection.

- The first item copies the value, and its label names the value's type,
  such as **Copy string** or **Copy object**. **Copy string** copies a
  string's raw text, and **Copy function** copies a function's source. For
  other values, it copies Inspector's text representation, which can describe
  Maps, errors, and circular references.
- **Copy JSON** copies compact JSON. When the conversion changes or skips
  fields, the item shows a warning, and its tooltip lists the affected paths.
  Each path starts with the copied row's key, such as `options.previous`.
- **Copy path** copies a JavaScript expression that reaches the value, such as
  `results[0].details.error` or `byKey.get("api-1")`. It's disabled for rows
  that no such expression reaches, such as Set items.

In the example below, try **Copy string** on `log`, **Copy path** on the
`api-1` Map entry, and **Copy JSON** on `options`, which warns that its
`previous` property is skipped.

```tsx
import { Inspector } from '@antadesign/anta'

function Demo() {
  const data = {
    log: 'transfer started\ntransfer failed: total mismatch',
    results: [{ test: 'withdraw', details: { error: { code: 'E_BALANCE', account: 'acct_2' } } }],
    byKey: new Map([['api-1', { role: 'leader' }]]),
    tags: new Set(['flaky']),
    options: { retries: 2, timeout_ms: 2500, previous: undefined },
  }
  return <Inspector data={data} expandDepth={3} aria-label="Run" />
}
```

### JSON conversion

**Copy JSON** converts values the way `JSON.stringify` does. It copies only
an object's own enumerable properties, and skips symbol keys, named array
properties, and properties whose values are `undefined`, functions, or
symbols. In an array, it writes those values as `null` instead. Empty array
slots, non-finite numbers, and invalid dates also become `null`, and a valid
Date becomes an ISO string.

`JSON.stringify` throws on some values, such as cycles and bigints, and
writes others, such as Maps, Sets, class instances, and errors, as a
misleading `{}`. For these values, the menu disables **Copy JSON** and gives
the reason. It does the same for a value it can only read by calling a getter,
and for JSON longer than 1,000,000 characters. **Copy JSON** never calls a
custom `toJSON` method.

## Search

To let users search a value, pass the `searchable` prop. This will add a
search field to Inspector that finds property names and values at any depth.
By default, search ignores case and treats a space as any whitespace. In the
example below, enter `countries` to find each property with that name and the
string that mentions it.

When users select **Next match** or **Previous match**, Inspector opens the
match's ancestors and scrolls to its highlighted row. In the search field,
users can press Enter for the next match, Shift+Enter for the previous one, or
Escape to clear the field. Focus stays in the search field.

Each time the query changes, search reads the value until it finds 1,000
matches or reaches the end. A query with few matches reads the whole value: on
a recent laptop, that takes about 0.1 seconds for a 14 MB value and about 3-6
seconds for a 100 MB one. A search that takes longer than 12 ms goes on in the
background, so the page stays responsive, and a loader appears in the field
after 200 ms. Typing a new query stops the search in progress.

```tsx
import { Inspector } from '@antadesign/anta'

const report = {
  region: 'emea',
  countries: ['France', 'Kenya', 'Norway'],
  sites: [
    { name: 'paris-1', countries: ['France'] },
    { name: 'nairobi-1', countries: ['Kenya'], fallback: { countries: ['France', 'Norway'] } },
  ],
  notes: 'countries are ISO 3166 names',
}

function Demo() {
  return <Inspector data={report} searchable aria-label="Region report" />
}
```

### Matching a pattern or threshold

To decide what counts as a match, pass a function to the `searchMatcher` prop.
Inspector calls it with the query, and it returns either a regular expression
or a test function. A regular expression highlights only the matching text.
In the example below, enter `^(api|db)-\d$` to find the API and database host
names. When the query isn't a valid pattern, the example's `matchHost`
function returns a matcher that finds nothing.

Define your function outside your component, as both examples here do, or
memoize it, so Inspector can reuse its search results between renders.

```tsx
import { Inspector } from '@antadesign/anta'

const cluster = {
  cluster: 'ledger-prod',
  nodes: [
    { host: 'api-1', role: 'leader', zone: 'eu-west-1a' },
    { host: 'api-2', role: 'follower', zone: 'eu-west-1b' },
    { host: 'db-1', role: 'primary', zone: 'eu-west-1a' },
    { host: 'db-2', role: 'replica', zone: 'eu-west-1c' },
    { host: 'cache-1', role: 'standby', zone: 'eu-west-1b' },
  ],
}

function matchHost(query: string) {
  try {
    return new RegExp(query, 'i')
  } catch {
    return () => false
  }
}

function Demo() {
  return (
    <Inspector
      data={cluster}
      expandDepth={3}
      searchable
      searchMatcher={matchHost}
      aria-label="Cluster nodes"
    />
  )
}
```

A test function receives each key and value as text, and returns `true` for a
match. Because it doesn't say which characters matched, Inspector highlights
the whole field. In the example below, enter `100` to find the routes whose
latency is above 100 milliseconds.

```tsx
import { Inspector } from '@antadesign/anta'

const latency = {
  window: '5m',
  routes: [
    { route: '/transfer', p50: 41, p99: 380 },
    { route: '/balance', p50: 12, p99: 95 },
    { route: '/withdraw', p50: 55, p99: 1210 },
    { route: '/health', p50: 2, p99: 9 },
  ],
}

function matchThreshold(query: string) {
  const limit = Number(query)
  return (text: string) => Number.isFinite(limit) && text.trim() !== '' && Number(text) > limit
}

function Demo() {
  return (
    <Inspector
      data={latency}
      expandDepth={3}
      searchable
      searchMatcher={matchThreshold}
      aria-label="Route latency in milliseconds"
    />
  )
}
```

### Finding a match in a long list

Revealing a match opens only the ranges that contain it. In the example
below, search for `timeout` to jump to items 900 and 50,000 in a list of
100,000 samples. To keep the search field in view while users scroll, give
the tree a maximum height and its own scroll area, as this example's
`inspector-scroll` class does.

```tsx
import { Inspector } from '@antadesign/anta'

// 100,000 samples, with "timeout" at items 900 and 50,000.
const samples = Array.from({ length: 100000 }, (_, i) =>
  i === 900 || i === 50000 ? 'timeout' : Math.round(Math.sin(i / 50) * 1000) / 10)

function Demo() {
  return <Inspector className="inspector-scroll" data={{ samples }} searchable aria-label="Latency samples" />
}
```

```css
a-inspector.inspector-scroll > a-tree {
  max-height: 320px;
  overflow: auto;
}
```

### Search results

Search checks property names, symbol keys, and the text of each row's value.
For a value, that's a string's full text, a primitive's display text, or a
container's label, such as `Array(3)`, but never a closed row's preview of
its children. A Map's keys and values are on separate rows. Each row counts
once, as a key match when both its key and its value match. Search skips
array indices.

Search holds up to 1,000 matches at a time, and the count reads **1,000+
matches** until search knows the total. Stepping past either end of those
matches finds the next 1,000 in that direction. Past the end of the value,
stepping wraps around to the start, and stepping back from the first match
reads the value from its end, so it reaches the last match quickly. A row on
screen that matches is highlighted whether or not it's among the matches held.

Once search holds its 1,000 matches, it counts the rest in the background,
without a loader, by reading the value once from the start. The count grows a
few times a second and becomes exact when counting reaches the end, or reaches
the matches read from the end. On a 100 MB value, that takes about as long as
a full search. Typing a new query stops it.

Until then, the count includes every match search has read from either end of
the value, such as **2,000+ matches** after reading 1,000 from each. The
current match's position counts the matches read from the start, then the
ones read from the end, so after stepping back from the first match, the last
match can read **2,000 of 2,000+**.

A value that repeats the same object many times can hold far more rows than
it shows, so search stops after reading 1,000 rows inside repeated
references. It also checks only the loaded pages of a custom list. In both
cases, the count reads like **120+ matches**, because more matches may exist.
Search never calls getters, and it stops each branch at a cycle.

### Building your own search field

To build your own search field, pass the value and a matcher to the
`inspectorSearch` function. It returns the matching paths and a `complete`
flag. Pass `!complete` to the `partial` prop on a `TreeSearchBar` component,
so the count shows that more matches may exist. See the
[Search](./tree.md#search) section of the Tree docs for more information on
connecting a search field.

## Large values

Inspector reads a value only as users open its rows, and long lists open as
ranges, so a 100 MB value renders its first rows in under 30 ms on a recent
laptop. [Search](#search) reads the value until it finds 1,000 matches, then
counts the rest. Both run in the background when they take longer than a
frame, so typing stays responsive while they run.

In the example below, load a file of up to 100 MB to see how long each step
takes on your device.

```tsx
import { useState } from 'react'
import { Box, Button, Inspector } from '@antadesign/anta'

function Demo({ url }: { url: string }) {
  const [data, setData] = useState<unknown>()
  const load = async () => {
    const response = await fetch(url)
    setData(await response.json())
  }
  return (
    <Box display="grid" gap={12} style={{ width: '100%' }}>
      <Box>
        <Button size="small" label="Load" onClick={load} />
      </Box>
      {data !== undefined && <Inspector data={data} aria-label="Loaded file" />}
    </Box>
  )
}
```

## Showing a value inline

To put a value in a sentence or a table cell, set `layout="inline"`. The value
starts closed, as a summary that wraps with the text around it. When users
open it, Inspector shows the tree as a block. The example below shows an
assertion's details in a sentence, and each property's last value in a table.

```tsx
import { Box, Inspector, Text } from '@antadesign/anta'

function Demo() {
  const details = { expected: 1000000, observed: 999987.5, account: 'acct_9f31' }
  return (
    <Box display="grid" gap={16} style={{ width: '100%' }}>
      <Text>
        The assertion failed with <Inspector layout="inline" data={details} aria-label="Assertion details" /> after
        three retries.
      </Text>
      <table>
        <thead><tr><th>Property</th><th>Last value</th></tr></thead>
        <tbody>
          <tr><td>No account goes negative</td><td><Inspector layout="inline" data={{ account: 'acct_2', balance: 12.5 }} aria-label="Last value for No account goes negative" /></td></tr>
          <tr><td>Leader elected after a partition</td><td><Inspector layout="inline" data={{ term: 7, leader: 'api-1' }} aria-label="Last value for Leader elected after a partition" /></td></tr>
        </tbody>
      </table>
    </Box>
  )
}
```

## Showing values in a log or console

To build a log or console, use an inline Inspector for each entry, as the
example below does. Users can then open an error, a Map, or another value on
its own. A closed entry reads only as much of its value as its summary needs.

When an entry holds JSON text, parse it before you pass it to `data`, so users
can open its properties. Otherwise, Inspector shows it as one string.

```tsx
import { Box, Inspector, Text } from '@antadesign/anta'

function stackTrace(message: string) {
  return [
    `TransferError: ${message}`,
    '    at Ledger.transfer (src/ledger/transfer.ts:88:11)',
    '    at Driver.step (workload/driver.ts:42:5)',
    '    at async run (workload/main.ts:17:3)',
  ].join('\n')
}

function Demo() {
  const error = new Error('transfer tx_9f31 failed', { cause: new RangeError('index 9 out of range') })
  error.stack = stackTrace('transfer tx_9f31 failed')
  const entries = [
    { time: '12:04:01', message: 'transfer failed', value: error },
    { time: '12:04:01', message: 'ledger state', value: { accounts: 8, total: 999987.5, frozen: [] } },
    { time: '12:04:02', message: 'peers', value: new Map([['api-1', 'leader'], ['api-2', 'follower'], ['db', 'primary']]) },
    { time: '12:04:03', message: 'retries left', value: 2 },
  ]
  return (
    <Box display="grid" gap={4} style={{ width: '100%' }}>
      {entries.map(entry => (
        <Text key={`${entry.time}-${entry.message}`}>
          <span style={{ color: 'var(--text-3)' }}>{entry.time}</span> {entry.message}{' '}
          <Inspector layout="inline" data={entry.value} aria-label={entry.message} />
        </Text>
      ))}
    </Box>
  )
}
```

## Setting row size and shape

The `size` prop sets the text size and line height of every row. Set
`size="small"` to fit more rows in a panel, or `size="large"` to make values
easier to read. Without `size`, rows use the `medium` size.

Row corners follow your theme's Tree radius. The Antithesis theme uses pills,
and the Antune theme and the base styles use 4 px corners. To change the
corners in any theme, pass the `round` prop. On its own, `round` gives rows a
pill shape. You can also pass a number of pixels or a CSS length for a custom
radius, or `0` for square corners. Each Inspector in the example below marks
its `status` row as current, so you can compare the corners.

```tsx
import { Box, Inspector, type InspectorPath } from '@antadesign/anta'

function Demo() {
  const data = { run: 'run_4f2a', status: 'passing' }
  const current: InspectorPath = [{ type: 'property', key: 'status' }]
  return (
    <Box display="grid" gap={12} style={{ width: '100%' }}>
      <Inspector data={data} size="small" round current={current} aria-label="Small run inspector" />
      <Inspector data={data} current={current} aria-label="Medium run inspector" />
      <Inspector data={data} size="large" round={6} current={current} aria-label="Large run inspector" />
    </Box>
  )
}
```

## Limiting summary length

To shorten the summaries of closed rows, pass a number of characters to the
`previewBudget` prop. Inline summaries use 80 characters by default. To
remove the character limit, pass `Infinity`. Block summaries also end at the
row's edge. To move that edge, set the `--inspector-row-width` property, which
the [Styling](#styling) section describes.

In the example below, adjust **previewBudget** to compare the block and
inline layouts, and select **No limit (Infinity)** to see how each one handles
the full summary.

```tsx
import { useState } from 'react'
import { Box, Checkbox, Inspector, Slider, Text } from '@antadesign/anta'

const run = {
  run: 'run_4f2a', seed: 42, failing: ['transfer', 'withdraw'], took: '92.5s', retries: 3,
  worker: { host: 'api-2', zone: 'eu-west-1b' },
}

function Demo() {
  const [budget, setBudget] = useState(40)
  const [unlimited, setUnlimited] = useState(false)
  const previewBudget = unlimited ? Infinity : budget
  return (
    <Box display="grid" gap={12} style={{ width: '100%' }}>
      <Box display="flex" gap={16} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Box style={{ flex: '1 1 240px' }}>
          <Slider label="previewBudget" min={10} max={160} step={1} value={budget} disabled={unlimited}
            onValueChange={(_event, { value }) => setBudget(value)} />
        </Box>
        <Checkbox label="No limit (Infinity)" checked={unlimited} onStateChange={(_event, { next }) => setUnlimited(next === true)} />
      </Box>
      <Inspector data={{ run }} previewBudget={previewBudget} aria-label="Run, block layout" />
      <Text>
        Inline: <Inspector layout="inline" data={run} previewBudget={previewBudget} aria-label="Run, inline layout" />
      </Text>
    </Box>
  )
}
```

## Fitting a narrow container

Deeply nested rows need space for both their indentation and their text. In
a narrow container, such as a sidebar or a table cell, Inspector scrolls
horizontally so the row text keeps its room. In the example below, adjust
**Container width** to see when the tree starts to scroll.

To change how much text space Inspector keeps before it scrolls, set the
`--inspector-min-text-width` property, which the [Styling](#styling) section
describes.

```tsx
import { useState } from 'react'
import { Box, Inspector, Slider } from '@antadesign/anta'

let failure: Record<string, unknown> = { error: 'balance below zero after transfer tx_9f31', code: 'E_BALANCE' }
for (const key of ['account', 'ledger', 'shard', 'replica', 'region', 'cluster', 'run']) failure = { [key]: failure }

function Demo() {
  const [width, setWidth] = useState(240)
  return (
    <Box display="grid" gap={12} style={{ width: '100%' }}>
      <Slider label="Container width" min={160} max={640} step={10} value={width} valueSuffix="px"
        onValueChange={(_event, { value }) => setWidth(value)} />
      <Box style={{ width: `${width}px`, maxWidth: '100%', border: '1px solid var(--border-2)', borderRadius: 4, padding: 4 }}>
        <Inspector data={failure} expandDepth={10} aria-label="Nested failure" />
      </Box>
    </Box>
  )
}
```

## Inspecting errors

An error's summary shows its name and message. To read its `cause` and
`stack`, open the error, such as `failure` in the example below. An
`AggregateError` also lists its `errors`. An opened error also shows the
error's other enumerable properties, such as a `code` field. The `self`
property refers back to the object that holds it, and selecting it moves focus
to that row, which the [Circular references](#circular-references) section
describes.

```tsx
import { Inspector } from '@antadesign/anta'

function stackTrace(message: string) {
  return [
    `TransferError: ${message}`,
    '    at Ledger.transfer (src/ledger/transfer.ts:88:11)',
    '    at Driver.step (workload/driver.ts:42:5)',
    '    at async run (workload/main.ts:17:3)',
  ].join('\n')
}

function Demo() {
  const cause = new RangeError('index 9 out of range')
  cause.stack = 'RangeError: index 9 out of range\n    at Log.entry (src/raft/log.ts:40:9)'
  const failure = new Error('commit failed', { cause })
  failure.stack = stackTrace('commit failed')
  const node: Record<string, unknown> = { id: 'api-1', role: 'leader', failure }
  node.self = node
  return <Inspector data={node} expandDepth={2} aria-label="Cluster node" />
}
```

## Kinds of values

Inspector gives each JavaScript type its own summary, and shows the value's
contents when users open its row.

An object shows its enumerable data properties, including inherited ones,
although **Copy JSON** copies only its own. To avoid running your code while
users inspect a value, Inspector never calls getters. Getter properties don't
appear, and an array element defined by a getter appears as `<getter>`.

### Primitives and long strings

Numbers, bigints, booleans, `null`, and `undefined` each take one row. Strings
appear in quotes, unless you pass the `unquotedStrings` prop. A string can
open when it's multiline or longer than `previewBudget`, or longer than 80
characters when you don't pass `previewBudget`. Users can then read its text
without escape characters. In the example below, `log` and `long` open this
way.

```tsx
import { Inspector } from '@antadesign/anta'

const data = {
  count: 42,
  ratio: -0.5,
  big: 12345678901234567890n,
  ok: true,
  missing: null,
  unset: undefined,
  name: 'ledger-api',
  log: 'transfer started\ntransfer failed: total mismatch\nretrying in 2s',
  long: 'x'.repeat(40) + ' a long string ends in an ellipsis on a closed row, and opens to show all of its text ' + 'y'.repeat(40),
}

function Demo() {
  return <Inspector data={data} aria-label="Primitives and long strings" />
}
```

### Arrays and nested objects

An array's label shows its length, and each element's row shows its index. In
a sparse array, such as `sparse` in the example below, Inspector labels each
gap with its number of empty slots, such as `<1 empty slot>`. Empty arrays and
objects appear as `[]` and `{}`.

```tsx
import { Inspector } from '@antadesign/anta'

const data = {
  results: [
    { test: 'transfer', ok: true, retries: 0 },
    { test: 'withdraw', ok: false, retries: 2, error: { code: 'E_BALANCE', account: 'acct_2' } },
  ],
  sparse: [1, , 3],
  empty: { list: [], object: {} },
}

function Demo() {
  return <Inspector data={data} expandDepth={3} aria-label="Arrays and nested objects" />
}
```

### Map and Set

Each Map entry has its own row, which opens to show its `key` and `value`
separately. Inspector numbers Map entries and Set items by their position.
Empty collections appear as `Map{}` and `Set{}`.

**Copy path** works for Map entries with keys such as `'api-1'` or `7`. It's
disabled for Set items, for Map `key` rows, and for entries with object or
symbol keys.

```tsx
import { Inspector } from '@antadesign/anta'

const data = {
  roles: new Map<unknown, unknown>([
    ['api-1', 'leader'],
    ['api-2', 'follower'],
    [{ host: 'db', port: 5432 }, 'primary'],
    [7, ['term', 7]],
  ]),
  tags: new Set(['flaky', 'slow', { owner: 'ledger' }]),
  none: new Map(),
}

function Demo() {
  return <Inspector data={data} expandDepth={2} aria-label="Map and Set" />
}
```

### Symbols

Inspector shows a symbol by its description, its well-known name, such as
`Symbol.iterator`, or its registered key. Properties with symbol keys appear
after the string keys, with labels such as `[Symbol("trace")]`. A
symbol-keyed property appears only when it's the object's own, enumerable
data property.

```tsx
import { Inspector } from '@antadesign/anta'

const trace = Symbol('trace')
const tag = Symbol('tag')
const registered = Symbol.for('app.key')
const data = {
  asValues: [trace, Symbol.iterator, registered],
  asKeys: { plain: 1, [trace]: 2, [tag]: 3, [registered]: 4 },
}

function Demo() {
  return <Inspector data={data} expandDepth={2} aria-label="Symbols" />
}
```

### RegExp, Error, and Date

A regular expression shows its pattern and flags. An error opens to show its
details, which the [Inspecting errors](#inspecting-errors) section describes.
A date shows its ISO timestamp in UTC, and an invalid date appears as
`Date("Invalid Date")`.

```tsx
import { Inspector } from '@antadesign/anta'

const cause = new RangeError('index 9 out of range')
cause.stack = 'RangeError: index 9 out of range\n    at Log.entry (src/raft/log.ts:40:9)'
const failure = new Error('commit failed', { cause })
failure.stack = 'Error: commit failed\n    at Ledger.commit (src/ledger/commit.ts:88:11)'

const data = {
  pattern: /^acct_\d+$/gi,
  failure,
  started: new Date(Date.UTC(2026, 10, 21, 9, 30)),
  invalid: new Date('not a date'),
}

function Demo() {
  return <Inspector data={data} expandDepth={2} aria-label="RegExp, Error, and Date" />
}
```

### Classes and instances

A class opens to show its static members, and an instance opens to show its
fields. Both labels name the class. A class or instance can open only
when it has members to show, so in the example below, `Account` and `account`
open, but `Marker` and `marker` don't.

```tsx
import { Inspector } from '@antadesign/anta'

class Account {
  static count = 2
  static currency = 'USD'
  id = 'acct_2'
  balance = 12.5
  frozen = false
}

class Marker {}

function Demo() {
  return <Inspector data={{ Account, account: new Account(), Marker, marker: new Marker() }} expandDepth={2} aria-label="Classes and instances" />
}
```

### Functions

A function's label shows its name and kind, such as `ƒ transfer()`,
`async ƒ load()`, or `ƒ* steps()`, and an anonymous function appears as
`ƒ ()`. A function opens to show its properties, and **Copy function**
copies its source.

```tsx
import { Inspector } from '@antadesign/anta'

const data = {
  named: function transfer(amount: number) { return amount },
  arrow: (amount: number) => amount * 2,
  method: { retry() { return true } }.retry,
  async: async function load() { return 1 },
  generator: function* steps() { yield 1 },
  anonymous: [function () { return 1 }][0],
}

function Demo() {
  return <Inspector data={data} aria-label="Functions" />
}
```

### Generators and iterators

Reading the items of a generator or iterator would advance it, so Inspector
keeps these rows closed and leaves each one at its current position. The label
shows the type of a generator, async generator, or built-in iterator, such as
`Generator{}` or `Map Iterator{}`.

```tsx
import { Inspector } from '@antadesign/anta'

function* steps() {
  yield 'start'
  yield 'finish'
}

async function* poll() {
  yield 1
}

const data = {
  generator: steps(),
  asyncGenerator: poll(),
  arrayIterator: ['a', 'b'][Symbol.iterator](),
  mapEntries: new Map([['api-1', 'leader']]).entries(),
  setValues: new Set(['flaky']).values(),
  stringIterator: 'ok'[Symbol.iterator](),
}

function Demo() {
  return <Inspector data={data} aria-label="Generators and iterators" />
}
```

### Circular references

A circular reference names the ancestor it points to, such as
`Circular Ref(api_node)`, or `Circular Ref(root object)` for the value passed
to `data`. When users select the reference or press Enter on it, Inspector
moves focus to that ancestor and highlights it briefly. An object that appears
in several places outside a cycle opens independently in each place.

```tsx
import { Inspector } from '@antadesign/anta'

const peers: { id: string; leader: unknown }[] = []
const api_node: Record<string, unknown> = { id: 'api-1', peers }
peers.push({ id: 'api-2', leader: api_node })
api_node.self = api_node
const data: Record<string, unknown> = { api_node }
data.whole = data

function Demo() {
  return <Inspector data={data} expandDepth={3} aria-label="Circular references" />
}
```

### Large lists and ranges

In the example below, open `samples` to see 1,500 items grouped first into
ranges of 1,000, then into ranges of 100. A range has no copy menu or data
path of its own. You can read more about ranges in the
[Showing long lists](#showing-long-lists) section.

```tsx
import { Inspector } from '@antadesign/anta'

const samples = Array.from({ length: 1500 }, (_, i) => Math.round(Math.sin(i / 40) * 1000) / 10)

function Demo() {
  return <Inspector data={{ samples }} aria-label="Large lists and ranges" />
}
```

### A primitive at the root

To display a single primitive, pass it directly to `data`, and Inspector
shows it as one row. Long and multiline strings can still open to show their
text.

```tsx
import { Fragment } from 'react'
import { Box, Inspector, Text } from '@antadesign/anta'

const values = [
  { label: 'number', data: 42 },
  { label: 'string', data: 'ledger-api' },
  { label: 'null', data: null },
  { label: 'undefined', data: undefined },
  { label: 'bigint', data: 12345678901234567890n },
  { label: 'symbol', data: Symbol('trace') },
]

function Demo() {
  return (
    <Box display="grid" gap={8} style={{ width: '100%', gridTemplateColumns: 'max-content minmax(0, 1fr)', alignItems: 'baseline' }}>
      {values.map(({ label, data }) => (
        <Fragment key={label}>
          <Text size="small">{label}</Text>
          <Inspector data={data} aria-label={`Root value: ${label}`} />
        </Fragment>
      ))}
    </Box>
  )
}
```

## Custom types

To choose how Inspector shows instances of your own class, such as a duration
stored in milliseconds, define an `[inspectorRepr]` method on the class.
Inspector calls it with an `InspectorReprVisitor`, and you call the visitor's
methods to describe what to show. In the example below, `Moment` appears as a
constructor call, `Duration` formats milliseconds as a readable duration, and
`Container` shows only selected fields.

| Visitor method | Shows | Example |
| --- | --- | --- |
| `constructor_call(name, ...args)` | A constructor call with an expandable list of arguments | `Moment(4021.88, -88127n)` |
| `class_object_like(name, members)` | A named object with the members you choose | `Container{name:"api-1",pid:311}` |
| `iterable_like(name, items)` | A named list | `EventLog[…]` |
| `span(text, type)` | Text styled as the given token type, such as `'number'` | `1m 32.5s` |
| `visit(value)` | Another value, shown like any other | |

```tsx
import { Inspector, inspectorRepr, type InspectorReprVisitor } from '@antadesign/anta'

class Moment {
  constructor(public vtime: number, public inputHash: bigint) {}
  [inspectorRepr](v: InspectorReprVisitor) { v.constructor_call('Moment', this.vtime, this.inputHash) }
}

class Duration {
  constructor(public ms: number) {}
  [inspectorRepr](v: InspectorReprVisitor) {
    const s = this.ms / 1000
    v.span(s >= 60 ? `${Math.floor(s / 60)}m ${(s % 60).toFixed(1)}s` : `${s.toFixed(3)}s`, 'number')
  }
}

class Container {
  socket = { fd: 7, buffered: new Uint8Array(64) }
  constructor(public name: string, public image: string, public pid: number) {}
  [inspectorRepr](v: InspectorReprVisitor) {
    v.class_object_like('Container', { name: this.name, image: this.image, pid: this.pid })
  }
}

function Demo() {
  const event = {
    at: new Moment(4021.88, -8812736451927364n),
    took: new Duration(92500),
    container: new Container('api-1', 'demo/api:1.4.2', 311),
  }
  return <Inspector data={event} expandDepth={2} aria-label="Event" />
}
```

A list from `iterable_like` loads `chunkSize` items per page, so it can
represent an iterable of unknown length. To load the next page, users select
**Show more**. Search covers only the loaded pages, and copying stops at
1,000,000 characters.

If the method throws, Inspector displays `<inaccessible>`. The method's key is
`Symbol.for('anta.to-repr')`, so separate copies of Anta in one application
recognize the same method.

<a id="keyboard-accessibility"></a>

## Keyboard and accessibility

Give each Inspector an `aria-label` so screen reader users can tell what it
contains. Screen readers announce each row's text, its level, and whether
it's opened.

Press Tab to move focus into the tree, then use the arrow keys to move between
visible rows. The tree is one Tab stop.

| Key | Action |
| --- | --- |
| Down / Up | Next or previous row |
| Home / End | First or last row |
| Page Down / Page Up | Ten rows down or up |
| Right | Open a closed row. On an open row or a leaf, move to **More actions** if available, or to the first child. |
| Left | Close an open row, or move to its parent |
| Enter / Space | Open or close a row or range, show the next page, or jump from a cycle to its row |
| Alt+Enter or Alt+click | Open or close a row and its descendants |
| Shift+F10 / Menu key | Open the copy menu for the row |

So that one keypress can't open an entire large value, Alt+Enter and
Alt+click stop opening rows once the branch shows at least 500 rows.

On **More actions**, press Enter or Space to open the copy menu, and Left or
Escape to return to the row. Down and Up move to the next or previous row.

When you pass the `searchable` prop, the search field's name is **Search**
followed by the tree's `aria-label`, such as **Search Region report**.

| Key | Action |
| --- | --- |
| Enter | Reveal the next match |
| Shift+Enter | Reveal the previous match |
| Escape | Clear the field |

The **Previous match** and **Next match** buttons are disabled when there
are no matches. Screen readers announce changes to the match count, such
as **2 of 5**.

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | unknown | — | Any JavaScript value to inspect, including parsed JSON. Inspector caches what it reads. Pass a new object to show changes made in place. |
| `actionsPlacement?` | 'start' \| 'end' | 'start' | Place the copy menu button after the value or at the end of the row. |
| `aria-label?` | string | — | Accessible name for the tree, such as `"Test result"`. Inspector uses it to name the search field as well. |
| `chunkSize?` | number | 100 | Maximum children in the smallest range. Arrays, objects, Maps, and Sets with more children use ranges, which nest by powers of ten. A custom list from `iterable_like` uses this many items per page. |
| `current?` | InspectorPath | — | Highlights the row at this path. When the current row changes, Inspector scrolls it into view and leaves focus in place. Use `inspectorExpandToPath` to open its ancestors. A selected search match takes precedence. |
| `defaultOpen?` | string[] | — | Initial open rows in uncontrolled mode, as path keys. Include the keys of each row's ancestors. Omit to use `expandDepth`. |
| `expandDepth?` | number | 1 in block layout, 0 in inline layout | Number of levels to open on first render. Use `0` to show a closed summary. Strings start closed when using `expandDepth`. |
| `layout?` | 'block' \| 'inline' | 'block' | `block` shows the tree on its own lines. `inline` fits a closed summary into surrounding content and displays the tree as a block when opened. |
| `numericBase?` | 'binary' \| 'octal' \| 'decimal' \| 'hex' | 'decimal' | Number base used when displaying numbers. |
| `onStateChange?` | (event, detail) => void | — | Runs when a row requests an open or close. In controlled mode, pass `detail` and the latest open keys to `applyOpenRequest` so requests that arrive before a render can all apply. In uncontrolled mode, call `event.preventDefault()` to cancel the change. |
| `open?` | string[] | — | Path keys of open rows in controlled mode. Update them in `onStateChange` to accept a request. Inspector ignores keys for missing rows. Range keys depend on list length and `chunkSize`. Omit for uncontrolled state. |
| `previewBudget?` | number | 80 in inline layout, unset in block layout | Character limit for closed summaries, including spaces after commas and colons. Pass `Infinity` to remove this limit. Block summaries also truncate at the row's edge. A string can open if it contains a newline or exceeds this limit, with an 80-character threshold when omitted. |
| `round?` | boolean \| number \| string | — | Sets the radius of each row. Use `true` for a pill, or pass a number in pixels or a CSS length. Omit to use the theme's Tree radius. |
| `searchable?` | boolean | — | Adds a search field for row keys and values. Navigating to a match opens its ancestors and scrolls it into view. |
| `searchMatcher?` | (query) => InspectorMatcher | — | Creates a matcher from the search query. Return a RegExp to highlight matching text or a predicate to highlight entire matching fields. The default ignores case and matches whitespace flexibly. Define the function outside the component or memoize it to reuse search results. |
| `size?` | 'small' \| 'medium' \| 'large' | 'medium' | Sets row typography. Small uses 11px text with 16px line height, medium uses 12px with 18px, and large uses 14px with 22px. |
| `textPageSize?` | number | 5000 | Characters to show per page when a string is open. |
| `unquotedStrings?` | boolean | — | Show strings without quotes. |

## Web component

Inspector builds its rows from data, so it has no HTML form of its own. The
JSX component renders an `a-tree` and a copy menu inside an `a-inspector`
element. To build a tree in HTML, see the
[Web component](./tree.md#web-component) section of the Tree docs.

## Styling

Inspector rows use your theme's monospace font and text colors. To set row
typography and shape, use the `size` and `round` props, which the
[Setting row size and shape](#setting-row-size-and-shape) section describes.
For custom typography, set the `--inspector-font-size` and
`--inspector-line-height` properties. Give Inspector a `className` so your CSS
applies only to that Inspector.

To fit more levels in a narrow panel, reduce `--inspector-indent`, as this
example's `inspector-tight` class does. Keep it at `14px` or more to leave
room for the indicator.

```css
a-inspector.inspector-tight {
  --inspector-indent: 14px;
}
```

To line up the **More actions** buttons at the end of each row, set
`actionsPlacement="end"`. By default, each button follows its value.

```tsx
<Inspector
  data={{ run: 'run_4f2a', results: [{ id: 't1', ok: true }] }}
  expandDepth={2}
  aria-label="Run"
  actionsPlacement="end"
/>
```

To change where block summaries end, set `--inspector-row-width`. The default
is `120ch`, including indentation, and `100%` lets summaries fill the
available width. To reserve more text space before the tree scrolls
horizontally, set `--inspector-min-text-width`, which defaults to `24ch`.

Inspector's rows are Tree rows, so you can style `a-inspector` and its rows
with plain CSS. To target a type of row, match `data-type` to `node`, `text`,
`chunk`, or `more`. In search results, matching rows have `data-match`, the
current row has `data-current`, and matching text is in a `mark` element. A
row reached through a circular reference has `data-revealed` briefly. See the
[Styling](./tree.md#styling) section of the Tree docs for more information on
styling rows.

## Example

```tsx
import { Inspector, Text } from '@antadesign/anta'

function Demo() {
  const config = { retries: 3, timeout_ms: 2500, endpoint: 'http://api-1:8080' }
  const failure = new Error('Ledger total is not conserved', {
    cause: new RangeError('index 9 out of range'),
  })
  const run = {
    id: 'run_4f2a9c1e',
    started: new Date('2026-11-14T03:12:44.120Z'),
    summary: { total: 25, passing: 21, failing: 4 },
    properties: [
      { name: 'Ledger total is conserved', type: 'always', status: 'failing', hits: 40211, error: failure },
      { name: 'No account goes negative', type: 'always', status: 'passing', hits: 118342 },
      { name: 'Leader is elected after a partition heals', type: 'sometimes', status: 'passing', hits: 88 },
    ],
    logs: new Map([
      ['api-1', ['leader elected term=7', 'ECONNRESET from db-primary']],
      ['workload', [
        'transfer tx_9f31 ok',
        'Traceback (most recent call last):\\n  File "driver.py", line 42, in main\\n    client.transfer(src, dst, amount)\\nTransferError: connection reset by peer',
      ]],
    ]),
    coverage: Array.from({ length: 250 }, (_, i) => Math.round((1 - Math.exp(-i / 60)) * 1000) / 1000),
    config,
    retryConfig: config,
    self: null as unknown,
  }
  run.self = run
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <Text>
        Assertion failed with{' '}
        <Inspector layout="inline" data={{ expected: 1000000, observed: 999987.5, account: 'acct_9f31' }} aria-label="Assertion details" />{' '}
        after 3 retries.
      </Text>
      <Inspector data={run} aria-label="Test run" />
    </div>
  )
}
```
