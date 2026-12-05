import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { generate } from '../scripts/generate-icons.mjs'

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect width="8" height="8"/></svg>'

test('icon generation accepts a UTF-8 BOM at the start of iconlist.json', async t => {
  const input = await mkdtemp(join(tmpdir(), 'anta-icons-'))
  t.after(() => rm(input, { recursive: true, force: true }))
  t.mock.method(globalThis, 'fetch', async () => new Response(svg))
  await writeFile(join(input, 'iconlist.json'), '\uFEFF{"export-report":"lucide:download"}')

  const { shapes } = await generate({ input, output: join(input, 'generated') })
  assert.deepEqual(shapes, ['export-report'])
})

test('icon generation fetches each missing source ID and reuses it across runs and aliases', async t => {
  const input = await mkdtemp(join(tmpdir(), 'anta-icons-'))
  t.after(() => rm(input, { recursive: true, force: true }))
  const options = { input, output: join(input, 'generated') }
  const manifest = entries => writeFile(join(input, 'iconlist.json'), JSON.stringify(entries))
  const fetchSvg = t.mock.method(globalThis, 'fetch', () => Promise.resolve(new Response(svg)))
  const requested = () => fetchSvg.mock.calls.map(call => call.arguments[0])

  await manifest({ 'file-down': 'lucide:file-down', save: 'lucide:file-down' })
  const { shapes, cssPath, tsPath } = await generate(options)
  assert.deepEqual(shapes, ['file-down', 'save'])
  assert.deepEqual(requested(), ['https://api.iconify.design/lucide/file-down.svg'])
  const css = await readFile(cssPath, 'utf8')
  assert.match(css, /a-icon\[shape="file-down"\]/)
  assert.doesNotMatch(css, /(?:width|height)='24'/)
  assert.match(css, /viewBox='0 0 24 24'/)
  assert.match(css, /width='8' height='8'/)
  assert.match(await readFile(tsPath, 'utf8'), /'file-down': true/)

  await generate(options)
  assert.deepEqual(requested(), ['https://api.iconify.design/lucide/file-down.svg'])
  assert.equal(await readFile(cssPath, 'utf8'), css)

  await writeFile(join(input, 'local.svg'), svg)
  await manifest({ 'download-report': 'lucide:file-down', 'export-file': 'lucide:download' })
  assert.deepEqual((await generate(options)).shapes, ['download-report', 'export-file', 'local'])
  assert.deepEqual(requested(), [
    'https://api.iconify.design/lucide/file-down.svg',
    'https://api.iconify.design/lucide/download.svg',
  ])
  assert.doesNotMatch(await readFile(cssPath, 'utf8'), /a-icon\[shape="(?:file-down|save)"\]/)
  assert.doesNotMatch(await readFile(tsPath, 'utf8'), /'(?:file-down|save)': true/)
})

