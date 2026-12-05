import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generate } from '../../scripts/generate-icons.mjs'

const dest = new URL('../public/themes/', import.meta.url)
mkdirSync(dest, { recursive: true })
rmSync(new URL('anta.css', dest), { force: true })

for (const theme of ['antune', 'antithesis']) {
  const src = new URL(`../node_modules/@antadesign/anta/dist/theme-${theme}.css`, import.meta.url)
  if (!existsSync(src)) {
    console.error(`theme-${theme}.css not found at ${src.pathname} — build @antadesign/anta first (pnpm run build)`)
    process.exit(1)
  }
  copyFileSync(src, new URL(`${theme}.css`, dest))
  copyFileSync(new URL(`../src/styles/fonts-${theme}.css`, import.meta.url), new URL(`fonts-${theme}.css`, dest))
  console.log(`copied theme-${theme}.css → public/themes/${theme}.css`)
}

const output = mkdtempSync(join(tmpdir(), 'anta-docs-icons-'))
try {
  const { cssPath } = await generate({
    input: fileURLToPath(new URL('../src/icons/antithesis/', import.meta.url)),
    output,
    name: 'antithesis-icons',
    internal: true,
  })
  // Target docs roles rather than shape names shared with component examples.
  const css = readFileSync(cssPath, 'utf8').replace(/^  a-icon\[shape="([a-z0-9-]+)"\]/gm,
    '  a-icon[shape][data-docs-icon="$1"]')
  appendFileSync(new URL('antithesis.css', dest), `\n${css}`)
} finally {
  rmSync(output, { recursive: true, force: true })
}
