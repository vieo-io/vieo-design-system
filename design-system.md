# The Vieo design system

What a Vieo app looks like, as tokens. `design-review` reads this file when it fixes a page, so each section says what a
token is for and when to reach for it. The values themselves are in `packages/ui/tokens/src/`, and the CSS an app loads
is generated from them.

## How an app uses it

```css
@import "@vieo-io/ui/fonts.css";
@import "@vieo-io/ui/tokens.css";
@import "@vieo-io/ui/designs.css";
@import "@vieo-io/ui/palettes.css";
/* the app's own CSS after these */
```

Load the fonts, then the three token files in that order, before any component CSS. The palettes override the base
colours at equal specificity, so they must come after `tokens.css`, and a component rule that reads a token must come
after all three.

The root element carries three attributes, and each one's absence is a choice in its own right:

| Attribute      | Values                                                                                                            | Absent means                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `data-design`  | `vieo`, `linear`, `aurora`, `slate`, `contrast`, `editorial`                                                      | Classic, the base values        |
| `data-palette` | `ember`, `clay`, `tangerine`, `marigold`, `fern`, `lagoon`, `zinc`, `ink`, `lavender`, `violet`, `orchid`, `rose` | Paper, the base colours         |
| `data-theme`   | `light`, `dark`                                                                                                   | Follow the machine's preference |

`import { DESIGNS, PALETTES, PALETTE_COLOURS } from '@vieo-io/ui/tokens'` gives the same lists in order, with Classic and
Paper in their places, and each palette's colours in each theme for drawing a swatch. An app's picker reads these
rather than keeping its own list. Labels and descriptions are the app's own.

A design sets everything but colour, and a palette sets colour and nothing else, so any palette goes with any design. A
design may point the surface roles, `--ground`, `--surface`, and `--raised`, at other palette colours, or mix two of
them, but never names a colour of its own.

## Shared behaviour

Components and the behaviour behind them, such as settings search and the update card, live in `@vieo-io/ui`: a core
with no framework, Solid components, React bindings, and one stylesheet. `AGENTS.md` says which part a piece goes in.

## Colour

| Token             | For                                                                            |
| ----------------- | ------------------------------------------------------------------------------ |
| `--bg`            | The page                                                                       |
| `--bg-elev`       | A raised surface: the sidebar, a card, a popover                               |
| `--panel`         | A panel that sits on the page. The page colour unless a palette separates them |
| `--ground`        | Behind a shell's page panel, under the sidebar                                 |
| `--surface`       | The panel a page's content sits on                                             |
| `--raised`        | What floats over the page: a dialog, a popover, a sheet, a toast               |
| `--scrim`         | Behind a modal dialog or sheet                                                 |
| `--bg-hover`      | A row or control under the pointer                                             |
| `--border`        | Hairlines between things                                                       |
| `--border-strong` | A control's outline, and a line that has to read at a glance                   |
| `--text`          | Body text. At least 7:1 on `--bg` in every palette                             |
| `--muted`         | Secondary text: meta, placeholders, a disabled label. Text, never a surface    |
| `--muted-on-wash` | What `--muted` becomes over the gradient, nearer `--text`                      |
| `--accent`        | The one colour that means "this is the action" or "this is where you are"      |
| `--accent-soft`   | The fill behind the selected row. `--text` stays readable on it                |
| `--accent-ink`    | Text and icons on an `--accent` fill                                           |
| `--selection`     | Selected text                                                                  |
| `--danger`        | Destructive actions and errors                                                 |
| `--success`       | Something finished or is healthy                                               |
| `--warning`       | Something needs attention but nothing failed                                   |
| `--syntax-*`      | Markdown and code colours: `marker`, `code`, `keyword`, `string`, `number`     |

`--success`, `--warning`, and `--danger` are readable as text on `--bg` in every palette and theme, and the tests hold
them to it. For a tinted background, mix the role into the page rather than adding a token:
`color-mix(in srgb, var(--warning) 12%, var(--bg))`.

Use `--accent` sparingly. A page where every second element is accented has no accent.

## Gradient

`AppShell`'s `gradient` puts a wash of the palette's colours behind the sidebar, the toolbar, and the page, on one
backdrop fixed to the window. Those three go transparent over it. Dialogs, popovers, menus, toasts, cards, and fields
keep their colours, so whatever floats or takes input stays solid. There is no gradient when the person asks for more
contrast or uses forced colours.

- `--glow-1` and `--glow-2` are the palette's two colours. Glow-1 comes in from the top left, and at half strength
  from the bottom right. Glow-2 comes in from the top right.
