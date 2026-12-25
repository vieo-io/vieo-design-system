# Changelog

What changed in Vieo's shared design packages. Since `@vieo-io/ui` 0.6.0 there is one package, `@vieo-io/ui`; before
that each package had its own version, named in each release heading.

## Unreleased

## @vieo-io/ui 0.26.0 (2026-12-25)

### Added

- `@vieo-io/ui`: the tokens `--chip-strength` and `--chip-selected-strength`.

### Changed

- `@vieo-io/ui`: a filter chip's grey mixes over what is behind it, so it shows on every surface. In dark it was almost
  the colour of a sidebar.

### Removed

- `@vieo-io/ui`: the token `--chip-selected`, added in 0.25.0.

## @vieo-io/ui 0.25.0 (2026-12-25)

### Added

- `@vieo-io/ui`: the token `--chip-selected`.

### Changed

- `@vieo-io/ui`: every filter chip has a grey fill, and the chosen one is the darkest, in light and in dark. The others were outlined.

## @vieo-io/ui 0.24.0 (2026-12-25)

### Added

- `@vieo-io/ui/core`: a command palette's selection helpers, from Vieo Know: `isStale` says the list on screen isn't yet the one for the text typed, `selectedValue` is what Enter opens, `stepKey` reads Ctrl+N, Ctrl+J, and Ctrl+P as arrows, `steppedTo` and `wrapsTo` move the selection round past either end, and `isCloseKey` is Mod+K.

## @vieo-io/ui 0.23.0 (2026-12-25)

### Added

- `@vieo-io/ui`: the tokens `--font-dialog`, `--icon-size-button`, and `--icon-size-button-sm`.

### Changed

- `@vieo-io/ui`: a `Dialog`'s title is 18px in every design. It was the size of the text below it.
- `@vieo-io/ui`: in the Vieo design, an `IconButton` with no label beside it has an 18px icon, or 16px when small. They were 16px and 14px. Touch sizes don't change.
- `@vieo-io/ui`: the chosen filter chip has a grey fill in place of the accent, and the others are outlined with muted text.

## @vieo-io/ui 0.22.0 (2026-12-24)

### Added

- `@vieo-io/ui`: a Solid `SegmentedControl` option takes `count`, drawn muted after its label, and `tone`, which colours its text while it is chosen.
- `@vieo-io/ui`: a Solid `Menu` item takes `success`, which draws it in the success colour.

### Fixed

- `@vieo-io/ui`: Escape closes a Solid `Dialog` wherever the focus is. It did nothing in the moment before the focus reached the dialog, or once a click had left the focus on the page, and a terminal behind the dialog took the key. The `Sidebar`'s drawer closes even when a field on the page stopped the key.
- `@vieo-io/ui`: Escape in a menu or a popover inside a Solid `Dialog` closes only that layer. It closed the dialog too.
- `@vieo-io/ui`: an `IconButton` drawn as an icon alone passes its colour to the icon, so an app that colours the button colours its icon. The icon was muted unless the button was primary or danger.
- `@vieo-io/ui`: the chosen pill tab and filter chip keep their fill under the pointer. They took the grey of the others, which made a chip's text hard to read.

## @vieo-io/ui 0.21.0 (2026-12-23)

### Added

- `@vieo-io/ui`: a Solid `SettingRow` takes `info`, drawn after the label, such as a button that opens an explanation.
- `@vieo-io/ui`: a Solid `SegmentedControl` option takes `detail`, a second, smaller line under its label.
- `@vieo-io/ui`: a Solid `CommandPalette` takes `inputId` and `listId`, put on its search field and its list of results.
- `@vieo-io/ui`: a Solid `Dialog` takes `id`, put on its panel.

### Fixed

- `@vieo-io/ui`: a Solid `Select` keeps its choice when its options are replaced. It showed the first option, though its value hadn't changed.
- `@vieo-io/ui`: a stacked `SettingRow` is as tall as its control, where a control that wraps left a gap around itself, and a control wider than a narrow row shrinks to fit it.

## @vieo-io/ui 0.20.0 (2026-12-22)

### Added

