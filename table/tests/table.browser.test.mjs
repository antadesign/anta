import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createRequire } from 'node:module'
import { serve } from './demo.mjs'

// TABLE_PLAYWRIGHT, TABLE_BROWSER_PATH, and TABLE_BROWSER_ARGS let the suite run outside a pnpm
// install, e.g. in a Nix sandbox.
const requireSite = createRequire(new URL('../../site/package.json', import.meta.url))
const { chromium } = requireSite(process.env.TABLE_PLAYWRIGHT ?? 'playwright')
let browser, server, origin

before(async () => {
  server = await serve(0)
  origin = `http://127.0.0.1:${server.address().port}/?blank`
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.TABLE_BROWSER_PATH || undefined,
    channel: process.env.CAPTURE_TEST_BROWSER_CHANNEL || undefined,
    args: process.env.TABLE_BROWSER_ARGS?.split(' ').filter(Boolean),
  })
})

after(async () => {
  await browser?.close()
  if (server) await new Promise(resolve => server.close(resolve))
})

async function pageFor(t, options) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } })
  t.after(() => page.close())
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  t.after(() => assert.deepEqual(errors, []))
  await page.goto(origin)
  await page.waitForFunction(() => typeof window.mountTable === 'function')
  await page.evaluate(options => window.mountTable(options), options)
  await page.waitForTimeout(300)
  return page
}

const frameHeight = page => page.evaluate(() => Math.round(document.querySelector('a-table-frame').getBoundingClientRect().height))

function cellRect(page, column, header = false) {
  return page.evaluate(({ column, header }) => {
    const selector = header ? `a-table-header-cell[column="${column}"]` : `a-table-row a-table-cell[column="${column}"]`
    const { left, right } = document.querySelector(selector).getBoundingClientRect()
    return { left, right }
  }, { column, header })
}

const frameRect = page => page.evaluate(() => {
  const { left, right } = document.querySelector('a-table-frame').getBoundingClientRect()
  return { left, right }
})

async function scrollSideways(page, dx) {
  await page.mouse.move(500, 250)
  await page.mouse.wheel(dx, 0)
  await page.waitForTimeout(300)
}

