import { cleanup, fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dialog } from '../../src/solid/Dialog'
import { ContextMenu, Menu, type MenuPoint } from '../../src/solid/Menu'
import { Sidebar, type SidebarProps } from '../../src/solid/Sidebar'
import { stubMedia } from '../media'
import { settle } from '../settle'

function renderDrawer() {
	const [open, setOpen] = createSignal(false)
	const [dialog, setDialog] = createSignal(false)
	render(() => (
		<>
			<button type='button' onClick={() => setOpen(true)}>
				Menu
			</button>
			<Sidebar
				label='Pages'
				width={256}
				collapsed={false}
				onWidthChange={() => {}}
				onCollapsedChange={() => {}}
				drawerOpen={open()}
				onDrawerOpenChange={setOpen}
			>
				<a href='#first'>First page</a>
				<button type='button' onClick={() => setDialog(true)}>
					Rename
				</button>
				<Dialog title='Rename the page' open={dialog()} onOpenChange={setDialog}>
					<button type='button'>Save</button>
				</Dialog>
			</Sidebar>
		</>
	))
	return { open }
}

function renderSidebar(narrow: boolean) {
	stubMedia(narrow)
	const [open, setOpen] = createSignal(false)
	const [collapsed, setCollapsed] = createSignal(false)
	const [dialog, setDialog] = createSignal(false)
	render(() => (
		<>
			<Sidebar
				label='Pages'
				width={256}
				collapsed={collapsed()}
				onWidthChange={() => {}}
				onCollapsedChange={setCollapsed}
				drawerOpen={open()}
				onDrawerOpenChange={setOpen}
			>
				<input aria-label='Rename' />
				<Menu
					label='Page actions'
					items={[{ label: 'Archive', onSelect: () => {} }]}
					trigger={(trigger) => (
						<button type='button' {...trigger}>
							Page actions
						</button>
					)}
				/>
			</Sidebar>
			<Dialog title='Rename the page' open={dialog()} onOpenChange={setDialog}>
				<button type='button'>Save</button>
			</Dialog>
		</>
	))
	return { collapsed, open, setDialog, setOpen }
}