- `--glow-strength` is how much of glow-1 the wash mixes in at its strongest: 15% in light and 18% in dark. Glow-2
  peaks at four fifths of it.
- `--wash` is the three radial gradients, ready for a `background`. An app that draws its own backdrop uses it over
  `--ground`.
- Over the wash, the inset page's 1px edge is `--border-strong` rather than `--border`, because the page has no fill
  to set it apart.
- Inside a gradient shell `--muted` is `--muted-on-wash`, because the wash darkens or lightens the ground enough to
  take muted text below 4.5:1 in most palettes.

## Space

`--space-1` to `--space-6` are the only gaps: 4, 8, 12, 16, 24, and 32px in Classic, and wider in every other design.
Padding, margins, and flex and grid gaps come from this scale. A gap that falls between two steps is a sign the layout
needs a different structure, not a seventh step. Settings sections stacked 20px apart on a phone were the slip that
made this a rule.

## Type

| Token                                        | For                                               |
| -------------------------------------------- | ------------------------------------------------- |
| `--font-family-ui`                           | The chrome                                        |
| `--font-family-display`                      | Titles. The UI face unless a design sets one      |
| `--font-family-prose`                        | Long reading text, such as a note or a transcript |
| `--font-family-mono`                         | Code                                              |
| `--font-ui`, `--font-sm`, `--font-xs`        | Body, secondary, and the smallest text            |
| `--font-title`                               | A page's title                                    |
| `--font-dialog`                              | A dialog's title                                  |
| `--font-prose`, `--line-prose`               | Reading text's size and line height               |
| `--font-features-ui`, `--font-features-mono` | Each face's OpenType features                     |
| `--weight-strong`                            | A label, a tab, or the active row                 |
| `--line-ui`                                  | Line height for the chrome                        |
| `--tracking-ui`, `--tracking-title`          | Letter spacing                                    |

That's five sizes for the chrome, one for reading text, and two weights, and a page needs no more. Text at another size
or a third weight is type drift, which Callum ruled a tell on 2026-11-20. Labels stay in sentence case. A run of all-caps
labels is another tell.

Set `font-feature-settings` from `--font-features-ui` on the chrome and from `--font-features-mono` on code, never on the
page as a whole. Features belong to a face: Literata's `ss02` swaps its letters for symbols, so another face's `ss02` inherited
into Literata turns a transcript into a row of shapes. Numbers in tables, timers, and timestamps take
`font-variant-numeric: tabular-nums`.

## Size and shape

- `--control-height`, `--control-height-sm`, and `--control-px` for buttons and fields.
- `--row-height`, `--row-gap`, `--row-indent`, and `--tree-indent` for lists and trees.
- `--icon-size` and `--icon-size-sm`, and `--icon-size-button` and `--icon-size-button-sm` for a button that shows only
  its icon.
- `--hit-min`, the least a control accepts a touch over, and `--sidebar-width`, a sidebar's width until the person
  drags it.
- `--shell-inset` and `--shell-radius`, how far a shell's page panel sits in from the window and how round its
  corners are. Both are 0 unless a design insets the page.
- `--radius-xs` to `--radius-lg`, and `--radius-pill`. Small things take the small radii. A design changes them all
  together.
- `--doc-width` and `--doc-pad-*` for a document page.
- `--shadow-1` for resting, `--shadow-2` for raised, and `--shadow-pop` for something floating over the page.
  `--focus-ring` is what a focused control shows.
- `--dur` and `--ease` for every transition.
- `--z-raised`, `--z-sticky`, `--z-overlay`, `--z-popover`, `--z-dialog`, and `--z-toast`, lowest to highest. A
  component takes the layer it belongs to rather than a number of its own.

On a coarse pointer, every control takes a touch over at least `--hit-min`, 44px, whatever it draws, and rows stay at
least 44px tall. Buttons, checkboxes, switches, and segmented options hold a touch area larger than themselves, so a
design may draw them shorter. A design's coarse mode may set the sizes a touch screen scales: `--control-height`,
`--control-height-sm`, `--row-height`, `--hit-min`, the four icon sizes, `--font-ui`, `--font-sm`, and `--font-xs`. It may raise `--row-height` and `--hit-min` but never set them under the floor. Buttons drawn shorter than
the touch area stand far enough apart that their touch areas don't overlap. A text field, a select, and the app switcher
can't hold a larger area, so they draw at least `--hit-min` tall.

Buttons, menu rows, tabs, tree rows, segments, and switches draw their own pressed state, a tint over their fill, in
place of the browser's tap highlight. A long press on any control neither selects its label nor opens the browser's
callout. Hover fills apply only where the pointer
can hover, so a tapped button doesn't keep its hover fill. A menu on a phone rises from the bottom edge as a sheet over
a scrim, as a dialog does, with rows the width of the screen.

