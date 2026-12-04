---

status: accepted
date: 2026-11-28
---

# `@vieo-io/ui` is a framework-free core with Solid and React bindings

Amended by [The tokens and the fonts ship in `@vieo-io/ui`](2026-11-29-tokens-and-fonts-ship-in-ui.md): the tokens the
stylesheet reads are in this package. Amended by [A binding's packages are optional peers](2026-11-29-a-bindings-packages-are-optional-peers.md):
the Solid binding's other packages are optional peers too, and ui has no dependencies. Extended by
[CodeMirror's lists draw as a `vds-menu`](2026-12-04-codemirror-lists-draw-as-a-vds-menu.md): a fifth entry,
`@vieo-io/ui/codemirror`, holds CodeMirror config.

Amends [Components are Solid 2.0](2026-11-21-components-are-solid-2-on-primitives.md), which said "React apps keep
their own components until each one moves to Solid". Supersedes vieo-core's
`docs/adrs/2026-11-27-the-update-flow-is-a-shared-package.md`.

## Context

Vieo Dev's Todo 30 asked for settings search "standardised across Vieo", and Vieo Dev and Vieo Know are both React. The
first plan put it in a package of its own, `@vieo-io/settings-search`, beside vieo-core's `@vieo-io/update`. Callum,
2026-11-28: "We don't need to be so granular with our packages. What's an abstraction for shared UI and logic? Is the
design system package inappropriate as per its current design? If so it should probably be expanded to accommodate
greater composition of this type." On folding the update card in, he chose "Fold it into ui".

## Decision

One package, four entries:

| Entry                                 | Holds                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `@vieo-io/ui/core`                    | Behaviour with no framework: search and ranking, revealing a setting, the update flow, ARIA helpers |
| `@vieo-io/ui` and `@vieo-io/ui/solid` | The Solid components, shipped as JSX source under the `solid` condition                             |
| `@vieo-io/ui/react`                   | React bindings over the core, compiled to JS                                                        |
| `@vieo-io/ui/styles.css`              | One stylesheet both bindings use, reading `@vieo-io/tokens`                                         |

Behaviour goes in the core, and a binding only wires it to its framework's state and markup. A binding for a framework
is written when an app on that framework needs the piece. `solid-js`, `@solidjs/web`, and `react` are optional peers,
and `test/core/entries.test.ts` fails if the core or React entry reaches Solid, or the Solid entry reaches React.

## Consequences

- One release carries a change to a shared piece for both frameworks, and the styles stay one stylesheet.
- The package builds twice, `tsconfig.build.json` for the core and Solid and `tsconfig.react.json` for React, and tests
  in two Vitest projects. Biome's React rules are off for the Solid sources.
- `@vieo-io/update` is never published. Its source, tests, and `.vieo-update-notice` classes move in unchanged.

## Considered options

- **A package per feature**, as `@vieo-io/update` and `@vieo-io/settings-search`. Each one is another version, release,
  and set of peers for a few hundred lines.
- **A second package for React, `@vieo-io/ui-react`.** The fallback had one package failed to build both JSX transforms.
  It built both on the first try.

Plan: `projects/agent-chats/plans/agent-chats-todo-30-spec.md` in the agent home.
