---

status: accepted
date: 2026-12-09
---

# Solid effect callbacks have block bodies

The plan is `projects/vieo-know/plans/vieo-know-todo-32-spec.md` in the agent home, section 5, approved on 2026-12-09.

## Context

Solid 2 keeps whatever an effect callback returns and calls it as the cleanup before the next run. Its types say the
callback returns `void | (() => void)`, so `tsc` refuses a callback that returns a Promise or a number. It passes one
that returns a call typed `void`, whatever that call returns at run time.

`CommandPalette` had `(at) => rows(list, 'option')[at]?.scrollIntoView?.({ block: 'nearest' })`. Chrome 157's
`scrollIntoView` returns a Promise, so the second highlight move called the Promise and threw "s is not a function".
lib.dom types `scrollIntoView` as returning `void`, so `tsc` passed it. In vieo-know the error took down the whole app
from Ctrl+K. jsdom has no `scrollIntoView`, and no browser test caught it. Five other callbacks in `src/solid/` had
expression bodies that returned a cleanup function, as they were meant to.

## Decision

The callback of `createEffect`, `createRenderEffect`, `createTrackedEffect`, and `onSettled` has a block body, and a
cleanup is an explicit `return`. An arrow that returns an arrow or a function expression passes, since that can only
be a cleanup.

`lint/effect-block-body.grit` is a Biome plugin that fails `pnpm lint` on any other expression body, and
`packages/ui/test/lint.test.ts` checks the plugin flags each call and passes the allowed forms. vieo-know holds the same
rule in its ESLint config.

## Consequences

A callback that returns a cleanup through a ternary takes two more lines. A value returned by mistake now has to be
written as `return`, where a reviewer can see it.