- `@vieo-io/ui`: on a phone, a Solid `Menu` or `ContextMenu`, and a submenu, rises from the bottom edge as a sheet over a scrim, with rows the width of the screen, as a `Dialog` does.
- `@vieo-io/ui`: buttons, menu rows, tabs, tree rows, segments, and switches draw a pressed state, a tint over their fill, in place of the browser's tap highlight. A long press on any control neither selects its label nor opens the browser's callout.

### Changed

- `@vieo-io/ui`: the Vieo design on a touch screen draws controls at 44px, 40px small, inside a 48px touch area, with 48px rows, 20px and 16px icons, and 16px, 15px, and 13px text. It drew 36px and 32px controls with 14px text and 16px icons. Mouse sizes are unchanged.
- `@vieo-io/ui`: a design's coarse mode may set its row height, touch area, icon sizes, and text sizes as well as its control heights. It may raise the row height and the touch area but not lower them under the touch floor.

### Fixed

- `@vieo-io/ui`: a tapped control no longer keeps its hover fill. Hover styles apply only where the pointer can hover.
- `@vieo-io/ui`: a `Menu` opened by a click or a tap no longer shows its first row as hovered. The row it focuses as it opens is marked only when the keyboard is in use.
- `@vieo-io/ui`: on a phone, a breadcrumb shrinks no narrower than its touch area, so the crumb after it can't take its touches.
- `@vieo-io/ui`: on a touch screen, a `SegmentedControl` option drawn as its icon alone is as wide as the touch area. It was as wide as it was tall, under the touch area's width.

## @vieo-io/ui 0.19.0 (2026-12-22)

### Added

- `@vieo-io/ui`: `Tabs` take `variant='chips'`, a filter over a list drawn as rounded chips with the chosen one in the accent. In Solid, chips take `overflow='scroll'` as underline tabs do.
- `@vieo-io/ui`: a Solid `Tooltip` has an arrow pointing at its trigger. Whatever ui places beside a trigger has `data-side`, the side it landed on, and `--vds-anchor-x` and `--vds-anchor-y`, the trigger's centre from its own corner.

### Changed

- `@vieo-io/ui`: a Solid `IconButton` has no outline or fill until hovered, as `variant='ghost'`. Pass `variant='secondary'` for the outline it had.

### Fixed

- `@vieo-io/ui`: a Solid `Tooltip` opens on keyboard focus only. A menu or dialog that moved focus after a click or a tap, such as a menu focusing its first item, opened the tooltip of whatever it focused, and on a phone it stayed until the focus moved on.

## @vieo-io/ui 0.18.0 (2026-12-22)

### Added

- `@vieo-io/ui`: a Solid `Tooltip` shows after a 500 ms touch hold, for 1.5 seconds, and the click that ends the hold does nothing.
- `@vieo-io/ui`: a Solid `MenuItem` takes `id`, put on its row, and `Menu` and `ContextMenu` take `id`, put on the menu's list. A `Menu`'s trigger names that id in `aria-controls`.
- `@vieo-io/ui`: a Solid `MenuItem` with `control` is a row holding a control, such as a `SegmentedControl`, after its label and icon. The row is a menu item named by its label, since a menu may hold only menu items and their groups. Up and Down move into and out of the control, its other keys and clicks work it, and the menu stays open.
- `@vieo-io/ui`: a Solid `IconButton` takes `badge`, drawn after the icon inside the button, such as an unread dot, and `shortcut`, such as `Mod+K`, shown with `Kbd` in its tooltip and set as `aria-keyshortcuts`.
- `@vieo-io/ui`: a Solid `Resizer` takes `onCommit`, called once a drag ends and after each key step or reset, `onReset`, which a double-click calls in place of setting `reset`, `pixelsPerUnit`, for a value in a unit other than pixels, and `id` and `title`. It has `data-dragging` while a drag is on, and `reset` is optional.
- `@vieo-io/ui`: a Solid `SegmentedControl` option takes `iconOnly`, which draws the icon alone with the label as its name and tooltip, and the group takes `id` and `class`.
- `@vieo-io/ui`: a Solid `Sidebar` takes `id`, `scrimId`, `resizerProps` for its handle, and `keepMounted`, which hides a collapsed sidebar or a closed drawer instead of removing its rows.
- `@vieo-io/ui`: Solid underline `Tabs` take `overflow='scroll'`. The list scrolls sideways, with a fade and an arrow named `Scroll <label> back` or `forward` on each side that has more, and `data-more-back` and `data-more-forward` on the scroller. The selected tab, and a tab reached with the keyboard, scroll into view. The React binding has no scroller.
- `@vieo-io/ui`: a toast takes `id`, put on its element, and `dismissToast` takes a toast's `key` as well as its number.
- `@vieo-io/ui`: a Solid `Popover` takes `open` and `onOpenChange`, for an app that closes it from inside, and `class` for its panel.
- `@vieo-io/ui`: a Solid `EmptyState` takes `kind`. An `error` is an alert with `circle-alert`. A `loading` state is a status that shows nothing for 300 ms, then a spinner, and after `slowAfter`, 10 seconds by default, says it is slow and offers `onRetry`. Any kind takes `details`, drawn as code under a Details disclosure, `onRetry` with `retryLabel`, and `class`.
- `@vieo-io/ui`: `Icon` draws lucide's `circle-dot` and `hourglass`.
- `@vieo-io/ui`: a Solid `Badge` takes `class` and `title`.

