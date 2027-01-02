import { HTMLElementBase, isComposingKey } from '../anta_helpers'

/** Activates a form's designated native submit button from its keyboard shortcut. */
export class AFormShortcutElement extends HTMLElementBase {
  #form: HTMLFormElement | null = null

  connectedCallback() {
    this.#form = this.closest('form')
    if (this.#form) EventTarget.prototype.addEventListener.call(this.#form, 'keydown', this.#onKeyDown)
  }

  disconnectedCallback() {
    if (this.#form) EventTarget.prototype.removeEventListener.call(this.#form, 'keydown', this.#onKeyDown)
    this.#form = null
  }

  #onKeyDown = (event: Event) => {
    if (!(event instanceof KeyboardEvent) || event.key !== 'Enter' || event.ctrlKey === event.metaKey ||
        event.altKey || event.shiftKey || event.repeat || event.defaultPrevented || isComposingKey(event)) return

    const target = event.target
    if (!(target instanceof Element) || target.closest('form') !== this.#form) return
    if ('form' in target && target.form !== this.#form) return

    const root = this.getRootNode() as Document | ShadowRoot
    const button = root.getElementById(this.getAttribute('for') ?? '')
    if (!(button instanceof HTMLButtonElement || button instanceof HTMLInputElement) ||
        (button.type !== 'submit' && button.type !== 'image') || button.form !== this.#form ||
        button.matches(':disabled')) return

    event.preventDefault()
    button.click()
  }
}

export function register_a_form_shortcut() {
  if (typeof customElements !== 'undefined' && !customElements.get('a-form-shortcut')) {
    customElements.define('a-form-shortcut', AFormShortcutElement)
  }
}

register_a_form_shortcut()
