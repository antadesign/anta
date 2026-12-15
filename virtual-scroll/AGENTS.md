# @antadesign/virtual-scroll

Follow the root AGENTS.md and `../src/AGENTS.md` for element, wrapper, CSS, and
writing conventions. This package owns the virtualized list, not the notebook
adapter. The table package (`table/`) takes `VirtualScroll` as its virtualizer.

- `src/core/` is DOM-free. `model.ts` holds the anchor-model scroll math,
  `source-helpers.ts` the renderer-free typed helpers, and
  `virtual-scroll-types.ts` the shared types. Keep `core/` free of DOM, Anta, and
  renderer imports; `model.test.mjs` runs it directly in Node.
- `src/elements/` holds `<a-virtual-scroll>` (`virtual-scroll-element.ts`), its
  stylesheet, and its attribute types. `attributes.ts` registers the tag with
  Anta's JSX types.
- Give new files names that are unique across the repository, apart from
  conventional names such as `index.ts`, `package.json`, and `README.md`. Entry
  files keep the name of their export subpath.
- `src/components/` holds the `VirtualScroll` JSX wrapper. It uses Anta's
  configured hooks and never registers elements or touches the DOM. Route native
  event props through the shared helper. After React hydration, let the ready
  attribute request the current range, position, and content size through the
  element's usual reporting path.
- `src/entries/` defines the package exports. `source` must stay renderer-free
  for worker-side renderers; `scripts/verify-package.mjs` enforces it.
- Use Anta only through its public entries: `anta_helpers`, `jsx-runtime`,
  `native-event-props`, `general_types`, `capture-types`, and element entries such as
  `elements/a-capture` and `elements/a-tooltip`. Never import Anta internals
  such as `elements/capture-input`.
- `scripts/build.mjs` emits ESM, declarations, and `virtual-scroll.css`, and
  prepends the stylesheet import to the element entries. Anta and React stay
  external.

Anta is a peer dependency (`^0.3.40`); keep `workspace:*` only in
devDependencies. React is also a peer. Never add Star imports, notebook demos,
or notebook type shims here.

Build Anta before this package. Run `build`, `typecheck`, `check:package`,
`test`, and `test:browser` after changes. `pnpm --filter @antadesign/virtual-scroll
run demo` serves the browser-test fixture with controls for manual checks; the
docs page is `site/src/content/packages/virtual-scroll/`. After changing the
element, also run the manual checks below. Keep the docs page for package
users: no notebook history or checklists.

## Manual checks

Run these on the docs page demos after changing the element, in light and dark mode. The browser tests cover the
scroll model; these cover what only a person can judge.

- [ ] The scrollbar track, thumb, hover, and pressed colors match the notebook's log viewer.
- [ ] The focus ring appears when the list has focus.
- [ ] At the end of a list, and at the far right of a wide one, the thumbs keep their rounded ends inside the scrollbar.
- [ ] Hovering the track or thumb for a moment shows the shortcut hint.
- [ ] **Large list:** wheel, thumb drag, track click, and Shift + click on the track all scroll; scrolling up never
      makes the top row jump.
- [ ] **Horizontal scrolling:** Shift + wheel, swipes, the horizontal thumb, and Left and Right scroll sideways; the
      vertical scrollbar still works; every row's border and hover background reach the far right; scrolling vertically
      never changes the horizontal thumb's size or position. A list without `content-width` wraps its rows and shows
      no horizontal scrollbar.
- [ ] **Growing list:** the newest row stays on the bottom edge; scrolling up holds the view; scrolling back down by
      hand follows again.
- [ ] **Scrollbar marks:** marks line up with matching rows; Next and Previous center the highlighted word; scrolling
      away is not undone.
- [ ] **Scrollbar marks:** bookmark marks are grey, sit under search marks, and appear and disappear as rows are
      clicked.
- [ ] **Restoring a position:** Jump to row centers the row; Reopen where I left off brings back the same row and
      offset.
- [ ] **Sizing:** each list has the height in its caption; lists with nothing to scroll have no vertical scrollbar, and
      their rows reach the right edge.
- [ ] **Input:** every row of the input table behaves as listed, and every other key and wheel gesture in the log reads
      *passed to the browser*.

Read ../RELEASING.md before publishing; use pnpm so workspace dependencies are
rewritten. Keep release notes in this package's CHANGELOG.md, not the root one.
