import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import ts from 'typescript'
import { componentTest as test } from './component-tier.mjs'

test.fast('Tree requires labels or infers the renderer item from the data', () => {
  const config = ts.readConfigFile('src/tsconfig.json', ts.sys.readFile)
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, resolve('src'))
  const program = ts.createProgram(['tests/tree-types.fixture.tsx'], {
    ...parsed.options, rootDir: resolve('.'), noEmit: true,
  })
  const diagnostics = ts.getPreEmitDiagnostics(program)
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file,
    getCurrentDirectory: ts.sys.getCurrentDirectory,
    getNewLine: () => '\n',
  }))
})
