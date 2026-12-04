import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush, onCleanup } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { Icon } from '../../src/solid/Icon'
import { Tree, type TreeNode, type TreeProps } from '../../src/solid/Tree'

const NODES: TreeNode[] = [
	{
		id: 'notes',
		label: 'Notes',
		children: [
			{ id: 'plans', label: 'Plans' },
			{
				id: 'calls',
				label: 'Calls',
				children: [{ id: 'standup', label: 'Standup' }],
			},
		],
	},
	{ id: 'tracker', label: 'Tracker' },
	{ id: 'transcripts', label: 'Transcripts' },
]

function renderTree(initial: string[] = [], current = 'plans') {
	const [expanded, setExpanded] = createSignal(initial)
	const onOpen = vi.fn()
	render(() => (
		<Tree
			label='Pages'
			nodes={NODES}
			expanded={expanded()}
			onExpandedChange={(id, open) =>
				setExpanded((ids) => (open ? [...ids, id] : ids.filter((other) => other !== id)))
			}
			current={current}
			onOpen={onOpen}
		/>
	))
	const item = (name: string) => screen.getByRole('treeitem', { name })
	const press = (key: string) => {
		fireEvent.keyDown(document.activeElement as Element, { key })
		flush()
	}
	return { expanded, item, onOpen, press }
}

