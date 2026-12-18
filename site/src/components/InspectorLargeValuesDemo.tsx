import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Button, ButtonCopy, Inspector, Progress, RadioGroup, Switch, Text } from '@antadesign/anta'
import styles from './InspectorLargeValuesDemo.module.css'

// Loads large JSON files into Inspector and shows how long each step takes on
// the reader's device. The files come from the manifest at
// PUBLIC_LARGE_JSON_MANIFEST: the demo data server in development, an S3
// bucket in production. Without it, only local files are offered.

type ManifestFile = {
  id: string
  label: string
  path: string
  bytes: number
  encodedBytes: number
  suggestedTerms: { term: string; matches: number }[]
}
type Manifest = { source?: { repository?: string; license?: string | null }; files: ManifestFile[] }

type Phase =
  | { kind: 'idle' }
  | { kind: 'confirm' }
  | { kind: 'loading'; received: number; total: number | null }
  | { kind: 'parsing' }
  | { kind: 'ready' }
  | { kind: 'error'; message: string }

type Timings = { load?: number; render?: number; search?: number; heap?: number }

const MANIFEST_URL: string | undefined = import.meta.env.PUBLIC_LARGE_JSON_MANIFEST || undefined
const LOCAL = 'local'
// Search reads the whole value on every change to the query: about 0.1 s at
// 14 MB and 10 s at 100 MB on a fast laptop. The docs advise this limit.
const SEARCH_LIMIT = 20e6
const WARN_LIMIT = 100e6
const LOCAL_LIMIT = 500e6

const mb = (bytes: number) => `${(bytes / 1e6).toFixed(bytes < 10e6 ? 1 : 0)} MB`
const ms = (value: number) => value < 1000 ? `${Math.round(value)} ms` : `${(value / 1000).toFixed(1)} s`
const now = () => performance.now()
const heapUsed = () => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
const lowMemory = () => ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4

/** Runs `done` after the next frame paints: a frame callback, then a task. */
function afterPaint(done: () => void) {
  requestAnimationFrame(() => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => done()
    channel.port2.postMessage(null)
  })
}

