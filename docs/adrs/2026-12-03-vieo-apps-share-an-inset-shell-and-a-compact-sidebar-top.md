---

status: accepted
date: 2026-12-03
---

# Vieo apps share an inset shell, pill tabs, and a compact sidebar top

## Context

Callum, in `todo/vieo-know.md` in the knowledge base: "Like Notion, we want to be able to browse the sidebar at a whole
page height on mobile, whereas currently the pinned elements accumulated only give us about half a page height. I'd be
happy with Home and Search being pinned. This should be a Vieo level design - Vieo Dev and Vieo Catch should have the
same rules." He also found Vieo Know's top-level tabs "don't fit the design system", and its core layout not inset.
The plan is `projects/vieo-know/plans/vieo-know-todo-31-spec.md` in the agent home, approved on 2026-12-02. On
2026-12-03 he approved its mockups, `projects/vieo-know/todo-31-chrome/` in the knowledge base, choosing option B for
tabs: pills on the ground, with Home's view tabs staying underline tabs.

## Decision

`design-system.md` holds the shell every Vieo app lays out: each pane an inset panel on `--surface` with its own tab
strip above it on `--ground`, one pane and no strip below 640px, and a sidebar whose head row matches the strip, with
Search and Home pinned and everything else scrolling. `@vieo-io/ui` holds the pieces: `Tabs` gains a `pills` variant
for a pane's open pages, in a strip `--vds-tab-strip-height` tall, and `SplitButton` is the add control with a choice
of kind. Both have React bindings beside the Solid ones, and `Toolbar` gains one too. Underline `Tabs` stay for views
of one thing inside a page.

A tab's close mark sits inside the tab, hidden from assistive technology, and Delete closes the focused tab. The
caret of a `SplitButton` is 24px wide, where the mockup drew 18 to 22px with a mouse, because WCAG 2.2's target size
rule, which the gallery's axe run holds, allows nothing narrower beside another target.

## Consequences

- Vieo Dev and Vieo Catch adopt the same shell from `design-system.md` in their own todos. Vieo Know adopts it in
  phase 13 of the plan.
- An app with its own tab strip, such as one with drag and drop, can use the `.vds-tabs--pills` classes without the
  component, since both bindings draw the same markup.
- A close button as a separate focusable element inside the tab list would break the tab list's allowed children, so
  closing from the keyboard is Delete rather than a Tab stop.

## Considered options

- **Underline tabs for a pane's pages.** An underline reads as a switch between views of one thing, and has no good
  place for a close mark.
- **A segmented strip on phone and tablet.** Four tabs fit at most, and names cut to about 70px on a phone.