for (const mode of ['virtual', 'plain']) {
  test(`${mode}: pinned columns stay at their edges while the rows scroll sideways`, async t => {
    const page = await pageFor(t, { mode, count: mode === 'virtual' ? 10_000 : 200, pins: true, wide: true, props: { height: 400 } })
    // Outside macOS the virtual list scrolls a third of a pixel wheel delta.
    await scrollSideways(page, 1200)
    const frame = await frameRect(page)
    assert.ok(Math.abs((await cellRect(page, 'id')).left - (frame.left + 1)) <= 1, 'left pin at the left edge')
    assert.ok((await cellRect(page, 'ok')).right <= frame.right, 'right pin inside the frame')
    assert.ok(frame.right - (await cellRect(page, 'ok')).right <= 20, 'right pin at the right edge, before the scrollbar')
    assert.ok(Math.abs((await cellRect(page, 'ok', true)).right - (await cellRect(page, 'ok')).right) <= 1, 'header follows its column')
    assert.ok((await cellRect(page, 'group')).left < frame.left, 'unpinned columns scrolled')
  })

  test(`${mode}: pinned-edge shadows grow with the scrollbar thumb's distance from the track's end, up to 30px`, async t => {
    const page = await pageFor(t, { mode, count: 50, pins: true, wide: true, props: { height: 400 } })
    const shadows = () => page.evaluate(() => {
      const width = column => parseFloat(getComputedStyle(document.querySelector(`a-table-row a-table-cell[column="${column}"]`), '::after').width)
      const box = document.querySelector('a-table-frame > a-box')
      let start, end
      if (box) {
        // A native thumb moves clientWidth / scrollWidth of a pixel per pixel scrolled.
        const ratio = box.clientWidth / box.scrollWidth
        start = box.scrollLeft * ratio
        end = (box.scrollWidth - box.clientWidth - box.scrollLeft) * ratio
      } else {
        const style = document.querySelector('a-virtual-scroll').shadowRoot.querySelector('[part~="viewport"]').style
        start = parseFloat(style.getPropertyValue('--virtual-scroll-thumb-start-x'))
        end = parseFloat(style.getPropertyValue('--virtual-scroll-thumb-end-x'))
      }
      return { left: width('id'), right: width('ok'), start, end }
    })
    const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) <= 1.5, `${label}: ${actual}px, expected ${expected}px`)
    let s = await shadows()
    near(s.left, 0, 'left at the start')
    near(s.right, 30, 'right at the start')
    // About 10px of thumb travel. A virtual list moves a third of a pixel wheel delta outside macOS.
    const content = await page.evaluate(() => {
      const box = document.querySelector('a-table-frame > a-box')
      return box ? box.scrollWidth / box.clientWidth : null
    })
    await scrollSideways(page, mode === 'virtual' ? 60 : Math.round(10 * content))
    s = await shadows()
    assert.ok(s.start > 3 && s.start < 25, `thumb moved ${s.start}px`)
    near(s.left, Math.min(30, s.start), `left with the thumb ${s.start}px from the start`)
    await scrollSideways(page, 6000)
    s = await shadows()
    near(s.end, 0, 'thumb at the end')
    near(s.left, 30, 'left at the end')
    near(s.right, 0, 'right at the end')
  })

  test(`${mode}: search reveals and steps through matches`, async t => {
    const page = await pageFor(t, { mode, count: mode === 'virtual' ? 10_000 : 300, props: { height: 300 }, container: { marginTop: '600px' } })
    await page.locator('a-input[data-table-search]').click()
    await page.keyboard.type('owner-12')
    await page.waitForTimeout(300)
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(500)
    const result = await page.evaluate(() => {
      const mark = document.querySelector('mark[data-search-active]')
      const frame = document.querySelector('a-table-frame').getBoundingClientRect()
      const box = mark?.getBoundingClientRect()
      return {
        count: document.querySelector('a-table-search output')?.textContent,
        row: mark?.closest('a-table-row')?.querySelector('a-table-cell')?.textContent,
        inView: !!box && box.top >= frame.top && box.bottom <= frame.bottom,
        pageScroll: window.scrollY,
      }
    })
    assert.match(result.count ?? '', /^3\//)
    assert.equal(result.row, 'row-00038')
    assert.ok(result.inView)
    assert.equal(result.pageScroll, 0, 'only the table scrolled')
  })

  test(`${mode}: an initial search reveals its first match on mount`, async t => {
    const page = await pageFor(t, { mode, count: mode === 'virtual' ? 10_000 : 300, props: { height: 300, defaultSearch: 'owner-12' } })
    await page.waitForTimeout(400)
    const inView = await page.evaluate(() => {
      const mark = document.querySelector('mark[data-search-active]')
      const frame = document.querySelector('a-table-frame').getBoundingClientRect()
      const box = mark?.getBoundingClientRect()
      return !!box && box.top >= frame.top + 34 && box.bottom <= frame.bottom
    })
    assert.ok(inView)
  })

  test(`${mode}: few rows fit their measured height, and searching does not resize the frame`, async t => {
    const few = await pageFor(t, { mode, count: 3 })
    const fit = await few.evaluate(() => {
      const rows = [...document.querySelectorAll('a-table-row')]
      const frame = document.querySelector('a-table-frame').getBoundingClientRect()
      return rows.length === 3 && rows.at(-1).getBoundingClientRect().bottom <= frame.bottom + 0.5
    })
    assert.ok(fit, 'every row is in view')

    const page = await pageFor(t, { mode, count: 1000 })
    const before = await frameHeight(page)
    await page.locator('a-input[data-table-search]').click()
    await page.keyboard.type('row-00')
    await page.waitForTimeout(400)
    assert.equal(await frameHeight(page), before)
  })

  test(`${mode}: the frame fills a container with a definite height`, async t => {
    const page = await pageFor(t, { mode, count: 1000, container: { display: 'flex', flexDirection: 'column', height: '700px' } })
    await page.waitForFunction(() => document.querySelector('a-table-frame').getBoundingClientRect().height > 550, null, { timeout: 3000 }).catch(() => {})
    const { surface, frame } = await page.evaluate(() => ({
      surface: document.querySelector('a-table').getBoundingClientRect().height,
      frame: document.querySelector('a-table-frame').getBoundingClientRect().height,
    }))
    assert.equal(Math.round(surface), 700)
    assert.ok(frame > 550, `frame ${frame}`)
  })

  test(`${mode}: the frame stops at its rows in a taller container`, async t => {
    const page = await pageFor(t, { mode, count: 12, container: { display: 'flex', flexDirection: 'column', height: '1200px' } })
    await page.waitForTimeout(300)
    const gap = await page.evaluate(() => {
      const frame = document.querySelector('a-table-frame').getBoundingClientRect()
      // A virtualizer's rows are not in display order in the DOM.
      return frame.bottom - Math.max(...[...document.querySelectorAll('a-table-row')].map(row => row.getBoundingClientRect().bottom))
    })
    assert.ok(gap >= 0 && gap <= 20, `gap ${gap}`)
  })

  test(`${mode}: the row count sits right below the frame in a taller container`, async t => {
    for (const props of [{}, { height: 400 }, { height: 'auto' }]) {
      const page = await pageFor(t, { mode, count: 4, props: { ...props, hideRowCount: false }, container: { display: 'flex', flexDirection: 'column', height: '900px' } })
      const space = await page.evaluate(() =>
        document.querySelector('a-table-footer').getBoundingClientRect().top - document.querySelector('a-table-frame').getBoundingClientRect().bottom)
      assert.ok(Math.abs(space - 2) <= 1, `${JSON.stringify(props)}: ${space}px between the frame and the row count`)
    }
  })

  test(`${mode}: a fixed height never leaves a gap below fewer rows`, async t => {
    const page = await pageFor(t, { mode, count: 4, props: { height: 400 } })
    await page.waitForTimeout(300)
    const gap = await page.evaluate(() => {
      // The rows area ends at the frame's bottom border, or above a horizontal scrollbar when one shows.
      const bar = document.querySelector('a-virtual-scroll')?.shadowRoot.querySelector('[part~="scrollbar-x"]:not([hidden])')
      const box = document.querySelector('a-table-frame > a-box')
      const end = bar ? bar.getBoundingClientRect().top
        : box ? box.getBoundingClientRect().top + box.clientHeight
        : document.querySelector('a-table-frame').getBoundingClientRect().bottom - 1
      // A virtualizer's rows are not in display order in the DOM.
      return end - Math.max(...[...document.querySelectorAll('a-table-row')].map(row => row.getBoundingClientRect().bottom))
    })
    assert.ok(Math.abs(gap) <= 1, `gap ${gap}`)
    const many = await pageFor(t, { mode, count: 500, props: { height: 400 } })
    assert.equal(await frameHeight(many), 400, 'enough rows fill the fixed height')
  })

  test(`${mode}: rows that fit use the scrollbar's room, as in a browser`, async t => {
    // Flexible columns stretch to whatever width the rows get.
    const page = await pageFor(t, { mode, count: 4, props: { height: 400, columns: { id: { width: 120 }, group: {} } } })
    await page.waitForTimeout(300)
    const room = await page.evaluate(() => {
      const frame = document.querySelector('a-table-frame')
      // Inside the frame's border.
      return frame.clientWidth - document.querySelector('a-table-row').getBoundingClientRect().width
    })
    assert.ok(Math.abs(room) <= 0.5, `${room}px reserved beside rows that do not scroll`)
  })

  test(`${mode}: columns share the frame's width and follow it when it resizes`, async t => {
    const page = await pageFor(t, { mode, count: 50, props: { height: 300, columns: { id: { width: 120 }, group: {}, note: { minWidth: 200 } } } })
    const columns = () => page.evaluate(() => {
      const frame = document.querySelector('a-table-frame').getBoundingClientRect()
      const heads = [...document.querySelectorAll('a-table-header-cell')].map(cell => cell.getBoundingClientRect())
      const cells = [...document.querySelector('a-table-row').children].map(cell => cell.getBoundingClientRect())
      return {
        aligned: heads.every((head, i) => Math.abs(head.left - cells[i].left) <= 0.5 && Math.abs(head.width - cells[i].width) <= 0.5),
        id: Math.round(cells[0].width),
        // Room left of the vertical scrollbar after the last column.
        slack: frame.right - cells.at(-1).right,
      }
    })
    const wide = await columns()
    await page.setViewportSize({ width: 800, height: 800 })
    await page.waitForTimeout(300)
    const narrow = await columns()
    for (const layout of [wide, narrow]) {
      assert.ok(layout.aligned, 'header cells line up with row cells')
      assert.equal(layout.id, 120, 'a fixed column keeps its width')
      assert.ok(layout.slack >= 0 && layout.slack <= 20, `slack ${layout.slack}`)
    }
  })

  test(`${mode}: follow keeps the newest row in view until the reader scrolls up`, async t => {
    const page = await pageFor(t, { mode, count: 100, stream: true, props: { follow: true, height: 300, hideRowCount: false } })
    // Rows arrive in tasks between frames and the virtualizer places them in its next frame, so a read in between
    // can see them a row off. A resize observer reads after that frame's placement, just before it paints.
    const lastVisible = () => page.evaluate(() => new Promise(resolve => {
      const probe = document.body.appendChild(document.createElement('div'))
      new ResizeObserver((_entries, observer) => {
        observer.disconnect()
        probe.remove()
        const frame = document.querySelector('a-table-frame').getBoundingClientRect()
        const visible = [...document.querySelectorAll('a-table-row')].filter(row => {
          const box = row.getBoundingClientRect()
          return box.bottom > frame.top + 36 && box.top < frame.bottom
        })
        resolve({
          last: Number(visible.at(-1)?.querySelector('a-table-cell')?.textContent.slice(4)),
          count: Number(document.querySelector('a-table-footer').textContent.replace(/\D/g, '')),
        })
      }).observe(probe)
    }))
    const following = await lastVisible()
    assert.ok(following.count - following.last <= 2, JSON.stringify(following))
    await page.mouse.move(500, 250)
    await page.mouse.wheel(0, -200)
    await page.waitForTimeout(200)
    const held = (await lastVisible()).last
    await page.waitForTimeout(500)
    const later = await lastVisible()
    assert.ok(later.count > following.count + 5, 'rows kept arriving')
    assert.equal(later.last, held, 'the view held still')
  })
}

