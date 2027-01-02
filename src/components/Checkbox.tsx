import { nativeStateChange, neutralToneAttr, toneStyle, roundStyle, roundAttr } from "../anta_helpers"
import type { BaseProps, ToneScope } from "../general_types"
import { useNativeEventProps } from '../native-event-props'

/** The wrapper-level checked value: a boolean for the binary axis, the string
 *  `'indeterminate'` for a mixed selection. */
export type CheckboxValue = boolean | 'indeterminate'

/** State names reported by the element’s cancelable statechange event. */
type CheckboxState = 'checked' | 'unchecked' | 'indeterminate'

const stateToValue = (s: CheckboxState): CheckboxValue =>
  s === 'indeterminate' ? 'indeterminate' : s === 'checked'

/** The element's `statechange` event payload. */
type StateDetail = { next: CheckboxState; prev: CheckboxState }
type StateChangeEvent = CustomEvent<StateDetail>

export interface CheckboxProps extends BaseProps {
  /** Visible label. Use children for richer content. Pass an accessible name
   *  through `label`, children, or `aria-label`. */
  label?: string
  /** Secondary text rendered under the label and exposed as the checkbox's
   *  accessible description. Not part of the accessible name. */
  hint?: React.ReactNode
  /** Controlled selection. A mixed selection displays a minus and requests
   *  `true` when toggled. Update this prop in `onValueChange`. */
  value?: CheckboxValue
  /** Initial selection and form reset value for an uncontrolled checkbox.
   *  @defaultValue false */
  defaultValue?: CheckboxValue
  /** Disable the checkbox (no interaction, dropped from the tab order). */
  disabled?: boolean
  /** Round the checkbox mark to a circle (`border-radius: 999px` on the box). Pass
   *  a `number` (px) or a CSS length string for a rounded-square mark instead. */
  round?: boolean | number | string
  /** Form field name. The checkbox submits under this name when checked. */
  name?: string
  /** ID of the associated HTML form. Use this when the checkbox sits outside it. */
  form?: string
  /** Value submitted with the form when checked — like a native checkbox.
   *  @defaultValue "on" */
  formValue?: string
  /** Color of the **mark**. In the default `all` scope this colors the checked-box
   *  fill and unselected box border. A named tone or any literal CSS color (`'#ff1493'`,
   *  `'rebeccapurple'`) for a one-off custom tone. Named tones track light/dark mode
   *  automatically; a custom color keeps its hue + chroma and pins lightness to the
   *  fill curve. Set `toneScope="selected"` to tone only the checked mark and leave
   *  the empty box neutral. The label + hint stay neutral — recolor them in plain
   *  CSS via the theme-aware `--text-N-{tone}` tokens.
   *  @defaultValue 'neutral' */
  tone?: 'brand' | 'neutral' | 'info' | 'success' | 'warning' | 'critical' | (string & {})
  /** Apply `tone` to every state, or only while checked so the empty box stays
   *  neutral. `selected` is useful when a tinted resting border would read as a
   *  validation state.
   *  @defaultValue 'all' */
  toneScope?: ToneScope
  /** Size variant. small=14px, medium=16px, large=18px box.
   *  @defaultValue 'medium' */
  size?: 'small' | 'medium' | 'large'
  /** Fired on click / Space *before* the element applies any change. Event-first
   *  so `event.preventDefault()` is the synchronous veto (uncontrolled mode);
   *  `detail` carries `{ next, prev }`. In controlled mode the element never
   *  self-applies — answer by updating `value`, reject by doing nothing. */
  onStateChange?: (
    event: StateChangeEvent,
    detail: { next: CheckboxValue; prev: CheckboxValue },
  ) => void
  /** Fired *after* the checked state changes — a native `change` event (the
   *  post-apply counterpart to `onStateChange`). Not cancelable. For a controlled
   *  checkbox this fires once you've updated `value`. */
  onChange?: (event: Event) => void
  /** Reports the next checked state requested by the user. Toggling an
   * indeterminate checkbox requests `true`. */
  onValueChange?: (checked: boolean) => void
}

/**
 * Checkbox. Renders an `<a-checkbox>` web component that provides visual
 * state; use `value` with `onValueChange` for controlled use, or
 * `defaultValue`. Label is `label` (or `children`); `hint` adds secondary
 * text under the label. Requires `@antadesign/anta/elements`.
 *
 * ```tsx
 * <Checkbox value={agreed} onValueChange={setAgreed}>
 *   I agree
 * </Checkbox>
 * <Checkbox defaultValue label="Remember me" hint="On this device" />
 * ```
 */
export const Checkbox = ({
  value,
  formValue,
  defaultValue,
  disabled,
  tone,
  toneScope,
  size,
  round,
  onStateChange,
  onChange,
  onValueChange,
  label,
  hint,
  className,
  style,
  children,
  tabIndex,
  ...rest
}: CheckboxProps) => {
  // The wrapper is stateless on purpose (matches every other Anta wrapper; keeps
  // `configure()` portability). `aria-checked` is NOT set here — `<a-checkbox>`
  // publishes it off-DOM via `ElementInternals`, so it stays live through
  // uncontrolled self-toggles (a wrapper-set value would go stale there).

  // A non-named tone is a custom CSS color. CSS decides whether it also colors
  // resting chrome from tone-scope.
  const computedStyle = roundStyle(
    round,
    '--checkbox-round',
    toneStyle(tone, '--checkbox-tone-source', toneStyle(tone, '--checkbox-off-tone-source', style)),
  )

  // The accessible name is wrapper-derived (matches `Input` and the "ARIA lives
  // in the wrapper" rule): a string label / children becomes the box's
  // `aria-label` automatically, so consumers don't hand-write it. An explicit
  // `aria-label` in `...rest` still wins.
  const explicitAriaLabel = rest['aria-label']
  const ariaLabel =
    (typeof explicitAriaLabel === 'string' ? explicitAriaLabel : undefined) ??
    label ??
    (typeof children === 'string' ? children : undefined)

  const onstatechange = onStateChange || onValueChange
    ? (e: StateChangeEvent) => {
        const { event, detail } = nativeStateChange<StateDetail>(e)
        if (!detail) return
        onStateChange?.(event, {
          next: stateToValue(detail.next),
          prev: stateToValue(detail.prev),
        })
        if (!event.defaultPrevented) onValueChange?.(detail.next === 'checked')
      }
    : undefined

  const events = useNativeEventProps({ onstatechange, onchange: onChange })

  const hasLabel = label != null || children != null

  return (
    <a-checkbox
      role="checkbox"
      aria-disabled={disabled ? 'true' : undefined}
      aria-label={ariaLabel}
      {...rest}
      {...(value === undefined ? {} : { VALUE: `${value}` })}
      default-value={value === undefined && defaultValue !== undefined ? `${defaultValue}` : undefined}
      form-value={formValue}
      disabled={disabled ? '' : undefined}
      tone={neutralToneAttr(tone)}
      tone-scope={toneScope && toneScope !== 'all' ? toneScope : undefined}
      size={size && size !== 'medium' ? size : undefined}
      round={roundAttr(round)}
      tabIndex={disabled ? -1 : (tabIndex ?? 0)}
      {...events}
      class={className}
      style={computedStyle}
    >
      {hasLabel && (
        <a-checkbox-label>
          {label}
          {children}
        </a-checkbox-label>
      )}
      {hint != null && <a-checkbox-hint>{hint}</a-checkbox-hint>}
    </a-checkbox>
  )
}
