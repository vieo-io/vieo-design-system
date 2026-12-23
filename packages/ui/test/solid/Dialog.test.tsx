import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal } from 'solid-js'
import { describe, expect, it } from 'vitest'
import { Dialog } from '../../src/solid/Dialog'
import { settle } from '../settle'

function renderNested() {
	const [outer, setOuter] = createSignal(false)
	const [inner, setInner] = createSignal(false)
	render(() => (
		<>
			<button type='button' onClick={() => setOuter(true)}>
				Open outer
			</button>
			<Dialog title='Outer' open={outer()} onOpenChange={setOuter}>
				<button type='button' onClick={() => setInner(true)}>
					Open inner
				</button>
				<Dialog title='Inner' open={inner()} onOpenChange={setInner}>
					<button type='button'>First</button>
					<button type='button'>Last</button>
				</Dialog>
			</Dialog>
		</>
	))
	const open = async (name: string) => {
		const button = screen.getByRole('button', { name })
		button.focus()
		fireEvent.click(button)
		await settle()
		return button
	}
	return { open }
}

const dialogs = () =>
	screen.queryAllByRole('dialog').map((dialog) => dialog.querySelector('h2')?.textContent)

describe('Dialog', () => {
	it('puts its id on the panel', () => {
		render(() => (
			<Dialog id='search' title='Search' open onOpenChange={() => {}}>
				<input />
			</Dialog>
		))
		expect(screen.getByRole('dialog').id).toBe('search')
	})

	it('escape and an outside click close the top dialog only, and focus returns to its trigger', async () => {
		const { open } = renderNested()
		const outerTrigger = await open('Open outer')
		const innerTrigger = await open('Open inner')
		expect(dialogs()).toEqual(['Outer', 'Inner'])

		fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
		await settle()
		expect(dialogs()).toEqual(['Outer'])
		expect(document.activeElement).toBe(innerTrigger)

		await open('Open inner')
		const backdrops = document.querySelectorAll('.vds-dialog-backdrop')
		fireEvent.pointerDown(backdrops[backdrops.length - 1] as Element)
		await settle()
		expect(dialogs()).toEqual(['Outer'])

		fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
		await settle()
		expect(dialogs()).toEqual([])
		expect(document.activeElement).toBe(outerTrigger)
	})

	it('focus stays inside an open modal dialog on tab and shift tab', async () => {
		const { open } = renderNested()
		await open('Open outer')
		await open('Open inner')
		const first = screen.getByRole('button', { name: 'First' })
		const last = screen.getByRole('button', { name: 'Last' })
		expect(document.activeElement).toBe(first)
		last.focus()
		fireEvent.keyDown(last, { key: 'Tab' })
		expect(document.activeElement).toBe(first)
		fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
		expect(document.activeElement).toBe(last)
	})

	it('an alert dialog closes on Escape but not on a click outside', async () => {
		const [open, setOpen] = createSignal(true)
		render(() => (
			<Dialog title='Delete page?' role='alertdialog' open={open()} onOpenChange={setOpen}>
				<button type='button'>Delete</button>
			</Dialog>
		))
		await settle()
		expect(screen.getByRole('alertdialog', { name: 'Delete page?' })).toBeTruthy()

		fireEvent.pointerDown(document.querySelector('.vds-dialog-backdrop') as Element)
		await settle()
		expect(screen.queryByRole('alertdialog')).not.toBeNull()

		fireEvent.keyDown(screen.getByRole('button', { name: 'Delete' }), { key: 'Escape' })
		await settle()
		expect(screen.queryByRole('alertdialog')).toBeNull()
	})
})

describe('Dialog parts', () => {
	it('puts class on its panel', () => {
		render(() => (
			<Dialog class='move-dialog' title='Move the page' open onOpenChange={() => {}}>
				<button type='button'>Move</button>
			</Dialog>
		))
		expect(screen.getByRole('dialog', { name: 'Move the page' }).className).toBe(
			'vds-dialog move-dialog',
		)
	})

	it('a close label draws a button beside the title that closes the dialog', async () => {
		const [open, setOpen] = createSignal(true)
		render(() => (
			<Dialog title='Share' closeLabel='Close sharing' open={open()} onOpenChange={setOpen}>
				<p>Body</p>
			</Dialog>
		))
		const header = screen.getByRole('heading', { name: 'Share' }).parentElement
		const close = screen.getByRole('button', { name: 'Close sharing' })
		expect(header?.contains(close)).toBe(true)

		fireEvent.click(close)
		await settle()
		expect(open()).toBe(false)
	})

	it('draws no close button without a close label', () => {
		render(() => (
			<Dialog title='Share' open onOpenChange={() => undefined}>
				<p>Body</p>
			</Dialog>
		))
		expect(screen.queryByRole('button')).toBeNull()
	})
})
