import { fireEvent, render, screen } from '@solidjs/testing-library'
import { flush } from 'solid-js'
import { describe, expect, it } from 'vitest'
import { IconButton } from '../../src/solid/IconButton'
import { Menu } from '../../src/solid/Menu'

describe('IconButton', () => {
	it('an icon-only button has its name as a tooltip and an accessible name, and a labelled one keeps its label until there is no room', () => {
		render(() => (
			<>
				<IconButton icon='more-horizontal' label='More' />
				<IconButton icon='pin' label='Pin' showLabel />
			</>
		))
		const more = screen.getByRole('button', { name: 'More' })
		expect(more.textContent).toBe('')
		fireEvent.focus(more)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('More')
		fireEvent.blur(more)
		flush()

		const pin = screen.getByRole('button', { name: 'Pin' })
		expect(pin.textContent).toBe('Pin')
		fireEvent.focus(pin)
		flush()
		expect(screen.queryByRole('tooltip'), 'no tooltip while the label shows').toBeNull()
		fireEvent.blur(pin)
		flush()

		// What the toolbar's container query sets on the label once the bar runs out of room.
		pin.querySelector<HTMLElement>('.vds-button__label')?.style.setProperty(
			'--vds-collapsed',
			'1',
		)
		fireEvent.focus(pin)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Pin')
		expect(screen.getByRole('button', { name: 'Pin' })).toBe(pin)
	})
})

describe('IconButton as a trigger', () => {
	it('opens a Menu with the Down arrow on its first item, and keeps its own tooltip', () => {
		render(() => (
			<Menu
				label='Page actions'
				items={[
					{ label: 'Rename', onSelect: () => {} },
					{ label: 'Delete', onSelect: () => {} },
				]}
				trigger={(trigger) => (
					<IconButton {...trigger} icon='more-horizontal' label='More' />
				)}
			/>
		))
		const more = screen.getByRole('button', { name: 'More' })
		more.focus()
		fireEvent.focus(more)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('More')
		fireEvent.keyDown(more, { key: 'ArrowDown' })
		flush()
		expect(more.getAttribute('aria-expanded')).toBe('true')
		expect(document.activeElement?.textContent).toBe('Rename')
		fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
		flush()
		expect(document.activeElement, "the Menu's ref is the button").toBe(more)
	})
})

describe('IconButton parts', () => {
	it('shows tooltip in place of its name, and puts iconClass and the icon name on the icon', () => {
		render(() => (
			<IconButton
				icon='sidebar'
				iconClass='app-sidebar-icon'
				label='Sidebar'
				tooltip='Sidebar  Ctrl+B'
			/>
		))
		const button = screen.getByRole('button', { name: 'Sidebar' })
		fireEvent.focus(button)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Sidebar  Ctrl+B')
		const icon = button.querySelector('svg')
		expect(icon?.classList.contains('app-sidebar-icon')).toBe(true)
		expect(icon?.dataset.icon).toBe('sidebar')
	})
})