describe('Tree', () => {
	it('up, down, right, and left move through rows and open and close folders', () => {
		const { expanded, item, press } = renderTree()
		item('Notes').focus()
		press('ArrowRight')
		expect(expanded(), 'right opens a closed folder').toEqual(['notes'])
		expect(document.activeElement).toBe(item('Notes'))
		press('ArrowRight')
		expect(document.activeElement, 'right on an open folder goes to its first child').toBe(
			item('Plans'),
		)
		press('ArrowDown')
		expect(document.activeElement).toBe(item('Calls'))
		press('ArrowDown')
		expect(document.activeElement, 'down skips the closed folder’s children').toBe(
			item('Tracker'),
		)
		press('ArrowUp')
		press('ArrowLeft')
		expect(document.activeElement, 'left on a closed child goes to its parent').toBe(
			item('Notes'),
		)
		press('ArrowLeft')
		expect(expanded(), 'left closes an open folder').toEqual([])
		press('End')
		expect(document.activeElement).toBe(item('Transcripts'))
		press('Home')
		expect(document.activeElement).toBe(item('Notes'))
	})

	it('the open page is aria-current and closed folders hide their children from the tree', () => {
		const { item } = renderTree(['notes'])
		expect(item('Plans').getAttribute('aria-current')).toBe('page')
		expect(item('Calls').getAttribute('aria-expanded')).toBe('false')
		expect(screen.queryByRole('treeitem', { name: 'Standup' })).toBeNull()
		expect(item('Notes').getAttribute('aria-expanded')).toBe('true')
		expect(item('Calls').getAttribute('aria-level')).toBe('2')
		expect(item('Tracker').hasAttribute('aria-expanded'), 'a leaf has no expanded state').toBe(
			false,
		)
		const stops = screen.getAllByRole('treeitem').filter((row) => row.tabIndex === 0)
		expect(stops, 'the open page is the one tab stop').toEqual([item('Plans')])
	})

	it('typing a letter moves to the next visible row starting with it', () => {
		const { item, onOpen, press } = renderTree(['notes'])
		item('Notes').focus()
		press('t')
		expect(document.activeElement).toBe(item('Tracker'))
		press('t')
		expect(document.activeElement).toBe(item('Transcripts'))
		press('c')
		expect(document.activeElement, 'wraps round to a row above').toBe(item('Calls'))
		press('s')
		expect(document.activeElement, 'Standup is inside a closed folder, so focus stays').toBe(
			item('Calls'),
		)
		press('Enter')
		expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'calls' }))
	})

	it('clicking a row opens it and makes it the tab stop', () => {
		const { item, onOpen } = renderTree()
		fireEvent.click(item('Tracker'))
		flush()
		expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'tracker' }))
		expect(item('Tracker').tabIndex).toBe(0)
	})

	it('the twisty opens a folder without opening its page', () => {
		const { expanded, item, onOpen } = renderTree()
		fireEvent.click(item('Notes').querySelector('.vds-tree__twisty') as Element)
		flush()
		expect(expanded()).toEqual(['notes'])
		expect(onOpen).not.toHaveBeenCalled()
	})

	it('Space opens the row, as Enter does', () => {
		const { item, onOpen, press } = renderTree()
		item('Notes').focus()
		press(' ')
		expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'notes' }))
	})

	it('a letter with Ctrl held is left to the browser', () => {
		const { item } = renderTree()
		item('Notes').focus()
		const event = fireEvent.keyDown(item('Notes'), { key: 't', ctrlKey: true })
		expect(document.activeElement).toBe(item('Notes'))
		expect(event, 'not cancelled').toBe(true)
	})

	it('when the current page is inside a closed folder, the first row is the tab stop', () => {
		renderTree([], 'standup')
		const stops = screen.getAllByRole('treeitem').filter((row) => row.tabIndex === 0)
		expect(stops.map((row) => row.textContent)).toEqual(['Notes'])
	})

	it('Right on a page does nothing', () => {
		const { expanded, item, press } = renderTree()
		item('Tracker').focus()
		press('ArrowRight')
		expect(expanded()).toEqual([])
		expect(document.activeElement).toBe(item('Tracker'))
	})

	it('a row with a count is named by its label and the count', () => {
		render(() => (
			<Tree
				label='Pages'
				nodes={[{ id: 'plans', label: 'Plans', end: '12' }]}
				expanded={[]}
				onExpandedChange={() => {}}
				onOpen={() => {}}
			/>
		))
		expect(screen.getByRole('treeitem', { name: 'Plans 12' }).textContent).toBe('Plans 12')
	})

	it('a row with a meta line and a stacked end is named by its label, the meta, and the end', () => {
		renderRows([
			{
				id: 'chat',
				label: 'Fix the build',
				meta: 'llt-build-fix',
				end: (
					<>
						<span>2m</span>
						<Icon name='sparkle' />
					</>
				),
			},
		])
		const row = screen.getByRole('treeitem', { name: 'Fix the build llt-build-fix 2m' })
		expect(row.querySelector('.vds-tree__meta')?.textContent).toBe('llt-build-fix')
	})

	it('an unread row is described as unread', () => {
		renderRows([{ id: 'chat', label: 'Fix the build', meta: 'llt-build-fix', unread: true }])
		const row = screen.getByRole('treeitem', { name: 'Fix the build llt-build-fix' })
		const description = document.getElementById(row.getAttribute('aria-describedby') ?? '')
		expect(description?.textContent).toBe('Unread')
		expect(description?.hidden).toBe(true)
		expect(row.hasAttribute('data-unread')).toBe(true)
	})

	it('a read row has no description', () => {
		renderRows([{ id: 'plans', label: 'Plans', end: '12' }])
		const row = screen.getByRole('treeitem', { name: 'Plans 12' })
		expect(row.hasAttribute('aria-describedby')).toBe(false)
		expect(row.hasAttribute('data-unread')).toBe(false)
		expect(row.querySelector('.vds-tree__meta')).toBeNull()
	})
})

function renderRows(nodes: TreeNode[]) {
	render(() => (
		<Tree
			label='Chats'
			nodes={nodes}
			expanded={[]}
			onExpandedChange={() => {}}
			onOpen={() => {}}
		/>
	))
}

type Page = { path: string }