test('sorting cycles a column and Shift + click selects a range of displayed rows', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 1000, selectable: true })
  const sortButton = page.locator('a-table-header-cell[column="score"] a-button')
  await sortButton.click()
  await sortButton.click()
  await page.waitForTimeout(200)
  assert.equal(await page.locator('a-table-header-cell[column="score"]').getAttribute('aria-sort'), 'descending')
  const scores = await page.evaluate(() => [...document.querySelectorAll('a-table-row a-table-cell[column="score"]')].slice(0, 3).map(cell => Number(cell.textContent)))
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a))
  await page.locator('a-table-row').nth(0).click()
  await page.locator('a-table-row').nth(2).click({ modifiers: ['Shift'] })
  await page.waitForTimeout(200)
  const selected = await page.evaluate(() => window.selected())
  assert.equal(selected.length, 3)
  assert.equal(await page.locator('a-table-row[selected]').count(), 3)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  assert.deepEqual(await page.evaluate(() => window.selected()), [])
})

test('a controlled context menu after the table opens at the pointer for a row, and not for the header', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 300, rowMenu: true, props: { height: 300 } })
  const menu = () => page.evaluate(() => {
    const menu = document.querySelector('a-table + a-menu')
    const { left, top } = menu.shadowRoot.querySelector('[part~="menu"]').getBoundingClientRect()
    return { open: menu.isOpen, labels: [...menu.querySelectorAll('a-menu-item')].map(item => item.textContent.trim()), left, top }
  })
  const rowId = index => page.evaluate(index => document.querySelectorAll('a-table-row')[index].querySelector('a-table-cell').textContent.trim(), index)
  const rowPoint = index => page.evaluate(index => {
    const { left, top, height } = document.querySelectorAll('a-table-row')[index].getBoundingClientRect()
    return { x: Math.round(left + 60), y: Math.round(top + height / 2) }
  }, index)

  for (const index of [2, 5]) {
    const { x, y } = await rowPoint(index)
    await page.mouse.click(x, y, { button: 'right' })
    await page.waitForTimeout(600)
    const shown = await menu()
    assert.ok(shown.open, `the menu opens for row ${index}`)
    assert.deepEqual(shown.labels, [await rowId(index)])
    assert.ok(Math.abs(shown.left - x) <= 1 && Math.abs(shown.top - y) <= 1, `at the pointer: ${JSON.stringify({ shown, x, y })}`)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
  }

  const header = await page.evaluate(() => {
    const { left, top, height } = document.querySelector('a-table-header-cell').getBoundingClientRect()
    return { x: left + 20, y: top + height / 2 }
  })
  await page.mouse.click(header.x, header.y, { button: 'right' })
  await page.waitForTimeout(400)
  assert.equal((await menu()).open, false, 'no menu for the header')
})

