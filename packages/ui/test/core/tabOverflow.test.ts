import { afterEach, describe, expect, it, vi } from 'vitest'
import {
	computeTabOverflow,
	measureTabRoom,
	splitTabs,
	type TabRoom,
	watchTabRoom,
} from '../../src/core/tabOverflow'
import type { TabBase } from '../../src/core/tabs'

/** Firecrest's page tabs: 75px at their narrowest, 8px apart, with a "+N" button as wide as a tab. */
const FIRECREST = { min: 75, gap: 8, more: 75 }

const SLOT = FIRECREST.min + FIRECREST.gap

function tabs(count: number, pinned = 0): TabBase[] {
	return Array.from({ length: count }, (_, at) => ({
		value: `t${at}`,
		label: `Tab ${at}`,
		pinned: at < pinned,
	}))
}

function values(list: TabBase[]): string[] {
	return list.map((tab) => tab.value)
}

describe('computeTabOverflow (the "+N" badge number)', () => {
	it('shows no overflow when every tab fits', () => {
		const { overflowRequired, displayCount, overflowCount } = computeTabOverflow(
			3,
			10 * SLOT,
			FIRECREST,
		)
		expect(overflowRequired).toBe(false)
		expect(displayCount).toBe(3)
		expect(overflowCount).toBe(0)
	})

	it('counts the hidden tabs when they do not fit, and the badge number grows with the tab count', () => {
		const width = 5 * SLOT
		expect(computeTabOverflow(10, width, FIRECREST).overflowCount).toBe(6)
		expect(computeTabOverflow(50, width, FIRECREST).overflowCount).toBe(46)
		expect(computeTabOverflow(465, width, FIRECREST).overflowCount).toBe(461)
	})

	it.each([
		['no tabs', 0, 800],
		['one tab', 1, 800],
		['twelve tabs in 500px', 12, 500],
		['999 tabs in 1000px', 999, 1000],
		['twelve tabs in less than a slot', 12, 40],
	])(
		'overflowCount + displayCount always equals the tab count, with %s',
		(_case, count, width) => {
			const { displayCount, overflowCount } = computeTabOverflow(count, width, FIRECREST)
			expect(displayCount).toBeGreaterThanOrEqual(0)
			expect(displayCount + overflowCount).toBe(count)
		},
	)

	it('leaves the room a "+N" button narrower than a tab takes', () => {
		expect(computeTabOverflow(12, 600, { min: 120, gap: 4, more: 52 }).displayCount).toBe(4)
	})
})

describe('splitTabs', () => {
	/** Room for two unpinned tabs at their narrowest and the "+N". */
	const ROOM: TabRoom = { ...FIRECREST, width: 3 * SLOT }

	it('shows every tab until the strip is measured', () => {
		expect(splitTabs(tabs(12), 't11', undefined)).toEqual({ shown: tabs(12), hidden: [] })
	})

	it('twelve tabs in 600px show the active one and a "+N" of the rest', () => {
		const { shown, hidden } = splitTabs(tabs(12), 't9', { ...FIRECREST, width: 600 })
		expect(values(shown)).toEqual(['t0', 't1', 't2', 't3', 't4', 't9'])
		expect(hidden).toHaveLength(computeTabOverflow(12, 600, FIRECREST).overflowCount)
		expect(values(hidden)).toEqual(['t5', 't6', 't7', 't8', 't10', 't11'])
	})

	it('keeps pinned tabs out of the count and always shown', () => {
		const { shown, hidden } = splitTabs(tabs(6, 2), 't2', ROOM)
		expect(values(shown)).toEqual(['t0', 't1', 't2', 't3'])
		expect(values(hidden)).toEqual(['t4', 't5'])
	})

	it('shows the selected tab where not even one fits', () => {
		const { shown, hidden } = splitTabs(tabs(4), 't3', { ...FIRECREST, width: 40 })
		expect(values(shown)).toEqual(['t3'])
		expect(values(hidden)).toEqual(['t0', 't1', 't2'])
	})

	it('keeps the order of the tabs it shows', () => {
		expect(values(splitTabs(tabs(6), 't4', ROOM).shown)).toEqual(['t0', 't4'])
	})
})

