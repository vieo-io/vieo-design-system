import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { ContextMenu, type MenuItem, type MenuPoint } from '../../src/solid/Menu'
import { Popover } from '../../src/solid/Popover'
import { settle } from '../settle'

const item = (label: string, disabled?: boolean): MenuItem => ({
	label,
	disabled,
	onSelect: vi.fn(),
})

/** A row that opens the menu where it is right-clicked, as an app would, passing the event as the point. */
function renderContextMenu(items: MenuItem[], returnFocus?: boolean) {
	const [at, setAt] = createSignal<MenuPoint>()
	const onClose = vi.fn(() => setAt(undefined))
	render(() => (
		<>
			<button
				type='button'
				onContextMenu={(event) => {
					event.preventDefault()
					setAt(event)
				}}
			>
				Row
			</button>
			<ContextMenu
				label='Row actions'
				items={items}
				at={at()}
				onClose={onClose}
				returnFocus={returnFocus}
			/>
		</>
	))
	const row = screen.getByRole('button', { name: 'Row' })
	const open = async (x: number, y: number) => {
		fireEvent.contextMenu(row, { clientX: x, clientY: y })
		await settle()
	}
	return { row, open, onClose, setAt }
}

describe('ContextMenu', () => {
	it('opens at the point it is given, focused on its first enabled item, and moves to a new point', async () => {
		// jsdom lays nothing out, so the viewport the menu keeps inside is given a size.
		vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1024)
		vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(768)
		const { row, open } = renderContextMenu([item('Cut', true), item('Copy')])
		row.focus()
		await open(120, 80)
		const menu = screen.getByRole('menu', { name: 'Row actions' })
		expect(document.activeElement?.textContent).toBe('Copy')
		expect([menu.style.left, menu.style.top]).toEqual(['120px', '80px'])

		await open(300, 200)
		expect(screen.getAllByRole('menu')).toHaveLength(1)
		expect([menu.style.left, menu.style.top]).toEqual(['300px', '200px'])
	})

	it('typing a letter moves to the next item starting with it, and Escape closes it and returns focus', async () => {
		const { row, open, onClose } = renderContextMenu([
			item('Copy'),
			item('Cancel'),
			item('Paste'),
		])
		row.focus()
		await open(10, 10)
		const menu = screen.getByRole('menu')
		fireEvent.keyDown(menu, { key: 'c' })
		expect(document.activeElement?.textContent).toBe('Cancel')
		fireEvent.keyDown(menu, { key: 'ArrowDown' })
		expect(document.activeElement?.textContent).toBe('Paste')
		fireEvent.keyDown(menu, { key: 'Escape' })
		flush()
		expect(onClose).toHaveBeenCalledTimes(1)
		expect(screen.queryByRole('menu')).toBeNull()
		expect(document.activeElement).toBe(row)
	})

	it('choosing an item runs it once, closes the menu, and returns focus', async () => {
		const items = [item('Copy'), item('Paste')]
		const { row, open, onClose } = renderContextMenu(items)
		row.focus()
		await open(10, 10)
		fireEvent.click(screen.getByRole('menuitem', { name: 'Paste' }))
		await settle()
		expect(items[1]?.onSelect).toHaveBeenCalledTimes(1)
		expect(onClose).toHaveBeenCalledTimes(1)
		expect(screen.queryByRole('menu')).toBeNull()
		expect(document.activeElement).toBe(row)
	})

	it('a click inside leaves it open and a click elsewhere asks to close it, leaving focus alone', async () => {
		const { row, open, onClose } = renderContextMenu([item('Copy'), item('Cut', true)])
		row.focus()
		await open(10, 10)
		fireEvent.pointerDown(screen.getByRole('menuitem', { name: 'Cut' }))
		flush()
		expect(onClose).not.toHaveBeenCalled()

		fireEvent.pointerDown(document.body)
		flush()
		expect(onClose).toHaveBeenCalledTimes(1)
		expect(screen.queryByRole('menu')).toBeNull()
		expect(document.activeElement).not.toBe(row)
	})

	it('stays closed until the app sets a point, and stays open until the app clears it', async () => {
		const [at, setAt] = createSignal<MenuPoint>()
		render(() => (
			<ContextMenu
				label='Actions'
				items={[item('Copy')]}
				at={at()}
				onClose={() => undefined}
			/>
		))
		expect(screen.queryByRole('menu')).toBeNull()
		setAt({ x: 5, y: 5 })
		await settle()
		fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
		flush()
		expect(screen.queryByRole('menu')).not.toBeNull()
	})
})