test('expanded, a row context menu still opens at the pointer and stops the browser menu', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 300, rowMenu: true, props: { height: 300, expanded: true } })
  await page.waitForTimeout(400)
  await page.evaluate(() => window.addEventListener('contextmenu', e => { window.lastContextPrevented = e.defaultPrevented }))
  const { x, y } = await page.evaluate(() => {
    const { left, top, height } = document.querySelectorAll('a-table-row')[3].getBoundingClientRect()
    return { x: Math.round(left + 60), y: Math.round(top + height / 2) }
  })
  await page.mouse.click(x, y, { button: 'right' })
  await page.waitForTimeout(600)
  const shown = await page.evaluate(() => {
    const menu = document.querySelector('a-table + a-menu')
    const { left, top } = menu.shadowRoot.querySelector('[part~="menu"]').getBoundingClientRect()
    const { width } = menu.shadowRoot.querySelector('[part~="menu"]').getBoundingClientRect()
    return { open: menu.isOpen, left, top, width, prevented: window.lastContextPrevented }
  })
  assert.ok(shown.open, 'the menu opens')
  assert.ok(shown.width < 400, `sized to its items, not the expanded table: ${shown.width}px`)
  assert.ok(shown.prevented, 'the browser menu is stopped')
  assert.ok(Math.abs(shown.left - x) <= 1 && Math.abs(shown.top - y) <= 1, `at the pointer: ${JSON.stringify({ shown, x, y })}`)
})