describe('measureTabRoom', () => {
	afterEach(() => {
		document.body.innerHTML = ''
	})

	/** A 600px bar holding a 34px pinned tab, two unpinned ones, the "+N", and a 30px button with 4px margins. */
	function strip(barWidth: number): HTMLElement {
		document.body.innerHTML = `
			<div class="vds-tabs" style="--vds-tab-min-width: 120px; --vds-tab-more-width: 52px">
				<div class="vds-tabs__bar">
					<div class="vds-tabs__list" style="column-gap: 4px">
						<button class="vds-tabs__tab vds-tabs__tab--pinned"></button>
						<button class="vds-tabs__tab"></button>
						<button class="vds-tabs__tab"></button>
					</div>
					<button class="vds-tabs__more"></button>
					<button class="new" style="margin: 0 4px"></button>
				</div>
			</div>`
		const root = document.querySelector<HTMLElement>('.vds-tabs') as HTMLElement
		const bar = root.querySelector('.vds-tabs__bar') as HTMLElement
		Object.defineProperty(bar, 'clientWidth', { configurable: true, value: barWidth })
		width(root.querySelector('.vds-tabs__tab--pinned'), 34)
		width(root.querySelector('.vds-tabs__more'), 52)
		width(root.querySelector('.new'), 30)
		return root
	}

	function width(element: Element | null, pixels: number): void {
		if (element) element.getBoundingClientRect = () => new DOMRect(0, 0, pixels, 30)
	}

	it('takes the pinned tabs and what follows the list from the bar, and reads the sizes from CSS', () => {
		expect(measureTabRoom(strip(600))).toEqual({
			width: 600 - 38 - (30 + 8),
			gap: 4,
			min: 120,
			more: 52,
		})
	})

	it('has no room while the bar has no width', () => {
		expect(measureTabRoom(strip(0))).toBeUndefined()
	})

	it('watchTabRoom measures at once and again when a tab comes', async () => {
		const observed: Element[] = []
		vi.stubGlobal(
			'ResizeObserver',
			class {
				disconnect() {}
				observe(element: Element) {
					observed.push(element)
				}
			},
		)
		const root = strip(600)
		const rooms: (TabRoom | undefined)[] = []
		const stop = watchTabRoom(root, (room) => rooms.push(room))
		expect(rooms).toHaveLength(1)
		const added = document.createElement('button')
		root.querySelector('.vds-tabs__list')?.append(added)
		await Promise.resolve()
		expect(rooms).toHaveLength(2)
		expect(observed).toContain(added)
		stop()
		vi.unstubAllGlobals()
	})

	it('watchTabRoom watches the bar and what follows the list, and measures again when either changes', async () => {
		const observed: Element[] = []
		let resized = () => {}
		vi.stubGlobal(
			'ResizeObserver',
			class {
				constructor(callback: () => void) {
					resized = callback
				}
				disconnect() {}
				observe(element: Element) {
					observed.push(element)
				}
			},
		)
		const root = strip(600)
		const bar = root.querySelector('.vds-tabs__bar') as HTMLElement
		const rooms: (TabRoom | undefined)[] = []
		const stop = watchTabRoom(root, (room) => rooms.push(room))
		expect(observed).toEqual(expect.arrayContaining([bar, root.querySelector('.new')]))
		const added = document.createElement('button')
		bar.append(added)
		await Promise.resolve()
		expect(rooms).toHaveLength(2)
		expect(observed).toContain(added)
		Object.defineProperty(bar, 'clientWidth', { configurable: true, value: 400 })
		resized()
		expect(rooms.at(-1)?.width).toBe(400 - 38 - (30 + 8))
		stop()
		vi.unstubAllGlobals()
	})
})
