# Inspector

Use Inspector to explore test results, errors, and logs in an expandable tree.
Pass JavaScript objects, individual values, or parsed JSON to `data`.

## Open a level at a time

Give the tree an `aria-label` that names what it shows. By default, Inspector
opens the root so you can see its immediate children. Set `expandDepth` to
open more levels at the start.

In this example, select `balances` to see the recorded values or `stack` to
read the stack trace. With a row focused, press Enter to open or close it.
Long and multiline strings open as plain text. Select **Show more** when a
string continues past the current page.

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

## Copy values and paths

Select **More actions** or right-click a row to open its copy menu. With a row
focused, press Shift+F10. Right-click selected text to copy that selection
from the browser's menu.

- **Copy string** copies the raw text, and **Copy function** copies the
  source. Other types use Inspector's text representation, which can describe
  Maps, errors, and circular references.
- **Copy JSON** copies compact JSON. If serialization changes or skips fields,
  the menu shows a warning and its tooltip identifies the affected paths.
- **Copy path** copies a JavaScript expression such as
  `results[0].details.error` or `byKey.get("api-1")`. The action is disabled
  for rows without a JavaScript path, such as Set items.

Try **Copy string** on `log`, **Copy path** on the Map entry for `api-1`, and
**Copy JSON** on `options` to see a warning for the `previous` property.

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

**Copy JSON** follows the conversions of `JSON.stringify` for supported
values. For objects, it copies only own enumerable properties. It skips
symbol keys, named array properties, and properties whose values are
`undefined`, functions, or symbols.
It writes those values as `null` in arrays. Empty array slots, non-finite
numbers, and invalid dates also become `null`. A valid Date becomes an ISO
string.

The menu disables **Copy JSON** and gives the reason for unsupported values
such as cycles, bigints, Maps, Sets, class instances, and errors. The action
skips custom `toJSON` methods, stops if it encounters a getter it would need
to call, and limits JSON output to 1,000,000 characters.

## Search a value

Add `searchable` to find a property or value at any depth. Search ignores case
and treats a space as any whitespace. Enter `countries` in this example to
find each property with that name and the string that mentions it.

Select **Next match** or **Previous match** to open a match's ancestors and
scroll to its highlighted row. In the search field, press Enter or Shift+Enter
to move between matches and Escape to clear the query. Focus stays in the
search field while you navigate with the keyboard.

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

### Match a pattern or threshold

Use `searchMatcher` to interpret a query. Return a regular expression to
highlight the matching text. Try `^(api|db)-\d$` to find API and database host
names. If the pattern is invalid, the example returns a matcher that finds
nothing.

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

Return a function to test a key or a value as text. Inspector highlights the
whole field when the function returns `true`. Enter `100` to find route
latencies above 100 milliseconds.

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

### Find a match in a long list

Revealing a match opens the ranges that contain it. Search `timeout` to jump
to indices 900 and 50,000 in a list of 100,000 samples. Give the tree a
maximum height and its own scroll area to keep the search field in view.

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
It matches the full text of a string, a primitive's display text, or a
container's label such as `Array(3)`. Map keys and values have separate rows.
Each row counts once, with the key taking precedence when both fields match.
Search skips array indices and previews that repeat the text of child rows.

A count such as **120+ matches** means more matches may exist. Search stops
after 1,000 rows inside repeated references and checks the currently loaded
pages of custom lists. It skips getters and stops each branch at a cycle.

