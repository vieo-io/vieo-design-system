import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { ContextMenu, Menu, type MenuItem, type MenuProps } from '../../src/solid/Menu'
import { SegmentedControl } from '../../src/solid/SegmentedControl'
import { stubMedia } from '../media'
import { settle } from '../settle'

function renderMenu(items: MenuItem[]) {
	render(() => (
		<Menu
			label='Actions'
			items={items}
			trigger={(trigger) => <button {...trigger}>Actions</button>}
		/>
	))
	const trigger = screen.getByRole('button', { name: 'Actions' })
	trigger.focus()
	fireEvent.click(trigger)
	flush()
	return trigger
}

const item = (label: string, disabled?: boolean): MenuItem => ({
	label,
	disabled,
	onSelect: vi.fn(),
})

describe('Menu', () => {
	it('marks only the item that completes the work as a success', () => {
		renderMenu([item('Rename'), { ...item('Finish'), success: true }])
		const marked = screen
			.getAllByRole('menuitem')
			.filter((row) => row.classList.contains('vds-menu__item--success'))
		expect(marked.map((row) => row.textContent)).toEqual(['Finish'])
	})

	it('typing a letter moves to the next item starting with it, and Escape returns focus to the trigger', () => {
		const trigger = renderMenu([item('Copy'), item('Cut', true), item('Cancel'), item('Paste')])
		expect(document.activeElement?.textContent).toBe('Copy')
		const menu = screen.getByRole('menu')
		fireEvent.keyDown(menu, { key: 'c' })
		expect(document.activeElement?.textContent).toBe('Cancel')
		fireEvent.keyDown(menu, { key: 'c' })
		expect(document.activeElement?.textContent).toBe('Copy')
		fireEvent.keyDown(menu, { key: 'Escape' })
		flush()
		expect(screen.queryByRole('menu')).toBeNull()
		expect(document.activeElement).toBe(trigger)
		expect(trigger.getAttribute('aria-expanded')).toBe('false')
	})

	it('choosing an item runs it once, closes the menu, and returns focus to the trigger', async () => {
		const items = [item('Copy'), item('Paste')]
		const trigger = renderMenu(items)
		fireEvent.click(screen.getByRole('menuitem', { name: 'Paste' }))
		await settle()
		expect(items[1]?.onSelect).toHaveBeenCalledTimes(1)
		expect(screen.queryByRole('menu')).toBeNull()
		expect(document.activeElement).toBe(trigger)
	})

	it('a disabled item does nothing when clicked', () => {
		const items = [item('Copy', true)]
		renderMenu(items)
		fireEvent.click(screen.getByRole('menuitem', { name: 'Copy' }))
		flush()
		expect(items[0]?.onSelect).not.toHaveBeenCalled()
		expect(screen.getByRole('menu')).toBeTruthy()
	})

	it('a click outside closes the menu', () => {
		renderMenu([item('Copy')])
		fireEvent.pointerDown(document.body)
		flush()
		expect(screen.queryByRole('menu')).toBeNull()
	})

	it('Space runs the focused item', async () => {
		const copy = item('Copy')
		renderMenu([copy])
		fireEvent.keyDown(screen.getByRole('menu'), { key: ' ' })
		await settle()
		expect(copy.onSelect).toHaveBeenCalledTimes(1)
	})

	it('an item can carry a second line, and something of its own in place of the icon', () => {
		renderMenu([
			{
				label: 'Vieo Base',
				description: 'Notes and pages',
				icon: 'home',
				leading: () => <i data-testid='mark' />,
				onSelect: () => {},
			},
		])
		const entry = screen.getByRole('menuitem')
		expect(entry.textContent).toBe('Vieo BaseNotes and pages')
		expect(screen.getByTestId('mark')).toBeTruthy()
		expect(entry.querySelectorAll('svg')).toHaveLength(0)
	})

	it('an item with checked set is a radio item, and only the checked one is marked', () => {
		renderMenu([
			{ ...item('Notes'), checked: true },
			{ ...item('Plans'), checked: false },
			item('Settings'),
		])
		expect(
			screen.getByRole('menuitemradio', { name: 'Notes' }).getAttribute('aria-checked'),
		).toBe('true')
		expect(
			screen.getByRole('menuitemradio', { name: 'Plans' }).getAttribute('aria-checked'),
		).toBe('false')
		expect(
			screen.getByRole('menuitem', { name: 'Settings' }).hasAttribute('aria-checked'),
		).toBe(false)
	})

	it('an item with toggled set is a checkbox item, marked while it is on, and the arrow keys reach it', () => {
		renderMenu([
			{ ...item('Notes'), checked: true },
			{ ...item('Show sub-issues'), toggled: true },
			{ ...item('Show empty groups'), toggled: false },
		])
		const on = screen.getByRole('menuitemcheckbox', { name: 'Show sub-issues' })
		const off = screen.getByRole('menuitemcheckbox', { name: 'Show empty groups' })
		expect(on.getAttribute('aria-checked')).toBe('true')
		expect(on.querySelector('.vds-menu__check')).not.toBeNull()
		expect(off.getAttribute('aria-checked')).toBe('false')
		expect(off.querySelector('.vds-menu__check')).toBeNull()
		fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' })
		expect(document.activeElement).toBe(on)
	})

	it('items that share a section sit in a group under its heading, and arrow keys cross from one group to the next', () => {
		renderMenu([
			{ ...item('Notes'), section: 'Yours', checked: true },
			{ ...item('Plans'), section: 'Shared with you', checked: false },
			{ ...item('Team'), section: 'Shared with you', checked: false },
		])
		const shared = screen.getByRole('group', { name: 'Shared with you' })
		expect(
			[...shared.querySelectorAll('[role=menuitemradio]')].map((row) => row.textContent),
		).toEqual(['Plans', 'Team'])
		expect(screen.getAllByText('Shared with you')).toHaveLength(1)
		fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' })
		expect(document.activeElement?.textContent).toBe('Plans')
	})
})

