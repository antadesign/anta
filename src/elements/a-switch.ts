import { reflectSelectionInput, upgradeValueProperties } from "./value-input";
import { applyAccessibilityRelations, HTMLElementBase } from "../anta_helpers";
import "./a-switch.css";

type SwitchState = "checked" | "unchecked";

const parseState = (value: string | null): SwitchState =>
  value === "checked" ? "checked" : "unchecked";

const parseValue = (value: string | null): SwitchState =>
  value === "true" ? "checked" : "unchecked";

/**
 * `<a-switch>` — a form-associated binary control for an immediate setting.
 * State is held in ElementInternals, so the checked visual is available to CSS
 * through `:state(checked)` without exposing a mutable host attribute. `value`
 * is the controlled value; `default-value` is the uncontrolled initial value.
 */
export class ASwitchElement extends HTMLElementBase {
  static formAssociated = true;
  static observedAttributes = ["value", "default-value", "form-value"];

  private internals?: ElementInternals;
  private currentState: SwitchState = "unchecked";
  private seeded = false;
  private dirty = false;
  private alive = false;
  private accessibilityObserver?: MutationObserver;

  /** Current checked value. Write through the `value` attribute instead. */
  get checked(): boolean {
    return this.currentState === "checked";
  }

  /** Applied selection. */
  get value(): boolean {
    return this.checked;
  }

  set value(value: boolean | "true" | "false" | null | undefined) {
    reflectSelectionInput(this, "value", value == null ? null : String(value));
  }

  /** Selection restored by an uncontrolled form reset. */
  get defaultValue(): boolean {
    const value = this.getAttribute("default-value");
    return value === "true";
  }

  set defaultValue(value: boolean | "true" | "false" | null | undefined) {
    reflectSelectionInput(this, "default-value", value == null ? null : String(value));
  }

  constructor() {
    super();
    this.internals = this.attachInternals?.();
    this.addEventListener("click", (event: MouseEvent) => this.toggle(event));
    this.addEventListener("keydown", (event: KeyboardEvent) => {
      if (event.key === " ") {
        event.preventDefault();
        this.click();
      }
    });
    upgradeValueProperties(this);
  }

  connectedCallback() {
    if (!this.seeded) {
      this.seed();
      this.seeded = true;
    }
    this.paint();
    this.syncAccessibilityRelations();
    this.accessibilityObserver ??= new this.view.MutationObserver(() =>
      this.syncAccessibilityRelations(),
    );
    this.accessibilityObserver.observe(this, { childList: true });
    this.alive = true;
  }

  disconnectedCallback() {
    this.accessibilityObserver?.disconnect();
  }

  attributeChangedCallback(name: string) {
    if (name === "value") {
      if (!this.hasAttribute("value")) {
        this.dirty = true;
        this.paint();
        return;
      }
      const next = parseValue(this.getAttribute("value"));
      const changed = next !== this.currentState;
      this.currentState = next;
      this.paint();
      if (changed && this.alive) this.emitChange();
      return;
    }

    if (name === "default-value" && !this.#isControlled && !this.dirty) this.seed();
    this.paint();
  }

  get #isDisabled() {
    return this.matches(":disabled");
  }

  get #isControlled() {
    return this.hasAttribute("value");
  }

  private seed() {
    this.currentState = parseValue(
      this.getAttribute("value") ?? this.getAttribute("default-value"),
    );
  }

  private emitChange() {
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }

  private toggle(_event: Event) {
    if (this.#isDisabled) return;

    const prev = this.currentState;
    const next: SwitchState = prev === "checked" ? "unchecked" : "checked";
    const accepted = this.dispatchEvent(
      new CustomEvent("statechange", {
        cancelable: true,
        detail: { next, prev },
      }),
    );

    if (this.#isControlled) return;
    if (!accepted) return;

    this.currentState = next;
    this.dirty = true;
    this.paint();
    this.emitChange();
  }

  private paint() {
    const internals = this.internals;
    if (!internals) return;

    internals?.states?.delete("checked");
    if (this.currentState === "checked") internals?.states?.add("checked");
    internals.ariaChecked = this.currentState === "checked" ? "true" : "false";
    internals.setFormValue?.(
      this.currentState === "checked" ? (this.getAttribute("form-value") ?? "on") : null,
      this.currentState,
    );
  }

  private syncAccessibilityRelations() {
    applyAccessibilityRelations(
      this.internals,
      Array.from(this.querySelectorAll(":scope > a-switch-label")),
      Array.from(this.querySelectorAll(":scope > a-switch-hint")),
    );
  }

  formResetCallback() {
    if (this.#isControlled) return;
    this.dirty = false;
    this.seed();
    this.paint();
  }

  formStateRestoreCallback(state: string) {
    if (this.#isControlled) return;
    this.dirty = true;
    this.currentState = parseState(state);
    this.paint();
  }

  formDisabledCallback() {
    this.paint();
  }
}

export function register_a_switch() {
  if (typeof customElements === "undefined") return;
  if (!customElements.get("a-switch")) customElements.define("a-switch", ASwitchElement);
}

register_a_switch();