## The designs

| Design    | Character                                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Classic   | The base values. Plain, with 36px controls and an 8px step                                                       |
| Vieo      | The Vieo app's own. The sidebar on a ground colour, the page an inset panel, 32px controls, and Geist            |
| Linear    | A surface ladder and hairlines with no resting shadow, Inter at 590                                              |
| Aurora    | Round, with shadows tinted by the accent, and sized to be pressed. The other designs start from its measurements |
| Slate     | Small radii and soft shadows, with an offset ring on focus                                                       |
| Contrast  | Heavier lines, flat fills, and an offset shadow in place of a blur                                               |
| Editorial | A wide page, with prose set in a serif                                                                           |

A design's tokens live here. The component rules that go with a design, such as whether the active row is a pill or a
bar in the margin, are each app's own.

### Vieo

The direction Callum picked from a mockup on 2026-11-21, in his words: "Inset, 32/28 buttons, Inter, call it Vieo". The
rules it follows come from his notes the same day:

- "small inline buttons could look like the style of the buttons in this screenshot", T3 Code's sign-in dialog: an icon
  and a word, with a hairline outline, or none for the quieter of a pair.
- Buttons were too tall. Controls are 32px, and 28px small, against 40px and 34px in the other designs.
- "Icon buttons/switches can stand alone with a tooltip, but where icon alone isn't clear enough we'd want to show text
  alongside the button icon where space allows". A button whose icon is clear shows only the icon, with its name in a
  tooltip and as its accessible name. One whose icon isn't keeps its label until its bar runs out of room.
- Sidebar rows are flat, with state shown as a fill: the open row takes `--accent-soft`, and hover `--bg-hover`.
- An icon button has no outline or fill until hovered, in a head, a toolbar, a sidebar, or a row, which is
  `IconButton`'s default. Callum, 2026-12-22, on outlined ones: "outlines surrounding things which should be bare icon
  buttons, such as most things on the sidebar". `variant='secondary'` outlines one that has to read as a control at a
  glance.
- A tooltip has an arrow pointing at its trigger, and opens on hover, keyboard focus, or a long press, never on a tap.

The shell puts the sidebar on `--ground` and the page, toolbar included, on `--surface`: a panel set in by
`--shell-inset` with `--shell-radius` corners. On a phone the panel takes the whole window. In
light the ground is the raised colour and the panel the page colour. In dark they swap, so the panel reads as lifted
rather than as a hole. Dialogs and popovers sit on `--raised`, which in dark is a step lighter than the panel.

The toolbar is `--vds-toolbar-height` tall: a control, `--space-2` above and below it, and its 1px rule, so 49px with a
mouse in the Vieo design and 61px on touch. An app's other heads in the same row, such as a side panel's tabs, take
the same height. Where the panel has no tab strip above it, a head outside the panel, such as the sidebar's, adds
`--shell-inset` on top, and the panel's border where an app draws one, so its rule lines up with the toolbar's. Where
it has one, the sidebar's head matches the strip instead, as "The shell every Vieo app uses" says. A page's title can be a trail, `Breadcrumbs`, whose last crumb names the
page and is cut short first.

The type is Geist, and Geist Mono for code, with no OpenType features set. On 2026-11-23 Callum swapped them in for Inter
and JetBrains Mono: "Change the font in the design system to Geist instead, as per the alternative option in the
mockups". The sizes are 14px for the chrome, 13px secondary, 12px smallest, 24px titles, 18px dialog titles, and 16px reading text at
a line height of 1.6. Rows are 30px. Icons are 16px and 14px small, and 18px and 16px small alone in a button. Dialog
titles were 14px and those buttons' icons 16px until 2026-12-25, when Callum asked for both back at Vieo Dev's sizes:
"bring back the 18px things".

On a coarse pointer it scales for a thumb: controls draw at 44px, 40px small, inside a 48px touch area, rows are 48px,
icons 20px and 16px small, and text 16px, 15px secondary, and 13px smallest. Callum, 2026-12-22, on Vieo Dev on his
phone: "On mobile, the app in general seems too small for the scale - like icon buttons and similar are too small for
easy touching."

## The shell every Vieo app uses

Vieo Know, Vieo Dev, and Vieo Wing (then Vieo Catch) lay out their window the same way. Callum asked for it on 2026-12-02: "This
should be a Vieo level design - Vieo Dev and Vieo Catch should have the same rules". The mockups he approved on
2026-12-03 are in the knowledge base at `projects/vieo-know/todo-31-chrome/`. The sizes below are the Vieo design's,
with a mouse and then on touch.

