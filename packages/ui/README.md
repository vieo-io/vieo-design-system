# @vieo-io/ui

Vieo's design system: the design tokens, the fonts, behaviour with no framework, the Solid components, React bindings,
and one stylesheet for all of them. Everything is styled by the tokens, so it follows whichever design, palette, and theme
the root element carries.

| Entry                                                   | Holds                                                                                                                                                                |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@vieo-io/ui` or `@vieo-io/ui/solid`                    | The Solid components: `Button`, `Icon`, `Dialog`, `Popover`, `Tooltip`, `Menu`, `Tabs`, `Listbox`, `CommandPalette`, `SettingsSearch`, the update card, and the rest |
| `@vieo-io/ui/react`                                     | `Toolbar`, `Tabs`, `SplitButton`, `Breadcrumbs`, `SettingsSearch` and its row hook, and the update card                                                              |
| `@vieo-io/ui/core`                                      | What the bindings share: settings search and its ranking, revealing a setting, the update flow, `aria`, and `iconElement`                                            |
| `@vieo-io/ui/codemirror`                                | CodeMirror config that draws an autocomplete list as a menu                                                                                                          |
| `@vieo-io/ui/styles.css`                                | Every style, for either binding                                                                                                                                      |
| `@vieo-io/ui/menu.css`, `popover.css`, `icon.css`       | The menu's styles alone, for an app that draws `vds-menu` markup itself                                                                                              |
| `@vieo-io/ui/tokens.css`, `designs.css`, `palettes.css` | The design tokens, with the designs and the palettes. [`tokens/`](tokens) says how they're made                                                                      |
| `@vieo-io/ui/tokens`                                    | `DESIGNS`, `PALETTES`, and `PALETTE_COLOURS`, for an app's pickers                                                                                                   |
| `@vieo-io/ui/fonts.css`                                 | Geist and Geist Mono. [`fonts/`](fonts) says where they come from                                                                                                    |

```css
@import "@vieo-io/ui/fonts.css";
@import "@vieo-io/ui/tokens.css";
@import "@vieo-io/ui/designs.css";
@import "@vieo-io/ui/palettes.css";
@import "@vieo-io/ui/styles.css";
```

Every package ui uses is an optional peer, so install the ones your binding needs. The core needs none. React needs
`react`. Solid needs `solid-js`, `@solidjs/web`, `@floating-ui/dom`, `@solid-primitives/focus`, and
`@solid-primitives/presence`, plus `@tanstack/query-core` for `observeQuery` and `observeMutation`. CodeMirror needs
`@codemirror/autocomplete` and `@codemirror/view`.

## Solid

```tsx
import { Button, Menu } from '@vieo-io/ui'

;<Menu
	label='Page actions'
	items={[{ label: 'Rename', icon: 'write', onSelect: rename }]}
	trigger={(trigger) => <Button {...trigger}>Page actions</Button>}
/>
```

The Solid entry ships JSX source under the `solid` export condition, which the app compiles with its own settings.
`@solidjs/vite-plugin` adds that condition, and `solid-js` and `@solidjs/web` must be 2.0.3 or later.

Components that open something take a `trigger` render function and hand it the props to spread on the trigger
element: its ref, ARIA state, and handlers. `Dialog` is controlled by `open` and `onOpenChange` instead, so any
button can open it.

## Running an app on Solid

The Solid entry also has what an app needs around its components:

- `mountSolid(element, view)` draws a view into an element and returns the function that removes it, so a page drawn
  by another framework can host Solid parts.
- `fromStore(subscribe, getSnapshot)` reads any store with that pair as an accessor, such as a zustand store's
  `subscribe` and `getState`. It stops listening when its owner is disposed.
- `observeQuery` and `observeInfiniteQuery` read a TanStack query whose `data` is undefined until the first answer and
  whose failure sits in `error`, so a waiting query never suspends the view around it. `observeMutation` runs a
  mutation. They take the client from the nearest `QueryClientProvider`, and `useQueryClient` returns the same one.

## Icons

`Icon` draws ui's own icons and the lucide icons Vieo's apps use, each joined into one path in a 24-unit box. To add a
lucide icon, put its name in `icons/lucide.json` and run `pnpm icons`, which writes `src/core/lucidePaths.ts`. The
gallery's `icons.spec.ts` draws each one beside lucide's own SVG and fails on any that differ. Lucide's licence is in
`LICENSE-lucide`.

## CodeMirror's lists

`menuAutocompletion` draws CodeMirror's autocomplete list as a `vds-menu`, with a completion's `vdsIcon` before its
label and its `hint` after it. `menuTheme` outranks CodeMirror's own colours and font, and `menuSections` gives each
`section` a heading and keeps the sections in the order the completions come in. Focus stays in the editor, so the
row the arrow keys reach is the one marked `aria-selected`.

```ts
import { autocompletion, type CompletionContext } from '@codemirror/autocomplete'
import {
	type MenuCompletion,
	menuAutocompletion,
	menuSections,
	menuTheme,
} from '@vieo-io/ui/codemirror'

