# Icon

Anta provides the icons its components use and lets you add or replace shapes
in your app. The [icon generator](#adding-and-replacing-icons) takes SVG files or
[Iconify](https://icon-sets.iconify.design/) IDs and stores the named shapes
in CSS as masks.

```tsx
<Button icon="download" label="Download" />
<Icon shape="warning-triangle" label="Warning" />
```

In most cases, pass the shape name to a component’s `icon` prop. Use `<Icon>`
for a standalone icon and give it a `label` when it conveys meaning on its
own. Omit the label when nearby text already conveys that meaning. For an
icon-only button, give the button itself an accessible name.

## Built-in shapes

Anta ships a small set of shapes for its components, companion packages, and
common controls such as date pickers. The set includes shapes from Lucide. You can add or replace shapes
in your app using SVG files or Iconify IDs. [Lucide](https://lucide.dev/) ·
[Add or replace icons](#adding-and-replacing-icons) · [Iconify](https://icon-sets.iconify.design/)

| Shape | Search synonyms |
| --- | --- |
| `arrow-narrow-down` | download, fall, down |
| `arrow-narrow-up-down` | sort, swap, transfer, reorder |
| `arrow-narrow-up` | upload, rise, up |
| `blank` | spacer, empty, placeholder, space, none |
| `calendar-days` |  |
| `calendar` | date, schedule |
| `case-sensitive` | aA, capitalize, case |
| `check` | tick, ok, done, confirm, approve |
| `chevron-down` | arrow, expand, open, down |
| `chevron-left` | arrow, back, previous |
| `chevron-right` | arrow, forward, next |
| `circle-check` | success, ok, done |
| `circle-small-solid` |  |
| `clock` | time |
| `columns-3-cog` | columns, table, settings, configure, fields, visibility |
| `copy` | duplicate, clone |
| `download` | save, import |
| `eye-closed` |  |
| `eye` |  |
| `filter-x` | clear filter, reset filter, remove filter |
| `filter` | sort, narrow |
| `info` | information, about, i |
| `maximize` | fullscreen, expand |
| `minimize` | collapse, shrink |
| `more` | options, extra |
| `not-equal` | neq, different |
| `regex` | pattern, match |
| `search` | find, magnify, lookup |
| `table-2` | table, grid, data, spreadsheet, rows, columns |
| `warning-diamond` | error, invalid, alert, danger |
| `warning-triangle` | alert, danger, caution |
| `x` | close, cancel, dismiss, remove, no |

Use `loader` to show an animated loading indicator in an icon prop.
Use [`Loader`](./loader.md) when you need to set progress, adjust speed, or
announce a loading status.

## Adding and replacing icons

Pick an input folder, such as `./svgs`. You can add icons in two ways and
use both in the same folder. Give each shape a distinct name across the
SVG files and the manifest.

1. **Local SVG files.** Save each icon as an SVG file in the input folder. Its filename without
   `.svg` becomes its shape name. For example, save this file as
   `svgs/status-diamond.svg` to use `shape="status-diamond"`.

   ```html
   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
     <path fill="currentColor" d="M8 2 14 8 8 14 2 8Z" />
   </svg>
   ```

2. **Iconify IDs.** <a id="fetch-icons-from-iconify"></a> Create `svgs/iconlist.json`. Each key is the shape name your app uses.
   Each value is an Iconify ID in `collection:icon-name` form. This entry lets
   you use `icon="export-report"` and swap its artwork later by changing the ID.

   ```json
   {
     "export-report": "lucide:download"
   }
   ```

Use one of these options to run the generator from your app directory.

  pnpm
  npx
  Node.js
  Programmatic

```sh frame="none"
pnpm exec anta-icons --input ./svgs --output ./src/icons --name my-icons
```

**pnpm** runs the command from the Anta package installed in your app.\
The command reads `./svgs` and writes `my-icons.css` and `my-icons.ts` to
`./src/icons`. With only `--input`, it writes `a-icon.shapes.css` and
`a-icon.shapes.ts` to the current directory.

Commit the generated files to keep the icons available on a fresh checkout.
Regenerate them when the SVGs or manifest change.

```sh frame="none"
npx @antadesign/anta --input ./svgs --output ./src/icons --name my-icons
```

**npx** uses the installed package or fetches it into npm’s cache when it
is missing.\
The command reads `./svgs` and writes `my-icons.css` and `my-icons.ts` to
`./src/icons`. With only `--input`, it writes `a-icon.shapes.css` and
`a-icon.shapes.ts` to the current directory.

Commit the generated files to keep the icons available on a fresh checkout.
Regenerate them when the SVGs or manifest change.

```sh frame="none"
node ./node_modules/@antadesign/anta/dist/generate-icons.mjs --input ./svgs --output ./src/icons --name my-icons
```

**Node.js** can run the script directly when Anta is installed in
`node_modules`.\
The command reads `./svgs` and writes `my-icons.css` and `my-icons.ts` to
`./src/icons`. With only `--input`, it writes `a-icon.shapes.css` and
`a-icon.shapes.ts` to the current directory.

Commit the generated files to keep the icons available on a fresh checkout.
Regenerate them when the SVGs or manifest change.

```js frame="none"
import { generate } from '@antadesign/anta/generate-icons.mjs'

await generate({
  input: './svgs',
  output: './src/icons',
  name: 'my-icons',
})
```

Import `generate` from the installed Anta package in a Node.js script.

The generator fetches missing IDs and reuses the masks in the existing
generated stylesheet on later runs. [Iconify](https://icon-sets.iconify.design/)
requests happen during generation.
At runtime, the app loads the generated CSS.

<a id="load-the-generated-files"></a>

### Load the generated shapes

Import the generated `my-icons.css` once after Anta's styles. This full-bundle
example assumes your app entry file is in `src/`. Include `my-icons.ts`
in your TypeScript project so custom names appear in autocomplete wherever
Anta accepts an icon shape.
If you used both examples, you can now use both names in your components.

```tsx
import { Button, Icon } from '@antadesign/anta/bundle'
import '@antadesign/anta/bundle.css'
import './icons/my-icons.css'

<Button icon="export-report" label="Export report" />
<Icon shape="status-diamond" label="Pending" />
```

### SVG conventions

- Use a `viewBox` to define the artwork's coordinate system. A square
  `viewBox` aligns with Anta's square icon box.
- Use filled or stroked artwork on a transparent background. A CSS mask
  preserves opacity and paints the whole shape in one color. An opaque
  background fills the entire box.
- The generator removes `width` and `height` from the root SVG so Anta's
  `size` prop or CSS sets the displayed size. The `viewBox` keeps the
  artwork in proportion as it scales, including its stroke widths.

### Switch icon sets with a theme

Use the same shape names in both icon sets. For example, put a
`status-diamond.svg` in each theme's input folder, or map `status-diamond`
to a different Iconify ID in each theme's `iconlist.json`. Generate each set
with a different `--name` so the output files have distinct names.

Load the matching icon stylesheet after Anta's styles when you apply the
theme. When the theme changes, replace the icon stylesheet along with it.
`<Icon shape="status-diamond" />` can keep the same shape name in both themes.
Keep one generated TypeScript file in your project if both sets use the same
names.

## Inline SVG

Anta's CSS masks use the SVG's opacity to control how much of the current
text color shows through at each point. To preserve multiple colors or animate
individual paths, render an inline SVG directly or pass it to a JSX prop such as
`Input.leading`.

```tsx
<Input
  label="Workspace"
  leading={
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="6" cy="6" r="5" fill="#7655d5" />
      <circle cx="10" cy="10" r="5" fill="#258b75" />
    </svg>
  }
/>
```

## The `blank` spacer

Use `blank` to reserve a leading-icon column. It occupies an icon box at
the current size so labels align in a list where only some items have an icon.

```tsx
<Icon shape="blank" />
<MenuItem icon="blank" label="No icon, but aligned" />
```

Omit a component's optional `icon` prop when you want the label to start
without the reserved icon space.

## Component props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `shape` | IconShape | — | Which icon to render. The set of valid shapes comes from Anta's built-in icons plus any consumer-generated shapes (via the `IconShapes` interface module augmentation). |
| `label?` | string | — | Accessible name for the icon. When set, the wrapper exposes `role="img"` and `aria-label={label}` so screen readers announce the icon. When omitted (the default), the icon is treated as decorative — `aria-hidden="true"` is applied so it doesn't add noise alongside neighbouring text. |
| `size?` | number | 16 | Width and height in pixels. |

## Web Component

Use `<a-icon>` directly in HTML. It needs Anta's icon stylesheet and
works without JavaScript registration. Use `role="img"` and `aria-label`
when the icon conveys meaning, or `aria-hidden="true"` when it is decorative.

```html
<a-icon
  shape="warning-triangle"
  role="img"
  aria-label="Warning"
  style="--icon-size: 24px"
></a-icon>
```

## Styling

### Sizing and color

An icon is 16×16 pixels by default. Pass a number to `size` to set
both dimensions in pixels. The artwork uses the element's text color
through `currentColor`.

```tsx
<Icon shape="check" />
<Icon shape="check" size={24} />
```

To style a group of icons, set `--icon-size` on the `a-icon` elements.
Set `color` on the container or on individual icons.

```css
.toolbar a-icon {
  --icon-size: 18px;
}
```

The raw `<a-icon>` `size` attribute uses typed CSS `attr()`.
Use `--icon-size` in a stylesheet when you need to avoid inline styles
from the JSX `size` prop. [Content Security Policy](../install-config.md#content-security-policy)
