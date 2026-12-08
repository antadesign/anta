import { useEffect, useMemo, useState } from 'preact/hooks'
import { Button, Input, Tabs } from '@antadesign/anta'
import { Sticker } from '../../../stickers/src/Sticker'
import { StickerAnimated } from '../../../stickers/src/StickerAnimated'

// Keep the large Lottie payloads out of the server and browser JavaScript bundles.
const poses = import.meta.glob<string>('../../../stickers/src/assets/*/*.svg', {
  eager: true, query: '?raw', import: 'default',
})
const animations = import.meta.glob<string>('../../../stickers/src/assets/*/*.json', {
  eager: true, query: '?url&no-inline', import: 'default',
})

const STICKERS = Object.entries(poses)
  .map(([path, svg]) => {
    const slug = path.slice(path.lastIndexOf('/') + 1, -4)
    const name = slug.split(/[-_\s]+/).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join('')
    return { name, svg, url: animations[path.replace(/\.svg$/, '.json')] }
  })
  .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)

function AnimatedPreview({ name, svg, url, paused }: typeof STICKERS[number] & { paused: boolean | number }) {
  const [animation, setAnimation] = useState<string>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Sticker animation returned ${response.status}`)
        return response.text()
      })
      .then(setAnimation)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [url])

  return animation
    ? <StickerAnimated size={174} label={name} paused={paused} animation={animation} />
    : <Sticker size={174} label={failed ? `${name} (animation unavailable)` : name} svg={svg} />
}

const MODES = [
  { id: 'static', label: 'Static' },
  { id: 'animated', label: 'Animated' },
] as const

export default function StickerDemo() {
  const [mode, setMode] = useState<'animated' | 'static'>('static')
  const [paused, setPaused] = useState<boolean | number>(false)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return STICKERS.filter(({ name }) => name.toLowerCase().includes(q))
  }, [query])

  return (
    <div class="full-bleed">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 960, margin: '0 auto 16px' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <Tabs
            options={MODES.map((m) => ({ value: m.id, label: m.label }))}
            value={mode}
            onStateChange={(_e, { next }) => { if (next) setMode(next as 'animated' | 'static') }}
            aria-label="Sticker variant"
          />
          {mode === 'animated' && (
            <div style={{ display: 'flex' }}>
              <Button priority="tertiary" tone="brand" icon="circle-play" label="Play all" onClick={() => setPaused(false)} />
              <Button priority="tertiary" tone="brand" icon="circle-pause" label="Pause all" onClick={() => setPaused(true)} />
              <Button priority="tertiary" tone="brand" icon="octagon-pause" label="Freeze at 1s" onClick={() => setPaused(1)} />
            </div>
          )}
        </div>
        <Input
          type="search"
          value={query}
          onValueChange={(_e, { value }) => setQuery(value)}
          placeholder={`Search ${STICKERS.length} stickers…`}
          aria-label="Search stickers"
          style={{ width: '100%' }}
        />
      </div>
      {filtered.length === 0 ? (
        <p class="demoLabel" style={{ padding: '24px 0' }}>No stickers match “{query}”.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, 174px)',
            justifyContent: 'center',
            gap: 16,
          }}
        >
          {filtered.map((sticker) => (
            <div key={sticker.name} class="copyable" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              {mode === 'animated' && sticker.url
                ? <AnimatedPreview {...sticker} paused={paused} />
                : <Sticker size={174} label={sticker.name} svg={sticker.svg} />}
              <span class="demoLabel">{sticker.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