describe('ContextMenu with items from a signal', () => {
	it('opens on the first enabled item', async () => {
		const [items] = createSignal([item('Cut', true), item('Copy')])
		const [at, setAt] = createSignal<MenuPoint>()
		render(() => (
			<ContextMenu
				label='Row actions'
				items={items()}
				at={at()}
				onClose={() => setAt(undefined)}
			/>
		))
		setAt({ x: 10, y: 10 })
		await settle()
		expect(document.activeElement?.textContent).toBe('Copy')
	})
})

describe('ContextMenu in a Popover', () => {
	function renderInPopover(passTarget: boolean) {
		const [at, setAt] = createSignal<MenuPoint>()
		render(() => (
			<>
				<Popover
					label='Details'
					trigger={(trigger) => <button {...trigger}>Details</button>}
				>
					<button
						type='button'
						onContextMenu={(event) => {
							event.preventDefault()
							setAt(passTarget ? event : { x: event.clientX, y: event.clientY })
						}}
					>
						Row
					</button>
				</Popover>
				<ContextMenu
					label='Row actions'
					items={[item('Rename')]}
					at={at()}
					onClose={() => setAt(undefined)}
				/>
			</>
		))
		fireEvent.click(screen.getByRole('button', { name: 'Details' }))
		flush()
		fireEvent.contextMenu(screen.getByRole('button', { name: 'Row' }), {
			clientX: 4,
			clientY: 4,
		})
		flush()
		fireEvent.pointerDown(screen.getByRole('menuitem', { name: 'Rename' }))
		flush()
	}

	it('a click in a menu opened from a row in the popover keeps the popover open', () => {
		renderInPopover(true)
		expect(screen.queryByRole('dialog', { name: 'Details' })).not.toBeNull()

		fireEvent.pointerDown(document.body)
		flush()
		expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull()
	})

	it('without the target the popover counts the menu as outside', () => {
		renderInPopover(false)
		expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull()
	})
})

describe('ContextMenu at a point that moves', () => {
	it.each([
		['a wheel turned over the page', () => fireEvent.wheel(document.body), 1],
		['a wheel turned over the menu', () => fireEvent.wheel(screen.getByRole('menu')), 0],
		['a touch moved on the page', () => fireEvent.touchMove(document.body), 1],
		['a resized window', () => fireEvent(window, new Event('resize')), 1],
		['a scroll of the page', () => fireEvent.scroll(window), 0],
	])('%s', async (_case, move, closes) => {
		const { row, open, onClose } = renderContextMenu([item('Copy')])
		row.focus()
		await open(10, 10)
		move()
		expect(onClose).toHaveBeenCalledTimes(closes)
	})

	it('with returnFocus off, a choice leaves focus where the item put it', async () => {
		const field = document.createElement('input')
		document.body.append(field)
		const { row, open } = renderContextMenu(
			[{ label: 'Rename', onSelect: () => field.focus() }],
			false,
		)
		row.focus()
		await open(10, 10)
		fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }))
		await settle()
		expect(document.activeElement).toBe(field)
		field.remove()
	})
})

describe('ContextMenu id', () => {
	it('puts its id on the list', async () => {
		const [at, setAt] = createSignal<MenuPoint>()
		render(() => (
			<ContextMenu
				id='card-menu'
				label='Card actions'
				items={[item('Rename')]}
				at={at()}
				onClose={() => setAt(undefined)}
			/>
		))
		setAt({ x: 10, y: 10 })
		await settle()
		expect(screen.getByRole('menu', { name: 'Card actions' }).id).toBe('card-menu')
	})
})