### Changed

- `@vieo-io/ui`: a Solid `Tooltip` shows at once within 300 ms of another closing as the pointer left it, so the pointer can cross a row of buttons without waiting at each. Its hover delay is still 500 ms.
- `@vieo-io/ui`: a Solid `Tooltip` hides when the window loses focus, or when the page or a box holding its trigger scrolls.
- `@vieo-io/ui`: each toast has `role=status`. A page that finds one status by role finds a showing toast as well.

## @vieo-io/ui 0.17.0 (2026-12-18)

### Added

- `@vieo-io/ui`: the Solid entry has `mountSolid`, `fromStore`, `observeQuery`, `observeInfiniteQuery`, and `observeMutation`, which Vieo Know kept in its own `web/src/solid/` until now, and a `QueryClientProvider` and `useQueryClient` for them. The query helpers need `@tanstack/query-core` 5.100 or later, an optional peer.
- `@vieo-io/ui`: `Icon` draws 102 more icons, taken from lucide 1.63.0 under its ISC and MIT licences, such as `activity`, `arrow-down-to-line`, `folder-open`, and `terminal`. `icons/lucide.json` lists them and `pnpm icons` writes their paths.

## @vieo-io/ui 0.16.0 (2026-12-09)

### Changed

- `@vieo-io/ui`: pill `Tabs` keep 120px for each unpinned pill, about ten characters, and put the pills that don't fit in a "+N" menu after the last, at every width. Pinned tabs and the selected one always show, and the arrow keys reach a tab in the menu. The Solid binding counts the room; the React binding draws the same bar and leaves its list to scroll.

### Removed

- `@vieo-io/ui`: `Tabs`' `scrollLabel` and its scroll arrows, and `revealTab`, `scrollTabs`, and `watchTabScroll` from `@vieo-io/ui/core`.

## @vieo-io/ui 0.15.4 (2026-12-09)

### Fixed

- `@vieo-io/ui`: a Solid `CommandPalette` no longer throws "s is not a function" when the highlight moves a second time in Chrome 157, whose `scrollIntoView` returns a Promise. In vieo-know that error took the whole app down from Ctrl+K.

### Changed

- The repository's lint fails an expression-bodied callback to `createEffect`, `createRenderEffect`, `createTrackedEffect`, or `onSettled`, since Solid calls whatever it returns as its cleanup. A cleanup is an explicit `return`.

## @vieo-io/ui 0.15.3 (2026-12-09)

### Added

- `@vieo-io/ui`: a menu item with `toggled` is one the person turns on and off by itself. A screen reader hears it as a checkbox, where an item with `checked` is one choice of a set.

## @vieo-io/ui 0.15.2 (2026-12-05)

### Fixed

- `@vieo-io/ui`: a Solid `Switch`, `Checkbox`, or `Select` whose change the app doesn't take goes back to what it shows, as a React controlled input does. It used to keep the new state the click gave it.

## @vieo-io/ui 0.15.1 (2026-12-05)

### Fixed

- `@vieo-io/ui`: a click on a Solid `SettingRow`'s label reaches its control, so it turns a switch on or off and focuses a field, as a native label does.

