import { fireEvent, render, screen } from '@solidjs/testing-library'
import { flush } from 'solid-js'
import { describe, expect, it } from 'vitest'
import { Menu } from '../../src/solid/Menu'
import { Popover } from '../../src/solid/Popover'

describe('Popover', () => {
	it('a click in a menu opened inside it keeps it open, and a click elsewhere closes it', () => {
		render(() => (
			<Popover label='Details' trigger={(trigger) => <button {...trigger}>Details</button>}>
				<Menu
					label='More'
					items={[{ label: 'Rename', onSelect: () => undefined }]}
					trigger={(trigger) => <button {...trigger}>More</button>}
				/>
			</Popover>
		))
		fireEvent.click(screen.getByRole('button', { name: 'Details' }))
		flush()
		fireEvent.click(screen.getByRole('button', { name: 'More' }))
		flush()

		fireEvent.pointerDown(screen.getByRole('menuitem', { name: 'Rename' }))
		flush()
		expect(screen.queryByRole('dialog', { name: 'Details' })).not.toBeNull()

		fireEvent.pointerDown(document.body)
		flush()
		expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull()
	})

	it('a press on the header of a menu opened inside it keeps it open', () => {
		render(() => (
			<Popover label='Details' trigger={(trigger) => <button {...trigger}>Details</button>}>
				<Menu
					label='More'
					header={<input aria-label='Filter' />}
					items={[{ label: 'Rename', onSelect: () => undefined }]}
					trigger={(trigger) => <button {...trigger}>More</button>}
				/>
			</Popover>
		))
		fireEvent.click(screen.getByRole('button', { name: 'Details' }))
		flush()
		fireEvent.click(screen.getByRole('button', { name: 'More' }))
		flush()
		fireEvent.pointerDown(screen.getByRole('textbox', { name: 'Filter' }))
		flush()
		expect(screen.queryByRole('dialog', { name: 'Details' })).not.toBeNull()
	})
})
