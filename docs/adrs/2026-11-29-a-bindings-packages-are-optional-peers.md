---

status: accepted
date: 2026-11-29
---

# A binding's packages are optional peers

Amends [`@vieo-io/ui` is a framework-free core](2026-11-28-ui-is-a-core-with-solid-and-react-bindings.md), which made
`solid-js`, `@solidjs/web`, and `react` optional peers and left the Solid binding's other packages as dependencies.

## Context

`@vieo-io/ui` 0.6.0 listed `@floating-ui/dom` and four `@solid-primitives` packages as dependencies. Every app
installs every dependency, so agent-chats, rapid-local-notes, and Catch installed them, though they use React and
import only the core and React entries. `@solid-primitives/focus` and `presence` declare `solid-js` as a required
peer, and pnpm installs required peers, so each of those React apps also installed `solid-js` and `@solidjs/web`.

Only the Solid entry reaches these packages. The core's one Floating UI import, in its layer helpers, is used by the
Solid components alone. `@solid-primitives/media` and `resize-observer` were imported nowhere.

## Decision

From 0.7.0, `@vieo-io/ui` has no dependencies. Each package only one binding needs is an optional peer:

| Binding | Peers to install                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------- |
| Core    | None                                                                                                    |
| React   | `react`                                                                                                 |
| Solid   | `solid-js`, `@solidjs/web`, `@floating-ui/dom`, `@solid-primitives/focus`, `@solid-primitives/presence` |

`test/core/entries.test.ts` fails if a dependency is one the core entry never reaches, if an entry reaches a package
the manifest does not declare, if the core or React entry reaches a peer other than `react`, or if a peer is required
or reached by no entry.

## Consequences

- An app on React installs `@vieo-io/ui` and `react`, and nothing of Solid's.
- A Solid app lists five packages beside ui. The gallery is the only one today.
- A package a later core piece needs becomes a dependency. One that a binding alone needs is that binding's optional
  peer.

## Considered options

- **Copy the two primitives into the Solid binding.** Solid apps would install two packages fewer, but ui would then
  maintain its own copy of focus and presence handling that upstream fixes no longer reach.
- **Keep `@floating-ui/dom` as a dependency.** It has no peers and brings no Solid with it. React apps would still
  install a package nothing they import loads, and the rule would need an exception.
- **Keep the dependencies, and have React apps skip the peers.** pnpm's `auto-install-peers` is a setting per app, so
  each app would carry the fix for a problem in ui's manifest.