/** A menu over `items`, with `extra` over its props, opened from its trigger. */
function openMenu(items: MenuItem[], extra: Partial<MenuProps> = {}) {
	render(() => (
		<Menu
			label='Actions'
			items={items}
			trigger={(trigger) => <button {...trigger}>Actions</button>}
			{...extra}
		/>
	))
	const trigger = screen.getByRole('button', { name: 'Actions' })
	trigger.focus()
	fireEvent.click(trigger)
	flush()
	return trigger
}

describe('Menu for an app shell', () => {
	const moveTo = () => ({
		label: 'Move to',
		items: [item('Home'), item('Archive')],
	})

	it('a submenu opens on hover with focus left on its item, and a plain item closes it', () => {
		openMenu([item('Rename'), moveTo(), item('Delete')])
		const parent = screen.getByRole('menuitem', { name: 'Move to' })
		expect(parent.getAttribute('aria-haspopup')).toBe('menu')
		fireEvent.pointerEnter(parent)
		flush()
		const submenu = screen.getByRole('menu', { name: 'Move to' })
		expect(parent.getAttribute('aria-expanded')).toBe('true')
		expect(parent.getAttribute('aria-controls')).toBe(submenu.id)
		expect(document.activeElement?.textContent).toBe('Rename')

		fireEvent.pointerEnter(screen.getByRole('menuitem', { name: 'Delete' }))
		flush()
		expect(screen.queryByRole('menu', { name: 'Move to' })).toBeNull()
		expect(parent.getAttribute('aria-expanded')).toBe('false')
	})

	it('the Right arrow opens a submenu on its first item, and the Left arrow and Escape go back to its item', () => {
		openMenu([moveTo(), item('Delete')])
		const parent = screen.getByRole('menuitem', { name: 'Move to' })
		fireEvent.keyDown(parent, { key: 'ArrowRight' })
		flush()
		expect(document.activeElement?.textContent).toBe('Home')
		fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' })
		expect(document.activeElement?.textContent).toBe('Archive')
		fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowLeft' })
		flush()
		expect(screen.queryByRole('menu', { name: 'Move to' })).toBeNull()
		expect(document.activeElement).toBe(parent)

		fireEvent.keyDown(parent, { key: 'Enter' })
		flush()
		fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
		flush()
		expect(screen.queryByRole('menu', { name: 'Move to' })).toBeNull()
		expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy()
		expect(document.activeElement).toBe(parent)
	})

	it("a submenu's item runs once and closes every menu, and a press inside the submenu closes nothing", async () => {
		const items = [moveTo()]
		const trigger = openMenu(items)
		fireEvent.click(screen.getByRole('menuitem', { name: 'Move to' }))
		flush()
		const archive = screen.getByRole('menuitem', { name: 'Archive' })
		fireEvent.pointerDown(archive)
		flush()
		expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy()
		fireEvent.click(archive)
		await settle()
		expect(items[0]?.items?.[1]?.onSelect).toHaveBeenCalledTimes(1)
		expect(screen.queryByRole('menu')).toBeNull()
		expect(document.activeElement).toBe(trigger)
	})

	it('an item with keepOpen runs and leaves the menu open, focused where it was', async () => {
		const toggle = { ...item('Show archived'), keepOpen: true }
		openMenu([item('Rename'), toggle])
		const row = screen.getByRole('menuitem', { name: 'Show archived' })
		row.focus()
		fireEvent.keyDown(row, { key: 'Enter' })
		await settle()
		expect(toggle.onSelect).toHaveBeenCalledTimes(1)
		expect(screen.getByRole('menu')).toBeTruthy()
		expect(document.activeElement).toBe(row)
	})

	it('draws a title on an item, and a rule above one with separator', () => {
		openMenu([
			item('Rename'),
			{ ...item('Delete'), separator: true, title: 'Moves it to the bin' },
		])
		const remove = screen.getByRole('menuitem', { name: 'Delete' })
		expect(remove.title).toBe('Moves it to the bin')
		expect(remove.previousElementSibling?.tagName).toBe('HR')
		expect(screen.getAllByRole('separator')).toHaveLength(1)
	})

	it('draws a header and a footer around the items, where a press and the typed keys stay theirs', () => {
		openMenu([item('Copy'), item('Cut')], {
			header: <input aria-label='Filter' />,
			footer: <span>2 actions</span>,
		})
		const menu = screen.getByRole('menu', { name: 'Actions' })
		const frame = menu.parentElement as HTMLElement
		expect([...frame.children].map((child) => child.className)).toEqual([
			'vds-menu__header',
			'vds-menu__items',
			'vds-menu__footer',
		])
		expect(frame.classList.contains('vds-menu')).toBe(true)
		const filter = screen.getByRole('textbox', { name: 'Filter' })
		fireEvent.pointerDown(filter)
		filter.focus()
		fireEvent.keyDown(filter, { key: 'c' })
		fireEvent.keyDown(filter, { key: 'Tab' })
		flush()
		expect(document.activeElement).toBe(filter)
		fireEvent.keyDown(filter, { key: 'Escape' })
		flush()
		expect(screen.queryByRole('menu')).toBeNull()
	})

	it('opens and closes when the app says, and asks through onOpenChange', () => {
		const [open, setOpen] = createSignal(true)
		const onOpenChange = vi.fn()
		render(() => (
			<Menu
				label='Actions'
				items={[item('Copy')]}
				open={open()}
				onOpenChange={onOpenChange}
				trigger={(trigger) => <button {...trigger}>Actions</button>}
			/>
		))
		flush()
		expect(screen.getByRole('menu')).toBeTruthy()
		fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
		flush()
		expect(onOpenChange).toHaveBeenCalledWith(false)
		expect(screen.getByRole('menu'), 'open until the app closes it').toBeTruthy()
		setOpen(false)
		flush()
		expect(screen.queryByRole('menu')).toBeNull()
		fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
		expect(onOpenChange).toHaveBeenLastCalledWith(true)
	})

	it('takes its items from a signal, opening on the first and into a submenu', () => {
		const [items] = createSignal([moveTo(), item('Delete')])
		render(() => (
			<Menu
				label='Actions'
				items={items()}
				trigger={(trigger) => <button {...trigger}>Actions</button>}
			/>
		))
		fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
		flush()
		fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Move to' }), { key: 'ArrowRight' })
		flush()
		expect(document.activeElement?.textContent).toBe('Home')
	})

	it('with returnFocus off, a choice leaves focus where the item put it', async () => {
		const field = document.createElement('input')
		document.body.append(field)
		const trigger = openMenu([{ label: 'Rename', onSelect: () => field.focus() }], {
			returnFocus: false,
		})
		fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }))
		await settle()
		expect(document.activeElement).toBe(field)
		expect(document.activeElement).not.toBe(trigger)
		field.remove()
	})

	it.each([
		['a tap', 'touch', 0],
		['a mouse press', 'mouse', 1],
	])(
		'%s outside closes the menu, and only a mouse click reaches what is under it',
		(_case, pointerType, clicks) => {
			const under = vi.fn()
			render(() => (
				<button type='button' onClick={under}>
					Under
				</button>
			))
			openMenu([item('Copy')])
			const button = screen.getByRole('button', { name: 'Under' })
			fireEvent.pointerDown(button, { pointerType })
			flush()
			fireEvent.click(button)
			expect(screen.queryByRole('menu')).toBeNull()
			expect(under).toHaveBeenCalledTimes(clicks)
		},
	)
})

