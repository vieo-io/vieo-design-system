import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush, onCleanup } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Tab, type TabAttributes, Tabs, type TabsProps } from '../../src/solid/Tabs'
import { PILLS_SHAPE, shapeOf } from '../chromeShape'
import { stubMedia } from '../media'
import { settle } from '../settle'

const PILLS: Tab[] = [
	{ value: 'tracker', label: 'Tracker', icon: 'tracker', pinned: true },
	{ value: 'presents', label: 'Presents', icon: 'document' },
	{ value: 'recipes', label: 'Recipes', preview: true },
]

describe('Tabs', () => {
	it('draws the pills every binding draws', () => {
		const { container } = render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				onClose={() => {}}
			/>
		))
		expect(shapeOf(container.firstElementChild as Element)).toEqual(PILLS_SHAPE)
	})

	it('arrow keys select the next enabled tab and move focus to it', () => {
		const [value, setValue] = createSignal('one')
		render(() => (
			<Tabs
				label='Details'
				tabs={[
					{ value: 'one', label: 'One' },
					{ value: 'two', label: 'Two', disabled: true },
					{ value: 'three', label: 'Three' },
				]}
				value={value()}
				onChange={setValue}
			>
				<p>Panel</p>
			</Tabs>
		))
		const one = screen.getByRole('tab', { name: 'One' })
		one.focus()
		fireEvent.keyDown(one, { key: 'ArrowRight' })
		flush()
		expect(value()).toBe('three')
		expect(one.hasAttribute('title'), 'only a pill repeats its label as a title').toBe(false)
		expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Three' }))
	})

	it('a pinned tab with an icon is named by its hidden label, and has no close mark', () => {
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				onClose={() => {}}
			/>
		))
		const pinned = screen.getByRole('tab', { name: 'Tracker' })
		expect(pinned.querySelector('.vds-tabs__close')).toBeNull()
	})

	it('a pinned tab without an icon keeps its label in view', () => {
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={[{ value: 'notes', label: 'Notes', pinned: true }]}
				value='notes'
				panelId='pane'
				onChange={() => {}}
			/>
		))
		expect(screen.getByText('Notes').className).toBe('vds-tabs__label')
	})

	it('a click on the close mark closes the tab without selecting it, and a click elsewhere selects it', () => {
		const onChange = vi.fn()
		const onClose = vi.fn()
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={onChange}
				onClose={onClose}
			/>
		))
		const recipes = screen.getByRole('tab', { name: 'Recipes' })
		fireEvent.click(recipes.querySelector('.vds-tabs__close') as Element)
		expect(onClose).toHaveBeenCalledWith('recipes')
		expect(onChange).not.toHaveBeenCalled()
		fireEvent.click(recipes.querySelector('.vds-tabs__label') as Element)
		expect(onChange).toHaveBeenCalledWith('recipes')
	})

	it('Delete closes the focused tab and focuses the tab the app selects next', () => {
		const [open, setOpen] = createSignal(PILLS)
		const [value, setValue] = createSignal('presents')
		const close = (closed: string) => {
			setOpen((tabs) => tabs.filter((tab) => tab.value !== closed))
			setValue('recipes')
		}
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={open()}
				value={value()}
				panelId='pane'
				onChange={setValue}
				onClose={close}
			/>
		))
		const presents = screen.getByRole('tab', { name: 'Presents' })
		presents.focus()
		fireEvent.keyDown(presents, { key: 'Delete' })
		expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Recipes' }))
	})

	it('Delete closes the focused tab, but not a pinned one', () => {
		const onClose = vi.fn()
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				onClose={onClose}
			/>
		))
		fireEvent.keyDown(screen.getByRole('tab', { name: 'Tracker' }), { key: 'Delete' })
		expect(onClose).not.toHaveBeenCalled()
		fireEvent.keyDown(screen.getByRole('tab', { name: 'Presents' }), { key: 'Delete' })
		expect(onClose).toHaveBeenCalledWith('presents')
	})

	it("with panelId the tabs control the app's panel and draw none of their own", () => {
		render(() => (
			<Tabs
				label='Open pages'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
			/>
		))
		expect(screen.queryByRole('tabpanel')).toBeNull()
		expect(screen.getByRole('tab', { name: 'Presents' }).getAttribute('aria-controls')).toBe(
			'pane',
		)
	})

	it('without panelId each tab controls the panel it draws, labelled by the selected tab', () => {
		render(() => (
			<Tabs label='Details' tabs={PILLS} value='presents' onChange={() => {}}>
				<p>Panel</p>
			</Tabs>
		))
		const panel = screen.getByRole('tabpanel', { name: 'Presents' })
		expect(screen.getByRole('tab', { name: 'Recipes' }).getAttribute('aria-controls')).toBe(
			panel.id,
		)
		expect(
			screen.getByRole('tab', { name: 'Recipes' }).querySelector('.vds-tabs__close'),
		).toBeNull()
	})

	it('an unfocused strip quietens its selected pill', () => {
		const { container } = render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				unfocused
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
			/>
		))
		expect(container.firstElementChild?.className).toBe(
			'vds-tabs vds-tabs--pills vds-tabs--unfocused',
		)
	})
})

