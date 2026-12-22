import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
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

describe('Popover controlled', () => {
	it('opens and closes when the app says, asks through onOpenChange, and puts class on the panel', () => {
		const [open, setOpen] = createSignal(false)
		const onOpenChange = vi.fn()
		render(() => (
			<Popover
				label='About views'
				class='info-tip-pop'
				open={open()}
				onOpenChange={onOpenChange}
				trigger={(trigger) => <button {...trigger}>About</button>}
			>
				<button type='button' onClick={() => setOpen(false)}>
					Settings
				</button>
			</Popover>
		))
		const trigger = screen.getByRole('button', { name: 'About' })
		fireEvent.click(trigger)
		flush()
		expect(onOpenChange).toHaveBeenLastCalledWith(true)
		expect(screen.queryByRole('dialog'), 'shut until the app opens it').toBeNull()

		setOpen(true)
		flush()
		const panel = screen.getByRole('dialog', { name: 'About views' })
		expect(panel.className).toBe('vds-popover info-tip-pop')
		expect(trigger.getAttribute('aria-expanded')).toBe('true')

		fireEvent.keyDown(panel, { key: 'Escape' })
		flush()
		expect(onOpenChange).toHaveBeenLastCalledWith(false)
		expect(screen.getByRole('dialog'), 'open until the app closes it').toBeTruthy()

		fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
		flush()
		expect(screen.queryByRole('dialog')).toBeNull()
	})
})
