# Changelog

Changes that ship in `@antadesign/table`.

## Unreleased

### Added

- The `Table` component (experimental): a data table that infers columns from
  its rows, with column widths, headers, and pinning, multi-column sorting, a
  text filter with match rules, filter facets, search with marked matches,
  column hiding, an Expand action, TXT, CSV, and JSON downloads, and row
  selection.
- `virtualizer` takes a component that renders rows on demand, such as
  `VirtualScroll`. Without one, every row renders in a native scroll container,
  including at a fixed `height`.
- `data` takes an array or a range source with `length` and
  `slice(start, end).toArray()`.
- `height`, `minHeight`, `maxHeight`, `width`, `maxWidth`, and
  `minRowsToDisplay` size the frame; `height="auto"` fits every row. Without
  them, the table fills a container with a definite height. CSS grid lays out
  the columns.
- `follow` keeps the newest row in view as rows are appended.
- Inferred filter facets skip columns with more than 100 distinct values in
  their first 500 rows; `maxFilterOptions` changes the limit.
- Narrow tables fold the toolbar: the selected-facet chips hide below 900px,
  the text filter moves into the Filter menu below 840px, and the search field
  moves into the actions menu below 560px.
- `<a-table>` scrolls a revealed search match into view and focuses the search
  field for renderers without DOM access.
- `@antadesign/table/core` exports the renderer-free helpers;
  `@antadesign/table/bundle` registers the element, loads its stylesheet, and
  exports everything the root entry does.
- `onRowContextMenu` reports a right-click on a row with the row and its index,
  so one context menu can serve every row.
- `reveal` brings a row into view by its index in `data`; a new `key` reveals
  it again. A row the filter hides reveals the nearest shown row, and a reveal
  stops following the end.
- `marks` draws rows on a virtualizer's scrollbar track by their index in
  `data`, muted under the search matches, or groups of rows with a color each.
- `expanded` and `onExpandChange` control and report the Expand action's
  state.

### Changed

- The toolbar's fields shrink rather than push past a table narrower than the
  widths that fold them, such as before it has measured itself.
- The row count's line fits fonts with tall metrics, so it no longer makes the
  table 1px taller than its box.
- Expand hides the page's scrollbar while the table fills the viewport. The
  peer dependency on `@antadesign/anta` is now `^0.3.41`, for Panel's
  `noBodyScroll`.
- With a virtualizer, the table mounts every row only up to two and a half
  frames of rows, instead of up to the virtualizer's default of 500. It passes
  the new `maxNonVirtualItems` virtualizer prop, which `virtualizerProps` can
  override.

### Fixed

- A table without a set height no longer stays capped at its previous rows'
  height when a late content-size report from those rows arrives after the
  rows change, as when placeholder rows are replaced by data. The table reads
  the report's `count`, which Virtual Scroll sends from the release after
  0.1.1; a virtualizer that sends none is assumed to describe the current rows.
- A table without a set height gives its virtualizer the height its frame
  stretches to, rather than the height the table asked for, so the rows fill
  the frame and the vertical scrollbar no longer shows for rows that fit.
- A virtualized table with a fixed `height` and no rows keeps one row of room,
  so its empty message shows instead of being clipped below the header.
- Row lines run unbroken across hidden column dividers. A divider that does
  not show takes no width, so the row line no longer has a notch at each
  column boundary, which was most visible on selected and highlighted rows.
- A selected row's edge is a 2px box on the first cell's left side instead of an
  inset box shadow, which could leave a faint line along the cell's other edges
  at fractional zoom levels. It takes no layout.
