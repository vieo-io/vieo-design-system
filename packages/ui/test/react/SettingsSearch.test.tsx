import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { SettingItem } from '../../src/core/settingsSearch'
import { SettingsSearch } from '../../src/react/settingsSearch'
import { SETTINGS_SEARCH_SHAPE, shapeOf } from '../chromeShape'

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

it.each([
	['Down moves to the next result', ['ArrowDown'], 1],
	['Down stops at the last result', ['ArrowDown', 'ArrowDown', 'ArrowDown'], 1],
	['Up moves back', ['ArrowDown', 'ArrowUp'], 0],
	['Up stops at the first result', ['ArrowUp'], 0],
])('%s', (_, keys, expected) => {
	const { box, onOpen } = search()
	fireEvent.change(box, { target: { value: 'text' } })
	for (const key of keys) fireEvent.keyDown(box, { key })
	const options = screen.getAllByRole('option')
	expect(box.getAttribute('aria-activedescendant')).toBe(options[expected]?.id)
	expect(options.map((option) => option.getAttribute('aria-selected'))).toEqual(
		options.map((_, index) => String(index === expected)),
	)
	fireEvent.keyDown(box, { key: 'Enter' })
	expect(onOpen).toHaveBeenCalledWith(ITEMS[expected])
})

it('puts the highlight back on the first result when the query changes', () => {
	const { box, onOpen } = search()
	fireEvent.change(box, { target: { value: 'text' } })
	fireEvent.keyDown(box, { key: 'ArrowDown' })
	fireEvent.change(box, { target: { value: 'text c' } })
	fireEvent.keyDown(box, { key: 'Enter' })
	expect(onOpen).toHaveBeenCalledWith(ITEMS[1])
})

it('says it is expanded only while it holds text, and points at no option when nothing matches', () => {
	const { box } = search()
	expect(box.getAttribute('aria-expanded')).toBe('false')
	fireEvent.change(box, { target: { value: 'text' } })
	expect(box.getAttribute('aria-expanded')).toBe('true')
	fireEvent.change(box, { target: { value: 'nothing like it' } })
	expect(box.hasAttribute('aria-activedescendant')).toBe(false)
})

it('keeps showing its children while it holds only spaces', () => {
	const { box } = search()
	fireEvent.change(box, { target: { value: '   ' } })
	expect(screen.getByText('Sections')).toBeTruthy()
	expect(screen.queryByRole('status')).toBeNull()
})

it('keeps the focus in the box when a result is pressed', () => {
	const { box } = search()
	fireEvent.change(box, { target: { value: 'hibernate' } })
	expect(fireEvent.mouseDown(screen.getByRole('option'))).toBe(false)
})

it.each([
	['a checkbox', '<input type="checkbox" />', {}, true],
	['a button', '<button type="button">Go</button>', {}, true],
	['a textarea', '<textarea></textarea>', {}, false],
	['a select', '<select><option>One</option></select>', {}, false],
	['a contenteditable', '<div contenteditable="true" tabindex="0"></div>', {}, false],
	['the page, with Ctrl held', '', { ctrlKey: true }, false],
	['the page, with Alt held', '', { altKey: true }, false],
])('a slash from %s moves the focus to the box: %s', (_, html, modifiers, takes) => {
	const { box } = search()
	const host = document.createElement('div')
	host.innerHTML = html
	document.body.append(host)
	const from = (host.firstElementChild as HTMLElement | null) ?? document.body
	// jsdom has no isContentEditable.
	if (from.hasAttribute('contenteditable'))
		Object.defineProperty(from, 'isContentEditable', { value: true })
	from.focus()
	const allowed = fireEvent.keyDown(from, { key: '/', ...modifiers })
	expect(document.activeElement === box).toBe(takes)
	expect(allowed).toBe(!takes)
	host.remove()
})

it('draws the settings search every binding draws', () => {
	const { box } = search()
	fireEvent.change(box, { target: { value: 'text' } })
	expect(shapeOf(box.parentElement as Element)).toEqual(SETTINGS_SEARCH_SHAPE)
})

it('leaves a slash alone once it is gone', () => {
	search()
	cleanup()
	expect(fireEvent.keyDown(document.body, { key: '/' })).toBe(true)
})
