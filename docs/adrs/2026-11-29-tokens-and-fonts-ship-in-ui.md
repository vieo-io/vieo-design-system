---

status: accepted
date: 2026-11-29
---

# The tokens and the fonts ship in `@vieo-io/ui`

Supersedes [The fonts ship in their own package](2026-11-22-fonts-ship-in-their-own-package.md) on where the fonts
ship. Its build, its checks, and its licence stand. Amends [The repository and its packages are
public](2026-11-21-public-repository-and-packages.md), which names `@vieo-io/tokens` and `@vieo-io/ui` as the
packages, and [`@vieo-io/ui` is a framework-free core](2026-11-28-ui-is-a-core-with-solid-and-react-bindings.md),
whose stylesheet read `@vieo-io/tokens`.

## Context

Three packages meant three versions, three tags, a peer range from ui to tokens that each tokens release could break,
and a tokens release before any ui release that needed it. Every app took the tokens and the fonts together: Vieo Dev
and Vieo Know take all three packages, and Catch takes tokens and fonts. Callum,
2026-11-29: "In fact, can't token and fonts just join the single ui package?" On 2026-11-28 he had already said "We
don't need to be so granular with our packages."

The reason the fonts got their own package was that "every app on another design would download faces it never uses".
That stopped holding once the Geist release had every app import the fonts.

## Decision

`@vieo-io/ui` holds the tokens and the fonts, from 0.6.0:

| Entry                                                   | Holds                                                     |
| ------------------------------------------------------- | --------------------------------------------------------- |
| `@vieo-io/ui/tokens.css`, `designs.css`, `palettes.css` | The token CSS, generated from `packages/ui/tokens/src/`   |
| `@vieo-io/ui/tokens`                                    | `DESIGNS`, `PALETTES`, `PALETTE_COLOURS`, and their types |
| `@vieo-io/ui/fonts.css`                                 | Geist and Geist Mono, with the files it loads beside it   |

The CSS paths sit flat beside `styles.css`, the one path apps already imported. The sources keep their own folders,
`packages/ui/tokens/` and `packages/ui/fonts/`, with their generator and build script, and each export points at the
file where its build leaves it. The package's licence is `MPL-2.0 AND OFL-1.1`. The token source JSON
and its schema no longer ship, because no app read them.

## Consequences

- One version and one `ui-v*` tag per release, and one trusted publisher on npm.
- An app installs `@vieo-io/ui` alone and imports the paths above. Catch installs ui for its CSS and the token lists,
  and with them the Solid and Floating UI dependencies that `VDS-ui-solid-deps-optional` covers. Nothing it imports
  reaches them.
- `@vieo-io/tokens` 0.3.0 and `@vieo-io/fonts` 0.2.0 are the last releases. Once the apps have moved, each is
  deprecated on npm with a message naming its new paths in ui.

## Considered options

- **Keep `packages/tokens` and `packages/fonts` as private workspace packages**, with ui's build copying their output.
  The source would move less, but two `package.json` files would carry the names of packages that no longer publish,
  and the gallery would import those names rather than the paths apps use.
- **Grouped paths**, such as `@vieo-io/ui/tokens/tokens.css`. Longer, with no other CSS in ui to keep apart from.
- **Keep three packages and publish all three through the workflow.** It removes the passkey from each release but
  keeps the versions, the peer range, and the release order.

Plan: `projects/vieo/plans/vieo-one-package-spec.md` in the agent home.