const blocks: MenuCompletion[] = [
	{ label: 'Heading 1', section: 'Text', vdsIcon: 'heading', hint: '#', apply: '# ' },
	{ label: 'To-do list', section: 'Lists', vdsIcon: 'list-todo', hint: '- [ ]', apply: '- [ ] ' },
]

const slashList = (context: CompletionContext) => {
	const typed = context.matchBefore(/^\/\w*$/)
	if (!typed) return null
	const query = typed.text.slice(1).toLowerCase()
	const matches = blocks.filter((block) => block.label.toLowerCase().includes(query))
	return { from: typed.from, options: menuSections(matches), filter: false }
}

const extensions = [autocompletion({ ...menuAutocompletion, override: [slashList] }), menuTheme]
```

## Pane tabs and the split button

Both bindings draw the same markup and classes, so an app with its own tab strip, such as one with drag and drop, can
use the classes alone.

```tsx
import { SplitButton, Tabs } from '@vieo-io/ui/react'

// A pane's open pages, over a panel the app draws with id `pane-1`.
<Tabs
	label='Open pages'
	variant='pills'
	tabs={[{ value: 'notes', label: 'Notes', icon: <NoteIcon />, pinned: true }, …]}
	value={open}
	panelId='pane-1'
	unfocused={!paneHasFocus}
	onChange={setOpen}
	onClose={close}
/>

// The caret is a plain button, so a menu library's trigger can take it as its child.
<SplitButton
	size='sm'
	label='New'
	menuLabel='More page types'
	icon={<PlusIcon />}
	onClick={newPage}
	menu={(caret) => (
		<DropdownMenu.Root>
			<DropdownMenu.Trigger asChild>{caret}</DropdownMenu.Trigger>
			…
		</DropdownMenu.Root>
	)}
/>
```

The Solid `SplitButton` takes the menu's `items` instead, and opens them in its own `Menu`. A tab's close mark is drawn
inside the tab and hidden from assistive technology. Delete on the focused tab closes it from the keyboard.

## Settings search

An app lists its settings once, as `SettingItem`s: each row's `id`, `title`, and section, with an optional `hint`,
extra search `terms`, and `secondary` for a section's own entry, which sorts after single settings.

```tsx
import { SettingsSearch, SettingTargetProvider, useSettingTarget } from '@vieo-io/ui/react'

// In the settings sidebar. onOpen navigates with the app's own router, carrying item.id.
<SettingsSearch items={SETTING_ITEMS} onOpen={openSetting}>
	<SectionLinks />
</SettingsSearch>

// Around the open section, with the id the router carried.
<SettingTargetProvider target={target} onReached={clearTarget}>
	<Section />
</SettingTargetProvider>

// On each row.
<div className='setting' {...useSettingTarget('text-size')}>…</div>
```

While the box holds text, the results replace its children. Up and Down move through them, Enter or a click opens
one, Escape clears the box, and `/` focuses it from anywhere but a text field. Once the target row mounts, it opens
any closed `<details>` around it, centres, takes focus, and pulses twice, or shows its focus ring under reduced motion.
`searchSettings` in `/core` ranks the same list for a command palette.

The Solid binding exports the same three from `@vieo-io/ui`. Its `useSettingTarget` returns `tabindex` for `tabIndex`,
and it takes the id as an accessor for a row whose id changes.

## The update card

The card Vieo's apps show when something newer is ready, and the flow behind it. One press of **Refresh to update**
updates the server, follows the update, and reloads once into the new build.

```tsx
import { UpdateNotice, useStaleBuild, useUpdateStatus } from '@vieo-io/ui/react'

const stale = useStaleBuild(build)
const [status, readAgain] = useUpdateStatus(source, build.checkEvent)
return <UpdateNotice source={source} status={status} readAgain={readAgain} build={build} stale={stale} app={app} />
```

- `build` is a `BuildWatch`: the key of the build the page loaded, how to read the key the server serves now, and the
  event that asks for a check. Keep it stable across renders.
- `source` is the app's `UpdateSource` over its own update endpoint, or null for a viewer who may only refresh.
- `app` gives the What's new link, the storage key for Not now, and optionally a confirm for when the status has
  blockers, a step to run after an update, and the reload.
- `first` and `last` add the app's own offers ahead of the server's update and after the refresh.

The Solid binding exports the same names from `@vieo-io/ui`. Its hooks return accessors, so the card takes `stale()`
and `status()`, and they take `source` and `checkEvent` as values or accessors. An app's own offers are `SolidOffer`s,
in place of `ReactOffer`.

The card's distance from the top comes from `--vieo-update-notice-top`, so each app puts it under its own bar.