## @vieo-io/ui 0.15.0 (2026-12-05)

### Added

- `@vieo-io/ui`: a Solid `CommandPalette` can list results an app searches for itself. `filter={false}` lists `commands` as given, and `onQueryChange` reports what is typed. `active` and `onActiveChange` let the app keep the highlight, such as on a result a later answer moved. `onKeyDown` runs first and takes over a key it prevents. `row` draws each row. `loading` shows `loadingText`, "Searching…" by default, in place of the empty state, and an empty `emptyText` shows nothing.
- `@vieo-io/ui`: a command's `onSelect` is given the Enter or the click that chose it, so Mod-Enter can open it somewhere else.
- `@vieo-io/ui`: a Solid `SettingRow` takes `target`, the setting's id, and a settings search opens and reveals the row.

### Fixed

- `@vieo-io/ui`: a `CommandPalette`'s highlight stays put when its list is drawn again under a resting pointer, and moves only once the pointer does.
- `@vieo-io/ui`: a `CommandPalette` leaves the keys of text being composed, such as Enter choosing a word in an input method, to the field.
- `@vieo-io/ui`: a `CommandPalette` row grows to fit what it draws.

## @vieo-io/ui 0.14.0 (2026-12-04)

### Added

- `@vieo-io/ui`: a Solid `Dialog` given a `closeLabel` draws a close button with that name beside its title.

## @vieo-io/ui 0.13.1 (2026-12-04)

### Fixed

- `@vieo-io/ui`: a Solid `Menu` or `ContextMenu` given its items from a signal or memo opens without Solid's dev warning about a value read outside a tracking scope.

## @vieo-io/ui 0.13.0 (2026-12-04)

### Added

- `@vieo-io/ui`: icons for an app's shell: `branch`, `clock`, `cloud-off`, `file`, `history`, `layout-compact`, `layout-grid`, `layout-list`, `lightbulb`, `message-alert`, `octagon-alert`, `page`, `printer`, `refresh`, `sidebar`, `sidebar-right`, and `triangle-alert`. `file` and `page` draw `document`.
- `@vieo-io/ui`: `ContextMenu`, a `Menu` the app opens at a client point, such as where the pointer right-clicked, with `at={{ x, y, target }}` (a `MouseEvent` will do) and closes from `onClose`. It has a `Menu`'s keys, typeahead, and closing, and Escape or a choice puts focus back where it was. A `Popover` or `Menu` holding `target` counts the menu as inside, so a click in it leaves them open.
- `@vieo-io/ui`: a Solid `Tooltip`'s `content` can be a function drawing richer content, such as a folder path before a name. The trigger's accessible description is that content's text. `vds-tooltip__muted` sets a part of it quieter, and `strong` is drawn at the strong weight.
- `@vieo-io/ui`: a Solid `Tabs` can host a pane's tab strip. `tabAttributes(tab)` gives each tab's element a ref, a class, `data-*` attributes, and handlers of its own, and runs once for each tab value, so what it makes for the tab, such as a drag registration, lives as long as the tab. A tab's `tooltip`, text or rich content, opens from its label, or from its icon when it is pinned, and a close mark says `Close <label>` on hover. `scrollLabel` lets the list scroll sideways with an arrow on each side that has more, a fade, and the selected tab or one reached by keyboard scrolled into view. `trailing` draws something straight after the tabs, and `class` and `ref` go on the root.
- `@vieo-io/ui`: with `onClose`, a middle click closes an unpinned tab, without the browser's autoscroll or the paste it does on Linux.
- `@vieo-io/ui/core`: `watchTabScroll`, `scrollTabs`, and `revealTab`, for a tab list an app scrolls itself.
- `@vieo-io/ui`: a Solid `Tree` can draw an app's sidebar. `rowProps(node)` gives each row a ref, a class, a title, `data-*` attributes, and handlers that run as well as the tree's, once for each node id. `TreeNode<T>` takes the app's own record as `data`. A node with `expandable` is a folder before its children load, and opens to an empty group. `onExpandedChange` is told `{ deep: true }` for an Alt-click on a folder or its twisty. `before(parentId, level)` draws a row first in the tree and in each open group, such as one naming a new folder. A node takes `trailing`, such as badges, beside the label and joining the row's name after it, `iconClass`, and `disabled`, which can't be opened and which type-ahead passes over. `currentKind='true'` marks the current row for a picker. `--vds-tree-inset`, `--vds-tree-font-size`, and `--vds-tree-twisty-size` set a row's inset, text size, and twisty.
- `@vieo-io/ui`: a Solid `Sidebar` takes `drawer`, which makes it the drawer or keeps it beside the page whatever the window's width, and Mod-B follows it. `header` stays above the rows as they scroll, `scrollRef` and `scrollProps` reach the element that scrolls them, and `class`, `drawerClass`, and `scrimClass` style its parts. `AppShell` takes `class` and `mainClass`.
- `@vieo-io/ui`: a Solid `Menu` item can hold a submenu in `items`, which opens beside it on hover, a press, Enter, or the Right arrow, and closes on Escape or the Left arrow. An item takes `keepOpen`, to run and leave the menu open, `separator`, a rule above it, and `title`, shown on hover. A `Menu` takes a `header` and a `footer` around its items, `open` and `onOpenChange` for an app that opens it itself, and `returnFocus={false}` to leave focus where a choice put it, which a `ContextMenu` takes as well.
- `@vieo-io/ui`: a tap outside an open `Menu` or `ContextMenu` only closes it, and the click that ends the tap doesn't reach what was under it. A `ContextMenu` closes on a wheel or a touch moving the page, or a resized window, but not on a scroll.
- `@vieo-io/ui`: a Solid `IconButton` takes `tooltip`, when it should say more than the name, and `iconClass`, which a `Button` takes as well. An `Icon`, and `iconElement` in `@vieo-io/ui/core`, carry the icon's name in `data-icon`. A `SplitButton`'s caret shows its `menuLabel` as a tooltip, and `returnFocus` passes to its menu. `Toolbar`, `Resizer`, and `Dialog` take `class`, and `Resizer` takes `valueText` for `aria-valuetext`.
- `@vieo-io/ui`: `mergeTriggers`, for an element that is two components' trigger at once, such as a `Menu`'s trigger with its own `Tooltip`. Refs and handlers from both run.

