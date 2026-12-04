import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush, onCleanup } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Tab, type TabAttributes, Tabs, type TabsProps } from '../../src/solid/Tabs'
import { PILLS_SHAPE, shapeOf } from '../chromeShape'
import { stubMedia } from '../media'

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

		fireEvent.pointerEnter(presents.querySelector('.vds-tabs__close') as Element)
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()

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

	it('with closeButtons each tab is a div with a real close button out of the tab order', () => {
		vi.useFakeTimers()
		const { onChange, onClose } = renderStrip({ closeButtons: true })
		const presents = screen.getByRole('tab', { name: 'Presents' })
		expect(presents.tagName).toBe('DIV')
		expect(presents.hasAttribute('type')).toBe(false)
		const close = screen.getByRole('button', { name: 'Close Presents' })
		expect(close.getAttribute('tabindex')).toBe('-1')
		expect(close.className).toBe('vds-tabs__close')
		expect(screen.queryByRole('button', { name: 'Close Tracker' })).toBeNull()

		fireEvent.pointerEnter(close)
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Close Presents')

		fireEvent.click(close)
		expect(onClose).toHaveBeenCalledWith('presents')
		expect(onChange).not.toHaveBeenCalled()
	})

	it('a div tab is selected by Enter and Space, and closed by Delete', () => {
		const { onChange, onClose } = renderStrip({ closeButtons: true })
		const recipes = screen.getByRole('tab', { name: 'Recipes' })
		fireEvent.keyDown(recipes, { key: 'Enter' })
		fireEvent.keyDown(recipes, { key: ' ' })
		expect(onChange.mock.calls).toEqual([['recipes'], ['recipes']])
		fireEvent.keyDown(recipes, { key: 'Delete' })
		expect(onClose).toHaveBeenCalledWith('recipes')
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

describe('Tabs that scroll', () => {
	afterEach(() => {
		vi.unstubAllGlobals()
	})

	/** A strip whose list is 200 pixels wide over 600 of tabs, at `scrollLeft`. */
	function renderScroller(value: () => string, scrollLeft: number) {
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
				label='Open pages'
				variant='pills'
				scrollLabel='tabs'
				tabs={PILLS}
				value={value()}
				panelId='pane'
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

	it('shows an arrow only on a side with more, and the arrow scrolls the list', () => {
		const list = renderScroller(() => 'presents', 0)
		const scrollBy = vi.fn()
		list.scrollBy = scrollBy
		list.dispatchEvent(new Event('scroll'))
		flush()
		const scroller = list.parentElement as HTMLElement
		expect(scroller.className).toBe('vds-tabs__scroller')
		expect(scroller.hasAttribute('data-more-forward')).toBe(true)
		expect(scroller.hasAttribute('data-more-back')).toBe(false)
		expect(screen.queryByRole('button', { name: 'Scroll tabs back' })).toBeNull()

		const forward = screen.getByRole('button', { name: 'Scroll tabs forward' })
		expect(forward.getAttribute('tabindex')).toBe('-1')
		fireEvent.click(forward)
		expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 150 }))

		list.scrollLeft = 400
		list.dispatchEvent(new Event('scroll'))
		flush()
		expect(screen.getByRole('button', { name: 'Scroll tabs back' })).toBeTruthy()
		expect(screen.queryByRole('button', { name: 'Scroll tabs forward' })).toBeNull()
	})

	it('scrolls the tab the app selects into view', () => {
		const [value, setValue] = createSignal('presents')
		const list = renderScroller(value, 0)
		const recipes = screen.getByRole('tab', { name: 'Recipes' })
		recipes.getBoundingClientRect = () => new DOMRect(300, 0, 80, 30)
		setValue('recipes')
		flush()
		expect(list.scrollLeft).toBe(220)
	})
})
