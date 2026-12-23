import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { type Command, CommandPalette, grouped, matching } from '../../src/solid/CommandPalette'

const commands = (): Command[] => [
	{ id: 'new', label: 'New note', group: 'Notes', onSelect: vi.fn() },
	{ id: 'theme', label: 'Switch theme', group: 'View', keywords: ['dark'], onSelect: vi.fn() },
	{ id: 'open', label: 'Open note', group: 'Notes', onSelect: vi.fn() },
	{ id: 'off', label: 'Sync now', group: 'View', disabled: true, onSelect: vi.fn() },
]

function renderPalette(list = commands()) {
	render(() => <CommandPalette label='Commands' commands={list} />)
	return { input: screen.getByRole('combobox') as HTMLInputElement, list }
}

function type(input: HTMLInputElement, text: string) {
	input.value = text
	fireEvent.input(input)
	flush()
}

const active = (input: HTMLInputElement) =>
	document.getElementById(input.getAttribute('aria-activedescendant') ?? '')?.textContent

describe('CommandPalette', () => {
	it('every word must appear in the label or keywords, ignoring case', () => {
		expect(matching(commands(), 'NOTE op').map((c) => c.id)).toEqual(['open'])
		expect(matching(commands(), 'dark').map((c) => c.id)).toEqual(['theme'])
		expect(matching(commands(), '  ').map((c) => c.id)).toEqual(['new', 'theme', 'open', 'off'])
	})

	it('groups keep the order they first appear in, and rows are numbered in display order', () => {
		expect(
			grouped(commands()).map((g) => [g.name, g.rows.map((r) => [r.command.id, r.index])]),
		).toEqual([
			[
				'Notes',
				[
					['new', 0],
					['open', 1],
				],
			],
			[
				'View',
				[
					['theme', 2],
					['off', 3],
				],
			],
		])
	})

	it('puts the ids it is given on its field and its list, and the field still names the list', () => {
		render(() => (
			<CommandPalette label='Commands' commands={commands()} inputId='find' listId='found' />
		))
		const input = screen.getByRole('combobox')
		expect(input.id).toBe('find')
		expect(input.getAttribute('aria-controls')).toBe('found')
		expect(document.getElementById('found')?.getAttribute('role')).toBe('listbox')
	})

	it('typed text survives the results and classes changing', () => {
		const { input } = renderPalette()
		type(input, 'zzz')
		expect(input.classList.contains('vds-palette__input--empty')).toBe(true)
		expect(input.value).toBe('zzz')
		type(input, 'note')
		expect(input.classList.contains('vds-palette__input--empty')).toBe(false)
		expect(input.value).toBe('note')
	})

	it('no results shows the empty state, and enter does nothing', () => {
		const { input, list } = renderPalette()
		type(input, 'nothing matches')
		expect(screen.getByRole('status').textContent).toBe('No matching commands')
		expect(input.hasAttribute('aria-activedescendant')).toBe(false)
		fireEvent.keyDown(input, { key: 'Enter' })
		fireEvent.keyDown(input, { key: 'ArrowDown' })
		flush()
		for (const command of list) expect(command.onSelect).not.toHaveBeenCalled()
	})

	it('arrow keys move the highlight in display order, skip disabled commands, and enter runs it', () => {
		const { input, list } = renderPalette()
		expect(active(input)).toBe('New note')
		const press = (key: string) => {
			fireEvent.keyDown(input, { key })
			flush()
			return active(input)
		}
		expect([press('ArrowDown'), press('ArrowDown'), press('ArrowDown')]).toEqual([
			'Open note',
			'Switch theme',
			'Switch theme',
		])
		press('Enter')
		expect(list[1]?.onSelect).toHaveBeenCalledTimes(1)
	})

	it('moving the highlight twice when scrollIntoView returns a Promise does not throw', () => {
		const scrolled: string[] = []
		const original = Element.prototype.scrollIntoView
		Element.prototype.scrollIntoView = function (this: Element) {
			scrolled.push(this.textContent ?? '')
			return Promise.resolve() as unknown as undefined
		}
		try {
			const { input } = renderPalette()
			for (const _ of [1, 2]) {
				fireEvent.keyDown(input, { key: 'ArrowDown' })
				flush()
			}
			expect(active(input)).toBe('Switch theme')
			expect(scrolled.at(-1)).toBe('Switch theme')
		} finally {
			Element.prototype.scrollIntoView = original
		}
	})

	it('the highlight goes back to the first result when the results change', () => {
		const { input } = renderPalette()
		fireEvent.keyDown(input, { key: 'ArrowDown' })
		flush()
		type(input, 'note')
		expect(active(input)).toBe('New note')
	})

	it('with filter off, lists the commands as given and reports what is typed', () => {
		const onQueryChange = vi.fn()
		render(() => (
			<CommandPalette
				label='Commands'
				commands={commands()}
				filter={false}
				onQueryChange={onQueryChange}
			/>
		))
		const input = screen.getByRole('combobox') as HTMLInputElement
		type(input, 'nothing matches')
		expect(onQueryChange).toHaveBeenCalledWith('nothing matches')
		expect(screen.getAllByRole('option')).toHaveLength(4)
	})

	it('a given active command stays highlighted, and the arrows report moves without making them', () => {
		const [selected, setSelected] = createSignal('open')
		const onActiveChange = vi.fn()
		render(() => (
			<CommandPalette
				label='Commands'
				commands={commands()}
				active={selected()}
				onActiveChange={onActiveChange}
			/>
		))
		const input = screen.getByRole('combobox') as HTMLInputElement
		expect(active(input)).toBe('Open note')
		fireEvent.keyDown(input, { key: 'ArrowDown' })
		flush()
		expect(onActiveChange).toHaveBeenCalledWith('theme')
		expect(active(input)).toBe('Open note')
		setSelected('gone')
		flush()
		expect(active(input)).toBe('New note')
	})

	it('a key handler that prevents the default takes the key, and a command is told the key that chose it', () => {
		const list = commands()
		render(() => (
			<CommandPalette
				label='Commands'
				commands={list}
				onKeyDown={(event) => {
					if (event.key === 'Enter' && !event.ctrlKey) event.preventDefault()
				}}
			/>
		))
		const input = screen.getByRole('combobox') as HTMLInputElement
		fireEvent.keyDown(input, { key: 'Enter' })
		expect(list[0]?.onSelect).not.toHaveBeenCalled()
		fireEvent.keyDown(input, { key: 'Enter', ctrlKey: true })
		expect(list[0]?.onSelect).toHaveBeenCalledWith(expect.objectContaining({ ctrlKey: true }))
	})

	it('keys pressed while composing text are left to the field', () => {
		const { input, list } = renderPalette()
		fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
		fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
		expect(list[0]?.onSelect).not.toHaveBeenCalled()
	})

	it('a row function draws each row', () => {
		render(() => (
			<CommandPalette
				label='Commands'
				commands={commands()}
				row={(command) => <b class='custom'>{command.id}</b>}
			/>
		))
		expect(
			[...document.querySelectorAll('[role=option] .custom')].map((b) => b.textContent),
		).toEqual(['new', 'open', 'theme', 'off'])
	})

	it('loading shows its text in place of the empty state, and an empty emptyText shows nothing', () => {
		const [loading, setLoading] = createSignal(true)
		render(() => (
			<CommandPalette label='Commands' commands={[]} loading={loading()} emptyText='' />
		))
		expect(screen.getByRole('status').textContent).toBe('Searching…')
		setLoading(false)
		flush()
		expect(screen.queryByRole('status')).toBeNull()
	})

	it('the pointer highlights a row only once it moves, not when the list is drawn under it', () => {
		const { input } = renderPalette()
		const open = screen.getAllByRole('option')[1] as HTMLElement
		fireEvent.pointerMove(open, { clientX: 10, clientY: 40 })
		flush()
		expect(active(input)).toBe('New note')
		fireEvent.pointerMove(open, { clientX: 10, clientY: 40 })
		flush()
		expect(active(input)).toBe('New note')
		fireEvent.pointerMove(open, { clientX: 12, clientY: 41 })
		flush()
		expect(active(input)).toBe('Open note')
	})
})