### The inset layout

- The sidebar and every tab strip sit on `--ground`. Each pane is a panel on `--surface`, set `--shell-inset` (8px)
  in from the window, with `--shell-radius` (12px) corners. `AppShell` draws one pane this way.
- Two panes side by side are two panels `--shell-inset` apart, each with its own tab strip above it.
- A pane with a tab strip has the strip on the ground above its panel, and the panel starts under the strip. A pane
  without one is set `--shell-inset` in at the top as well.
- Over the gradient the strips and the panels have no fill of their own, so the wash shows through, and a panel's 1px
  edge is `--border-strong`.
- Below 640px there is one pane and no tab strip, and the panel takes the whole window.

### Tabs

- A pane's open pages are `Tabs` with `variant='pills'`, in a strip `--vds-tab-strip-height` tall: a pill at
  `--control-height-sm`, with `--space-3` to share above and below it. That's 28px pills in a 40px strip with a mouse,
  and 40px pills in a 52px strip on touch.
- The open pill takes the panel's fill. A pinned tab shrinks to its icon. A preview tab's
  name is in italics.
- An unpinned pill stays at least `--vds-tab-min-width` (120px) wide, room for about ten characters, in any window.
  The pills that don't fit go in a "+N" menu after the last. Pinned tabs and the open one always
  show, and the strip never scrolls. Only the Solid binding draws "+N" so far; React pills keep the minimum width and
  scroll.
- With two panes, the pane without focus passes `unfocused`, so its open pill is a quiet fill and only the focused
  pane's has the accent icon.
- Views of one thing inside a page, such as Home's views, stay underline `Tabs`.
- Underline views too many for their row take `overflow='scroll'`: the row scrolls sideways, with an arrow and a fade on
  each side that has more, and keeps the selected view in sight.
- A filter over a list, such as which folder's chats the sidebar lists, is `Tabs` with `variant='chips'`: rounded chips,
  all filled grey with the chosen one the darkest, in light and dark alike. Callum, 2026-12-22:
  "Their prior shape should have remained for the Vieo style for filter tabs, like Linear etc." On 2026-12-25 he chose
  the grey over the accent: "keep the new monochromey style for those kinds of chosen-segment switches, and same for the
  sidebar filter tab". And of the rest: "I want them all to be grey, but the selected one to be the darkest. It's like
  the toggle switch on the artifacts page." The greys mix over what is behind them, so they show on every surface.
  Chips too many for their row take `overflow='scroll'`.

### The sidebar top

Search and Home are pinned in one compact block, and everything else scrolls. Pinning only those two leaves the tree
most of the sidebar's height on a phone.

| Row, top to bottom                      | Mouse | Touch | What it holds                                                         |
| --------------------------------------- | ----- | ----- | --------------------------------------------------------------------- |
| Head, `--vds-tab-strip-height`          | 40px  | 52px  | Hide the sidebar, Back, Forward, and the app's own toggles at the end |
| Search, `--control-height`              | 32px  | 44px  | The search field, with its shortcut                                   |
| Home, `--row-height`                    | 30px  | 48px  | Home, then `--space-2` before the scrolling list                      |
| The scrolling list, rows `--row-height` | 30px  | 48px  | Recent, Agent, Favourites, Pages and its tree, then Archive and Bin   |

- The head row is as tall as the tab strip, so Search lines up with the top of the panel beside it.
- A section head in the list, such as Pages, sticks to the top as it scrolls. It has the sidebar's solid fill, or the
  drawer's on a phone, so rows never show under it.
- In the phone drawer, the head row holds Close, the search field, and the app's toggles, and Home follows it, so the
  list keeps most of the drawer's height.
- The Pages head's add control is a small `SplitButton` labelled "New", with the other kinds of page in its caret's
  menu. A folder's own view uses the default size, labelled "New page". The caret is 24px wide, the narrowest target
  WCAG 2.2 allows beside another.

## What to avoid

These patterns read as agent-made, from the measurements in agent-home's `context/design-tells.md`. A fix replaces
them with what the tokens above already give.

- **Type drift.** More sizes or weights than the type scale has.
- **All-caps labels and eyebrows.** A small capitalised line above a heading.
- **Middle-dot meta lines**, such as "CPU only · 19.5 GB free". Use a separate line, a table cell, or a comma.
- **Cream with terracotta.** Claude's own colours. No palette here uses them.
- **Decorative dots.** A dot beside a status is a decision an app makes. A dot for decoration isn't.
- **Gradients as decoration.** RLN's sidebar wash stays within the human control set, and nothing in the shared set
  adds one.
