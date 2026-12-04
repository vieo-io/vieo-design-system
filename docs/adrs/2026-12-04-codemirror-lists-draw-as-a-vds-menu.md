---

status: accepted
date: 2026-12-04
---

# CodeMirror's lists draw as a `vds-menu`

Extends [`@vieo-io/ui` is a framework-free core](2026-11-28-ui-is-a-core-with-solid-and-react-bindings.md) with a
new entry, and follows [A binding's packages are optional peers](2026-11-29-a-bindings-packages-are-optional-peers.md)
for its packages. The plan is `projects/vieo-know/plans/vieo-know-editor-insert-menu-spec.md` in the agent home,
section 5, approved on 2026-12-04.

## Context

Callum asked for vieo-know's `/` list to "render as a proper menu. It should look much like Vieo Dev's right click menu,
and in turn it should probably be in vieo-ui". vieo-know's editor is CodeMirror, and so is Vieo Dev's code editor. Both
show CodeMirror's autocomplete list, which draws its own markup, `.cm-tooltip-autocomplete > ul > li`, from a base
theme: monospace, a type glyph per row, a blue selected row, and a light background unless the app sets
`EditorView.darkTheme`.

The list's markup belongs to CodeMirror. Its config can add classes to the tooltip and to each row, add elements to a
row, drop the type glyph, and give a section its own heading. A stylesheet restyles the rest only with selectors that name
CodeMirror's markup. In the gallery
without a theme of its own, in Vieo dark, the list stayed `#f5f5f5` with a `#17c` selected row in monospace, because
the base theme's selectors are scoped under an editor class and outrank `.vds-menu` and `.vds-menu__item`.

## Decision

`@vieo-io/ui/codemirror` is a fifth entry, beside `core`, `solid`, `react`, and the stylesheets, compiled with the React build's settings, with `@codemirror/autocomplete`
and `@codemirror/view` as optional peers. It holds CodeMirror config, not components:

- `menuAutocompletion`, spread into `autocompletion()`, classes the tooltip `vds-menu` and each row `vds-menu__item`,
  drops CodeMirror's glyph, and draws a completion's `vdsIcon` before its label and its `hint` after it.
- `menuTheme`, an `EditorView.theme`, repeats `menu.css`'s and `popover.css`'s values where the base theme would win:
  the border, background, font, row and heading padding, and selected row.
- `menuSections` ranks each section where its first completion comes, with a `vds-menu__section` heading, since
  CodeMirror otherwise sorts sections by name.

`menu.css` gains what an editor's list needs: an active row marked by `aria-selected`, since focus stays in the editor;
sections, hints, separators, and a scrolling height limit. The gallery's run compares the list's computed styles with
the Solid `Menu`'s in every design and theme, so it fails when the card's border, background, or shadow, a row's font, height, padding, or colours, or the
icon drift apart. Nothing compares the section heading, which has no counterpart in the Solid `Menu`.

## Consequences

- An app on CodeMirror gets the menu look with one spread and one extension, and keeps CodeMirror's filtering, keys,
  ARIA, and snippets.
- A change to the menu's border, background, font, row or heading padding, or selected row is made in both `menu.css` and
  `menuTheme`.
- Focus never enters the list, so axe's `scrollable-region-focusable` rule is off for it in the gallery, which checks
  instead that Page Down scrolls it.

## Considered options

- **Keep the config in vieo-know.** Vieo Dev's code editor runs `autocompletion()` too and would need a copy.
- **Replace CodeMirror's list with a menu of our own.** It would rebuild the filtering, keyboard handling, the listbox
  the editor points at with `aria-activedescendant`, and snippet application, which vieo-know's home modal, rendering,
  agent blocks, and phone editor all drive.
- **Raise the stylesheet's selectors above the base theme's.** `menu.css` would then name CodeMirror's markup, though
  both bindings read it and neither uses CodeMirror.
