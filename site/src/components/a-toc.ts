/**
 * `<a-toc>` — site-local "On this page" table of contents.
 *
 * Scans the current page's `<main>` for headings (`h1`–`h6` that carry an
 * `id`, which Astro's Markdown processor adds to every heading) and renders a nested,
 * indented `<nav>` of links entirely in shadow DOM. Clicking a link
 * smooth-scrolls to the section (native fragment navigation + the page's
 * `scroll-behavior: smooth` / `scroll-padding-top`) and reports its id to
 * folded disclosures before the router processes the fragment. An
 * IntersectionObserver marks the link for the section currently in view with
 * `aria-current="true"`.
 *
 * This is NOT part of the published `@antadesign/anta` package — it lives in
 * the docs site only. It styles itself purely from Anta's global design
 * tokens (`--text-*`, `--bg-*`, …), which are inherited CSS custom properties
 * and so cross the shadow boundary; it needs no Anta element CSS.
 */

/** Heading levels to include and the selector used to find them. The page
 *  title (h1) is excluded — the TOC starts at h2. A `max-level` attribute caps
 *  the deepest level shown (e.g. `max-level="2"` lists only h2s). */
const HEADING_SELECTOR = ':is(h2,h3,h4,h5,h6)[id]'
/** Indentation step per nesting level, in px. */
const INDENT_STEP = 12
/** Don't render a TOC for pages with fewer than this many headings. */
const MIN_HEADINGS = 2

type Entry = { id: string; text: string; level: number }

export class ATocElement extends HTMLElement {
  private headings: HTMLElement[] = []
  private links = new Map<string, HTMLAnchorElement>()
  private visible = new Map<string, boolean>()
  private observer: IntersectionObserver | null = null
  private resizeObserver: ResizeObserver | null = null
  private activeId: string | null = null
  private indicator: HTMLElement | null = null

  connectedCallback() {
    // Build on the next frame, not requestIdleCallback: the headings (and their
    // generated ids) are already in the server-rendered HTML by the time this
    // upgrades, so waiting for idle only left the reserved-width rail blank for
    // a beat after load. rAF runs after the current layout pass and before
    // paint, so the TOC fills in right away.
    requestAnimationFrame(() => this.build())
  }

  disconnectedCallback() {
    this.observer?.disconnect()
    this.observer = null
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
  }

  private build() {
    const root = document.querySelector('main')
    if (!root) return

    // `max-level` caps the deepest heading shown (default 6 = all). e.g. the
    // Changelog sets `max-level="2"` so the TOC lists version headings only,
    // not every Added / Fixed / Changed subsection under them.
    const maxLevel = Number(this.getAttribute('max-level')) || 6

    this.headings = Array.from(
      root.querySelectorAll<HTMLElement>(HEADING_SELECTOR),
    ).filter((h) => h.textContent?.trim()
      && Number(h.tagName[1]) <= maxLevel
      && !h.closest('.plot-table-heading, [data-toc-exclude]'))

    const hasEntries = this.headings.length >= MIN_HEADINGS
    this.toggleAttribute('data-empty', !hasEntries)
    this.dispatchEvent(new CustomEvent('anta-tocchange', {
      bubbles: true,
      composed: true,
      detail: { hasEntries },
    }))
    if (!hasEntries) return

    const entries: Entry[] = this.headings.map((h) => ({
      id: h.id,
      text: h.textContent!.trim(),
      level: Number(h.tagName[1]),
    }))
    const minLevel = Math.min(...entries.map((e) => e.level))

    const shadow = this.shadowRoot ?? this.attachShadow({ mode: 'open' })
    shadow.replaceChildren()

    const style = document.createElement('style')
    style.textContent = this.css()
    shadow.append(style)

    const nav = document.createElement('nav')
    nav.setAttribute('aria-label', 'On this page')

    const heading = document.createElement('a')
    heading.className = 'toc-title'
    heading.href = '#'
    heading.textContent = 'On this page'
    heading.addEventListener('click', (e) => {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
      // Drop the fragment so the URL reflects "top of page".
      history.replaceState(null, '', location.pathname + location.search)
      this.setActive('')
    })
    nav.append(heading)

    const wrap = document.createElement('div')
    wrap.className = 'list-wrap'
    const indicator = document.createElement('div')
    indicator.className = 'indicator'
    indicator.hidden = true
    this.indicator = indicator
    wrap.append(indicator)

    const list = document.createElement('ul')
    this.links.clear()
    this.visible.clear()
    this.activeId = null
    for (const entry of entries) {
      const li = document.createElement('li')
      const a = document.createElement('a')
      a.href = `#${encodeURIComponent(entry.id)}`
      a.textContent = entry.text
      a.style.setProperty('--_depth', String(entry.level - minLevel))
      // Reflect the active link immediately on click; the observer would
      // otherwise lag the smooth-scroll by a frame or two.
      a.addEventListener('click', () => {
        // The ClientRouter handles fragment links without firing `hashchange`.
        // This composed event crosses the TOC's shadow boundary so a matching
        // folded Disclosure can open before the router scrolls to its heading.
        this.dispatchEvent(new CustomEvent('anta-tocnavigate', {
          bubbles: true,
          composed: true,
          detail: { id: entry.id },
        }))
        this.setActive(entry.id)
      })
      li.append(a)
      list.append(li)
      this.links.set(entry.id, a)
    }
    wrap.append(list)
    nav.append(wrap)
    shadow.append(nav)

    this.resizeObserver?.disconnect()
    this.resizeObserver = new ResizeObserver(() => this.positionIndicator())
    this.resizeObserver.observe(list)
    this.observe()

    // The whole TOC is built at once a frame after upgrade, so it would
    // otherwise pop in from blank. `nav` starts at opacity 0 (see css()); flip
    // it on the next frame so the change animates instead of snapping.
    requestAnimationFrame(() => nav.classList.add('ready'))
  }