const PAGES: TreeNode<Page>[] = [
	{ id: 'folder:Home', label: 'Home', expandable: true, data: { path: 'Home' } },
	{ id: 'page:x/Row 00.md', label: 'Row 00', meta: 'Today', data: { path: 'x/Row 00.md' } },
	{ id: 'page:Locked', label: 'Locked', disabled: true, data: { path: 'Locked' } },
	{ id: 'page:Later', label: 'Later', data: { path: 'Later' } },
]

/** A tree of `PAGES` whose expansion follows its own calls, with `extra` over the props. */
function renderPages(extra: Partial<TreeProps<Page>> = {}, initial: string[] = []) {
	const [expanded, setExpanded] = createSignal(initial)
	const onExpandedChange = vi.fn((id: string, open: boolean) =>
		setExpanded((ids) => (open ? [...ids, id] : ids.filter((other) => other !== id))),
	)
	const onOpen = vi.fn()
	render(() => (
		<Tree<Page>
			label='Pages'
			nodes={PAGES}
			expanded={expanded()}
			onExpandedChange={onExpandedChange}
			onOpen={onOpen}
			{...extra}
		/>
	))
	const item = (name: string) => screen.getByRole('treeitem', { name })
	return { item, onExpandedChange, onOpen }
}

describe('Tree for an app sidebar', () => {
	it("spreads rowProps on each row beside the tree's own handlers, with the node's data", () => {
		const refs: HTMLElement[] = []
		const menu = vi.fn()
		const { item, onOpen } = renderPages({
			rowProps: (node) => ({
				ref: (element) => refs.push(element),
				class: 'tree-row',
				title: node().data?.path,
				'data-path': node().data?.path,
				onContextMenu: () => menu(node().data?.path),
				onClick: () => menu('clicked'),
			}),
		})
		const row = item('Row 00 Today')
		expect(refs).toEqual(screen.getAllByRole('treeitem'))
		expect(row.className).toBe('vds-tree__item tree-row')
		expect([row.title, row.dataset.path]).toEqual(['x/Row 00.md', 'x/Row 00.md'])
		fireEvent.contextMenu(row)
		fireEvent.click(row)
		expect(menu.mock.calls).toEqual([['x/Row 00.md'], ['clicked']])
		expect(onOpen).toHaveBeenCalledWith(
			expect.objectContaining({ data: { path: 'x/Row 00.md' } }),
		)
	})

	it('keeps each row, its focus, and what rowProps made when the app passes fresh nodes', () => {
		const [nodes, setNodes] = createSignal(PAGES)
		const made = vi.fn()
		const gone = vi.fn()
		render(() => (
			<Tree<Page>
				label='Pages'
				nodes={nodes()}
				expanded={[]}
				onExpandedChange={() => {}}
				onOpen={() => {}}
				rowProps={(node) => {
					made()
					onCleanup(gone)
					return {
						get title() {
							return node().label
						},
					}
				}}
			/>
		))
		const row = screen.getByRole('treeitem', { name: 'Later' })
		row.focus()
		setNodes(
			PAGES.map((node) => ({ ...node, label: node.label === 'Later' ? 'Soon' : node.label })),
		)
		flush()
		expect(screen.getByRole('treeitem', { name: 'Soon' })).toBe(row)
		expect(document.activeElement).toBe(row)
		expect(row.title).toBe('Soon')
		expect(made).toHaveBeenCalledTimes(4)

		setNodes(PAGES.slice(0, 3))
		flush()
		expect(gone).toHaveBeenCalledTimes(1)
	})

	it('names a row whose id holds a space by its label and meta', () => {
		const { item } = renderPages()
		expect(item('Row 00 Today').id).not.toMatch(/\s/)
	})

	it('an expandable node with no children is a folder, and opens to an empty group', () => {
		const { item, onExpandedChange } = renderPages()
		const home = item('Home')
		expect(home.getAttribute('aria-expanded')).toBe('false')
		expect(home.querySelector('.vds-tree__twisty svg')).not.toBeNull()
		home.focus()
		fireEvent.keyDown(home, { key: 'ArrowRight' })
		flush()
		expect(onExpandedChange).toHaveBeenCalledWith('folder:Home', true)
		expect(home.getAttribute('aria-expanded')).toBe('true')
		const group = document.getElementById(home.getAttribute('aria-owns') ?? '')
		expect(group?.getAttribute('role')).toBe('group')
	})

	it('Alt-click on a twisty or a folder row asks for a deep change, and a plain twisty click a shallow one', () => {
		const { item, onExpandedChange, onOpen } = renderPages()
		const twisty = () => item('Home').querySelector('.vds-tree__twisty') as Element
		fireEvent.click(twisty(), { altKey: true })
		flush()
		fireEvent.click(twisty())
		flush()
		fireEvent.click(item('Home'), { altKey: true })
		flush()
		expect(onExpandedChange.mock.calls).toEqual([
			['folder:Home', true, { deep: true }],
			['folder:Home', false, { deep: false }],
			['folder:Home', true, { deep: true }],
		])
		expect(onOpen).not.toHaveBeenCalled()
	})

	it('draws before first in the tree and first in each open group', () => {
		renderPages(
			{
				before: (parent, level) => (
					<div>
						New folder in {parent ?? 'the root'} at {level}
					</div>
				),
			},
			['folder:Home'],
		)
		const tree = screen.getByRole('tree')
		expect(tree.firstElementChild?.textContent).toBe('New folder in the root at 1')
		const group = tree.querySelector('.vds-tree__group')
		expect(group?.firstElementChild?.textContent).toBe('New folder in folder:Home at 2')
	})

	it("draws trailing beside the label, joining the row's name after it, and iconClass on the icon", () => {
		renderRows([
			{
				id: 'plans',
				label: 'Plans',
				icon: 'folder',
				iconClass: 'kind-log',
				trailing: <b>Shared</b>,
			},
		])
		const row = screen.getByRole('treeitem', { name: 'Plans Shared' })
		expect(row.querySelector('.vds-tree__line .vds-tree__trailing')?.textContent).toBe('Shared')
		expect(row.querySelector('.vds-tree__line')?.textContent, 'spaced as the name is').toBe(
			'Plans Shared',
		)
		expect(row.querySelector('.vds-tree__icon')?.classList.contains('kind-log')).toBe(true)
	})

	it('a disabled row does not open, is marked disabled, and type-ahead passes over it', () => {
		const { item, onOpen } = renderPages()
		const locked = item('Locked')
		expect(locked.getAttribute('aria-disabled')).toBe('true')
		fireEvent.click(locked)
		fireEvent.keyDown(locked, { key: 'Enter' })
		expect(onOpen).not.toHaveBeenCalled()

		item('Home').focus()
		fireEvent.keyDown(item('Home'), { key: 'l' })
		expect(document.activeElement).toBe(item('Later'))
		fireEvent.keyDown(item('Later'), { key: 'ArrowUp' })
		expect(document.activeElement, 'arrows still reach it').toBe(locked)
	})

	it('wraps each row and its group in a branch that has no role of its own', () => {
		const { item } = renderPages({}, ['folder:Home'])
		const branch = item('Home').parentElement
		expect(branch?.className).toBe('vds-tree__branch')
		expect(branch?.getAttribute('role')).toBe('none')
		expect(branch?.querySelector(':scope > .vds-tree__group')).not.toBeNull()
	})

	it('a click among the actions does not open the row', () => {
		const { onOpen } = renderPages({
			actions: (node) => <button type='button'>More for {node.label}</button>,
		})
		fireEvent.click(screen.getByRole('button', { name: 'More for Later' }))
		expect(onOpen).not.toHaveBeenCalled()
	})

	it('marks the current row with the aria-current it is given', () => {
		const { item } = renderPages({ current: 'page:Later', currentKind: 'true' })
		expect(item('Later').getAttribute('aria-current')).toBe('true')
	})
})