### Changed

- `@vieo-io/ui`: a Solid `Tabs` keys its tabs by `value`, so a tab passed as a fresh object keeps its element and its focus.
- `@vieo-io/ui`: a Solid `Tree` keys its rows by node id, so a refetch that returns fresh nodes keeps the rows and their focus. Each row and its group sit in a `vds-tree__branch` with role `none`, so a row can stick to the top of its own branch.

### Fixed

- `@vieo-io/ui`: a `Tree` row whose id holds a space keeps its name, and a click among a row's actions no longer opens the row.
- `@vieo-io/ui`: an `IconButton` as a `Menu`'s trigger opens the menu from the keyboard, and Escape puts focus back on it. Its tooltip used to replace the menu's ref and key handler.

## @vieo-io/ui 0.12.0 (2026-12-04)

### Added

- `@vieo-io/ui`: a Solid `Dialog` takes `role='alertdialog'` for a dialog that asks for a decision. It closes on Escape or its own buttons, and a click outside leaves it open.

## @vieo-io/ui 0.11.0 (2026-12-04)

### Added

- `@vieo-io/ui`: `SettingsSearch`, `SettingTargetProvider`, and `useSettingTarget` for Solid, drawing the markup the React binding draws, with the same keys. A row spreads `useSettingTarget(id)` as in React, with `tabindex` for `tabIndex`.
- `@vieo-io/ui`: the update card for Solid, `UpdateNotice` with `useStaleBuild` and `useUpdateStatus`, drawing the card the React binding draws and following an update the same way. The hooks return accessors, so the card takes `stale()` and `status()`.

### Fixed

- `@vieo-io/ui`: a `Popover` or `Menu` stays open for a click in a menu it opened, such as a `Menu` inside a `Popover`, whichever framework drew that menu. A layer counts as opened from inside when an expanded trigger inside names it in `aria-controls`.

## @vieo-io/ui 0.10.4 (2026-12-04)

### Fixed

- `@vieo-io/ui`: a disabled primary or danger `Button` draws on the surface like any other disabled button, so its muted label is never set on the accent or danger colour.