describe('Menu ids', () => {
	it('puts the menu id on its list and an item id on its row, for the trigger to name', () => {
		const trigger = openMenu(
			[{ ...item('Finished chats'), id: 'open-history' }, item('Stats')],
			{
				id: 'sidebar-more-items',
			},
		)
		const menu = screen.getByRole('menu')
		expect(menu.id).toBe('sidebar-more-items')
		expect(trigger.getAttribute('aria-controls')).toBe('sidebar-more-items')
		expect(screen.getByRole('menuitem', { name: 'Finished chats' }).id).toBe('open-history')
	})
})

describe('Menu with a control row', () => {
	/** A menu with a View mode row between Rename and Delete, holding a segmented control. */
	function openWithControl() {
		const [mode, setMode] = createSignal('chat')
		const rename = item('Rename')
		const remove = item('Delete')
		openMenu([
			rename,
			{
				id: 'view-mode-row',
				label: 'View mode',
				icon: 'eye',
				control: () => (
					<SegmentedControl
						label='View mode'
						value={mode()}
						onChange={setMode}
						options={[
							{ value: 'chat', label: 'Chat' },
							{ value: 'terminal', label: 'Terminal' },
						]}
					/>
				),
			},
			remove,
		])
		return { mode, rename, remove }
	}

	it('draws the row as a menu item named by its label, holding the control', () => {
		openWithControl()
		const row = screen.getByRole('menuitem', { name: 'View mode' })
		expect(row.id).toBe('view-mode-row')
		expect(row.className).toBe('vds-menu__control')
		expect(row.textContent).toContain('View mode')
		expect(row.querySelector('svg')?.dataset.icon).toBe('eye')
		expect(row.contains(screen.getByRole('radiogroup', { name: 'View mode' }))).toBe(true)
		expect(screen.getAllByRole('menuitem').map((each) => each.id || each.textContent)).toEqual([
			'Rename',
			'view-mode-row',
			'Delete',
		])
	})

	it('Up and Down move into and out of the control, and its own keys work it while the menu stays open', () => {
		const { mode, rename, remove } = openWithControl()
		const radio = (name: string) => screen.getByRole('radio', { name })
		expect(document.activeElement?.textContent).toBe('Rename')
		fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' })
		expect(document.activeElement).toBe(radio('Chat'))

		fireEvent.keyDown(radio('Chat'), { key: 'ArrowRight' })
		flush()
		expect(mode()).toBe('terminal')
		expect(document.activeElement).toBe(radio('Terminal'))
		fireEvent.keyDown(radio('Terminal'), { key: 'Enter' })
		fireEvent.keyDown(radio('Terminal'), { key: 't' })
		flush()
		expect(screen.getByRole('menu')).toBeTruthy()
		expect(document.activeElement).toBe(radio('Terminal'))

		fireEvent.keyDown(radio('Terminal'), { key: 'ArrowDown' })
		flush()
		expect(mode(), 'Down leaves the control as it was').toBe('terminal')
		expect(document.activeElement?.textContent).toBe('Delete')
		fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowUp' })
		expect(document.activeElement).toBe(radio('Terminal'))
		fireEvent.keyDown(radio('Terminal'), { key: 'ArrowUp' })
		expect(document.activeElement?.textContent).toBe('Rename')

		fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' })
		fireEvent.keyDown(radio('Terminal'), { key: 'Escape' })
		flush()
		expect(screen.queryByRole('menu')).toBeNull()
		expect(rename.onSelect).not.toHaveBeenCalled()
		expect(remove.onSelect).not.toHaveBeenCalled()
	})

	it('a click in the control works it and leaves the menu open', () => {
		const { mode } = openWithControl()
		fireEvent.click(screen.getByRole('radio', { name: 'Terminal' }))
		flush()
		expect(mode()).toBe('terminal')
		expect(screen.getByRole('menu')).toBeTruthy()
	})
})

