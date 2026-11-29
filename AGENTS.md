# vieo-design-system

A pnpm workspace. `packages/tokens` is `@vieo-io/tokens`, `packages/ui` is `@vieo-io/ui`, `packages/fonts` is
`@vieo-io/fonts`, and `apps/gallery` shows the components.

## Commands

| What                          | Command                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Everything, before a hand-off | `pnpm check`: Biome, every build, every test                                                                      |
| One package's tests           | `pnpm --filter @vieo-io/tokens test`, which is Vitest and then `tsc --noEmit`                                     |
| Build the token CSS           | `pnpm --filter @vieo-io/tokens build`, into `packages/tokens/dist/`                                               |
| Format                        | `pnpm format`                                                                                                     |
| The gallery, by hand          | `pnpm --filter @vieo-io/ui build`, then `pnpm --filter @vieo-io/gallery dev`, on port 4400                        |
| The gallery run               | `cd apps/gallery && farm run --cores 4 --mem-gb 8 -- npx playwright test`, screenshots into `apps/gallery/shots/` |

There's no end-to-end suite yet, so the smoke pack is `pnpm check`.

## Which tests cover what

| Area                                                  | Files                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| The source: schema, references, order                 | `packages/tokens/test/source.test.ts`                                                       |
| The CSS reproduces RLN's and Catch's tokens           | `packages/tokens/test/golden.test.ts`, against `test/fixtures/`                             |
| Block shapes, Classic and Paper, the touch floor      | `packages/tokens/test/output.test.ts`                                                       |
| Contrast in every palette and theme                   | `packages/tokens/test/palettes.test.ts`                                                     |
| List keys, typeahead, and `aria()`                    | `packages/ui/test/core/aria.test.ts`                                                        |
| Each component's keyboard and focus behaviour         | `packages/ui/test/solid/<Component>.test.tsx`                                               |
| Settings search, revealing a row, and the update flow | `packages/ui/test/core/`, and `test/react/` for the React bindings                          |
| Which framework each entry reaches                    | `packages/ui/test/core/entries.test.ts`                                                     |
| Every component in every design and theme, with axe   | `apps/gallery/e2e/gallery.spec.ts`. The smoke pack is `pnpm check`; this is the whole suite |

## Changing a token

Edit the JSON in `packages/tokens/src/`, never `dist/`. A design or palette file sets base tokens without a `$type`. A
token it defines for itself, such as Aurora's `shadow-tint`, has one. A golden test that fails after a change means RLN
or Catch would look different. When the change is meant, add the app's value and the new one to `CHANGED` in
`packages/tokens/test/golden.test.ts`, and leave the fixtures as copies of the apps.

## Releasing

Each package has its own version. For each one being released, `<name>` being `tokens`, `ui`, or `fonts`:

1. Move `CHANGELOG.md`'s Unreleased entries under a heading naming each package and version, then the date, such as
   `## @vieo-io/tokens 0.2.0 (<date>)`, and set each package's `version` to match.
2. Commit it as "Release @vieo-io/<name> <version>", and tag it `<name>-v<version>`.
3. Push `main` and the tag. The Publish workflow builds the package and publishes it to npm through trusted publishing.
   A tag older than the package's latest release, such as tokens 0.1.1 from the `tokens-0.1` branch, goes out under
   the dist-tag `tokens-0.1`, so `latest` stays on the newest. A ui release that needs newer tokens releases tokens
   first.

To publish a tag again, run `gh workflow run publish.yml -R vieo-io/vieo-design-system -f tag=<tag>`. `vieo-publish
<name>` publishes the newest tag from this machine instead, which needs an npm login and a browser approval.

## Where shared UI goes

`packages/ui` has four entries, one folder each:

- `src/core/` is behaviour with no framework, exported from `@vieo-io/ui/core`. Searching, ranking, focus moves,
  scrolling, and fetch flows go here, with their tests in `test/core/`.
- `src/solid/` is the Solid components, exported from `@vieo-io/ui` and `@vieo-io/ui/solid` as JSX source.
- `src/react/` is the React bindings, exported from `@vieo-io/ui/react` and compiled by `tsconfig.react.json`.
- `src/*.css` is one stylesheet both bindings use, with `vds-` classes.

A binding stays thin: it holds its framework's state and markup, and calls the core for the rest. Write a binding for a
framework when an app on it needs the piece, not ahead of time. A new piece of shared UI goes in this package, not in a
package of its own. `docs/adrs/2026-11-28-ui-is-a-core-with-solid-and-react-bindings.md` has why.

## Writing components

Read `node_modules/solid-js/skills/solid-2.0/SKILL.md` in `packages/ui` before writing Solid. A test fails on any Solid
dev diagnostic, the `[CODE]` lines the dev build prints, and `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md`
explains each one. Fix the cause rather than silencing it. The focus primitives move focus two frames later, so a test
awaits `settle()` from `test/settle.ts` before checking focus.