describe('Sidebar', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	it('at a narrow width the drawer traps focus, and Escape closes a dialog over it before the drawer', async () => {
		stubMedia(true)
		const { open } = renderDrawer()
		const menu = screen.getByRole('button', { name: 'Menu' })
		menu.focus()
		fireEvent.click(menu)
		await settle()
		const drawer = screen.getByRole('dialog', { name: 'Pages' })
		const first = screen.getByRole('link', { name: 'First page' })
		const rename = screen.getByRole('button', { name: 'Rename' })
		expect(drawer.contains(document.activeElement)).toBe(true)
		rename.focus()
		fireEvent.keyDown(rename, { key: 'Tab' })
		expect(document.activeElement, 'tab wraps inside the drawer').toBe(first)

		rename.focus()
		fireEvent.click(rename)
		await settle()
		fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
		await settle()
		expect(screen.queryByRole('dialog', { name: 'Rename the page' })).toBeNull()
		expect(open(), 'the drawer stays open under the closed dialog').toBe(true)

		fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
		await settle()
		expect(open()).toBe(false)
		expect(document.activeElement).toBe(menu)
	})

	it('collapsing reports the change and leaves storage to the app', async () => {
		stubMedia(false)
		const store = vi.spyOn(Storage.prototype, 'setItem')
		const onCollapsedChange = vi.fn()
		render(() => (
			<Sidebar
				label='Pages'
				width={256}
				collapsed={false}
				onWidthChange={() => {}}
				onCollapsedChange={onCollapsedChange}
				drawerOpen={false}
				onDrawerOpenChange={() => {}}
			>
				<a href='#first'>First page</a>
			</Sidebar>
		))
		await settle()
		expect(screen.getByRole('navigation', { name: 'Pages' })).toBeTruthy()
		fireEvent.keyDown(document, { key: 'b', ctrlKey: true })
		expect(onCollapsedChange).toHaveBeenCalledWith(true)
		expect(store).not.toHaveBeenCalled()
	})

	it('below the breakpoint Mod-B opens the drawer instead of collapsing', async () => {
		const { collapsed, open } = renderSidebar(true)
		await settle()
		fireEvent.keyDown(document, { key: 'b', metaKey: true })
		flush()
		expect(open()).toBe(true)
		expect(collapsed()).toBe(false)
	})

	it.each([
		['Alt', { altKey: true }],
		['Shift', { shiftKey: true }],
	])('Mod-B with %s held does nothing', async (_name, modifier) => {
		const { collapsed } = renderSidebar(false)
		await settle()
		fireEvent.keyDown(document, { key: 'b', ctrlKey: true, ...modifier })
		flush()
		expect(collapsed()).toBe(false)
	})

	it('Mod-B inside a text field is left to the field', async () => {
		const { collapsed } = renderSidebar(false)
		await settle()
		const event = fireEvent.keyDown(screen.getByRole('textbox'), { key: 'b', ctrlKey: true })
		flush()
		expect(collapsed()).toBe(false)
		expect(event, 'not cancelled, so the field can make text bold').toBe(true)
	})

	it('collapsing removes the nav and its resize handle', async () => {
		renderSidebar(false)
		await settle()
		fireEvent.keyDown(document, { key: 'b', ctrlKey: true })
		await settle()
		expect(screen.queryByRole('navigation', { name: 'Pages' })).toBeNull()
		expect(screen.queryByRole('separator')).toBeNull()
	})

	it.each([false, true])(
		'Escape closes the drawer from a field on the page that stops the key, with keepMounted %s',
		async (keepMounted) => {
			const { open, setOpen } = renderWith({ keepMounted }, true)
			const field = document.createElement('textarea')
			field.addEventListener('keydown', (event) => event.stopPropagation())
			document.body.append(field)
			setOpen(true)
			await settle()
			field.focus()
			fireEvent.keyDown(field, { key: 'Escape' })
			await settle()
			field.remove()
			expect(open()).toBe(false)
		},
	)

	it('an open drawer that becomes the wide sidebar leaves Escape to the page', async () => {
		const [drawer, setDrawer] = createSignal(true)
		const { open, setOpen } = renderWith(
			{
				get drawer() {
					return drawer()
				},
			},
			false,
		)
		setOpen(true)
		await settle()
		setDrawer(false)
		await settle()
		expect(fireEvent.keyDown(document.body, { key: 'Escape' }), 'not cancelled').toBe(true)
		expect(open()).toBe(true)
	})

	it('a press on the scrim closes the drawer', async () => {
		const { open, setOpen } = renderSidebar(true)
		setOpen(true)
		await settle()
		fireEvent.pointerDown(document.querySelector('.vds-drawer-scrim') as Element)
		flush()
		expect(open()).toBe(false)
	})

	it('Escape that closes a menu inside the drawer leaves the drawer open', async () => {
		const { open, setOpen } = renderSidebar(true)
		setOpen(true)
		await settle()
		const trigger = screen.getByRole('button', { name: 'Page actions' })
		trigger.focus()
		fireEvent.click(trigger)
		await settle()
		fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
		await settle()
		expect(screen.queryByRole('menu')).toBeNull()
		expect(open()).toBe(true)
	})

	it('Escape while a dialog is open over the drawer leaves the drawer open', async () => {
		const { open, setOpen, setDialog } = renderSidebar(true)
		setOpen(true)
		await settle()
		setDialog(true)
		await settle()
		fireEvent.keyDown(document.body, { key: 'Escape' })
		await settle()
		expect(open()).toBe(true)
	})
})

/** A sidebar whose drawer and collapse follow their own calls, with `extra` over the props. */
function renderWith(extra: Partial<SidebarProps>, narrow: boolean) {
	stubMedia(narrow)
	const [open, setOpen] = createSignal(false)
	const [collapsed, setCollapsed] = createSignal(false)
	render(() => (
		<Sidebar
			label='Pages'
			width={256}
			collapsed={collapsed()}
			onWidthChange={() => {}}
			onCollapsedChange={setCollapsed}
			drawerOpen={open()}
			onDrawerOpenChange={setOpen}
			{...extra}
		>
			<a href='#first'>First page</a>
		</Sidebar>
	))
	return { collapsed, open, setOpen }
}