test('icon generation batches missing IDs by collection and uses only the returned masks', async t => {
  const input = await mkdtemp(join(tmpdir(), 'anta-icons-'))
  t.after(() => rm(input, { recursive: true, force: true }))
  const options = { input, output: join(input, 'generated') }
  const manifest = entries => writeFile(join(input, 'iconlist.json'), JSON.stringify(entries))
  const css = ['arrow-up-right', 'ellipsis-vertical'].map(icon => `
.anta-iconify-${icon} {
  --anta-mask: url("data:image/svg+xml,${encodeURIComponent(svg)}");
  color: hotpink;
}`).join('\n')
  const fetchIcons = t.mock.method(globalThis, 'fetch', url => {
    return Promise.resolve(new Response(url.includes('.css?') ? css : svg))
  })

  await manifest({ 'arrow-top-right': 'lucide:arrow-up-right', 'dots-vertical': 'lucide:ellipsis-vertical',
    more: 'lucide:ellipsis-vertical', home: 'tabler:home' })
  const { cssPath, shapes } = await generate({ ...options, internal: true })
  assert.deepEqual(shapes, ['arrow-top-right', 'dots-vertical', 'home', 'more'])
  assert.equal(fetchIcons.mock.callCount(), 2)
  const batch = new URL(fetchIcons.mock.calls[0].arguments[0])
  assert.equal(batch.origin + batch.pathname, 'https://api.iconify.design/lucide.css')
  assert.equal(batch.searchParams.get('icons'), 'arrow-up-right,ellipsis-vertical')
  assert.equal(fetchIcons.mock.calls[1].arguments[0], 'https://api.iconify.design/tabler/home.svg')

  const firstOutput = await readFile(cssPath, 'utf8')
  assert.equal(firstOutput.match(/\/\* Iconify: lucide:ellipsis-vertical \*\//g)?.length, 2)
  assert.doesNotMatch(firstOutput, /hotpink|(?:width|height)='24'/)
  await generate({ ...options, internal: true })
  assert.equal(fetchIcons.mock.callCount(), 2)
  assert.equal(await readFile(cssPath, 'utf8'), firstOutput)

  await manifest({ first: 'lucide:missing-first', second: 'lucide:missing-second' })
  await assert.rejects(generate(options), /did not return a mask for "lucide:missing-first"/)
  assert.equal(await readFile(cssPath, 'utf8'), firstOutput)
})

test('a malformed batch mask reports the affected ID and preserves generated files', async t => {
  const input = await mkdtemp(join(tmpdir(), 'anta-icons-'))
  t.after(() => rm(input, { recursive: true, force: true }))
  const options = { input, output: join(input, 'generated') }
  await writeFile(join(input, 'local.svg'), svg)
  const { cssPath, tsPath } = await generate(options)
  const outputs = () => Promise.all([readFile(cssPath, 'utf8'), readFile(tsPath, 'utf8')])
  const previous = await outputs()
  await writeFile(join(input, 'iconlist.json'), '{"first":"lucide:first","second":"lucide:second"}')

  let mask = 'hello'
  t.mock.method(globalThis, 'fetch', async () => new Response(`
.anta-iconify-first { --anta-mask: url("data:image/svg+xml,${encodeURIComponent(svg)}") }
.anta-iconify-second { --anta-mask: url("data:image/svg+xml,${mask}") }`))

  await assert.rejects(generate(options), /generate-icons:.*lucide:second.*expected an SVG response/)
  assert.deepEqual(await outputs(), previous)
  mask = '100%zz'
  await assert.rejects(generate(options), /generate-icons:.*lucide:second.*invalid percent encoding/)
  assert.deepEqual(await outputs(), previous)
})

test('unresolved or duplicate entries leave the previous stylesheet and types usable', async t => {
  const input = await mkdtemp(join(tmpdir(), 'anta-icons-'))
  t.after(() => rm(input, { recursive: true, force: true }))
  const options = { input, output: join(input, 'generated') }
  const manifest = entries => writeFile(join(input, 'iconlist.json'), JSON.stringify(entries))
  const fetchSvg = t.mock.method(globalThis, 'fetch', () => Promise.resolve(new Response(null, { status: 404 })))

  await writeFile(join(input, 'local.svg'), svg)
  const { cssPath, tsPath } = await generate(options)
  const outputs = () => Promise.all([readFile(cssPath, 'utf8'), readFile(tsPath, 'utf8')])
  const previous = await outputs()
  assert.equal(fetchSvg.mock.callCount(), 0)

  await manifest({ missing: 'lucide:missing' })
  await assert.rejects(generate(options), /lucide:missing.*HTTP 404/)
  assert.deepEqual(await outputs(), previous)

  await manifest({ local: 'lucide:file-down' })
  await assert.rejects(generate(options), /defined in both iconlist\.json and local\.svg/)
  assert.equal(fetchSvg.mock.callCount(), 1)
  assert.deepEqual(await outputs(), previous)
})
