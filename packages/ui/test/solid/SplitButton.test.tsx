import { fireEvent, render, screen } from '@solidjs/testing-library'
import { describe, expect, it, vi } from 'vitest'
import { SplitButton } from '../../src/solid/SplitButton'
import { SPLIT_SHAPE, shapeOf } from '../chromeShape'
import { settle } from '../settle'

describe('SplitButton', () => {
	it('draws the split button every binding draws, its caret a menu trigger', () => {
		const { container } = render(() => (
			<SplitButton
				class='sidebar-new'
				size='sm'
				variant='primary'
				icon='document-plus'
				label='New'
				menuLabel='More page types'
				items={[]}
				onClick={() => {}}
			/>
		))
		const caret = screen.getByRole('button', { name: 'More page types' })
		expect(caret.getAttribute('aria-haspopup')).toBe('menu')
		expect(caret.getAttribute('aria-expanded')).toBe('false')
		expect(shapeOf(container.firstElementChild as Element)).toEqual(SPLIT_SHAPE)
	})

	it('the main part runs the usual action, and the caret opens a menu of the rest', async () => {
		const onClick = vi.fn()
		const onFolder = vi.fn()
		render(() => (
			<SplitButton
				label='New page'
				menuLabel='More page types'
				items={[{ label: 'Folder', icon: 'folder', onSelect: onFolder }]}
				onClick={onClick}
			/>
		))
		fireEvent.click(screen.getByRole('button', { name: 'New page' }))
		expect(onClick).toHaveBeenCalledOnce()
		fireEvent.click(screen.getByRole('button', { name: 'More page types' }))
		await settle()
		const menu = screen.getByRole('menu', { name: 'More page types' })
		expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Folder' }))
		fireEvent.click(screen.getByRole('menuitem', { name: 'Folder' }))
		await settle()
		expect(onFolder).toHaveBeenCalledOnce()
		expect(menu.isConnected).toBe(false)
		expect(onClick).toHaveBeenCalledOnce()
	})

	it('disabled turns off both parts', () => {
		render(() => (
			<SplitButton
				disabled
				label='New page'
				menuLabel='More page types'
				items={[]}
				onClick={() => {}}
			/>
		))
		expect(screen.getByRole('button', { name: 'New page' }).hasAttribute('disabled')).toBe(true)
		expect(
			screen.getByRole('button', { name: 'More page types' }).hasAttribute('disabled'),
		).toBe(true)
	})
})

describe('SplitButton caret', () => {
	it('shows the menu label as a tooltip, opens with the Down arrow, and can leave focus where a choice put it', async () => {
		const field = document.createElement('input')
		document.body.append(field)
		render(() => (
			<SplitButton
				label='New page'
				menuLabel='More page types'
				returnFocus={false}
				items={[{ label: 'Canvas', onSelect: () => field.focus() }]}
				onClick={() => {}}
			/>
		))
		const caret = screen.getByRole('button', { name: 'More page types' })
		caret.focus()
		fireEvent.focus(caret)
		await settle()
		expect(screen.getByRole('tooltip').textContent).toBe('More page types')
		fireEvent.keyDown(caret, { key: 'ArrowDown' })
		await settle()
		expect(document.activeElement?.textContent).toBe('Canvas')
		fireEvent.click(screen.getByRole('menuitem', { name: 'Canvas' }))
		await settle()
		expect(document.activeElement).toBe(field)
		field.remove()
	})
})
