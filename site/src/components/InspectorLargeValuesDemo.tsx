import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Button, ButtonCopy, Inspector, Progress, RadioGroup, Switch, Text } from '@antadesign/anta'
import styles from './InspectorLargeValuesDemo.module.css'

// Loads large JSON files into Inspector and shows how long each step takes on
// the reader's device. The files are gzipped copies of json-ext's benchmark
// files, in the folder at PUBLIC_LARGE_JSON_BASE_URL: the demo data server in
// development, an S3 folder in production.

type DemoFile = {
  name: string
  bytes: number
  downloadBytes: number
  terms: { term: string; matches: number }[]
}

type Phase =
  | { kind: 'idle' }
  | { kind: 'confirm' }
  | { kind: 'loading'; received: number; total: number | null }
  | { kind: 'parsing' }
  | { kind: 'ready' }
  | { kind: 'error'; message: string }

type Timings = { load?: number; render?: number; search?: number; heap?: number }

const BASE_URL: string | undefined = import.meta.env.PUBLIC_LARGE_JSON_BASE_URL || undefined
const JSON_EXT = 'https://github.com/discoveryjs/json-ext'
const LICENSE_URL = `${JSON_EXT}/blob/3872c34b/LICENSE`
// The files at json-ext commit 3872c34b. Search terms and match counts come
// from the large-JSON stress test.
const FILES: DemoFile[] = [
  { name: 'small.json', bytes: 2_077_471, downloadBytes: 193_937, terms: [{ term: 'dpmxyubj', matches: 1008 }, { term: 'snzopdut', matches: 1 }] },
  { name: 'medium.json', bytes: 13_693_865, downloadBytes: 1_645_482, terms: [{ term: 'hyyjpfe', matches: 3084 }, { term: 'tkg76v6n', matches: 1 }] },
  { name: 'big.json', bytes: 99_947_225, downloadBytes: 8_249_002, terms: [{ term: 'pjovdmjn', matches: 795_751 }, { term: '4765996', matches: 1 }] },
]
// Search reads the whole value on every change to the query: about 0.1 s at
// 14 MB and 10 s at 100 MB on a fast laptop. The docs advise this limit.
const SEARCH_LIMIT = 20e6
const WARN_LIMIT = 50e6

const mb = (bytes: number) => `${(bytes / 1e6).toFixed(bytes < 10e6 ? 1 : 0)} MB`
const ms = (value: number) => value < 1000 ? `${Math.round(value)} ms` : `${(value / 1000).toFixed(1)} s`
const now = () => performance.now()
const heapUsed = () => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
const lowMemory = () => ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4
const fileUrl = (name: string) => new URL(`${name}.gz`, BASE_URL!.endsWith('/') ? BASE_URL : `${BASE_URL}/`)

/** Runs `done` after the next frame paints: a frame callback, then a task. */
function afterPaint(done: () => void) {
  requestAnimationFrame(() => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => done()
    channel.port2.postMessage(null)
  })
}

/**
 * Decompresses the stream if it starts with gzip's signature. A host that sets
 * `Content-Encoding: gzip` has the browser decompress it first, so the bytes
 * arrive as plain JSON.
 */
async function gunzipIfNeeded(source: ReadableStream<Uint8Array>) {
  const reader = source.getReader()
  const first = await reader.read()
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (first.done) controller.close()
      else controller.enqueue(first.value)
    },
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) controller.close()
      else controller.enqueue(value)
    },
    cancel(reason) { return reader.cancel(reason) },
  })
  const gzipped = !first.done && first.value[0] === 0x1f && first.value[1] === 0x8b
  // TypeScript's DOM types reject Uint8Array<ArrayBufferLike> as the input.
  const gunzip = new DecompressionStream('gzip') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>
  return gzipped ? stream.pipeThrough(gunzip) : stream
}

