// Hooks come from the jsx-runtime indirection (configurable via `configure()`),
// not a hard `react` import — same rule as RadioGroup / Select. InputDate is a
// *composed* component: an editable <Input> that resolves typed text to an ISO
// date (or date-time), plus a <Menu> holding a <Calendar>
// that opens from the field itself (click or ArrowDown), anchored to it like
// Select. There is no `a-inputdate` element; the wrapper is the coordinator.
import { useMemo, useState } from '../jsx-runtime'
import { isComposingKey, isModifiedNavigationKey, useValueMirror } from '../anta_helpers'
import { useNativeEventProps } from '../native-event-props'
import { Temporal } from 'temporal-polyfill'
import type { BaseProps } from '../general_types'
import type { AInputElement } from '../elements/a-input'
import type { IconShape } from '../elements/a-icon.shapes'
import {
  parseISODate,
  parseDateInput,
  parseCompleteDateInput,
  parseTimeInput,
  formatDateInput,
  dateFormatPattern,
  parseDateTimeInput,
  formatDateTimeInput,
  dateTimeFormatPattern,
  usesHour12,
} from '../calendar-core'
import { Input } from './Input'
import { Menu, type MenuProps } from './Menu'
import { Calendar } from './Calendar'
import { Button } from './Button'
import { Icon } from './Icon'
import { InputTime } from './InputTime'

/** Snapshot passed as the 2nd argument to `onValueChange` alongside the ISO value. */
export interface InputDateChangeAttrs {
  name?: string
}

type ParseDraft = (text: string, finished: boolean) => string | null

interface DateDraft {
  text: string
  value: string | null
  parse: ParseDraft
  finished: boolean
}

/** `<InputDate>` props — `Calendar`'s date surface plus `Input`'s field surface. */
export interface InputDateProps extends Omit<BaseProps, 'children'> {
  /** Controlled value — ISO `YYYY-MM-DD` (or `YYYY-MM-DDTHH:mm` with `time`).
   *  Pass `null` for controlled and empty. Omit `value` or pass `undefined` for uncontrolled. Pair with `onValueChange`; the field and calendar follow it and a
   *  pick only *requests* a change. Releasing control retains the latest date.
   *  Form reset and restoration preserve a controlled value. */
  value?: string | null
  /** Initial uncontrolled value and form-reset baseline, including time. */
  defaultValue?: string | null
  /** Earliest selectable date (ISO). Earlier days are disabled, and typing an
   *  earlier date makes the field invalid. */
  min?: string
  /** Latest selectable date (ISO). */
  max?: string
  /** BCP-47 locale driving the display format, the placeholder mask, parsing order,
   *  and the calendar.
   *  @defaultValue navigator.language */
  locale?: string
  /** Form field name — the ISO value submits under this key. */
  name?: string
  /** ID of the associated form when outside it. */
  form?: string
  /** Field size. Also sizes the calendar and the time row.
   *  @defaultValue medium */
  size?: 'small' | 'medium' | 'large'
  /** Disable the field and the calendar. */
  disabled?: boolean
  /** Field label, above the control. */
  label?: React.ReactNode
  /** Helper text under the field. An unreadable entry shows a format hint
   *  after blur, Enter, or a validation attempt. */
  hint?: React.ReactNode
  /** Placeholder shown when empty.
   *  @defaultValue the locale's format mask (e.g. `MM/DD/YYYY`, `MM/DD/YYYY HH:MM` with `time`) */
  placeholder?: string
  /** Validation/feedback tone. A shown date error uses `critical`.
   *  @defaultValue neutral */
  status?: 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'critical'
  /** Round the field corners — `true` for fully round, or a number / CSS length. */
  round?: boolean | number | string
  /** Preferred placement of the calendar menu relative to the field. Same values as
   *  `Menu`; it auto-flips and clamps when space runs out.
   *  @defaultValue bottom-start */
  placement?: MenuProps['placement']
  /** Gap in pixels between the field and the calendar menu.
   *  @defaultValue 4 */
  offset?: number
  /** Show a clear button once the field has a value. */
  clearable?: boolean
  /** Leading icon at the start of the field — the calendar affordance. Pass
   *  another shape to change it, or `false` to drop it.
   *  @defaultValue calendar-days */
  icon?: IconShape | false
  /** Include a time. The value becomes ISO `YYYY-MM-DDTHH:mm`, the field parses a
   *  trailing time after a space (`06/15/2026 14:30`, `… 2:30pm`), and the menu
   *  shows a time row (hours : minutes, an AM/PM toggle in 12-hour locales, then a
   *  Done button) under the calendar. Picking a day keeps the menu open so you can
   *  set the time. */
  time?: boolean
  /** Force the time cycle when `time` is on: `true` for 12-hour (AM/PM), `false`
   *  for 24-hour. Omit to follow the locale (`en-US` → 12-hour, most others → 24). */
  hour12?: boolean
  /** Fires on each text edit. Read the literal draft from `event.currentTarget.value`. */
  onInput?: (event: Event & { currentTarget: AInputElement }) => void
  /** Fires when the text field commits an edit. */
  onChange?: (event: Event & { currentTarget: AInputElement }) => void
  /** Reports the next ISO value and field name when a typed date resolves,
   *  a calendar or time selection changes, or the field is cleared (`null`).
   *  An incomplete or invalid edit reports `null` when it replaces a date.
   *  Read the typed text in `onInput`. */
  onValueChange?: (value: string | null, attrs: InputDateChangeAttrs) => void
  /** Fires when the text field loses focus. */
  onBlur?: (event: FocusEvent) => void
}

