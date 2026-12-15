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

### Changed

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