test('Mod + F in the rows focuses the search field', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 300, props: { height: 300 } })
  await page.mouse.click(300, 250)
  await page.keyboard.press('Control+f')
  await page.waitForTimeout(200)
  assert.ok(await page.evaluate(() => document.querySelector('[data-table-search]').matches(':focus-within')))
})

test('a narrow table folds the search field into the actions menu, and Mod + F opens it there', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 300, props: { height: 300 }, container: { width: '400px' } })
  const place = () => page.evaluate(() => {
    const search = document.querySelector('[data-table-search]')
    const toolbar = document.querySelector('a-table-toolbar')
    return {
      inMenu: !!search?.closest('a-menu'),
      focused: !!search?.matches(':focus-within'),
      overflow: toolbar.scrollWidth - toolbar.clientWidth,
    }
  })
  await page.waitForFunction(() => !!document.querySelector('[data-table-search]')?.closest('a-menu'))
  assert.equal((await place()).overflow, 0, 'the toolbar fits')
  await page.mouse.click(200, 250)
  await page.keyboard.press('Control+f')
  await page.waitForTimeout(300)
  assert.deepEqual(await place(), { inMenu: true, focused: true, overflow: 0 })
  await page.keyboard.type('owner-12')
  await page.waitForTimeout(300)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(400)
  assert.match(await page.locator('a-table-search output').textContent(), /^3\//, 'Enter steps matches with the menu open')
  assert.ok((await place()).focused, 'the menu stayed open')
})