export default function InspectorLargeValuesDemo() {
  const [choice, setChoice] = useState(FILES[0].name)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [data, setData] = useState<unknown>(undefined)
  const [loaded, setLoaded] = useState<DemoFile | null>(null)
  const [timings, setTimings] = useState<Timings>({})
  const [searchAnyway, setSearchAnyway] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const renderStart = useRef<number | null>(null)
  const container = useRef<HTMLDivElement>(null)

  // Leaving the page, or unmounting, stops a load and lets the value go.
  useEffect(() => {
    const stop = () => { abort.current?.abort(); setData(undefined) }
    document.addEventListener('astro:before-swap', stop)
    return () => { document.removeEventListener('astro:before-swap', stop); abort.current?.abort() }
  }, [])

  // First render: from setting the value to the first frame painted with it.
  useLayoutEffect(() => {
    if (data === undefined || renderStart.current === null) return
    const start = renderStart.current
    renderStart.current = null
    afterPaint(() => setTimings(t => ({ ...t, render: now() - start, heap: heapUsed() })))
  }, [data])

  // Last search: from a keystroke in the search field to the first frame
  // painted after the match count changes.
  useEffect(() => {
    const root = container.current
    if (!root) return
    let start: number | null = null
    const onInput = (event: Event) => {
      // Only the Inspector's search field.
      if ((event.target as Element | null)?.closest?.('a-inspector')) start = now()
    }
    const observer = new MutationObserver(() => {
      if (start === null) return
      const began = start
      start = null
      afterPaint(() => setTimings(t => ({ ...t, search: now() - began, heap: heapUsed() })))
    })
    const watch = () => {
      observer.disconnect()
      const count = root.querySelector('a-inspector [aria-live="polite"]')
      if (count) observer.observe(count, { childList: true, subtree: true, characterData: true })
    }
    watch()
    root.addEventListener('input', onInput, true)
    // The search bar appears and disappears with `searchable`.
    const structure = new MutationObserver(watch)
    structure.observe(root, { childList: true, subtree: true })
    return () => { root.removeEventListener('input', onInput, true); observer.disconnect(); structure.disconnect() }
  }, [])

  const selected = FILES.find(file => file.name === choice) ?? FILES[0]
  const busy = phase.kind === 'loading' || phase.kind === 'parsing'

  const start = () => {
    if (selected.bytes > WARN_LIMIT && lowMemory() && phase.kind !== 'confirm') {
      setPhase({ kind: 'confirm' })
      return
    }
    void load()
  }

  const load = async () => {
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    const file = selected
    // Let the previous value go before reading the next one.
    setData(undefined)
    setTimings({})
    setSearchAnyway(false)
    setPhase({ kind: 'loading', received: 0, total: file.downloadBytes })
    try {
      const { parseFromWebStream } = await import('@discoveryjs/json-ext')
      const began = now()
      const response = await fetch(fileUrl(file.name), { signal: controller.signal })
      if (!response.ok || !response.body) throw new Error(`The server answered ${response.status}.`)
      const total = Number(response.headers.get('Content-Length')) || file.downloadBytes
      // Count downloaded bytes, before decompressing. Parsing overlaps the
      // download, so the two are timed together.
      let received = 0
      let frame = 0
      const counted = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, out) {
          received += chunk.byteLength
          if (!frame) frame = requestAnimationFrame(() => { frame = 0; setPhase({ kind: 'loading', received, total }) })
          out.enqueue(chunk)
        },
        flush() {
          cancelAnimationFrame(frame)
          setPhase({ kind: 'parsing' })
        },
      }), { signal: controller.signal })
      const value = await parseFromWebStream(await gunzipIfNeeded(counted))
      if (controller.signal.aborted) return
      setTimings({ load: now() - began })
      setLoaded(file)
      renderStart.current = now()
      setData(value)
      setPhase({ kind: 'ready' })
    } catch (error) {
      if (controller.signal.aborted) return
      setPhase({ kind: 'error', message: describeError(error) })
    }
  }

  const cancel = () => {
    abort.current?.abort()
    setPhase({ kind: 'idle' })
  }

  if (!BASE_URL) {
    return (
      <div className={styles.demo} data-no-search>
        <Text size="small" priority="tertiary">The demo files aren't set up on this site.</Text>
      </div>
    )
  }

  const tooLargeToSearch = loaded !== null && loaded.bytes > SEARCH_LIMIT
  const searchable = data !== undefined && (!tooLargeToSearch || searchAnyway)
  const options = FILES.map(file => ({
    value: file.name,
    label: file.name,
    hint: `${mb(file.bytes)}, ${mb(file.downloadBytes)} to download${file.bytes > WARN_LIMIT ? ' · stress test' : ''}`,
  }))

  return (
    <div ref={container} className={styles.demo} data-no-search>
      <RadioGroup
        label="File"
        orientation="horizontal"
        size="small"
        options={options}
        value={choice}
        disabled={busy}
        onStateChange={(_, { next }) => { if (next) { setChoice(next); setPhase({ kind: 'idle' }) } }}
      />
      {selected.bytes > WARN_LIMIT && (
        <Text size="small" priority="tertiary">
          {`${selected.name} downloads ${mb(selected.downloadBytes)} and needs about 1 GB of memory once loaded.`}
        </Text>
      )}

      <div className={styles.actions}>
        {busy
          ? <Button size="small" priority="secondary" label="Cancel" onClick={cancel} />
          : <Button size="small" priority="primary" label="Load" onClick={start} />}
        {phase.kind === 'loading' && (
          <Progress
            className={styles.progress}
            size="small"
            value={phase.total ? Math.min(phase.received, phase.total) : false}
            max={phase.total ?? undefined}
            label={phase.total ? `Downloading ${mb(phase.received)} of ${mb(phase.total)}` : `Downloading ${mb(phase.received)}`}
          />
        )}
        {phase.kind === 'parsing' && <Progress className={styles.progress} size="small" value={false} label="Parsing" />}
      </div>

      {phase.kind === 'confirm' && (
        <div className={styles.notice}>
          <Text size="small" tone="warning">This device reports 4 GB of memory or less, and this file may close the tab.</Text>
          <Button size="small" priority="secondary" label="Load anyway" onClick={() => void load()} />
        </div>
      )}
      {phase.kind === 'error' && (
        <div className={styles.notice}>
          <Text size="small" tone="critical">{phase.message}</Text>
          {selected !== FILES[0] && (
            <Button size="small" priority="secondary" label="Try a smaller file" onClick={() => { setChoice(FILES[0].name); setPhase({ kind: 'idle' }) }} />
          )}
        </div>
      )}

      {data !== undefined && loaded && (
        <>
          <dl className={styles.stats} aria-label="Timings on this device">
            <Stat label={`Download and parse ${mb(loaded.bytes)}`} value={timings.load} />
            <Stat label="First render" value={timings.render} />
            <Stat label="Last search" value={timings.search} />
            {timings.heap !== undefined && <div className={styles.stat}><dt>Heap</dt><dd>{mb(timings.heap)}</dd></div>}
          </dl>
          <Text size="small" priority="tertiary">Measured on this device. Results vary with the device and connection.</Text>

          {tooLargeToSearch && (
            <div className={styles.notice}>
              <Text size="small" priority="secondary">
                {searchAnyway
                  ? 'Search is on. Each keystroke reads the whole value, which takes about 10 seconds for a 100 MB file on a fast laptop.'
                  : `Search is off for values over ${mb(SEARCH_LIMIT)}: it reads the whole value on every keystroke.`}
              </Text>
              <Switch size="small" label="Search anyway" checked={searchAnyway} onStateChange={(_, { next }) => setSearchAnyway(next)} />
            </div>
          )}
          {searchable && (
            <div className={styles.terms}>
              <Text size="small" priority="secondary">Try searching for</Text>
              {loaded.terms.map(({ term, matches }) => (
                <ButtonCopy key={term} size="small" priority="tertiary" copy={term} label={`${term} (${matches.toLocaleString('en-US')} ${matches === 1 ? 'match' : 'matches'})`} />
              ))}
            </div>
          )}

          <Inspector className={styles.inspector} data={data} searchable={searchable} aria-label={loaded.name} />
          <Text size="small" priority="tertiary">
            Benchmark files from <a href={JSON_EXT}>json-ext</a>, with scrambled keys, under its <a href={LICENSE_URL}>MIT license</a>.
          </Text>
        </>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className={styles.stat}>
      <dt>{label}</dt>
      <dd>{value === undefined ? '—' : ms(value)}</dd>
    </div>
  )
}

function describeError(error: unknown) {
  if (error instanceof RangeError) return 'This file is too large for this tab to hold.'
  if (error instanceof SyntaxError) return `This file isn't valid JSON: ${error.message}`
  if (error instanceof TypeError) return "The file couldn't be downloaded. The server may be down, or may not allow this site to read it."
  return error instanceof Error ? error.message : String(error)
}
