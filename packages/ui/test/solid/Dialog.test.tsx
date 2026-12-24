import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, For, flush } from 'solid-js'
import { describe, expect, it } from 'vitest'
import { Dialog } from '../../src/solid/Dialog'
import { Menu } from '../../src/solid/Menu'
import { Popover } from '../../src/solid/Popover'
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

describe('Escape', () => {
	it('closes the dialog before focus has reached it, even from a field that answers Escape itself', () => {
		const heard: string[] = []
		const [open, setOpen] = createSignal(false)
		render(() => (
			<>
				<textarea
					aria-label='Shell'
					ref={(field) =>
						field.addEventListener('keydown', (event) => {
							heard.push(event.key)
							event.preventDefault()
							event.stopPropagation()
						})
					}
				/>
				<Dialog title='Worktrees' open={open()} onOpenChange={setOpen}>
					<button type='button'>Refresh</button>
				</Dialog>
			</>
		))
		const shell = screen.getByRole('textbox', { name: 'Shell' })
		shell.focus()
		setOpen(true)
		flush()
		expect(document.activeElement).toBe(shell)

		fireEvent.keyDown(shell, { key: 'Escape' })
		flush()
		expect(open()).toBe(false)
		expect(heard).toEqual([])
	})

	it('closes the dialog after a click has left the focus on the page', async () => {
		const [open, setOpen] = createSignal(true)
		render(() => (
			<Dialog title='Worktrees' open={open()} onOpenChange={setOpen}>
				<button type='button'>Refresh</button>
			</Dialog>
		))
		await settle()
		fireEvent.keyDown(document.body, { key: 'Escape' })
		flush()
		expect(open()).toBe(false)
	})

	it('answers the key before a listener the app has on the document hears it', async () => {
		const answered: boolean[] = []
		const listen = (event: KeyboardEvent) => answered.push(event.defaultPrevented)
		document.addEventListener('keydown', listen)
		const [open, setOpen] = createSignal(true)
		render(() => (
			<Dialog title='Worktrees' open={open()} onOpenChange={setOpen}>
				<button type='button'>Refresh</button>
			</Dialog>
		))
		await settle()
		fireEvent.keyDown(screen.getByRole('button', { name: 'Refresh' }), { key: 'Escape' })
		document.removeEventListener('keydown', listen)
		expect(answered).toEqual([true])
	})

	it.each(['Machine', 'Usage'])(
		'closes only the %s layer opened from the dialog, with the focus in it or on the page',
		async (name) => {
			const [open, setOpen] = createSignal(true)
			render(() => (
				<Dialog title='New chat' open={open()} onOpenChange={setOpen}>
					<Menu
						label='Machine'
						trigger={(trigger) => (
							<button type='button' {...trigger}>
								Machine
							</button>
						)}
						items={[{ label: 'cj-desk-pc', onSelect: () => undefined }]}
					/>
					<Popover
						label='Usage'
						trigger={(trigger) => (
							<button type='button' {...trigger}>
								Usage
							</button>
						)}
					>
						<button type='button'>Refresh</button>
					</Popover>
				</Dialog>
			))
			await settle()
			const trigger = screen.getByRole('button', { name })
			const expanded = () => trigger.getAttribute('aria-expanded')
			for (const from of [() => document.activeElement, () => document.body]) {
				fireEvent.click(trigger)
				await settle()
				expect(expanded()).toBe('true')

				fireEvent.keyDown(from() as Element, { key: 'Escape' })
				await settle()
				expect(expanded()).toBe('false')
				expect(open()).toBe(true)
			}

			fireEvent.keyDown(document.body, { key: 'Escape' })
			await settle()
			expect(open()).toBe(false)
		},
	)

	it('closes only the inner dialog while the focus is still in the outer one', async () => {
		const { open } = renderNested()
		await open('Open outer')
		const trigger = screen.getByRole('button', { name: 'Open inner' })
		trigger.focus()
		fireEvent.click(trigger)
		flush()
		expect(document.activeElement).toBe(trigger)

		fireEvent.keyDown(trigger, { key: 'Escape' })
		await settle()
		expect(dialogs()).toEqual(['Outer'])
	})

	it('goes to the dialog left open once the other has gone, whichever goes first', async () => {
		for (const first of ['Lower', 'Upper']) {
			const [shown, setShown] = createSignal(['Lower', 'Upper'])
			const [closed, setClosed] = createSignal('')
			const { unmount } = render(() => (
				<For each={shown()}>
					{(title) => (
						<Dialog title={title} open onOpenChange={() => setClosed(title)}>
							<button type='button'>Save</button>
						</Dialog>
					)}
				</For>
			))
			await settle()
			setShown((titles) => titles.filter((title) => title !== first))
			await settle()
			fireEvent.keyDown(document.body, { key: 'Escape' })
			flush()
			expect(closed()).toBe(first === 'Lower' ? 'Upper' : 'Lower')
			unmount()
		}
	})

	it('is the only key kept from a field behind the dialog', async () => {
		const heard: string[] = []
		render(() => (
			<>
				<textarea aria-label='Shell' onKeyDown={(event) => heard.push(event.key)} />
				<Dialog title='Worktrees' open onOpenChange={() => undefined}>
					<button type='button'>Refresh</button>
				</Dialog>
			</>
		))
		await settle()
		const shell = screen.getByRole('textbox', { name: 'Shell' })
		for (const key of ['a', 'Escape', 'Enter']) fireEvent.keyDown(shell, { key })
		expect(heard).toEqual(['a', 'Enter'])
	})

	it('goes to nothing once the dialog has closed', async () => {
		const [open, setOpen] = createSignal(true)
		let asked = 0
		render(() => (
			<Dialog
				title='Worktrees'
				open={open()}
				onOpenChange={(next) => {
					asked += 1
					setOpen(next)
				}}
			>
				<button type='button'>Refresh</button>
			</Dialog>
		))
		await settle()
		fireEvent.keyDown(document.body, { key: 'Escape' })
		await settle()
		fireEvent.keyDown(document.body, { key: 'Escape' })
		expect(asked).toBe(1)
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