export default function InspectorLargeValuesDemo() {
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [manifestError, setManifestError] = useState(false)
  const [choice, setChoice] = useState<string>(LOCAL)
  const [file, setFile] = useState<File | null>(null)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [data, setData] = useState<unknown>(undefined)
  const [loadedBytes, setLoadedBytes] = useState(0)
  const [loadedLabel, setLoadedLabel] = useState('')
  const [loadedFromFile, setLoadedFromFile] = useState(false)
  const [timings, setTimings] = useState<Timings>({})
  const [searchAnyway, setSearchAnyway] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const renderStart = useRef<number | null>(null)
  const container = useRef<HTMLDivElement>(null)

  // The manifest names the hosted files. Without one, local files still work.
  useEffect(() => {
    if (!MANIFEST_URL) return
    const controller = new AbortController()
    fetch(MANIFEST_URL, { signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject(new Error(String(response.status))))
      .then((value: Manifest) => {
        setManifest(value)
        setChoice(current => current === LOCAL && value.files.length ? value.files[0].id : current)
      })
      .catch(error => { if (error.name !== 'AbortError') setManifestError(true) })
    return () => controller.abort()
  }, [])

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
      // Only the Inspector's search field, not the file picker.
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

  const hosted = manifest?.files.find(entry => entry.id === choice)
  const selectedBytes = hosted ? hosted.bytes : choice === LOCAL ? file?.size ?? null : null
  const busy = phase.kind === 'loading' || phase.kind === 'parsing'

  const start = () => {
    if (selectedBytes !== null && selectedBytes > WARN_LIMIT && lowMemory() && phase.kind !== 'confirm') {
      setPhase({ kind: 'confirm' })
      return
    }
    void load()
  }

  const load = async () => {
    if (choice === LOCAL && !file) return
    if (choice === LOCAL && file && file.size > LOCAL_LIMIT) {
      setPhase({ kind: 'error', message: `This file is ${mb(file.size)}. The demo loads files up to ${mb(LOCAL_LIMIT)}.` })
      return
    }
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    // Let the previous value go before reading the next one.
    setData(undefined)
    setTimings({})
    setSearchAnyway(false)
    const total = hosted ? hosted.bytes : file!.size
    setPhase({ kind: 'loading', received: 0, total })
    try {
      const { parseFromWebStream } = await import('@discoveryjs/json-ext')
      const began = now()
      let source: ReadableStream<Uint8Array>
      if (hosted) {
        const response = await fetch(new URL(hosted.path, MANIFEST_URL), { signal: controller.signal })
        if (!response.ok || !response.body) throw new Error(`The server answered ${response.status}.`)
        source = response.body
      } else {
        source = file!.stream()
      }
      // Count bytes as they arrive. With Content-Encoding, these are the
      // decompressed bytes, so the total comes from the manifest. Parsing
      // overlaps the download, so the two are timed together.
      let received = 0
      let frame = 0
      const counted = source.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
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
      const value = await parseFromWebStream(counted)
      if (controller.signal.aborted) return
      setTimings({ load: now() - began })
      setLoadedBytes(received)
      setLoadedLabel(hosted ? hosted.label : file!.name)
      setLoadedFromFile(!hosted)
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

  const tooLargeToSearch = loadedBytes > SEARCH_LIMIT
  const searchable = data !== undefined && (!tooLargeToSearch || searchAnyway)
  const options = [
    ...(manifest?.files ?? []).map(entry => ({
      value: entry.id,
      label: entry.label,
      hint: `${mb(entry.bytes)}, ${mb(entry.encodedBytes)} to download${entry.bytes > WARN_LIMIT / 2 ? ' · stress test' : ''}`,
    })),
    { value: LOCAL, label: 'Your file', hint: 'Read on this device, never uploaded' },
  ]
  const licenseUrl = manifest?.source?.license && MANIFEST_URL ? new URL(manifest.source.license, MANIFEST_URL).href : undefined
  const terms = hosted && data !== undefined && loadedLabel === hosted.label ? hosted.suggestedTerms : []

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
      {!MANIFEST_URL && (
        <Text size="small" priority="tertiary">Hosted files aren't set up here, so the demo loads local JSON files only.</Text>
      )}
      {manifestError && (
        <Text size="small" tone="warning">The list of hosted files couldn't be loaded, so the demo loads local JSON files only.</Text>
      )}
      {choice === LOCAL && (
        <input
          type="file"
          accept="application/json,.json"
          data-anta
          data-anta-size="small"
          disabled={busy}
          onChange={event => setFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)}
        />
      )}
      {hosted && hosted.bytes > WARN_LIMIT / 2 && (
        <Text size="small" priority="tertiary">
          {`${hosted.label} downloads ${mb(hosted.encodedBytes)} and needs about 1 GB of memory once loaded.`}
        </Text>
      )}

      <div className={styles.actions}>
        {busy
          ? <Button size="small" priority="secondary" label="Cancel" onClick={cancel} />
          : <Button size="small" priority="primary" label="Load" disabled={choice === LOCAL && !file} onClick={start} />}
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
          {manifest?.files.length ? (
            <Button size="small" priority="secondary" label="Try a smaller file" onClick={() => { setChoice(manifest.files[0].id); setPhase({ kind: 'idle' }) }} />
          ) : null}
        </div>
      )}

      {data !== undefined && (
        <>
          <dl className={styles.stats} aria-label="Timings on this device">
            <Stat label={`${loadedFromFile ? 'Read' : 'Download'} and parse ${mb(loadedBytes)}`} value={timings.load} />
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
          {searchable && terms.length > 0 && (
            <div className={styles.terms}>
              <Text size="small" priority="secondary">Try searching for</Text>
              {terms.map(({ term, matches }) => (
                <ButtonCopy key={term} size="small" priority="tertiary" copy={term} label={`${term} (${matches.toLocaleString('en-US')} ${matches === 1 ? 'match' : 'matches'})`} />
              ))}
            </div>
          )}

          <Inspector className={styles.inspector} data={data} searchable={searchable} aria-label={loadedLabel} />
          {hosted && (
            <Text size="small" priority="tertiary">
              Benchmark files from <a href={manifest?.source?.repository ?? 'https://github.com/discoveryjs/json-ext'}>json-ext</a>, with scrambled keys
              {licenseUrl ? <>, under its <a href={licenseUrl}>MIT license</a></> : null}.
            </Text>
          )}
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
