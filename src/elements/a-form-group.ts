import { HTMLElementBase } from '../element-base'
import './a-form-group.css'

function columnLayout(value: string | null) {
  const tokens = value?.trim().split(/\s+/) ?? []
  const spans = tokens.map(Number)
  const total = spans.reduce((sum, span) => sum + span, 0)
  if (!total || !Number.isSafeInteger(total) || tokens.some(token => !/^[1-9]\d*$/.test(token))) {
    return { tracks: 1, spans: [] }
  }
  return { tracks: total, spans: spans.length > 1 ? spans : [] }
}

/** Projects fields into grid cells without moving their authored DOM or changing form ownership. */
export class AFormGroupElement extends HTMLElementBase {
  static observedAttributes = ['cols']
  private grid: HTMLDivElement
  private auxiliary: HTMLSlotElement
  private observer: MutationObserver

  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open', slotAssignment: 'manual' })
    this.grid = this.doc.createElement('div')
    this.grid.part.add('grid')
    this.auxiliary = this.doc.createElement('slot')
    root.append(this.grid, this.auxiliary)
    this.observer = new MutationObserver(records => {
      const changed = records.some(record => record.type === 'childList'
        ? record.target === this
        : record.target.parentNode === this)
      if (changed) this.layout()
    })
  }

  connectedCallback() {
    this.layout()
    this.observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] })
  }

  disconnectedCallback() { this.observer.disconnect() }
  attributeChangedCallback() { if (this.isConnected) this.layout() }

  private layout() {
    const { tracks, spans } = columnLayout(this.getAttribute('cols'))
    this.grid.style.setProperty('--_requested-tracks', String(tracks))
    const auxiliary: Element[] = []
    let index = 0
    for (const child of this.childNodes) {
      if (child.nodeType !== 1 && !(child.nodeType === 3 && child.textContent?.trim())) continue
      // A composed field can render its popup as an adjacent sibling.
      if (child instanceof this.view.Element && child.matches('a-menu, a-tooltip, [hidden], script, style, template, input[type="hidden"]')) {
        auxiliary.push(child)
        continue
      }
      let slot = this.grid.children[index] as HTMLSlotElement | undefined
      if (!slot) {
        slot = this.doc.createElement('slot')
        slot.part.add('cell')
        this.grid.append(slot)
      }
      slot.style.setProperty('--_field-span', String(spans.length ? spans[index % spans.length] : 1))
      if (slot.assignedNodes()[0] !== child) slot.assign(child as Element | Text)
      index++
    }
    while (this.grid.children.length > index) this.grid.lastElementChild!.remove()
    this.auxiliary.assign(...auxiliary)
  }
}

export function register_a_form_group() {
  if (typeof customElements !== 'undefined' && !customElements.get('a-form-group')) {
    customElements.define('a-form-group', AFormGroupElement)
  }
}
register_a_form_group()