describe('Menu on a phone', () => {
	const menuItems = () => [item('Copy'), { label: 'Share', items: [item('Link')] }]

	it('rises from the bottom edge as a sheet, and so does its submenu', async () => {
		stubMedia(true)
		renderMenu(menuItems())
		fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' })
		fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowRight' })
		await settle()
		const [menu, submenu] = screen.getAllByRole('menu')
		expect(menu?.dataset.sheet).toBe('')
		expect(menu?.style.left).toBe('')
		expect(submenu?.dataset.sheet).toBe('')
	})

	it('a context menu rises as a sheet too', async () => {
		stubMedia(true)
		render(() => (
			<ContextMenu at={{ x: 40, y: 40 }} label='Row' items={menuItems()} onClose={() => {}} />
		))
		await settle()
		expect(screen.getByRole('menu').dataset.sheet).toBe('')
	})

	it('turns into a sheet and back as the window crosses a phone width, and stops listening once closed', async () => {
		const listeners = new Set<() => void>()
		const media = { matches: false }
		window.matchMedia = () =>
			({
				get matches() {
					return media.matches
				},
				addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
				removeEventListener: (_type: string, listener: () => void) =>
					listeners.delete(listener),
			}) as unknown as MediaQueryList
		const resize = async (phone: boolean) => {
			media.matches = phone
			for (const listener of [...listeners]) listener()
			await settle()
		}
		const trigger = renderMenu(menuItems())
		await settle()
		const menu = screen.getByRole('menu')
		await resize(true)
		expect(menu.dataset.sheet).toBe('')
		expect(menu.style.left).toBe('')
		await resize(false)
		expect(menu.dataset.sheet).toBeUndefined()
		expect(menu.style.left).toMatch(/px$/)
		fireEvent.click(trigger)
		flush()
		expect(screen.queryByRole('menu')).toBeNull()
		expect(listeners.size).toBe(0)
	})

	it('sits beside its trigger wider than a phone', async () => {
		stubMedia(false)
		renderMenu(menuItems())
		await settle()
		const menu = screen.getByRole('menu')
		expect(menu.dataset.sheet).toBeUndefined()
		expect(menu.style.left).toMatch(/px$/)
	})
})
