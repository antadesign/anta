# Interactive component fixtures

The `/test/` harness renders `AppFixture`. Hegel starts with 6–15 distinct
components. When Bombadil dispatches `fixture:advance`, Hegel changes one prop,
mounts a missing component, or unmounts one. Surviving components keep their
keys and state. Prop updates have weight 3; mounts and unmounts have weight 1
each, subject to the 6–15 limits.

| Fixture | Props varied while mounted |
| --- | --- |
| Button | disabled, loading |
| Checkbox, RadioGroup, Switch, Slider, Tabs, Expander | disabled |
| Calendar, with InputDate | disabled, locale (en-US / en-GB) |
| Input | disabled, readOnly, clearable |
| Select | disabled, clearable |
| Dialog | persistent, closable |
| Plot | zoomPan, height, points |
| Inspector | expandDepth (0–2), layout (block / inline) |
| Tree | controlled, indicatorPlacement (start / end), folderIcons |
| Form | fields, columns, labelWidth, width, submit Button disabled and loading |

Checkbox, Switch, RadioGroup, Tabs, and Calendar also vary their initial state.
Slider's min, max, and step are chosen on mount. Labels, sizes, orientations,
options, and titles are fixed. Disabled, loading, and readOnly start with a 10%
true preference; updates toggle booleans and locale or choose a different Plot
height.

Bombadil uses clicks, typing, scrolling, keyboard actions, Slider drags, and Plot
actions. A custom action advances the Hegel-generated app state. A drag is one
action, so prop changes cannot interrupt it. Properties live beside each fixture
and check state agreement, disabled behavior, transitions, and preservation
across unrelated actions. Fixture state is exposed on `window` for observation.

The combined campaign weights clicks at 10, Input editing at 6, and each other
action group, including app updates, at 3. Empty groups change the effective
rates. The URL seed and revision determine Hegel's draws, not Bombadil's action
sequence. Hegel does not shrink Bombadil failures. A passing run does not prove
that every property was exercised.

The Calendar fixture also mounts an InputDate starting at July 4, 2026. Its
locale property checks that switching between en-US and en-GB preserves the date
and formats it correctly, starting from matching display/value snapshots.

The Inspector fixture shows a small value with nested results, a Map, a paged
array, a multiline string, and a cycle. The Inspector renders a Tree, so its rows are
`a-tree-item`s. Its properties check that each row's open state matches the
`state` the wrapper rendered, that exactly one row is a Tab stop, that one row
is active while the tree has focus and focus is on that row, that rows nest by level and `more` rows end their group, and that a
click on a row changes nothing outside that row's subtree. Its keyboard actions
also reach a row's ⋯ button and its copy menu. Properties check that a focused
⋯ shows and belongs to the active row, that Left and Escape return from it to
its row, and that Enter, Space, and the Menu key open the menu. PressKey has no
modifiers, so the Menu key stands in for Shift+F10.

The Tree fixture is a folder tree built only from Tree's public API: nested
folders, an empty folder, a disabled folder, two actions on every folder, and a
context menu. Its properties check that each item's open state matches its
`state` attribute, that exactly one item is a Tab stop, that focus is always on
the active row or its shown actions, that a disabled folder never opens, that
Right, Left, and Escape move between a row's actions and back to the row, that
a click changes nothing outside the clicked row's subtree, and that Enter on a
file selects it.

Plot properties observe the latest viewport callback, not canvas pixels. The
callback can be stale after a data update; the disabled check may miss delayed
changes. Plot pauses resize observation off screen.

## Run

Start `pnpm run dev` from the repository root, then use the displayed server port:

```sh
pnpm exec bombadil browser test --time-limit=1m \
  'http://localhost:4321/test/?editor=off&seed=42' tests/fixtures/bombadil.spec.ts
```

Add `--headless` to hide Chrome. For a focused run, use the same URL with
`tests/fixtures/calendar/locale.spec.ts` or `tests/fixtures/form.spec.ts`. For Plot, add
`&only=plot` to the URL and use `tests/fixtures/plot/bombadil.spec.ts`. The Plot-only
campaign also resizes the browser. For the Inspector, add `&only=inspector` and
use `tests/fixtures/inspector/bombadil.spec.ts`. That campaign mostly presses the
tree's and the ⋯ button's keys, so the ⋯ properties, which the combined
campaign rarely reaches, run often. For Tree, add `&only=tree` and use
`tests/fixtures/tree/bombadil.spec.ts`, which does the same for a row's actions. For Form, add `&only=form` and use
`tests/fixtures/form/bombadil.spec.ts`. Type-check with
`pnpm exec tsc -p tests/fixtures/tsconfig.json`.

For Plot heap checks, use a production preview and run the Plot-only campaign
for at least two minutes. The development server can retain old component
trees through hot reload. The property flags more than 100 MiB of browser
JavaScript heap growth over 60 seconds. Growth can reflect allocations before garbage
collection, so a violation is a starting point for investigating a leak.

The combined campaign includes known failure cases, including disabled
InputDate values appearing in FormData. Named controls share a form whose
submission is prevented. The form property checks Input, Checkbox, Switch,
RadioGroup, Slider, Calendar, and InputDate; Select has no automatic form value.
InputDate's visible field uses `data-fixture-submission-name` to associate its
disabled state with its separate hidden ISO field.

The Form fixture renders `Form` with one required Input, up to three more
Inputs, a Slider, a Checkbox, and a row with a submit and a reset Button. It
sits outside the shared form, because a form cannot contain another form. Hegel
changes the number of Inputs, `columns`, `labelWidth`, the container width, and
the submit Button's `disabled` and `loading`. Widths 351 and 352 sit on either
side of the default width at which labels move above their fields. Its
properties check five things:

- A click, Enter, or Space on the submit Button submits a valid form once.
- Nothing else submits it: not an invalid form, a disabled or loading Button,
  or Enter in an Input.
- The form's data has one entry per field, and a submit carries the same
  names. An unchecked Checkbox sends no entry.
- The reset Button returns every field to its default.
- No field extends past the form's edges at any width or column count.
