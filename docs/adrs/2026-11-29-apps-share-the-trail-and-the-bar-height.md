---

status: accepted
date: 2026-11-29
---

# Apps share the trail and the bar's height, and keep their own bars

## Context

Vieo Dev's sidebar head, chat bar, and right panel head sat at three heights. The sidebar head sits outside the inset
page panel and did not allow for the inset, and the right panel head had a 40px minimum of its own. Callum, 2026-11-29: "The top bars aren't
aligned. The breadcrumb bar should also probably elevate to vieo/ui as a shared style." Vieo Dev and Vieo Know each
draw their own breadcrumb trail, and neither uses `.vds-toolbar`. The plan is
`projects/agent-chats/plans/agent-chats-shared-breadcrumbs-spec.md` in the agent home, approved with "approved, go with
your recommendations".

## Decision

`@vieo-io/ui` holds the trail: `.vds-breadcrumbs`, with a Solid `Breadcrumbs` and a React one that draw the same
markup, the choice of link, button, or text in the core. It also holds the bar's height, `--vds-toolbar-height`, which
`.vds-toolbar` uses and which an app's other heads take so their rules line up. Apps keep their own bar elements and
handlers. Vieo Dev's bars drop from 53px to the shared 49px with a mouse. On touch both come to 53px, and Vieo Dev keeps
its own padding there because its 40px controls are taller than the tokens' 36px.

## Consequences

- One stylesheet decides how a trail looks and which crumb gives way first, in both apps.
- An app changes a bar's height by changing tokens, and its heads follow.
- The toolbar's `min-height` now counts its padding and rule. It had measured 65px, where 49px was meant.

## Considered options

- **A React `Toolbar` with the Solid one's roving focus, adopted by both apps.** Each app's bar would become one tab
  stop with arrow keys between its buttons. That changes every bar's Tab order, and the package would have to own the
  window drag, the menus, and the grab strips each app puts on its bar. It can follow as its own change.
- **Breadcrumb styles alone, with each app writing its own markup.** The classes would drift from the markup each app
  wrote, and the parity the two bindings' tests hold would be lost.