Use `inspectorSearch(data, matcher)` to get matching paths for your own
search interface. Pass `!complete` from its result to `TreeSearchBar` as
`partial` to show an incomplete count. [Build a search field with Tree](./tree.md#search)

## Show a value inline

Use `layout="inline"` to put an inspectable value in a sentence or table cell.
The value starts closed as a summary. Open it to show the tree as a block.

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

## Show values in a log or console

Render an inline Inspector for each entry in a log or console. Readers can
open an error, a Map, or another value independently. A closed entry reads
only as much of its data as the summary needs. Parse JSON text before passing
it to `data` so readers can open its properties.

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

## Set row size and shape

Use `size="small"` to fit more rows in a panel or `size="large"` to make
values easier to read. Medium is the default.

Inspector uses the theme's Tree radius. Antithesis uses pills, and Antune
and the base styles use 4 px corners. Pass `round` for pills in any theme.
Use a number in pixels or a CSS length for a custom radius, or `0` for
square corners.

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

## Limit summary length

Use `previewBudget` to shorten summaries of closed rows. Block summaries also
truncate at the row's edge. Inline summaries use 80 characters by default.
Pass `Infinity` to remove the character limit.

Adjust **previewBudget** to compare the two layouts. Select **No limit
(Infinity)** to see how each layout handles the full summary.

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

## Fit a narrow container

Deeply nested rows need space for both indentation and text. In a narrow
sidebar or table cell, Inspector scrolls horizontally to leave room for the
row text. Adjust **Container width** to see when the tree starts to scroll.
[Customize row widths](#styling)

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

## Show long lists

Inspector groups the children of large arrays, objects, Maps, and Sets into
ranges. Open a range such as `[0…99]` to inspect its children. Inspector
renders a range's children when you open it.

Use `chunkSize` to set the number of items in the smallest range. It defaults
to 100. Compare 1,500 samples with the default size and 100,000 events with
`chunkSize={50}`. The nested ranges let you reach a distant item directly.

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

## Control which rows are open

Use `defaultOpen` to choose which rows start open. To control the open rows
after rendering, pass `open` and update it in `onStateChange`. Both props take
string keys. Use `inspectorPathKey(path)` to generate a key from an
`InspectorPath`.

To reveal a nested row, use `inspectorExpandToPath` to add its ancestors to
`open`, including any ranges that contain it. Pass the path itself to
`current` to highlight and scroll to the row without moving focus. Try
**Expand to results[1].error**.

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

The example uses `applyOpenRequest` with a state updater so each request applies
to the latest open rows. [Handle open requests in Tree](./tree.md#controlling-open-branches)

## Replace the value

Replace `data` to compare two snapshots in the same tree. Inspector keeps rows
open where their paths still exist. Select **Show seed 43** to switch runs.
The `nodes` and `api-2` rows stay open because both runs have them.

Pass a new object or Map to show changes made in place. Inspector caches
what it reads from the current data.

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

To save open rows across changes to list length or `chunkSize`, store their
data paths. When restoring state, use `inspectorExpandToPath` to find the new
ranges and `inspectorPathKey` to open each saved row.

<a id="errors-cycles-and-repeated-values"></a>

## Inspect error details

An error's summary shows its name and message. Open `failure` to inspect its
`cause` and `stack`. An `AggregateError` also exposes its `errors` list.
Select `self` to return to the object it references.
[Explore circular references](#circular-references)

Inspector skips getter properties on objects. An array element defined by a
getter appears as `<getter>`.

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

Inspector gives each JavaScript type a summary and shows its contents when
you open the row.

### Primitives and long strings

Numbers, bigints, booleans, `null`, and `undefined` each take one row. Strings
appear in quotes by default. Open a multiline string or one that exceeds the
character budget to read its text without escapes.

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

Open an array to see its length and each element's index. In a sparse array,
Inspector labels gaps as empty slots. Empty arrays and objects appear as
`[]` and `{}`.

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

Open a Map entry to inspect its `key` and `value` separately. Inspector numbers
Map entries and Set items by position. Empty collections appear as `Map{}`
and `Set{}`.

**Copy path** is available for Map entries with keys such as `'api-1'` or `7`.
It is disabled for Set items, Map `key` rows, and entries with object or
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

Inspector shows symbols by their description, well-known name, or registered
key. Own enumerable symbol-keyed data properties appear after string keys,
with labels such as `[Symbol("trace")]`. The standalone `repr()` function
omits symbol-keyed properties by default.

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

Regular expressions show their pattern and flags. Open an error to read its
details. Dates show their ISO timestamp in UTC, and invalid dates appear as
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

Open a class to see its static members or an instance to see its own fields.
The label identifies the class in both cases. A class or instance opens when
it has members to show.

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

Function labels show the name and kind, such as `ƒ transfer()`, `async ƒ load()`,
or `ƒ* steps()`. Anonymous functions appear as `ƒ ()`. Open a function to see
its own properties, or choose **Copy function** to get its source.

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

Inspector displays the type of a generator, async generator, or built-in
iterator, such as `Generator{}` or `Map Iterator{}`. These rows stay closed
so inspecting them leaves the iterator at its current position.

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
`Circular Ref(api_node)` or `Circular Ref(root object)`. Select the reference
or press Enter to move focus to that ancestor and highlight it briefly.
Shared objects can open independently wherever they appear outside a cycle.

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

Open `samples` to see 1,500 items grouped first into ranges of 1,000 and then
into ranges of 100. A range has no copy menu or data path of its own.
[Configure range size](#show-long-lists)

```tsx
import { Inspector } from '@antadesign/anta'

const samples = Array.from({ length: 1500 }, (_, i) => Math.round(Math.sin(i / 40) * 1000) / 10)

function Demo() {
  return <Inspector data={{ samples }} aria-label="Large lists and ranges" />
}
```

### A primitive at the root

Pass a primitive directly to `data` to display it as a single row. Long and
multiline strings can open to show their text.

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

Define an `[inspectorRepr]` method to choose how Inspector presents instances
of a class. The method receives an `InspectorReprVisitor`. Call its methods
to choose the fields or format to show. In this example, `Duration` formats
milliseconds as a readable duration and `Container` shows selected fields.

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

Lists defined with `iterable_like` load `chunkSize` items per page so they
can represent iterables of unknown length. Select **Show more** to load the
next page. Search covers the loaded pages, and copy stops at 1,000,000
characters.

If the method throws, Inspector displays `<inaccessible>`. The method key
uses `Symbol.for('anta.to-repr')`, so separate copies of Anta recognize it.

<a id="keyboard-accessibility"></a>

## Keyboard and accessibility

Press Tab to enter the tree. The tree is one Tab stop, and arrow keys move
focus between rows.

| Key | Action |
| --- | --- |
| Down / Up | Next or previous row |
| Home / End | First or last row |
| Page Down / Page Up | Ten rows down or up |
| Right | Open a closed row. On an open row or a leaf, move to **More actions** if available, or to the first child. |
| Left | Close an open row, or move to its parent |
| Enter / Space | Open or close a row or range, show the next page, or jump from a cycle to its row |
| Alt+Enter | Open or close a branch and its descendants. Alt+click does the same. |
| Shift+F10 / Menu key | Open the copy menu for the row |

Screen readers announce a row's text, its level in the tree, and the expanded
or collapsed state of branches. Alt+Enter and Alt+click stop opening more
rows once the branch shows at least 500 rows.

On **More actions**, press Enter or Space to open the copy menu. Press Left or
Escape to return to the row. Press Down or Up to move to the next or previous
row.

The search field uses the name **Search** followed by the tree's `aria-label`,
such as **Search Region report**.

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

Use the JSX `Inspector` to generate rows from data. It renders an `a-tree`
and a copy menu inside `a-inspector`. For a tree you build from HTML, use the
[Tree markup reference](./tree.md#web-component).

## Styling

Inspector rows use the theme's monospace font and text colors. Use `size` and
`round` to set row typography and shape. For custom typography, set
`--inspector-font-size` and `--inspector-line-height`. Use your own selectors
to scope CSS to one Inspector. [Set row size and shape](#set-row-size-and-shape)

Reduce `--inspector-indent` to fit more levels in a narrow panel. Use at least
`14px` to leave room for the disclosure indicator.

```css
a-inspector.inspector-tight {
  --inspector-indent: 14px;
}
```

Set `actionsPlacement="end"` to align the copy menu buttons at the ends of
their rows. By default, each button follows its value.

```tsx
<Inspector
  data={{ run: 'run_4f2a', results: [{ id: 't1', ok: true }] }}
  expandDepth={2}
  aria-label="Run"
  actionsPlacement="end"
/>
```

Set `--inspector-row-width` to change where block summaries truncate. The
default is `120ch`, including indentation. Use `100%` to let summaries fill
the available width. Set `--inspector-min-text-width` to reserve text space
before the tree scrolls horizontally. It defaults to `24ch`.

Style `a-inspector` and its Tree rows with plain CSS. Match `data-type` to
`node`, `text`, `chunk`, or `more` to target a row type. Search results use
`data-match` for matching rows, `data-current` for the current row, and
`mark` for matching text. A row reached through a circular reference has
`data-revealed` briefly. [Style Tree rows](./tree.md#styling)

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