  private observe() {
    this.observer?.disconnect()

    // Trip line just below the sticky-header offset; a heading counts as
    // "in view" only while it sits in the top slice of the viewport.
    const top =
      parseInt(getComputedStyle(document.documentElement).scrollPaddingTop, 10) || 16
    this.observer = new IntersectionObserver(
      (records) => {
        for (const r of records) {
          this.visible.set((r.target as HTMLElement).id, r.isIntersecting)
        }
        this.updateActive()
      },
      { rootMargin: `-${top}px 0px -70% 0px`, threshold: 0 },
    )
    for (const h of this.headings) this.observer.observe(h)
    this.updateActive()
  }

  /** Pick the active heading: the first heading currently in the trip-line
   *  band, or — when none is (a long section with no heading in the band) —
   *  the last heading whose top has scrolled above the band. */
  private updateActive() {
    let active: string | null = null
    for (const h of this.headings) {
      if (this.visible.get(h.id)) {
        active = h.id
        break
      }
    }
    if (!active) {
      const fold = Math.max(80, window.innerHeight * 0.3)
      for (const h of this.headings) {
        if (h.getBoundingClientRect().top <= fold) active = h.id
      }
    }
    if (active) this.setActive(active)
  }

  private setActive(id: string) {
    if (id === this.activeId) return
    if (this.activeId) this.links.get(this.activeId)?.removeAttribute('aria-current')
    this.links.get(id)?.setAttribute('aria-current', 'true')
    this.activeId = id
    this.positionIndicator()
  }

  private positionIndicator() {
    const indicator = this.indicator
    const track = indicator?.parentElement
    if (!indicator || !track) return
    const link = this.activeId ? this.links.get(this.activeId) : undefined
    indicator.hidden = !link
    if (!link) return

    const item = link.getBoundingClientRect()
    indicator.style.transform = `translateY(${item.top - track.getBoundingClientRect().top - 2}px)`
    indicator.style.height = `${item.height + 4}px`
  }

  private css() {
    return `
      :host {
        display: block;
        font-size: 13px;
        line-height: 1.4;
      }
      nav {
        display: flex;
        flex-direction: column;
        gap: 2px;
        opacity: 0;
        transition: opacity 300ms ease-out;
      }
      nav.ready {
        opacity: 1;
      }
      @media (prefers-reduced-motion: reduce) {
        nav, .indicator { transition: none; }
      }
      .toc-title {
        display: block;
        margin: 0 0 8px;
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--text-3-brand);
        text-decoration: none;
        cursor: pointer;
        transition: color 160ms ease-out;
      }
      .toc-title:hover,
      .toc-title:focus-visible {
        color: var(--text-1-brand);
      }
      .toc-title:focus-visible {
        outline: 1px solid var(--focus-ring);
        outline-offset: 2px;
      }
      .list-wrap {
        position: relative;
        padding-inline-start: 14px;
      }
      .list-wrap::before,
      .indicator {
        position: absolute;
        inset-inline-start: 2px;
        width: 2px;
        border-radius: 1px;
      }
      .list-wrap::before {
        content: "";
        inset-block: 0;
        background: var(--border-5);
      }
      .indicator {
        inset-block-start: 0;
        background: linear-gradient(to bottom, var(--border-1), var(--border-5));
        pointer-events: none;
      }
      @media (prefers-reduced-motion: no-preference) {
        .indicator { transition: transform 160ms ease-out, height 160ms ease-out; }
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      a {
        display: block;
        padding: 4px 0 4px calc(var(--_depth, 0) * ${INDENT_STEP}px);
        color: var(--text-3);
        text-decoration: none;
        letter-spacing: 0.03ch;
        transition: color 160ms ease-out;
        overflow-wrap: anywhere;
      }
      a:hover,
      a:focus-visible {
        color: var(--text-1);
        text-decoration: underline dotted;
        text-decoration-color: color-mix(in srgb, currentColor 75%, transparent);
        text-decoration-thickness: 1px;
        text-underline-offset: 3px;
      }
      a:focus-visible {
        outline: 1px solid var(--focus-ring);
        outline-offset: 2px;
      }
      a[aria-current="true"] {
        color: var(--text-1);
      }
    `
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('a-toc')) {
  customElements.define('a-toc', ATocElement)
}