/** A strip of the pills above with the props a pane's tab strip passes, and `extra` over them. */
function renderStrip(extra: Partial<TabsProps> = {}) {
	const onChange = vi.fn()
	const onClose = vi.fn()
	const result = render(() => (
		<Tabs
			label='Open pages'
			variant='pills'
			tabs={PILLS}
			value='presents'
			panelId='pane'
			onChange={onChange}
			onClose={onClose}
			{...extra}
		/>
	))
	return { ...result, onChange, onClose }
}

describe('Tabs for a pane strip', () => {
	afterEach(() => {
		vi.useRealTimers()
		vi.unstubAllGlobals()
	})

	it('spreads tabAttributes on each tab, joins its class, and keeps the tab role and tabindex', () => {
		const refs: HTMLElement[] = []
		const menu = vi.fn()
		const kept = vi.fn()
		renderStrip({
			tabAttributes: (tab) =>
				({
					ref: (element) => refs.push(element),
					class: 'pane-tab',
					'data-key': tab().value,
					role: 'button',
					onContextMenu: () => menu(tab().value),
					onDblClick: () => kept(tab().value),
				}) as TabAttributes,
		})
		const presents = screen.getByRole('tab', { name: 'Presents' })
		expect(refs).toEqual(screen.getAllByRole('tab'))
		expect(presents.className).toBe('vds-tabs__tab pane-tab')
		expect(presents.dataset.key).toBe('presents')
		expect(presents.getAttribute('tabindex')).toBe('0')
		fireEvent.contextMenu(presents)
		fireEvent.dblClick(presents)
		expect(menu).toHaveBeenCalledWith('presents')
		expect(kept).toHaveBeenCalledWith('presents')
	})

	it('calls tabAttributes once a tab, updates a getter in place, and disposes what it made with the tab', () => {
		const [dragging, setDragging] = createSignal<string>()
		const [open, setOpen] = createSignal(PILLS)
		const made: string[] = []
		const gone: string[] = []
		render(() => (
			<Tabs
				label='Open pages'
				tabs={open()}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				tabAttributes={(tab) => {
					made.push(tab().value)
					const value = tab().value
					onCleanup(() => gone.push(value))
					return {
						get class() {
							return dragging() === tab().value ? 'dragging' : undefined
						},
					}
				}}
			/>
		))
		setDragging('recipes')
		flush()
		expect(screen.getByRole('tab', { name: 'Recipes' }).classList.contains('dragging')).toBe(
			true,
		)
		expect(made).toEqual(['tracker', 'presents', 'recipes'])

		setOpen(PILLS.slice(0, 2))
		flush()
		expect(gone).toEqual(['recipes'])
	})

	it('keeps a tab, its focus, and what tabAttributes made when the app passes fresh tab objects', () => {
		const [open, setOpen] = createSignal(PILLS)
		const made = vi.fn()
		render(() => (
			<Tabs
				label='Open pages'
				tabs={open()}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				tabAttributes={(tab) => {
					made()
					return {
						get 'data-label'() {
							return tab().label
						},
					}
				}}
			/>
		))
		const presents = screen.getByRole('tab', { name: 'Presents' })
		presents.focus()
		setOpen(
			PILLS.map((tab) => ({ ...tab, label: tab.value === 'presents' ? 'Gifts' : tab.label })),
		)
		flush()
		expect(screen.getByRole('tab', { name: 'Gifts' })).toBe(presents)
		expect(document.activeElement).toBe(presents)
		expect(presents.dataset.label).toBe('Gifts')
		expect(made).toHaveBeenCalledTimes(3)
	})

	it("shows a tab's tooltip from its label alone, describes the tab by it, and drops the pill's title", () => {
		vi.useFakeTimers()
		renderStrip({
			tabs: [
				{ ...PILLS[0], tooltip: 'Work / Tracker' } as Tab,
				{ ...PILLS[1], tooltip: () => <strong>Presents</strong> } as Tab,
			],
		})
		const presents = screen.getByRole('tab', { name: 'Presents' })
		expect(presents.hasAttribute('title')).toBe(false)

		const close = presents.querySelector('.vds-tabs__close') as Element
		fireEvent.pointerEnter(close)
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.getByRole('tooltip').textContent, "the close mark's own").toBe(
			'Close Presents',
		)
		fireEvent.pointerLeave(close)
		flush()

		fireEvent.pointerEnter(presents.querySelector('.vds-tabs__label') as Element)
		vi.advanceTimersByTime(500)
		flush()
		const tooltip = screen.getByRole('tooltip')
		expect(tooltip.querySelector('strong')?.textContent).toBe('Presents')
		expect(presents.getAttribute('aria-describedby')).toBe(tooltip.id)
		fireEvent.pointerLeave(presents.querySelector('.vds-tabs__label') as Element)
		flush()

		const pinned = screen.getByRole('tab', { name: 'Tracker' })
		fireEvent.pointerEnter(pinned.querySelector('.vds-tabs__icon') as Element)
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Work / Tracker')
	})

	it('the close mark says Close and the label on hover, and holds nothing a tab can focus', () => {
		vi.useFakeTimers()
		const { onChange, onClose } = renderStrip()
		const presents = screen.getByRole('tab', { name: 'Presents' })
		const close = presents.querySelector('.vds-tabs__close') as HTMLElement
		expect(close.tagName).toBe('SPAN')
		expect(close.getAttribute('aria-hidden')).toBe('true')
		expect(presents.querySelectorAll('button, [tabindex]')).toHaveLength(0)

		fireEvent.pointerEnter(close)
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Close Presents')
		expect(presents.hasAttribute('aria-describedby'), 'the tab is not described by it').toBe(
			false,
		)

		fireEvent.click(close)
		expect(onClose).toHaveBeenCalledWith('presents')
		expect(onChange).not.toHaveBeenCalled()
	})

	it('a middle click closes an unpinned tab and stops its autoscroll, and leaves a pinned one', () => {
		const { onClose } = renderStrip()
		const presents = screen.getByRole('tab', { name: 'Presents' })
		expect(fireEvent.mouseDown(presents, { button: 1 }), 'autoscroll goes ahead').toBe(false)
		fireEvent(presents, new MouseEvent('auxclick', { bubbles: true, button: 1 }))
		fireEvent(
			screen.getByRole('tab', { name: 'Tracker' }),
			new MouseEvent('auxclick', { bubbles: true, button: 1 }),
		)
		expect(onClose.mock.calls).toEqual([['presents']])
	})

	it('a middle click does nothing where tabs do not close', () => {
		render(() => (
			<Tabs label='Details' tabs={PILLS} value='presents' onChange={() => {}}>
				<p>Panel</p>
			</Tabs>
		))
		const presents = screen.getByRole('tab', { name: 'Presents' })
		expect(fireEvent.mouseDown(presents, { button: 1 })).toBe(true)
	})

	it('draws trailing after the tab list, and takes a root class and ref', () => {
		let root: HTMLDivElement | undefined
		const { container } = renderStrip({
			class: 'pane-tabs',
			ref: (element) => {
				root = element
			},
			trailing: () => <button type='button'>New tab</button>,
		})
		expect(root).toBe(container.firstElementChild)
		expect(root?.className).toBe('vds-tabs vds-tabs--pills pane-tabs')
		const bar = root?.querySelector('.vds-tabs__bar')
		expect(
			[...(bar?.children ?? [])].map((child) => child.className || child.textContent),
		).toEqual(['vds-tabs__list', 'New tab'])
	})
})