/**
 * `<InputDate>` — a date (or date-time) field that replaces the native
 * `type="date"` / `type="datetime-local"` input, **composed** from `Input` +
 * `Menu` + `Calendar` (no `a-inputdate` element; the wrapper is the coordinator).
 * A complete numeric date resolves as you type. Blur or Enter resolves
 * shorthand and formats the value. An unreadable draft makes the field invalid and stays
 * visible for correction. The error appears on blur, Enter, or validation.
 * Clicking the field or pressing ArrowDown opens a `Calendar` in a menu.
 * Clicking keeps focus in the field so you can keep
 * typing; ArrowDown moves focus into the grid. With `time`, a time row sits under
 * the grid. The value is an ISO `YYYY-MM-DD` string, or `YYYY-MM-DDTHH:mm` with `time`.
 *
 * Controlled (`value` + `onValueChange`) or uncontrolled (`defaultValue`).
 * Requires `@antadesign/anta/elements` (client-side only).
 *
 * @remarks Not SSR-safe (it embeds `Calendar`): it reads the current date
 * (`Temporal.Now`) and locale (`navigator.language`) at render, so server and
 * client output diverge and hydration mismatches. Render it client-side only.
 *
 * @example
 * ```tsx
 * <InputDate label="Starts" time defaultValue="2026-06-15T09:00" onValueChange={(v) => save(v)} />
 * ```
 */