## @vieo-io/ui 0.10.3 (2026-12-04)

### Added

- `@vieo-io/ui`: `TextField` passes `autocomplete`, `inputMode`, `minLength`, `maxLength`, and `required` to its input, so a sign-in form keeps the browser's autofill and a phone's number keyboard. `autofocus` focuses the input once it's drawn.

## @vieo-io/ui 0.10.2 (2026-12-04)

### Added

- `@vieo-io/ui`: a `Menu` item with `checked` is a radio item, one of a set the person picks one of, and the checked one has a check at its end. Items with a `section` sit in a group under its heading, so a menu can list a person's own workspaces and those shared with them apart.

## @vieo-io/ui 0.10.1 (2026-12-04)

### Added

- `@vieo-io/ui/core`: `iconElement(name)` draws an icon's SVG without a framework, for markup an app builds itself, such as a CodeMirror panel.

## @vieo-io/ui 0.10.0 (2026-12-04)

### Added

- `@vieo-io/ui/codemirror`: `menuAutocompletion` and `menuTheme` draw CodeMirror's autocomplete list as a `vds-menu`, with an icon before each label and a hint after it, and `menuSections` heads each section and keeps them in the order the completions give.
- `@vieo-io/ui`: icons for an editor's blocks: `heading`, `list-bullet`, `list-numbered`, `list-todo`, `quote`, `divider`, `callout`, `function`, and `diagram`.
- `@vieo-io/ui`: a menu can have section headings (`vds-menu__section`), a quiet hint at a row's end (`vds-menu__hint`), and separators (`vds-menu__separator`), and it scrolls once it reaches `--vds-menu-max-height`.
- `@vieo-io/ui/menu.css`, `popover.css`, and `icon.css`, for an app that wants the menu without every other style.

### Changed

- `@vieo-io/ui`: a menu's labels are `--font-sm` and its icons are muted, as in Vieo Dev's menus, and a row marked `aria-selected="true"` is drawn as the active one. A row's description is `--font-xs`.

## @vieo-io/ui 0.9.0 (2026-12-03)

### Added

- `@vieo-io/ui/react`: `Toolbar` and `Tabs`, drawing the markup the Solid components draw, with the same keys.
- `@vieo-io/ui`: `Tabs` takes `variant='pills'` for a pane's open pages: pills on the ground in a strip `--vds-tab-strip-height` tall, the open one with the panel's fill. A tab can have an icon, be pinned to its icon alone, or be a preview in italics. With `onClose`, each unpinned tab has a close mark, and Delete or Backspace closes the focused one and moves focus to the tab the app selects next. `unfocused` quietens the open pill of a pane that doesn't have focus, and `panelId` points the tabs at a panel the app draws.
- `@vieo-io/ui` and `@vieo-io/ui/react`: `SplitButton`, a main part with an icon and a label, and a 24px caret opening a menu of the rest, inside one outline. On touch the caret's touch area grows away from the main part.
- `design-system.md`: the shell every Vieo app uses, the inset panes with their tab strips and the compact sidebar top, with each row's height.

### Changed

- `@vieo-io/ui`: an underline tab lays out its contents in a row, so an icon sits beside its label.

## @vieo-io/ui 0.8.3 (2026-12-02)

### Changed

- `@vieo-io/ui`: with the gradient on, the inset page's edge is `--border-strong`, so the page stands out from the wash and the gap around it reads as a frame. A phone, where the page fills the window, has no edge as before.

## @vieo-io/ui 0.8.2 (2026-12-02)

### Changed

- `@vieo-io/ui`: `nameRanker` ranks a name that matches once spaces, punctuation, and accents are taken out in the tier it would have spelt the way it was typed, so `hifi` finds `Hi-Fi Buying` as the start of its title, in tier 3, rather than in tier 7 below every page its text matched. Initials stay in tier 7 and slips in tier 8.

## @vieo-io/ui 0.8.1 (2026-12-01)

### Changed

- `@vieo-io/ui`: a trail's slash has no margin of its own, so it sits one crumb's padding from the names either side of it, 8px in Vieo's design rather than 12px.

## @vieo-io/ui 0.8.0 (2026-11-30)

