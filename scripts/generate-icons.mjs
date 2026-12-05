#!/usr/bin/env node
/**
 * generate-icons.mjs — read SVGs and an optional iconlist.json from a folder.
 * Emit one `a-icon[shape="…"]` CSS rule per icon and a TypeScript file
 * that augments Anta's `IconShapes` interface.
 *
 * Run from CLI:
 *   node scripts/generate-icons.mjs --input <svg-folder> --output <out-folder> --name <basename>
 *
 * Or import programmatically:
 *   import { generate } from '@antadesign/anta/generate-icons.mjs'
 *   await generate({ input, output, name })
 *
 * Defaults:
 *   --name = "a-icon.shapes"
 *   --output = "."
 *   --input is required
 */

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

async function builtInShapes() {
  const catalog = [
    new URL('./elements/a-icon.shapes.js', import.meta.url),
    new URL('../src/elements/a-icon.shapes.ts', import.meta.url),
  ].find(file => fs.existsSync(file))
  const shapes = catalog ? (await import(catalog.href)).ICON_SHAPES : []
  return new Set(['loader', ...shapes])
}

function encodeSvg(svg) {
  return svg
    .replace(/"/g, "'")
    .replace(/[\r\n%#()<>?[\\\]^`{|}]/g, encodeURIComponent)
}

// Removes `width=…` and `height=…` only from the root <svg> opening tag.
// Child elements (e.g. <rect width="14"…>) are intentionally untouched.
// Handles double-quoted, single-quoted, and unquoted attribute values.
function stripDimensions(svg) {
  return svg.replace(/<svg\b[^>]*>/i, (m) =>
    m.replace(/\s(?:width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/g, '')
  )
}

function readIconlist(input) {
  const file = path.join(input, 'iconlist.json')
  if (!fs.existsSync(file)) return new Map()

  let entries
  try {
    entries = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  } catch (error) {
    throw new Error(`generate-icons: could not read ${file}: ${error.message}`, { cause: error })
  }
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
    throw new Error(`generate-icons: ${file} must map shape names to Iconify IDs`)
  }
  for (const [shape, id] of Object.entries(entries)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(shape)) {
      throw new Error(`generate-icons: invalid shape name "${shape}" in ${file}`)
    }
    if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      throw new Error(`generate-icons: "${shape}" in ${file} must use an Iconify ID such as "lucide:download"`)
    }
  }
  return new Map(Object.entries(entries))
}

function validateSvg(svg) {
  if (!/^<svg[\s>][\s\S]*<\/svg>$/.test(svg)) throw new Error('expected an SVG response')
  return svg
}

async function fetchIconifySvg(id) {
  const [collection, icon] = id.split(':')
  console.log(`generate-icons: fetching ${id} from Iconify`)
  try {
    const response = await fetch(`https://api.iconify.design/${collection}/${icon}.svg`, {
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return validateSvg((await response.text()).trim())
  } catch (error) {
    throw new Error(`generate-icons: could not fetch Iconify icon "${id}": ${error.message}`, { cause: error })
  }
}

async function fetchIconifyBatch(collection, icons, masks) {
  const id = `${collection}:${icons[0]}`
  if (icons.length === 1) {
    masks.set(id, encodeSvg(stripDimensions(await fetchIconifySvg(id))))
    return
  }

  const options = new URLSearchParams({
    icons: icons.join(','),
    selector: '.anta-iconify-{name}',
    mode: 'mask',
    var: 'anta-mask',
  })
  console.log(`generate-icons: fetching ${icons.length} ${collection} icons from Iconify`)
  let css
  try {
    const response = await fetch(`https://api.iconify.design/${collection}.css?${options}`, {
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    css = await response.text()
  } catch (error) {
    throw new Error(`generate-icons: could not fetch Iconify icons from "${collection}": ${error.message}`, { cause: error })
  }

  // Read the requested mask variable and rebuild it in Anta's own CSS format.
  const encodedSvgs = new Map(Array.from(css.matchAll(
    /^\s*\.anta-iconify-([a-z0-9-]+)\s*\{[^{}]*?--anta-mask:\s*url\("data:image\/svg\+xml,([^"\r\n]+)"\)/gm,
  ), ([, icon, encoded]) => [icon, encoded]))
  for (const icon of icons) {
    const encoded = encodedSvgs.get(icon)
    if (!encoded) throw new Error(`generate-icons: Iconify did not return a mask for "${collection}:${icon}"`)
    const id = `${collection}:${icon}`
    try {
      const svg = validateSvg(decodeURIComponent(encoded).trim())
      masks.set(id, encodeSvg(stripDimensions(svg)))
    } catch (error) {
      const reason = error instanceof URIError ? 'invalid percent encoding in the SVG mask' : error.message
      throw new Error(`generate-icons: could not fetch Iconify icon "${id}": ${reason}`, { cause: error })
    }
  }
}

export async function generate({ input, output = '.', name = 'a-icon.shapes', internal = false } = {}) {
  if (!input) throw new Error('generate-icons: --input is required')
  const inDir = path.resolve(input)
  const outDir = path.resolve(output)
  if (!fs.existsSync(inDir)) throw new Error(`generate-icons: input folder not found: ${inDir}`)

  const files = new Set(fs.readdirSync(inDir).filter(file => file.endsWith('.svg')))
  const iconlist = readIconlist(inDir)
  for (const shape of iconlist.keys()) {
    const file = `${shape}.svg`
    if (files.has(file)) {
      throw new Error(`generate-icons: "${shape}" is defined in both iconlist.json and ${file}`)
    }
    files.add(file)
  }
  const orderedFiles = [...files].sort()
  if (orderedFiles.length === 0) console.warn(`generate-icons: no .svg files or iconlist.json entries in ${inDir}`)
  const shapes = []

  const cssPath = path.join(outDir, `${name}.css`)
  const tsPath = path.join(outDir, `${name}.ts`)
  const previousCss = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : ''
  const previousTs = fs.existsSync(tsPath) ? fs.readFileSync(tsPath, 'utf8') : ''
  // The generated stylesheet records each remote source beside its mask. Reuse
  // the mask by source ID, so renaming an alias needs no download.
  const iconifyMasks = new Map(Array.from(previousCss.matchAll(
    /^    --icon: url\("data:image\/svg\+xml,([^"\r\n]+)"\); \/\* Iconify: ([a-z0-9-]+:[a-z0-9-]+) \*\/\r?$/gm,
  ), ([, encoded, id]) => [id, encoded]))
  const missingByCollection = new Map()
  for (const id of new Set(iconlist.values())) {
    if (iconifyMasks.has(id)) continue
    const [collection, icon] = id.split(':')
    if (!missingByCollection.has(collection)) missingByCollection.set(collection, [])
    missingByCollection.get(collection).push(icon)
  }
  for (const [collection, icons] of missingByCollection) {
    // Limit request URLs even when a manifest contains a large collection.
    for (let offset = 0; offset < icons.length; offset += 40) {
      await fetchIconifyBatch(collection, icons.slice(offset, offset + 40), iconifyMasks)
    }
  }

  // Anta's per-element CSS lives in `@layer anta.components`. Consumer-generated
  // icon sets default to the same so they sort alongside Anta's
  // built-ins; consumers who want their icons unlayered can post-
  // process the output.
  const cssLines = [
    '/* Auto-generated by @antadesign/anta. Do not edit by hand. */',
    '',
    '@layer base, anta, components, utilities;',
    '@layer anta.reset, anta.components, anta.theme;',
    '',
    '@layer anta.components {',
    '',
  ]
  // Built-in collision detection is for consumer runs only. Anta's own
  // build passes --internal so it doesn't warn about every one of its
  // own shapes "colliding" with itself.
  const builtInSet = internal ? new Set() : await builtInShapes()
  const collisions = []

  for (const file of orderedFiles) {
    const shape = path.parse(file).name
    if (shapes.includes(shape)) {
      console.warn(`generate-icons: duplicate shape name "${shape}" — skipping`)
      continue
    }
    if (builtInSet.has(shape)) collisions.push(shape)
    const id = iconlist.get(shape)
    let encoded
    if (id) {
      encoded = iconifyMasks.get(id)
    } else {
      const raw = fs.readFileSync(path.join(inDir, file), 'utf8')
      encoded = encodeSvg(stripDimensions(raw)).trim()
    }
    const source = id ? ` /* Iconify: ${id} */` : ''
    cssLines.push(`  a-icon[shape="${shape}"] {`)
    cssLines.push(`    --icon: url("data:image/svg+xml,${encoded}");${source}`)
    cssLines.push('  }')
    cssLines.push('')
    shapes.push(shape)
  }

  if (collisions.length > 0) {
    console.warn(
      `generate-icons: ${collisions.length} shape name(s) collide with Anta's built-in icons: ` +
      `${collisions.join(', ')}. ` +
      `The runtime CSS loaded last wins; import yours after \`@antadesign/anta/elements\` to override.`
    )
  }

  // Optional synonyms — extra search keywords per shape. Read from
  // `<input>/synonyms.json` if present; consumers/maintainers extend
  // the list as their icon set grows. Format: { "shape-name": ["alt", "term"] }.
  const synFile = path.join(inDir, 'synonyms.json')
  /** @type {Record<string, string[]>} */
  let synonyms = {}
  if (fs.existsSync(synFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(synFile, 'utf8'))
      for (const [shape, list] of Object.entries(parsed)) {
        if (!shapes.includes(shape)) {
          console.warn(`generate-icons: synonyms.json references unknown shape "${shape}" — skipping`)
          continue
        }
        if (!Array.isArray(list) || !list.every((v) => typeof v === 'string')) {
          console.warn(`generate-icons: synonyms.json entry for "${shape}" is not a string array — skipping`)
          continue
        }
        synonyms[shape] = list
      }
    } catch (e) {
      console.warn(`generate-icons: failed to parse ${synFile}: ${e.message}`)
    }
  }

  // Close the `@layer anta.components {` block opened at the top of cssLines.
  cssLines.push('}', '')

  const synonymsEntries = Object.entries(synonyms)
  const tsLines = [
    '/* Auto-generated by @antadesign/anta. Do not edit by hand. */',
    '',
    "import type { IconShapes } from '@antadesign/anta'",
    '',
    'export const ICON_SHAPES = [',
    ...shapes.map((s) => `  '${s}',`),
    "] as const",
    '',
    'export const ICON_SYNONYMS: Readonly<Record<string, readonly string[]>> = {',
    ...synonymsEntries.map(([shape, list]) =>
      `  '${shape}': [${list.map((v) => `'${v.replace(/'/g, "\\'")}'`).join(', ')}],`
    ),
    '}',
    '',
    "declare module '@antadesign/anta' {",
    '  interface IconShapes {',
    ...shapes.map((s) => `    '${s}': true`),
    '  }',
    '}',
    '',
    'export type IconShape = keyof IconShapes',
    '',
  ]
  const css = cssLines.join('\n')
  const ts = tsLines.join('\n')
  fs.mkdirSync(outDir, { recursive: true })
  if (css !== previousCss) fs.writeFileSync(cssPath, css)
  if (ts !== previousTs) fs.writeFileSync(tsPath, ts)

  console.log(`generate-icons: ${shapes.length} shape${shapes.length === 1 ? '' : 's'} in ${cssPath} and ${tsPath}`)
  return { shapes, cssPath, tsPath }
}

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--')) {
      const key = arg.slice(2)
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) {
        out[key] = next
        i++
      } else {
        out[key] = true
      }
    }
  }
  return out
}

const invokedFile = process.argv[1]
if (invokedFile && fs.existsSync(invokedFile) && pathToFileURL(fs.realpathSync(invokedFile)).href === import.meta.url) {
  const args = parseArgs(process.argv.slice(2))
  generate({
    input: args.input,
    output: args.output,
    name: args.name,
    internal: args.internal === true,
  }).catch((e) => {
    console.error(e.message)
    process.exit(1)
  })
}
