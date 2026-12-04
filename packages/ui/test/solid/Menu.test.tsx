import { fireEvent, render, screen } from '@solidjs/testing-library'
import { flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { Menu, type MenuItem } from '../../src/solid/Menu'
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
