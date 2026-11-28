import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { SettingItem } from '../../src/core/settingsSearch'
import { SettingsSearch } from '../../src/react/settingsSearch'

const ITEMS: SettingItem[] = [
	{ id: 'text-size', title: 'Text size', section: 'look', sectionTitle: 'Appearance' },
	{ id: 'text-colour', title: 'Text colour', section: 'look', sectionTitle: 'Appearance' },
	{
		id: 'hibernate',
		title: 'Hibernate idle chats',
		section: 'sessions',
		sectionTitle: 'Sessions',
	},
]

afterEach(cleanup)

function search(onOpen = vi.fn()) {
	render(
		<>
			<input aria-label='Elsewhere' />
			<SettingsSearch items={ITEMS} onOpen={onOpen}>
				<nav>Sections</nav>
			</SettingsSearch>
		</>,
	)
	return { box: screen.getByRole('combobox', { name: 'Search settings' }), onOpen }
}

it('shows its children while empty, and each result with its section while it holds text', () => {
	const { box } = search()
	expect(screen.getByText('Sections')).toBeTruthy()
	fireEvent.change(box, { target: { value: 'text' } })
	expect(screen.queryByText('Sections')).toBeNull()
	expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
		'Text sizeAppearance',
		'Text colourAppearance',
	])
	fireEvent.change(box, { target: { value: 'nothing like it' } })
	expect(screen.getByRole('status').textContent).toBe('No settings found')
})

it('moves through the results with the arrows and opens one with Enter', () => {
	const { box, onOpen } = search()
	fireEvent.change(box, { target: { value: 'text' } })
	fireEvent.keyDown(box, { key: 'ArrowDown' })
	expect(box.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[1]?.id)
	fireEvent.keyDown(box, { key: 'Enter' })
	expect(onOpen).toHaveBeenCalledWith(ITEMS[1])
	expect((box as HTMLInputElement).value).toBe('')
})

it('opens a result on a click', () => {
	const { box, onOpen } = search()
	fireEvent.change(box, { target: { value: 'hibernate' } })
	fireEvent.click(screen.getByRole('option'))
	expect(onOpen).toHaveBeenCalledWith(ITEMS[2])
})

it('clears the box with Escape, and lets Escape through once it is empty', () => {
	const { box } = search()
	fireEvent.change(box, { target: { value: 'text' } })
	const outside = vi.fn()
	document.addEventListener('keydown', outside)
	fireEvent.keyDown(box, { key: 'Escape' })
	expect((box as HTMLInputElement).value).toBe('')
	expect(outside).not.toHaveBeenCalled()
	fireEvent.keyDown(box, { key: 'Escape' })
	expect(outside).toHaveBeenCalledOnce()
	document.removeEventListener('keydown', outside)
})

it('takes the focus on a slash, unless a field has it', () => {
	const { box } = search()
	fireEvent.keyDown(document.body, { key: '/' })
	expect(document.activeElement).toBe(box)
	const elsewhere = screen.getByRole('textbox', { name: 'Elsewhere' })
	elsewhere.focus()
	expect(fireEvent.keyDown(elsewhere, { key: '/' })).toBe(true)
	expect(document.activeElement).toBe(elsewhere)
})