describe('Tabs that overflow', () => {
	/** Room for two pills at their narrowest and the "+N". */
	const ROOM = 3 * (75 + 8)

	const PAGES: Tab[] = Array.from({ length: 6 }, (_, at) => ({
		value: `t${at}`,
		label: `Page ${at}`,
	}))

	let style: HTMLStyleElement | undefined
	let resized: (() => void)[] = []

	afterEach(() => {
		style?.remove()
		resized = []
		vi.unstubAllGlobals()
	})

	/** Six pills in a strip with room for two, open at `value`. */
	function renderOverflowing(
		value: () => string,
		onChange: (value: string) => void,
		onClose: (value: string) => void = () => {},
	) {
		stubMedia(false)
		vi.stubGlobal(
			'ResizeObserver',
			class {
				constructor(callback: () => void) {
					resized.push(callback)
				}
				disconnect() {}
				observe() {}
			},
		)
		style = document.createElement('style')
		style.textContent = `.vds-tabs--pills { --vds-tab-min-width: 75px; --vds-tab-more-width: 83px }
			.vds-tabs__list { column-gap: 8px }`
		document.head.append(style)
		const result = render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PAGES}
				value={value()}
				panelId='pane'
				onChange={onChange}
				onClose={onClose}
			/>
		))
		const bar = result.container.querySelector('.vds-tabs__bar') as HTMLElement
		Object.defineProperty(bar, 'clientWidth', { configurable: true, value: ROOM })
		for (const measure of resized) measure()
		flush()
		return result
	}

	function shownTabs(): string[] {
		return screen.getAllByRole('tab').map((tab) => tab.textContent ?? '')
	}

	it('shows the selected tab and puts the tabs that do not fit in a "+N" menu', () => {
		renderOverflowing(
			() => 't4',
			() => {},
		)
		expect(shownTabs()).toEqual(['Page 0', 'Page 4'])
		const more = screen.getByRole('button', { name: '+4 more tabs' })
		expect(more.textContent).toBe('+4')
		fireEvent.click(more)
		flush()
		expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
			'Page 1',
			'Page 2',
			'Page 3',
			'Page 5',
		])
	})

	it('choosing a tab from "+N" selects it and shows it in the strip', async () => {
		const [value, setValue] = createSignal('t0')
		renderOverflowing(value, setValue)
		fireEvent.click(screen.getByRole('button', { name: '+4 more tabs' }))
		flush()
		fireEvent.click(screen.getByRole('menuitem', { name: 'Page 3' }))
		await settle()
		expect(value()).toBe('t3')
		expect(shownTabs()).toEqual(['Page 0', 'Page 3'])
		expect(screen.getByRole('tab', { name: 'Page 3' }).getAttribute('aria-selected')).toBe(
			'true',
		)
	})

	it('the arrow keys reach a tab in the menu, show it, and focus it', () => {
		const [value, setValue] = createSignal('t1')
		renderOverflowing(value, setValue)
		const last = screen.getByRole('tab', { name: 'Page 1' })
		last.focus()
		fireEvent.keyDown(last, { key: 'ArrowRight' })
		flush()
		expect(value()).toBe('t2')
		expect(shownTabs()).toEqual(['Page 0', 'Page 2'])
		expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Page 2' }))
	})

	it('clicking or closing the selected tab drawn in place of a hidden one acts on that tab', () => {
		const onChange = vi.fn()
		const onClose = vi.fn()
		renderOverflowing(() => 't4', onChange, onClose)
		const page4 = screen.getByRole('tab', { name: 'Page 4' })
		fireEvent.click(screen.getByRole('tab', { name: 'Page 0' }))
		fireEvent.click(page4)
		expect(onChange.mock.calls).toEqual([['t0'], ['t4']])
		fireEvent.click(page4.querySelector('.vds-tabs__close') as Element)
		expect(onClose.mock.calls).toEqual([['t4']])
	})

	it.each([
		['ArrowRight', 't5', ['Page 0', 'Page 5']],
		['ArrowLeft', 't3', ['Page 0', 'Page 3']],
	])(
		'%s from the selected tab drawn in place of a hidden one steps by its place among all the tabs',
		(key, next, shown) => {
			const [value, setValue] = createSignal('t4')
			renderOverflowing(value, setValue)
			const page4 = screen.getByRole('tab', { name: 'Page 4' })
			page4.focus()
			fireEvent.keyDown(page4, { key })
			flush()
			expect(value()).toBe(next)
			expect(shownTabs()).toEqual(shown)
			expect(document.activeElement?.textContent).toBe(shown[1])
		},
	)

	it('shows every tab and no "+N" once they fit', () => {
		renderOverflowing(
			() => 't0',
			() => {},
		)
		const bar = document.querySelector('.vds-tabs__bar') as HTMLElement
		Object.defineProperty(bar, 'clientWidth', { configurable: true, value: 6 * (75 + 8) })
		for (const measure of resized) measure()
		flush()
		expect(shownTabs()).toHaveLength(6)
		expect(screen.queryByRole('button', { name: /more tabs/ })).toBeNull()
	})
})

