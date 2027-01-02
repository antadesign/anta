import assert from 'node:assert/strict'
import { before } from 'node:test'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { componentEngines, componentTest } from './component-tier.mjs'

const { chromium, webkit } = createRequire(new URL('../site/package.json', import.meta.url))('playwright')
let js, css
before(async () => {
  const result = await build({
    stdin: { contents: "import './src/elements/a-form-group'; import './src/elements/a-input'", resolveDir: resolve('.') },
    outfile: 'form-group.js', bundle: true, write: false,
  })
  js = result.outputFiles.find(file => file.path.endsWith('.js')).text
  css = result.outputFiles.find(file => file.path.endsWith('.css')).text
})

for (const engine of componentEngines([chromium, webkit])) {
  componentTest.fast(engine.name() + ': fields share tracks, wrap in order, and retain form ownership', async t => {
    const browser = await engine.launch({ channel: engine === chromium ? process.env.CAPTURE_TEST_BROWSER_CHANNEL : undefined })
    t.after(() => browser.close())
    const page = await browser.newPage()
    const fields = ['City', 'State', 'Postal code'].map(label =>
      `<a-input name="${label}" default-value="test"><span slot="label">${label}</span></a-input>`).join('')
    await page.setContent(`<form><a-form-group cols="2 1 1">${fields}</a-form-group></form>`)
    await page.addStyleTag({ content: css })
    const beforeUpgrade = await page.locator('a-input').evaluateAll(inputs =>
      inputs.map(input => input.getBoundingClientRect().top))
    assert.ok(beforeUpgrade[0] < beforeUpgrade[1] && beforeUpgrade[1] < beforeUpgrade[2])
    await page.addScriptTag({ content: js })
    const group = page.locator('a-form-group')
    async function geometry(width) {
      return group.evaluate((group, width) => {
        group.style.width = width + 'px'
        return [...group.querySelectorAll('a-input')].map(input => {
          const rect = input.shadowRoot.querySelector('[part=field]').getBoundingClientRect()
          return { x: rect.x, y: rect.y, width: rect.width }
        })
      }, width)
    }
    let [city, state, postal] = await geometry(800)
    assert.equal(city.y, postal.y)
    assert.equal(state.width, postal.width)
    assert.ok(city.width > state.width * 2)
    ;[city, state, postal] = await geometry(530)
    assert.equal(city.y, state.y)
    assert.ok(postal.y > state.y)
    ;[city, state, postal] = await geometry(400)
    assert.ok(state.y > city.y)
    assert.equal(state.y, postal.y)
    ;[city, state, postal] = await geometry(250)
    assert.ok(city.y < state.y && state.y < postal.y)
    await group.evaluate(el => el.setAttribute('wrap', 'never'))
    ;[city, state, postal] = await geometry(250)
    assert.equal(city.y, postal.y)

    await page.addStyleTag({ content: '.name-field { min-width: 144px } form { overflow-x: auto; width: 250px }' })
    await group.locator('a-input').evaluateAll(fields => fields.forEach(field => field.classList.add('name-field')))
    for (const cols of ['3', '2 1 1']) {
      await group.evaluate((el, cols) => el.setAttribute('cols', cols), cols)
      const fields = await geometry(250)
      for (const [i, field] of fields.entries()) {
        assert.ok(field.width >= 144)
        assert.equal(field.y, fields[0].y)
        if (i) assert.ok(field.x >= fields[i - 1].x + fields[i - 1].width)
      }
      const scrolled = await page.locator('form').evaluate(form => {
        form.scrollLeft = form.scrollWidth
        return form.scrollLeft
      })
      assert.ok(scrolled > 0, 'the containing form scrolls to the last field')
    }
    await group.locator('a-input').evaluateAll(fields => fields.forEach(field => field.classList.remove('name-field')))
    await page.locator('form').evaluate(form => { form.style.width = 'auto' })

    await group.evaluate(el => {
      el.setAttribute('cols', '3')
      el.querySelector('[slot="label"]').textContent = 'City or municipality where the parcel should be delivered'
    })
    ;[city, state, postal] = await geometry(520)
    assert.equal(city.y, state.y, 'a wrapped label must not stagger the controls')
    await group.evaluate(el => { el.removeAttribute('cols'); el.setAttribute('label-position', 'start') })
    ;[city, state, postal] = await geometry(600)
    assert.equal(city.x, postal.x)
    for (const input of await group.locator('a-input').all()) {
      const label = await input.locator('[part=label]').boundingBox()
      const field = await input.locator('[part=field]').boundingBox()
      assert.ok(Math.abs((label.y + label.height / 2) - (field.y + field.height / 2)) < 1,
        'side labels and single-line controls share a vertical center, including wrapped labels')
    }
    assert.ok(city.x > (await group.boundingBox()).x + 50)
    ;[city] = await geometry(250)
    assert.equal(city.x, (await group.boundingBox()).x)
    // A stylesheet edit must update the layout even when the container size stays fixed.
    await group.evaluate(el => { el.style.font = '16px monospace' })
    await page.addStyleTag({ content: 'a-form-group { --form-group-label-width: 120px; --form-group-breakpoint: 480px }' })
    const left = (await group.boundingBox()).x
    ;[city] = await geometry(480)
    assert.equal(city.x - left, 132, 'custom label width plus the 12px gap')
    ;[city] = await geometry(479)
    assert.equal(city.x, left, 'below the custom threshold the field uses the full row')
    await page.addStyleTag({ content: 'a-form-group { --form-group-label-width: 80px; --form-group-breakpoint: 400px }' })
    ;[city] = await geometry(479)
    assert.equal(city.x - left, 92)
    await group.evaluate(el => {
      el.style.setProperty('--form-group-breakpoint', 'initial')
      el.style.setProperty('--form-group-label-gap', '24px')
    })
    ;[city] = await geometry(479)
    assert.equal(city.x - left, 104, 'the field starts one custom gap after the label column')
    await group.evaluate(el => el.style.setProperty('--form-group-label-gap', '0px'))
    ;[city] = await geometry(282)
    assert.equal(city.x - left, 80, 'a zero gap puts the field against the label column')
    await group.evaluate(el => el.style.setProperty('--form-group-label-gap', '24px'))
    ;[city] = await geometry(282)
    assert.equal(city.x, left, 'the automatic stacking threshold includes the custom gap')
    assert.deepEqual(await page.locator('form').evaluate(f => [...new FormData(f).keys()]), ['City', 'State', 'Postal code'])
    await group.evaluate(el => { el.firstElementChild.remove(); el.prepend(document.createElement('a-input')) })
    assert.equal(await group.evaluate(el => el.firstElementChild.assignedSlot === el.shadowRoot.querySelector('[part=cell]')), true)
  })
}