### Added

- `@vieo-io/ui/core`: `nameRanker` ranks a title and path against a query in Vieo Know's tiers, from both equal to the query down to a typing slip. `nameFilter`, `hitRanker`, and `rankByName` build on it, and `nameMatcher`, `nameMatchMarks`, and `slipsFrom` match words joined, split, by initials, or with a slip. `frecency` and `byRank` order hits by tier, then by how often and how lately this device opened them, then by their last change.

## @vieo-io/ui 0.7.2 (2026-11-30)

### Fixed

- `@vieo-io/ui`: an icon-only crumb that is the current page is named for screen readers. Every icon-only crumb now carries its label as hidden text rather than an `aria-label`, which a crumb with no link or action ignored.

## @vieo-io/ui 0.7.1 (2026-11-30)

### Fixed

- `@vieo-io/ui`: once the update card finds nothing newer, it follows the next update another viewer starts, for a viewer who may update the server. Before, it ignored every later update until the installed version changed.

## @vieo-io/ui 0.7.0 (2026-11-29)

### Changed

- `@vieo-io/ui`: `@floating-ui/dom`, `@solid-primitives/focus`, and `@solid-primitives/presence` are optional peers, which the Solid binding needs and an app using it installs. A React app no longer installs them, or `solid-js` and `@solidjs/web` through them.

### Removed

- `@vieo-io/ui`: the `@solid-primitives/media` and `@solid-primitives/resize-observer` dependencies, which nothing used.

## @vieo-io/ui 0.6.0 (2026-11-29)

### Changed

- `@vieo-io/ui`: the tokens and the fonts are in `@vieo-io/ui`, at `@vieo-io/ui/tokens.css`, `designs.css`, `palettes.css`, and `fonts.css`, and `DESIGNS`, `PALETTES`, and `PALETTE_COLOURS` at `@vieo-io/ui/tokens`. The files are those of `@vieo-io/tokens` 0.3.0 and `@vieo-io/fonts` 0.2.0, apart from the first comment line of each generated file. Those two packages take no more releases.

### Removed

- `@vieo-io/ui`: the `@vieo-io/tokens` peer dependency.
- The token source JSON and `@vieo-io/tokens/schema.json` no longer ship. They stay in the repository under `packages/ui/tokens/`.

## @vieo-io/ui 0.5.0 (2026-11-29)

### Added

- `@vieo-io/ui`: `Breadcrumbs` takes a `start`, drawn as the trail's first item before the crumbs, for an app's own control such as a Home button with its tooltip.

## @vieo-io/ui 0.4.0 (2026-11-29)

### Added

- `@vieo-io/ui`: breadcrumbs, as a Solid component and a React binding drawing the same markup. The last crumb is the current page, and it is cut short before the crumbs above it.
- `@vieo-io/ui`: `Toolbar` takes a `trail`, drawn before its title.
- `@vieo-io/ui`: `--vds-toolbar-height`, for an app's other heads to line up with the toolbar.

### Fixed

- `@vieo-io/ui`: the toolbar is 49px tall with a mouse in the Vieo design, and 53px on touch. It had added its padding to its minimum height and come out 65px and 69px.

## @vieo-io/ui 0.3.0 (2026-11-28)

### Added

- `@vieo-io/ui`: `@vieo-io/ui/core`, behaviour with no framework, and `@vieo-io/ui/react`, React bindings over it. `@vieo-io/ui/solid` is another name for the Solid components.
- `@vieo-io/ui`: settings search. A box over an app's settings lists matching rows with their section, and opening one centres the row and pulses it twice.
- `@vieo-io/ui`: the update card and its flow, from the unpublished `@vieo-io/update`, with the same API and classes.

### Changed

- `@vieo-io/ui`: the command palette's search ignores accents, so "cafe" finds "Café".
- `@vieo-io/ui`: `solid-js` and `@solidjs/web` are optional peers, `react` is a new optional peer, and `@vieo-io/tokens` 0.3 is allowed.

## @vieo-io/tokens 0.3.0 and @vieo-io/fonts 0.2.0 (2026-11-23)

### Changed