describe('Sidebar for an app shell', () => {
	it.each([
		['a drawer on a wide window', true, false],
		['beside the page on a narrow window', false, true],
	])('drawer makes it %s, and Mod-B follows', async (_name, drawer, narrow) => {
		const { collapsed, open } = renderWith({ drawer }, narrow)
		await settle()
		fireEvent.keyDown(document, { key: 'b', ctrlKey: true })
		await settle()
		expect(open()).toBe(drawer)
		expect(collapsed()).toBe(!drawer)
		expect(screen.queryByRole('dialog', { name: 'Pages' }) !== null).toBe(drawer)
	})

	it('draws the header above the element that scrolls, and hands that element its ref and props', async () => {
		let scroller: HTMLDivElement | undefined
		const onCopy = vi.fn()
		renderWith(
			{
				header: <h2>Workspace</h2>,
				scrollRef: (element) => {
					scroller = element
				},
				scrollProps: { class: 'sidebar-scroll', onCopy, 'data-drop': 'tree' },
			},
			false,
		)
		await settle()
		const nav = screen.getByRole('navigation', { name: 'Pages' })
		expect([...nav.children].map((child) => child.className)).toEqual([
			'vds-sidebar__header',
			'vds-sidebar__scroll sidebar-scroll',
		])
		expect(scroller).toBe(nav.children[1])
		expect(scroller?.dataset.drop).toBe('tree')
		fireEvent.copy(screen.getByRole('link', { name: 'First page' }))
		expect(onCopy).toHaveBeenCalledTimes(1)
	})

	it('puts class on the sidebar in both modes, and drawerClass and scrimClass on the drawer', async () => {
		const { setOpen } = renderWith(
			{ class: 'app-sidebar', drawerClass: 'app-drawer', scrimClass: 'app-scrim' },
			true,
		)
		setOpen(true)
		await settle()
		expect(screen.getByRole('dialog', { name: 'Pages' }).className).toBe(
			'vds-sidebar vds-drawer app-sidebar app-drawer vds-drawer--visible',
		)
		expect(document.querySelector('.vds-drawer-scrim')?.classList.contains('app-scrim')).toBe(
			true,
		)
		cleanup()

		renderWith({ class: 'app-sidebar' }, false)
		await settle()
		expect(screen.getByRole('navigation', { name: 'Pages' }).className).toBe(
			'vds-sidebar app-sidebar',
		)
	})

	it('a menu and a context menu opened from inside the drawer keep focus, and leave the drawer open', async () => {
		stubMedia(true)
		const [open, setOpen] = createSignal(true)
		const [at, setAt] = createSignal<MenuPoint>()
		render(() => (
			<Sidebar
				label='Pages'
				width={256}
				collapsed={false}
				onWidthChange={() => {}}
				onCollapsedChange={() => {}}
				drawerOpen={open()}
				onDrawerOpenChange={setOpen}
			>
				<button type='button' onContextMenu={(event) => setAt(event)}>
					Row
				</button>
				<Menu
					label='Page actions'
					items={[{ label: 'Archive', onSelect: () => {} }]}
					trigger={(trigger) => (
						<button type='button' {...trigger}>
							Page actions
						</button>
					)}
				/>
				<ContextMenu
					label='Row actions'
					items={[{ label: 'Rename', onSelect: () => {} }]}
					at={at()}
					onClose={() => setAt(undefined)}
				/>
			</Sidebar>
		))
		await settle()
		const trigger = screen.getByRole('button', { name: 'Page actions' })
		trigger.focus()
		fireEvent.click(trigger)
		await settle()
		expect(document.activeElement?.textContent).toBe('Archive')
		fireEvent.pointerDown(document.activeElement as Element)
		fireEvent.click(document.activeElement as Element)
		await settle()
		expect(document.activeElement).toBe(trigger)

		const row = screen.getByRole('button', { name: 'Row' })
		row.focus()
		fireEvent.contextMenu(row, { clientX: 5, clientY: 5 })
		await settle()
		expect(document.activeElement?.textContent).toBe('Rename')
		fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
		await settle()
		expect(document.activeElement).toBe(row)
		expect(open()).toBe(true)
	})
})

