# vieo-design-system

A pnpm workspace. `packages/ui` is `@vieo-io/ui`, the one published package: the components in `src/`, the token
source and its generator in `tokens/`, and the fonts in `fonts/`. `apps/gallery` shows the components.

## Commands

| What                          | Command                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Everything, before a hand-off | `pnpm check`: Biome, every build, every test                                                                      |
| The package's tests           | `pnpm --filter @vieo-io/ui test`: Vitest, `tsc --noEmit` over each part, and the fonts check                      |
| Build the token CSS           | `node packages/ui/tokens/generator/build.ts`, into `packages/ui/tokens/dist/`. `pnpm build` runs it too           |
| Format                        | `pnpm format`                                                                                                     |
| The gallery, by hand          | `pnpm --filter @vieo-io/ui build`, then `pnpm --filter @vieo-io/gallery dev`, on port 4400                        |
| The gallery run               | `cd apps/gallery && farm run --cores 4 --mem-gb 8 -- npx playwright test`, screenshots into `apps/gallery/shots/` |

There's no end-to-end suite yet, so the smoke pack is `pnpm check`.

## Which tests cover what

| Area                                                                | Files                                                                                       |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| The source: schema, references, order                               | `packages/ui/tokens/test/source.test.ts`                                                    |
| The CSS reproduces RLN's and Catch's tokens                         | `packages/ui/tokens/test/golden.test.ts`, against `tokens/test/fixtures/`                   |
| Block shapes, Classic and Paper, the touch floor                    | `packages/ui/tokens/test/output.test.ts`                                                    |
| Contrast in every palette and theme                                 | `packages/ui/tokens/test/palettes.test.ts`                                                  |
| List keys, typeahead, and `aria()`                                  | `packages/ui/test/core/aria.test.ts`                                                        |
| Each component's keyboard and focus behaviour                       | `packages/ui/test/solid/<Component>.test.tsx`, and `test/react/` for the React bindings     |
| CodeMirror's lists drawn as a `vds-menu`, and `menuSections`' order | `packages/ui/test/codemirror/menu.test.ts`, and the gallery's editor-list checks            |
| Settings search, revealing a row, and the update flow               | `packages/ui/test/core/`, and `test/react/` for the React bindings                          |
| The same markup from both bindings                                  | `packages/ui/test/breadcrumbsShape.ts` and `chromeShape.ts`, read by each binding's test    |
| Which framework each entry reaches                                  | `packages/ui/test/core/entries.test.ts`                                                     |
| Each export names a file the package ships, the fonts included      | `packages/ui/test/package.test.ts`, after `pnpm build`                                      |
| Every component in every design and theme, with axe                 | `apps/gallery/e2e/gallery.spec.ts`. The smoke pack is `pnpm check`; this is the whole suite |

## Changing a token

Edit the JSON in `packages/ui/tokens/src/`, never `dist/`. A design or palette file sets base tokens without a `$type`.
A token it defines for itself, such as Aurora's `shadow-tint`, has one. A golden test that fails after a change means RLN
or Catch would look different. When the change is meant, add the app's value and the new one to `CHANGED` in
`packages/ui/tokens/test/golden.test.ts`, and leave the fixtures as copies of the apps.

## Releasing

1. Move `CHANGELOG.md`'s Unreleased entries under `## @vieo-io/ui <version> (<date>)`, and set
   `packages/ui/package.json`'s `version` to match.
2. Commit it as "Release @vieo-io/ui <version>", and tag it `ui-v<version>`.
3. Push `main` and the tag. The Publish workflow builds the package and publishes it to npm through trusted publishing.
   A tag older than the latest release, such as 0.5.1 from a `ui-0.5` branch, goes out under the dist-tag `ui-0.5`, so
   `latest` stays on the newest.

To publish a tag again, run `gh workflow run publish.yml -R vieo-io/vieo-design-system -f tag=<tag>`.

## Where shared UI goes

`packages/ui` has five entries, one folder each:

- `src/core/` is behaviour with no framework, exported from `@vieo-io/ui/core`. Searching, ranking, focus moves,
  scrolling, and fetch flows go here, with their tests in `test/core/`.
- `src/solid/` is the Solid components, exported from `@vieo-io/ui` and `@vieo-io/ui/solid` as JSX source.
- `src/react/` is the React bindings, exported from `@vieo-io/ui/react` and compiled by `tsconfig.react.json`.
- `src/codemirror/` is CodeMirror config that draws its lists in `vds-` markup, exported from `@vieo-io/ui/codemirror` and
  compiled by `tsconfig.react.build.json`.
- `src/*.css` is one stylesheet both bindings use, with `vds-` classes.

A binding stays thin: it holds its framework's state and markup, and calls the core for the rest. Write a binding for a
framework when an app on it needs the piece, not ahead of time. A new piece of shared UI goes in this package, not in a
package of its own. `docs/adrs/2026-11-28-ui-is-a-core-with-solid-and-react-bindings.md` has why.

## Writing components

Read `node_modules/solid-js/skills/solid-2.0/SKILL.md` in `packages/ui` before writing Solid. A test fails on any Solid
dev diagnostic, the `[CODE]` lines the dev build prints, and `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md`
explains each one. Fix the cause rather than silencing it. The focus primitives move focus two frames later, so a test
awaits `settle()` from `test/settle.ts` before checking focus.
