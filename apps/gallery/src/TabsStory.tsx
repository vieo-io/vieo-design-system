import { ContextMenu, IconButton, type MenuPoint, type Tab, Tabs } from '@vieo-io/ui'
import { createSignal } from 'solid-js'

const PAGES: Tab[] = [
	{ value: 'tracker', label: 'Know tracker', icon: 'tracker', pinned: true },
	{ value: 'plan', label: 'Weekly plan', icon: 'calendar', pinned: true },
	{ value: 'presents', label: 'Presents 2025', icon: 'document' },
	{ value: 'food', label: 'Food plan', icon: 'document' },
	{ value: 'recipes', label: 'Recipes', icon: 'collection', preview: true },
]

const VIEWS: Tab[] = ['All', 'Inbox', 'Waiting', 'Running', 'Mine', 'Shared', 'Archived'].map(
	(label) => ({ value: label.toLowerCase(), label }),
)

const FILTERS: Tab[] = ['All', 'Personal', 'Work', 'Home lab', 'Games'].map((label) => ({
	value: label.toLowerCase(),
	label,
}))

const TABS = [
	{ value: 'overview', label: 'Overview' },
	{ value: 'history', label: 'History' },
	{ value: 'sharing', label: 'Sharing' },
	{ value: 'locked', label: 'Locked', disabled: true },
]

/** The folders a strip tab's tooltip names before its page. */
const FOLDERS: Record<string, string> = {
	tracker: 'Work',
	plan: 'Home / Plans',
	presents: 'Home / Christmas',
	food: 'Home / Plans',
	recipes: 'Home',
}

/** Tabs over a panel, views that scroll, pills for a pane's open pages, and a pane's full strip. */
export function TabsStory() {
	const [tab, setTab] = createSignal('overview')
	const [view, setView] = createSignal('mine')
	const [filter, setFilter] = createSignal('all')
	const [pages, setPages] = createSignal(PAGES)
	const [page, setPage] = createSignal('presents')
	const [menuAt, setMenuAt] = createSignal<MenuPoint>()
	const closePage = (value: string) => {
		const open = pages()
		const at = open.findIndex((each) => each.value === value)
		const rest = open.filter((each) => each.value !== value)
		if (value === page()) setPage(rest[Math.min(at, rest.length - 1)]?.value ?? '')
		setPages(rest)
	}
	const openPage = () => {
		const value = `page-${pages().length}`
		setPages([...pages(), { value, label: `Untitled ${pages().length}`, icon: 'document' }])
		setPage(value)
	}
	const withPath = (each: Tab): Tab => ({
		...each,
		tooltip: () => (
			<>
				<span class='vds-tooltip__muted'>{FOLDERS[each.value] ?? 'Home'} / </span>
				<strong>{each.label}</strong>
			</>
		),
	})
	return (
		<>
			<Tabs label='Page details' tabs={TABS} value={tab()} onChange={setTab}>
				<p class='gallery-text'>The {tab()} panel.</p>
			</Tabs>
			<div class='gallery-views'>
				<Tabs
					label='views'
					overflow='scroll'
					tabs={VIEWS}
					value={view()}
					panelId='gallery-view-list'
					onChange={setView}
				/>
				<p id='gallery-view-list' class='gallery-text'>
					Views too many for their row scroll sideways, with an arrow and a fade on each
					side that has more. The {view()} view is selected.
				</p>
			</div>
			<div class='gallery-views'>
				<Tabs
					label='folders'
					overflow='scroll'
					variant='chips'
					tabs={FILTERS}
					value={filter()}
					panelId='gallery-filter-list'
					onChange={setFilter}
				/>
				<p id='gallery-filter-list' class='gallery-text'>
					Chips filter a list. The {filter()} chip is chosen.
				</p>
			</div>
			<div class='gallery-ground'>
				<Tabs
					label='Open pages'
					variant='pills'
					tabs={pages()}
					value={page()}
					panelId='gallery-pane'
					onChange={setPage}
					onClose={closePage}
				/>
				<Tabs
					label='Open pages in the other pane'
					variant='pills'
					unfocused
					tabs={PAGES.slice(2)}
					value='food'
					panelId='gallery-pane'
					onChange={() => {}}
				/>
				<div class='gallery-strip'>
					<Tabs
						label='Open pages in a strip'
						variant='pills'
						tabs={pages().map(withPath)}
						value={page()}
						panelId='gallery-pane'
						onChange={setPage}
						onClose={closePage}
						tabAttributes={() => ({
							onContextMenu: (event: MouseEvent) => {
								event.preventDefault()
								setMenuAt(event)
							},
						})}
						trailing={() => (
							<IconButton
								icon='plus'
								label='New tab'
								variant='ghost'
								size='sm'
								onClick={openPage}
							/>
						)}
					/>
				</div>
				<ContextMenu
					label='Tab actions'
					at={menuAt()}
					onClose={() => setMenuAt(undefined)}
					items={[
						{ label: 'Pin', icon: 'pin', onSelect: () => {} },
						{ label: 'Open to the side', icon: 'split-right', onSelect: () => {} },
						{ label: 'Close others', icon: 'close', onSelect: () => {} },
					]}
				/>
				<p id='gallery-pane' class='gallery-text'>
					Pills for a pane's open pages. The second strip's pane doesn't have focus. The
					third is a pane's whole strip, narrow enough that a tab goes in its +N menu:
					hover a name for its path, right-click a tab for its menu, and add tabs with New
					tab.
				</p>
			</div>
		</>
	)
}