describe('Sidebar ids and the handle', () => {
	it('puts id on the sidebar in both modes and scrimId on the scrim', async () => {
		const { setOpen } = renderWith({ id: 'sidebar', scrimId: 'scrim' }, true)
		setOpen(true)
		await settle()
		expect(screen.getByRole('dialog', { name: 'Pages' }).id).toBe('sidebar')
		expect(document.querySelector('.vds-drawer-scrim')?.id).toBe('scrim')
		cleanup()

		renderWith({ id: 'sidebar' }, false)
		await settle()
		expect(screen.getByRole('navigation', { name: 'Pages' }).id).toBe('sidebar')
	})

	it("hands resizerProps to the handle, over the sidebar's own", async () => {
		const onReset = vi.fn()
		const onCommit = vi.fn()
		renderWith(
			{
				resizerProps: {
					id: 'sidebar-resize',
					label: 'Sidebar width',
					title: 'Drag to resize. Double-click resets.',
					onCommit,
					onReset,
				},
			},
			false,
		)
		await settle()
		const handle = screen.getByRole('separator', { name: 'Sidebar width' })
		expect(handle.id).toBe('sidebar-resize')
		expect(handle.title).toBe('Drag to resize. Double-click resets.')
		fireEvent.dblClick(handle)
		fireEvent.keyDown(handle, { key: 'ArrowRight' })
		expect(onReset).toHaveBeenCalledTimes(1)
		expect(onCommit).toHaveBeenCalledWith(272)
	})
})

describe('Sidebar with keepMounted', () => {
	it('collapsing hides the sidebar and keeps its rows and their scroll', async () => {
		let scroller: HTMLDivElement | undefined
		const { setCollapsed } = renderCollapsible({
			keepMounted: true,
			scrollRef: (element) => {
				scroller = element
			},
		})
		await settle()
		const link = screen.getByRole('link', { name: 'First page' })
		;(scroller as HTMLDivElement).scrollTop = 120
		setCollapsed(true)
		await settle()
		expect(screen.queryByRole('navigation', { name: 'Pages' })).toBeNull()
		expect(screen.queryByRole('separator')).toBeNull()
		expect(link.isConnected).toBe(true)
		expect(link.closest('.vds-sidebar-frame')?.hasAttribute('hidden')).toBe(true)

		setCollapsed(false)
		await settle()
		expect(screen.getByRole('link', { name: 'First page' })).toBe(link)
		expect(scroller?.scrollTop).toBe(120)
	})

	it('a closed drawer is hidden rather than removed', async () => {
		const { setOpen } = renderWith({ keepMounted: true }, true)
		await settle()
		const link = document.querySelector('a[href="#first"]')
		expect(link?.closest('.vds-drawer')?.hasAttribute('hidden')).toBe(true)
		expect(screen.queryByRole('dialog', { name: 'Pages' })).toBeNull()
		setOpen(true)
		await settle()
		expect(screen.getByRole('dialog', { name: 'Pages' }).contains(link)).toBe(true)
		setOpen(false)
		await new Promise((resolve) => setTimeout(resolve, 200))
		await settle()
		expect(screen.queryByRole('dialog', { name: 'Pages' })).toBeNull()
		expect(document.querySelector('a[href="#first"]')).toBe(link)
		expect(link?.closest('.vds-drawer')?.hasAttribute('hidden')).toBe(true)
	})

	it('without it, collapsing removes the rows', async () => {
		const { setCollapsed } = renderCollapsible({})
		await settle()
		const link = screen.getByRole('link', { name: 'First page' })
		setCollapsed(true)
		await settle()
		expect(link.isConnected).toBe(false)
	})
})

/** A wide sidebar the test collapses itself, with `extra` over the props. */
function renderCollapsible(extra: Partial<SidebarProps>) {
	stubMedia(false)
	const [collapsed, setCollapsed] = createSignal(false)
	render(() => (
		<Sidebar
			label='Pages'
			width={256}
			collapsed={collapsed()}
			onWidthChange={() => {}}
			onCollapsedChange={() => {}}
			drawerOpen={false}
			onDrawerOpenChange={() => {}}
			{...extra}
		>
			<a href='#first'>First page</a>
		</Sidebar>
	))
	return { setCollapsed }
}
