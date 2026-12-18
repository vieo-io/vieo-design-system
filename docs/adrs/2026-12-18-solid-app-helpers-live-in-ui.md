---

status: accepted
date: 2026-12-18
---

# Solid app helpers and lucide's icons live in ui

The plan is `projects/agent-chats/plans/agent-chats-todo-33-spec.md` in the agent home, section 6, approved on
2026-12-18.

## Context

Vieo Know moved to Solid with four helpers of its own in `web/src/solid/`: `mountSolid`, `fromStore`, `observeQuery`,
and `observeMutation`. Vieo Dev is now moving to Solid as well and needs the same four. Callum, 2026-11-28, on where
shared code goes: "We don't need to be so granular with our packages. What's an abstraction for shared UI and logic?
Is the design system package inappropriate as per its current design? If so it should probably be expanded to
accommodate greater composition of this type."

Vieo Dev imports 143 icons from `lucide-react`. ui had 28 of them under the same name and about a dozen under another,
and lucide has no binding for Solid 2.

## Decision

- The four helpers move into `@vieo-io/ui`'s Solid entry, with a `QueryClientProvider` and `useQueryClient` of ui's
  own. `@tanstack/query-core` is an optional peer. Apps use `@tanstack/query-core` directly and no
  `@tanstack/solid-query`, whose `data` suspends the nearest boundary until the first answer.
- ui's `Icon` draws the lucide icons the apps need, converted into its single-path form by `icons/build.ts` from the
  names in `icons/lucide.json`. Where ui already has an icon under another name, apps use ui's. Lucide's licence,
  ISC with MIT for the icons it took from Feather, ships as `LICENSE-lucide`.

## Consequences

Both apps get fixes to the helpers from one release, and Vieo Know deletes its copies. A helper change can now break
either app, so each app takes a ui release in its own release and runs its tests on it.

Converted icons draw at ui's stroke of 1.7 rather than lucide's 2, so they look slightly lighter than lucide's. The
gallery's `icons.spec.ts` checks each converted path draws as lucide's SVG does at the same stroke. Adding a
lucide icon is a line in `icons/lucide.json` and `pnpm icons`.