describe('Underline tabs that scroll', () => {
	const VIEWS: Tab[] = ['All', 'Inbox', 'Waiting', 'Mine', 'Archive'].map((label) => ({
		value: label.toLowerCase(),
		label,
	}))

	afterEach(() => {
		vi.unstubAllGlobals()
	})

	/** A strip whose list is 200 pixels wide over 600 of tabs, at `scrollLeft`. */
	function renderScroller(
		value: () => string,
		scrollLeft: number,
		overflow?: 'scroll',
		variant?: 'chips',
	) {
		stubMedia(false)
		vi.stubGlobal(
			'ResizeObserver',
			class {
				disconnect() {}
				observe() {}
			},
		)
		render(() => (
			<Tabs
				label='views'
				overflow={overflow}
				variant={variant}
				tabs={VIEWS}
				value={value()}
				panelId='live-list'
				onChange={() => {}}
			/>
		))
		const list = screen.getByRole('tablist')
		Object.defineProperty(list, 'clientWidth', { configurable: true, value: 200 })
		Object.defineProperty(list, 'scrollWidth', { configurable: true, value: 600 })
		Object.defineProperty(list, 'scrollLeft', {
			configurable: true,
			writable: true,
			value: scrollLeft,
		})
		list.getBoundingClientRect = () => new DOMRect(0, 0, 200, 30)
		return list
	}

	it('shows an arrow and a fade only on a side with more, and the arrow scrolls the list', () => {
		const list = renderScroller(() => 'all', 0, 'scroll')
		const scrollBy = vi.fn()
		list.scrollBy = scrollBy
		list.dispatchEvent(new Event('scroll'))
		flush()
		const scroller = list.parentElement as HTMLElement
		expect(scroller.className).toBe('vds-tabs__scroller')
		expect(scroller.hasAttribute('data-more-forward')).toBe(true)
		expect(scroller.hasAttribute('data-more-back')).toBe(false)
		expect(screen.queryByRole('button', { name: 'Scroll views back' })).toBeNull()

		const forward = screen.getByRole('button', { name: 'Scroll views forward' })
		expect(forward.getAttribute('tabindex')).toBe('-1')
		fireEvent.click(forward)
		expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 150 }))

		list.scrollLeft = 400
		list.dispatchEvent(new Event('scroll'))
		flush()
		expect(scroller.hasAttribute('data-more-back')).toBe(true)
		expect(scroller.hasAttribute('data-more-forward')).toBe(false)
		expect(screen.getByRole('button', { name: 'Scroll views back' })).toBeTruthy()
		expect(screen.queryByRole('button', { name: 'Scroll views forward' })).toBeNull()
	})

	it('chips scroll sideways as underline tabs do', () => {
		const list = renderScroller(() => 'all', 0, 'scroll', 'chips')
		list.dispatchEvent(new Event('scroll'))
		flush()
		const scroller = list.parentElement as HTMLElement
		expect(scroller.className).toBe('vds-tabs__scroller')
		expect(list.closest('.vds-tabs')?.classList.contains('vds-tabs--chips')).toBe(true)
		expect(screen.getByRole('button', { name: 'Scroll views forward' })).toBeTruthy()
	})

	it('scrolls the tab the app selects into view', () => {
		const [value, setValue] = createSignal('all')
		const list = renderScroller(value, 0, 'scroll')
		const archive = screen.getByRole('tab', { name: 'Archive' })
		archive.getBoundingClientRect = () => new DOMRect(300, 0, 80, 30)
		setValue('archive')
		flush()
		expect(list.scrollLeft).toBe(220)
	})

	it('reveals a tab reached with the keyboard', () => {
		const list = renderScroller(() => 'all', 0, 'scroll')
		const mine = screen.getByRole('tab', { name: 'Mine' })
		mine.getBoundingClientRect = () => new DOMRect(250, 0, 60, 30)
		mine.focus()
		expect(list.scrollLeft).toBe(150)
	})

	it('without overflow, underline tabs draw no scroller', () => {
		const list = renderScroller(() => 'all', 0)
		expect(list.parentElement?.classList.contains('vds-tabs')).toBe(true)
		expect(screen.queryByRole('button')).toBeNull()
	})
})