export const InputDate = ({
  value,
  defaultValue,
  min,
  max,
  locale,
  name,
  form,
  size,
  disabled,
  label,
  hint,
  placeholder,
  status,
  round,
  placement,
  offset,
  clearable,
  icon,
  time,
  hour12,
  onValueChange,
  onInput,
  onChange,
  onBlur,
  className,
  style,
  ...rest
}: InputDateProps) => {
  const resolvedLocale =
    locale || (typeof navigator !== 'undefined' ? navigator.language : 'en-US')
  // 12-hour (AM/PM) vs 24-hour, following the locale unless `hour12` overrides.
  const twelveHour = time ? (hour12 ?? usesHour12(resolvedLocale)) : false
  // The placeholder mask is constant for a locale + cycle, so derive it once
  // rather than rebuilding an `Intl.DateTimeFormat` on every keystroke's render.
  const pattern = useMemo(
    () =>
      placeholder ??
      (time ? dateTimeFormatPattern(resolvedLocale, twelveHour) : dateFormatPattern(resolvedLocale)),
    [placeholder, time, resolvedLocale, twelveHour],
  )

  // Format an ISO value to the field's display string ('' when empty/invalid).
  const fmt = (iso: string | null | undefined): string => {
    if (!iso) return ''
    const d = parseISODate(iso.slice(0, 10))
    if (!d) return ''
    if (!time) return formatDateInput(d, resolvedLocale)
    const hasT = iso.length >= 16 && iso[10] === 'T'
    const dt = d.toPlainDateTime(Temporal.PlainTime.from(hasT ? iso.slice(11, 16) : '00:00'))
    return formatDateTimeInput(dt, resolvedLocale, twelveHour)
  }
  // Normalize an initial ISO for `time` mode (a bare date gains midnight, seconds
  // are dropped) so the stored value is always minute-precise date-time.
  const normalize = (iso: string | null | undefined): string | null =>
    !iso ? null : !time ? iso : iso.length <= 10 ? `${iso}T00:00` : iso.slice(0, 16)

  const controlled = value !== undefined
  const [current, setInternal] = useValueMirror(value, normalize(defaultValue))
  const dateISO = current ? current.slice(0, 10) : ''
  const hasTime = !!current && current.length >= 16 && current[10] === 'T'
  const h24 = hasTime ? parseInt(current!.slice(11, 13), 10) || 0 : 0
  const curM = hasTime ? current!.slice(14, 16) : '00'

  const parseDraft = useMemo<ParseDraft>(() => {
    const options = { min: parseISODate(min), max: parseISODate(max) }
    return (raw, finished) => {
      const text = raw.trim()
      if (!text) return ''
      if (!time) {
        const complete = parseCompleteDateInput(text, resolvedLocale, options)
        return (complete ?? (finished ? parseDateInput(text, resolvedLocale, options) : null))?.toString() ?? null
      }
      // A date without its time, or an unfinished minute or meridiem, is still a draft.
      const clock = text.match(/^(.*?)\s+(\d{1,2})[:.](\d{2})(?:\s*([ap]m))?$/i)
      if (clock && (!twelveHour || clock[4] || Number(clock[2]) > 12 || Number(clock[2]) === 0)) {
        const date = parseCompleteDateInput(clock[1], resolvedLocale, options)
        const timeValue = parseTimeInput(`${clock[2]}:${clock[3]}${clock[4] ?? ''}`)
        if (date && timeValue) return date.toPlainDateTime(timeValue).toString({ smallestUnit: 'minute' })
      }
      return finished
        ? parseDateTimeInput(text, resolvedLocale, options)?.toString({ smallestUnit: 'minute' }) ?? null
        : null
    }
  }, [min, max, resolvedLocale, time, twelveHour])
  const [draft, setDraft] = useState<DateDraft | undefined>(undefined)
  const draftValue = draft?.value
  const [open, setOpen] = useState(false)
  const [showError, setShowError] = useState(false)
  // Bumped to move focus into the calendar grid on a keyboard open.
  const [focusNonce, setFocusNonce] = useState(0)

  // Keep the raw text when the owner accepts a live update. An external
  // replacement or accepted commit returns the field to the formatted value.
  const [lastValue, setLastValue] = useState(current)
  if (current !== lastValue) {
    setLastValue(current)
    if ((draft?.finished && draftValue !== null) || (draftValue ?? '') !== (current ?? '')) {
      setDraft(undefined)
      setShowError(false)
    }
  }
  const text = draft?.text ?? fmt(current)
  const dateError = draftValue === null ? `Unrecognized date. Try ${pattern}.` : undefined
  const visibleError = showError ? dateError : undefined
  const validationEvents = useNativeEventProps({
    oninvalid: () => setShowError(true),
  })

  // Clear dispatches input and change in the same turn. Remember the edit
  // across both events even if the owner has not rendered the new value yet.
  const edit = useMemo(() => ({ latest: undefined as DateDraft | undefined }), [current, parseDraft])
  const commit = (iso: string) => {
    const next = iso || null
    if (!controlled) setInternal(next)
    onValueChange?.(next, { name })
  }

  const withTime = (d: string) => `${d}T${String(h24).padStart(2, '0')}:${curM}`

  const apply = (iso: string) => {
    setShowError(false)
    if (iso === (current ?? '')) {
      edit.latest = undefined
      setDraft(undefined)
    } else {
      if (draft) setDraft({ ...draft, finished: true })
      commit(iso)
    }
  }

  const updateDraft = (text: string, finished: boolean): boolean => {
    const previous = edit.latest ?? draft
    const sameParser = previous?.parse === parseDraft
    const value = sameParser && previous.text === text && previous.finished === finished
      ? previous.value
      : parseDraft(text, finished)
    const next = { text, value, finished, parse: parseDraft }
    const accepted = value === (current ?? '')
    edit.latest = finished && accepted ? undefined : next
    setDraft(edit.latest)
    setShowError(finished && value === null)
    const logicalValue = value ?? ''
    if (logicalValue !== (current ?? '') && (!sameParser || (previous.value ?? '') !== logicalValue)) {
      commit(logicalValue)
    }
    return value !== null
  }

  // Hold the last resolvable preview so an intermediate unparseable keystroke (e.g. midway
  // through typing a date in another month) doesn't snap the calendar back to the committed
  // month and flicker. Only advance when the draft resolves; unparseable keeps the last view.
  const parsedPreview = draftValue === null ? null : draftValue?.slice(0, 10) || dateISO
  const [previewISO, setPreviewISO] = useState(dateISO)
  if (parsedPreview !== null && parsedPreview !== previewISO) setPreviewISO(parsedPreview)

  return (
    <>
      <Input
        label={label}
        hint={visibleError ?? hint}
        status={visibleError ? 'critical' : status}
        size={size}
        round={round}
        disabled={disabled}
        clearable={clearable}
        leading={icon === false ? undefined : <Icon shape={icon ?? 'calendar-days'} />}
        value={text}
        name={name}
        form={form}
        formValue={dateError ? null : current ?? ''}
        data-anta-input-error={dateError}
        defaultValue={fmt(normalize(defaultValue))}
        data-anta-value-mode={controlled ? 'controlled' : 'uncontrolled'}
        placeholder={pattern}
        inputMode={time ? 'text' : 'numeric'}
        autoComplete="off"
        // `combobox` role keeps `aria-expanded` valid on the field (it isn't a global
        // attr); it pops the calendar dialog — the APG date-picker-combobox pattern.
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={open ? 'true' : 'false'}
        onInput={event => {
          updateDraft(event.currentTarget.value, false)
          onInput?.(event)
        }}
        onChange={event => {
          updateDraft(event.currentTarget.value, true)
          onChange?.(event)
        }}
        onBlur={event => {
          if (dateError) setShowError(true)
          onBlur?.(event)
        }}
        {...validationEvents}
        onKeyDown={(e: any) => {
          if (isModifiedNavigationKey(e)) return
          // Either arrow is the "enter the grid" gesture (the calendar can open
          // above the field, so ArrowUp reaches toward it as naturally as
          // ArrowDown). <a-menu> opens itself on both (its anchor keydown, since
          // this editable field synthesizes no click of its own), so here we only
          // step focus into the grid via `focusSignal` (bumped below). Enter stays
          // "commit the typed date", so it isn't overloaded. Once inside,
          // <a-calendar> handles the arrows, so this only runs while focus is in the
          // field.
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !disabled) {
            e.preventDefault()
            setFocusNonce((n) => n + 1)
          }
          // Enter commits the typed date (blur's `change` doesn't fire on Enter for a
          // standalone input). A resolved entry closes the menu; an unrecognized one
          // keeps it open with the error so the user can fix it or pick a day.
          if (e.key === 'Enter' && !disabled && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !isComposingKey(e)) {
            e.preventDefault()
            if (updateDraft(e.currentTarget.value, true)) setOpen(false)
          }
        }}
        truncate
        className={className}
        style={style}
        {...rest}
      />
      {/* The calendar menu anchors to its previous sibling, the field: a-input's
          getAnchorRect() returns its `.field` box, so a click anywhere in the field
          opens it and never counts as an outside-click dismiss. A mouse open leaves
          focus in the field (type, or click a day); ArrowDown moves focus into the
          grid via `focusSignal`. Controlled so a day pick / Done can close it. */}
      <Menu
        role="dialog"
        aria-label={time ? 'Choose date and time' : 'Choose date'}
        open={open}
        placement={placement ?? 'bottom-start'}
        offset={offset}
        autoWidth
        inset={8}
        onStateChange={(_e, { next }) => setOpen(next)}
      >
        {/* `data-menu-open` keeps the menu open through calendar + time
            interactions; a day pick closes it (date-only) or keeps it open (time),
            and the Done button closes it. */}
        <div data-menu-open="">
          <Calendar
            value={previewISO}
            min={min}
            max={max}
            locale={locale}
            size={size}
            disabled={disabled}
            focusSignal={focusNonce}
            onStateChange={(_e, { next, reason }) => {
              if (reason !== 'user') return
              const d = next ?? ''
              apply(time && d ? withTime(d) : d)
              if (!time) setOpen(false)
            }}
          />
          {time && (
            <a-input-date-time-container>
              {/* The time half is the standalone InputTime — a segmented hour /
                  minute / (AM-PM) field. It manages the 12h/24h clock, the AM/PM
                  toggle, and 24h→12h conversion; this wrapper adds its `HH:mm` to
                  the picked (or today's) date. */}
              <InputTime
                size={size}
                locale={locale}
                hour12={hour12}
                disabled={disabled}
                aria-label="Time"
                value={hasTime ? `${String(h24).padStart(2, '0')}:${curM}` : ''}
                onChange={(event: any) => {
                  // Keep the controlled time stable during segment edits.
                  // Clearing the time leaves a date-only value.
                  const t = event.currentTarget.value
                  const base = dateISO || Temporal.Now.plainDateISO().toString()
                  commit(t ? `${base}T${t}` : base)
                }}
              />
              <Button
                priority="tertiary"
                size={size}
                icon="check"
                aria-label="Done"
                onClick={() => setOpen(false)}
              />
            </a-input-date-time-container>
          )}
        </div>
      </Menu>
    </>
  )
}
