# vieo-design-system

How Vieo apps look, in one place. Vieo is a set of apps that each install and run alone, under
[vieo.io](https://vieo.io), and this repository holds what they share on screen.

One package, [`@vieo-io/ui`](packages/ui), holds all of it:

| Part       | What it is                                                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Tokens     | Colour, space, type, shape, and motion, with designs and palettes. One JSON source in `packages/ui/tokens/src/`, generated to CSS |
| Fonts      | Geist and Geist Mono, subset from their upstream releases with every OpenType feature kept                                        |
| Components | A framework-free core, with Solid and React bindings, on one stylesheet                                                           |

[`design-system.md`](design-system.md) says what each token is for and how an app adopts them. The decisions behind the
layout are in [`docs/adrs/`](docs/adrs).

## Use it

```sh
pnpm add @vieo-io/ui
```

```css
@import "@vieo-io/ui/fonts.css";
@import "@vieo-io/ui/tokens.css";
@import "@vieo-io/ui/designs.css";
@import "@vieo-io/ui/palettes.css";
@import "@vieo-io/ui/styles.css";
```

Then set `data-design`, `data-palette`, and `data-theme` on the root element. `@vieo-io/ui/styles.css` is needed only
by an app that uses the components.

## Work on it

Node 22.12 or later and pnpm.

```sh
pnpm install
pnpm check
```

## Licence

MPL-2.0 for the code and the token files: changes to them are shared under the same licence, and an app that uses them can have
any licence. The fonts are under the SIL Open Font License 1.1, whose text ships beside them.