- `@vieo-io/tokens`: the Vieo design is set in Geist, with Geist Mono for code, and sets no OpenType features. An app needs `@vieo-io/fonts` 0.2.0 to draw it.
- `@vieo-io/fonts`: Geist and Geist Mono 1.900, from the `geist` npm package, replace Inter and JetBrains Mono.

## @vieo-io/tokens 0.1.1 (2026-11-23)

From the `tokens-0.1` branch, for apps not yet ready for 0.2.0's phone controls.

### Changed

- `@vieo-io/tokens`: 0.3.0's font change. The Vieo design is set in Geist and Geist Mono, and needs `@vieo-io/fonts` 0.2.0.

## @vieo-io/tokens 0.2.0 and @vieo-io/ui 0.2.0 (2026-11-22)

### Added

- `@vieo-io/tokens`: each palette's gradient, as `--glow-1`, `--glow-2`, `--glow-strength`, and `--wash`, with RLN's colours and Vieo Dev's strength, and `--muted-on-wash` for muted text over it.
- `@vieo-io/ui`: `AppShell` takes `gradient`, which draws the wash on one backdrop behind a transparent sidebar, toolbar, and page. It is off when the person asks for more contrast or uses forced colours.
- `@vieo-io/ui`: a Tree row can have a second line under its label, an end that stacks a time over an icon, and an unread state that sets the label and the time bold. A second line joins the row's name.

### Changed

- `@vieo-io/tokens`: on a phone, Vieo draws its controls at 36px, 32px small, as the mockup did. Each still takes a 44px touch, and rows stay 44px tall. A design may now set its own control heights for a coarse pointer, and nothing else there.
- `@vieo-io/ui`: on a phone, text fields, selects, and the app switcher are at least 44px tall in every design, and buttons in a toolbar or a sidebar row stand far enough apart for each to take its 44px touch.

## @vieo-io/tokens 0.1.0, @vieo-io/ui 0.1.0, and @vieo-io/fonts 0.1.0 (2026-11-22)

### Added

- `@vieo-io/ui`: an app frame. AppShell, a Sidebar that becomes a drawer on a phone with a handle to resize it, a Tree with arrow keys and type-ahead, and a Toolbar that is one tab stop.
- `@vieo-io/ui`: form controls and settings rows: TextField, Checkbox, Switch, Select, SegmentedControl, and SettingRow.
- `@vieo-io/ui`: toasts that pause while hovered or focused, an app switcher, an object card for something another app owns, and Badge, Kbd, and EmptyState.
- `@vieo-io/ui`: IconButton, whose label shows in a tooltip, or beside the icon until its toolbar narrows. Every button takes a 44px touch on a phone, whatever it draws.
- `@vieo-io/ui`: on a phone a dialog rises from the bottom edge as a sheet. Dialogs, popovers, and the palette sit on `--raised`, and a dialog's title is set at the interface size.
- `@vieo-io/fonts`: Inter and JetBrains Mono for the Vieo design, subset from the upstream releases with every OpenType feature kept.
- `@vieo-io/tokens`: the Vieo design, the Vieo app's own. The sidebar sits on a ground colour with the page, toolbar included, as an inset panel, controls are 32px, and the type is Inter at 14px. RLN and Catch offer it in their design pickers and look the same until someone picks it.
- `@vieo-io/tokens`: `--ground`, `--surface`, `--raised`, and `--scrim` for shells and what floats over them, `--font-prose` and `--line-prose` for reading text, per-face font features, `--hit-min`, `--sidebar-width`, and `--shell-inset` and `--shell-radius` for a page panel set in from the window.
- `@vieo-io/ui`: Button, Icon, Dialog, Popover, Tooltip, Menu, Tabs, Listbox, and CommandPalette in Solid 2.0, styled by the tokens.
- A gallery app showing every component in every design, palette, and theme, with a Playwright run that screenshots each one and checks it with axe.
- `@vieo-io/tokens`: colour, space, type, shape, and motion tokens, with six designs and thirteen palettes in light and dark, as CSS that any Vieo app can load.
- `@vieo-io/tokens`: success and warning colours readable on every palette, and a set of layers for stacking.
- `@vieo-io/tokens`: grey secondary text reads at 4.5:1 on every palette. In light Paper, Clay, and Violet it is darker than RLN and Catch had it.
