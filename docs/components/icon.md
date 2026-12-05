# Icon

Anta provides the icons its components use and lets you add or replace shapes
in your app. The [icon generator](#run-the-generator) takes SVG files or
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

Anta currently ships only the shapes used by its components and companion
packages. The set includes shapes from Lucide. You can add or replace shapes
in your app using SVG files or Iconify IDs. [Lucide](https://lucide.dev/) ·
[Add or replace icons](#adding-your-own-icons) · [Iconify](https://icon-sets.iconify.design/)

| Shape | Search synonyms |
| --- | --- |
| `arrow-narrow-down` | download, fall, down |
| `arrow-narrow-up-down` | sort, swap, transfer, reorder |
| `arrow-narrow-up` | upload, rise, up |
| `blank` | spacer, empty, placeholder, space, none |
| `calendar-days` |  |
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
Use `Loader` when you need to set progress, adjust speed, or announce a
loading status. [Loader](./loader.md)

## Choose a shape or inline SVG

Anta prefers named shapes for controls and status indicators. Anta stores
the SVG artwork in a stylesheet and uses it as a CSS mask. Each instance
renders a single `<a-icon>` and takes its color from the surrounding text.
Repeating a shape reuses the same CSS rule and avoids repeating the
`<svg>` and its path elements in the DOM. Named shapes also give you
autocomplete in props such as `Button.icon`.

Render an inline SVG when you need to preserve multiple colors, style
individual paths, or animate parts of the artwork. You can render it as
standalone JSX or pass it to a prop that accepts JSX, such as
`Input.leading` or `Input.trailing`. Give the SVG its own size and
set `fill` or `stroke` to `currentColor` if it should follow the text color.
Props typed as `IconShape`, such as `Button.icon`, take a shape name.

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

## Adding your own icons

Pick an input folder, such as `./svgs`. You can put local SVGs,
an `iconlist.json` manifest, or both in that folder. Both sources produce
the same CSS and TypeScript files. Choose a distinct shape name for each entry
across the SVG files and the manifest.

### Use local SVG files

Save each icon as an SVG file in the input folder. Its filename without
`.svg` becomes its shape name. For example, save this file as
`svgs/status-diamond.svg` to use `shape="status-diamond"`.

```html
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
  <path fill="currentColor" d="M8 2 14 8 8 14 2 8Z" />
</svg>
```

### Fetch icons from Iconify

Create `svgs/iconlist.json`. Each key is the shape name your app uses.
Each value is an Iconify ID in `collection:icon-name` form. This entry lets
you use `icon="export-report"` and swap its artwork later by changing the ID.

```json
{
  "export-report": "lucide:download"
}
```

The generator fetches missing IDs and reuses the masks in the existing
generated stylesheet on later runs. Iconify requests happen during generation.
At runtime, the app loads the generated CSS. Check the icon set's license
when distributing its artwork. [Browse Iconify collections](https://icon-sets.iconify.design/)

### Run the generator

Use `anta-icons` from the Anta package installed in your app. In a new project,
install Anta with `pnpm add @antadesign/anta` or `npm install @antadesign/anta`.
If you're using Anta 0.3.40 or earlier, upgrade for the `anta-icons` command
and `iconlist.json` support. Run the command from the app directory so the
input and output paths resolve from there. [Install and configure](../install-config.md#installation)

```sh
pnpm exec anta-icons --input ./svgs --output ./src/icons --name my-icons
```

`pnpm exec` uses the executable from the installed package. Use
`--input` to point to the source folder, `--output` to choose where to
write the files, and `--name` to set the shared filename. With only `--input`,
the command writes `a-icon.shapes.css` and `a-icon.shapes.ts` to the
current directory.

With npm, run the executable from `@antadesign/anta` using `npm exec`.
`npx @antadesign/anta` is the shorter equivalent. Both can use an
installed copy of Anta or fetch the package into npm's cache if it is
missing. [npm exec documentation](https://docs.npmjs.com/cli/v11/commands/npm-exec/)

```sh
npm exec --package=@antadesign/anta -- anta-icons --input ./svgs --output ./src/icons --name my-icons
npx @antadesign/anta --input ./svgs --output ./src/icons --name my-icons
```

With a local `node_modules` install, you can run the packaged script
directly with Node.js.

```sh
node ./node_modules/@antadesign/anta/dist/generate-icons.mjs --input ./svgs --output ./src/icons --name my-icons
```

To run the generator with pnpm before installing Anta in the app, use
`pnpm dlx`. For repeatable generation, use the version installed in your
app or specify a package version. The app still needs Anta to render the
icons and use the generated types. [pnpm dlx documentation](https://pnpm.io/10.x/cli/dlx)

```sh
pnpm dlx @antadesign/anta --input ./svgs --output ./src/icons --name my-icons
```

### Load the generated files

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

Commit the generated files to keep the icons available on a fresh checkout.
Regenerate them when the SVGs or manifest change.

### Restore a former built-in shape

Save the migration manifest in your input folder as `iconlist.json`, or
copy the entries you use into your existing manifest. Run the same
generator command and keep using your existing `icon` and `shape` values.
[Download the migration iconlist.json](https://anta.design/downloads/legacy-icons/iconlist.json)

Some Lucide replacements differ from the original artwork, including
`history-tree`. To preserve the original artwork, copy its SVG to the
input folder and remove that shape's entry from `iconlist.json`.
[Original SVGs](https://github.com/antadesign/anta/tree/7cf2da7bc8578a1ec35ed60fd1f65b7d4324f22f/src/elements/icons)

### SVG conventions

- Use a `viewBox` to define the artwork's coordinate system. A square
  `viewBox` aligns with Anta's square icon box.
- Use filled or stroked artwork on a transparent background. A CSS mask
  preserves opacity and paints the whole shape in one color. An opaque
  background fills the entire box.
- The generator removes `width` and `height` from the root SVG. Set the
  displayed size through Anta's `size` prop or CSS.

### Conflicting shape names

The generator warns when a custom shape shares a name with a built-in.
Load the generated CSS after Anta's styles to override that built-in
everywhere. Choose a different name to use both shapes in the same app.

### Programmatic use

In a Node.js script, import `generate` from the installed package.

```js
import { generate } from '@antadesign/anta/generate-icons.mjs'

await generate({
  input: './svgs',
  output: './src/icons',
  name: 'my-icons',
})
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
