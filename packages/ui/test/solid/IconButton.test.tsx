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
		more.focus()
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('More')
		more.blur()
		flush()

		const pin = screen.getByRole('button', { name: 'Pin' })
		expect(pin.textContent).toBe('Pin')
		pin.focus()
		flush()
		expect(screen.queryByRole('tooltip'), 'no tooltip while the label shows').toBeNull()
		pin.blur()
		flush()

		// What the toolbar's container query sets on the label once the bar runs out of room.
		pin.querySelector<HTMLElement>('.vds-button__label')?.style.setProperty(
			'--vds-collapsed',
			'1',
		)
		pin.focus()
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
		more.focus()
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
		button.focus()
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Sidebar  Ctrl+B')
		const icon = button.querySelector('svg')
		expect(icon?.classList.contains('app-sidebar-icon')).toBe(true)
		expect(icon?.dataset.icon).toBe('sidebar')
	})
})

describe('IconButton with a badge', () => {
	it('draws the badge after the icon inside the button, keeping the label as its name', () => {
		render(() => (
			<IconButton
				icon='inbox'
				label='Inbox, 3 unread'
				badge={<span class='inbox-dot'>3</span>}
			/>
		))
		const button = screen.getByRole('button', { name: 'Inbox, 3 unread' })
		expect([...button.children].map((child) => child.tagName.toLowerCase())).toEqual([
			'svg',
			'span',
		])
		expect(button.querySelector('.inbox-dot')?.textContent).toBe('3')
	})
})

describe('IconButton variants', () => {
	it('is bare unless a variant is given', () => {
		render(() => (
			<>
				<IconButton icon='search' label='Search' />
				<IconButton icon='plus' label='New' variant='secondary' />
			</>
		))
		expect(screen.getByRole('button', { name: 'Search' }).classList).toContain(
			'vds-button--ghost',
		)
		const outlined = screen.getByRole('button', { name: 'New' }).classList
		expect([
			outlined.contains('vds-button--secondary'),
			outlined.contains('vds-button--ghost'),
		]).toEqual([true, false])
	})
})

describe('IconButton with a shortcut', () => {
	it('shows the shortcut in the tooltip as the platform writes it, and sets aria-keyshortcuts', () => {
		render(() => <IconButton icon='search' label='Search' shortcut='Mod+K' />)
		const button = screen.getByRole('button', { name: 'Search' })
		expect(button.getAttribute('aria-keyshortcuts')).toBe('Control+K')
		button.focus()
		flush()
		const tooltip = screen.getByRole('tooltip')
		expect(tooltip.textContent).toBe('SearchCtrl+K')
		expect(tooltip.querySelector('kbd.vds-kbd')?.textContent).toBe('Ctrl+K')
	})

	it('has no aria-keyshortcuts without one', () => {
		render(() => <IconButton icon='search' label='Search' />)
		expect(screen.getByRole('button').hasAttribute('aria-keyshortcuts')).toBe(false)
	})
})