for (const mode of ['virtual', 'plain']) {
  for (const height of [undefined, 400]) {
    test(`${mode}${height ? ', fixed height' : ''}: a table with no rows shows its empty message below the header`, async t => {
      const columns = { id: { header: 'ID' }, group: { header: 'Group' } }
      const page = await pageFor(t, { mode, count: 0, props: { columns, height } })
      const empty = page.getByText('No rows', { exact: true })
      assert.ok(await empty.isVisible(), 'the empty message is visible')
      const { message, frame } = await page.evaluate(() => {
        const box = el => el.getBoundingClientRect()
        const text = [...document.querySelectorAll('a-table *')].find(el => el.children.length === 0 && el.textContent === 'No rows')
        return { message: box(text), frame: box(document.querySelector('a-table-frame')) }
      })
      assert.ok(message.height > 0 && message.bottom <= frame.bottom + 0.5, 'the message fits inside the frame')
    })
  }
}

test('a table that has not measured its width yet keeps its unfolded toolbar inside it', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 300, props: { height: 300 }, container: { width: '630px' } })
  // Without its measurement the table folds nothing, as before it first measures itself.
  await page.addStyleTag({ content: 'a-table-space > a-box:first-child { display: none !important }' })
  await page.evaluate(() => window.updateTable({ height: 301 }))
  await page.waitForTimeout(300)
  const fit = await page.evaluate(() => {
    const table = document.querySelector('a-table').getBoundingClientRect()
    const toolbar = document.querySelector('a-table-toolbar')
    const search = document.querySelector('a-table-toolbar a-table-search')
    return { tableRight: table.right, rights: [...toolbar.children].map(child => child.getBoundingClientRect().right), unfolded: !search?.closest('a-menu') }
  })
  assert.ok(fit.rights.every(right => right <= fit.tableRight + 0.5), JSON.stringify(fit))
})

test('the row count shows only with hideRowCount={false}', async t => {
  const hidden = await pageFor(t, { mode: 'plain', count: 20, props: { height: 300 } })
  assert.equal(await hidden.locator('a-table-footer').count(), 0)
  const shown = await pageFor(t, { mode: 'plain', count: 20, props: { height: 300, hideRowCount: false } })
  assert.equal(await shown.locator('a-table-footer').textContent(), '20 rows')
})

test('the text filter narrows the rows and the row count', async t => {
  const page = await pageFor(t, { mode: 'plain', count: 200, props: { height: 300, hideRowCount: false } })
  await page.locator('a-input[data-table-filter]').click()
  await page.keyboard.type('row-0000')
  await page.waitForTimeout(300)
  assert.equal(await page.locator('a-table-footer').textContent(), '10 rows')
})

// Whether the row with this id is on screen in the frame, below the header.
const rowInView = (page, id) => page.evaluate(id => {
  const frame = document.querySelector('a-table-frame').getBoundingClientRect()
  const header = document.querySelector('a-table-head')?.getBoundingClientRect().height ?? 0
  const row = [...document.querySelectorAll('a-table-row')].find(row => row.querySelector('a-table-cell')?.textContent === id)
  if (!row) return false
  const box = row.getBoundingClientRect()
  return box.top >= frame.top + header - 1 && box.bottom <= frame.bottom + 1
}, id)

