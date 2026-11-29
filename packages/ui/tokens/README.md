# Tokens

Vieo's design tokens, which `@vieo-io/ui` ships: colour, space, type, shape, and motion, with seven designs, Classic
among them, and thirteen palettes in light and dark.

```css
@import "@vieo-io/ui/tokens.css";
@import "@vieo-io/ui/designs.css";
@import "@vieo-io/ui/palettes.css";
```

```ts
import { DESIGNS, PALETTES, PALETTE_COLOURS } from '@vieo-io/ui/tokens'
```

Set `data-design`, `data-palette`, and `data-theme` on the root element. Leaving `data-design` off gives Classic, and
leaving `data-palette` off gives Paper. The repository's `design-system.md` says what each token is for.

The source is W3C Design Tokens JSON in `src/`, described by `schema/tokens.schema.json`. Each `$value` is written as
the CSS it becomes, and `{group.token}` is a reference. `generator/build.ts` writes the CSS and the lists into `dist/`.