for (const mode of ['virtual', 'plain']) {
  test(`${mode}: reveal brings a row into view by its index in data, and a new key reveals it again`, async t => {
    const page = await pageFor(t, { mode, count: 2000, props: { height: 300, reveal: { index: 1200 } } })
    assert.ok(await rowInView(page, 'row-01200'), 'revealed on mount')
    await page.mouse.move(500, 250)
    await page.mouse.wheel(0, -2000)
    await page.waitForTimeout(300)
    assert.ok(!await rowInView(page, 'row-01200'), 'scrolled away')
    await page.evaluate(() => window.updateTable({ reveal: { index: 1200 } }))
    await page.waitForTimeout(300)
    assert.ok(!await rowInView(page, 'row-01200'), 'the same request does not reveal again')
    await page.evaluate(() => window.updateTable({ reveal: { index: 1200, key: 'again' } }))
    await page.waitForTimeout(300)
    assert.ok(await rowInView(page, 'row-01200'), 'a new key reveals again')
  })

  test(`${mode}: a reveal of a row the filter hides shows the nearest shown row`, async t => {
    // Only alpha rows (every fourth) are shown: row 1201 is hidden, and row 1200 is the nearest shown row.
    const page = await pageFor(t, { mode, count: 2000, props: { height: 300, defaultFilterValue: { text: '', facets: { group: ['alpha'] } }, reveal: { index: 1201 } } })
    assert.ok(await rowInView(page, 'row-01200'))
  })

  test(`${mode}: a reveal stops following the end`, async t => {
    const page = await pageFor(t, { mode, count: 100, stream: true, props: { follow: true, height: 300 } })
    await page.evaluate(() => window.updateTable({ reveal: { index: 20 } }))
    await page.waitForTimeout(300)
    assert.ok(await rowInView(page, 'row-00020'), 'revealed')
    await page.waitForTimeout(600)
    assert.ok(await rowInView(page, 'row-00020'), 'held while rows kept arriving')
  })
}

test('virtual: marks draw the given rows on the scrollbar track, under the search matches, and skip hidden rows', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 2000, props: { height: 300, marks: [100, 601, 1200] } })
  const marks = () => page.evaluate(() => {
    const shadow = document.querySelector('a-table a-virtual-scroll')?.shadowRoot
    return {
      plain: shadow?.querySelectorAll('[part~="marks-marks"] [part~="layer-mark"]').length ?? -1,
      search: shadow?.querySelectorAll('[part~="scrollbar"] > [part~="marks"] [part~="mark"]').length ?? -1,
    }
  })
  assert.equal((await marks()).plain, 3)
  await page.evaluate(() => window.updateTable({ defaultFilterValue: undefined, filterValue: { text: '', facets: { group: ['alpha'] } } }))
  await page.waitForTimeout(300)
  // Rows 100 and 1200 are alpha rows; row 601 is hidden. Marks far apart on the track, so none merge.
  assert.deepEqual(await marks(), { plain: 2, search: 0 })
})

test('virtual: mark groups draw in their own colors, in order, and skip hidden rows', async t => {
  const marks = [{ rows: [100, 601] }, { rows: [1200], color: 'rgb(0, 128, 255)', key: 'highlighted' }]
  const page = await pageFor(t, { mode: 'virtual', count: 2000, props: { height: 300, marks } })
  const layers = () => page.evaluate(() => {
    const shadow = document.querySelector('a-table a-virtual-scroll').shadowRoot
    return [...shadow.querySelectorAll('[part~="mark-layer"]')].map(layer => ({
      part: layer.getAttribute('part'),
      count: layer.children.length,
      color: getComputedStyle(layer.querySelector('[part~="layer-mark"]')).backgroundColor,
    }))
  })
  const [plain, highlighted] = await layers()
  assert.deepEqual([plain.part, plain.count], ['mark-layer marks-marks-0', 2])
  assert.deepEqual(highlighted, { part: 'mark-layer marks-highlighted', count: 1, color: 'rgb(0, 128, 255)' })
  await page.evaluate(() => window.updateTable({ defaultFilterValue: undefined, filterValue: { text: '', facets: { group: ['alpha'] } } }))
  await page.waitForTimeout(300)
  // Rows 100 and 1200 are alpha rows; row 601 is hidden.
  assert.deepEqual((await layers()).map(layer => layer.count), [1, 1])
})

test('onExpandChange reports Expand and Collapse, and a controlled table can drop its height while expanded', async t => {
  const page = await pageFor(t, { mode: 'virtual', count: 300, expandAware: true, props: { height: 300 } })
  const toggle = async label => {
    await page.getByRole('button', { name: 'Table actions' }).click()
    await page.getByText(label, { exact: true }).click()
    await page.waitForTimeout(400)
  }
  assert.equal(await frameHeight(page), 300)
  await toggle('Expand')
  assert.ok(await frameHeight(page) > 600, 'the frame fills the viewport')
  await toggle('Collapse')
  assert.equal(await frameHeight(page), 300)
  assert.deepEqual(await page.evaluate(() => window.expandChanges), [true, false])
})
