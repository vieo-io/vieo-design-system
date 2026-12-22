import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
	revealScroll,
	revealTab,
	type ScrollEdges,
	scrollEdges,
	scrollTabs,
	watchTabScroll,
} from '../../src/core/tabScroll'
import { stubMedia } from '../media'

const SHOWN = { left: 100, right: 400 }

/** A list 200 pixels wide over 600 pixels of tabs, scrolled to `scrollLeft`. */
function sizedList(scrollLeft: number): HTMLElement {
	document.body.innerHTML =
		'<div id="list"><button role="tab">A</button><button role="tab"><span>B</span></button></div>'
	const list = document.getElementById('list') as HTMLElement
	Object.defineProperty(list, 'clientWidth', { configurable: true, value: 200 })
	Object.defineProperty(list, 'scrollWidth', { configurable: true, value: 600 })
	Object.defineProperty(list, 'scrollLeft', {
		configurable: true,
		writable: true,
		value: scrollLeft,
	})
	return list
}

function box(element: Element, left: number, right: number): void {
	element.getBoundingClientRect = () => new DOMRect(left, 0, right - left, 20)
}

describe('revealScroll', () => {
	it.each([
		['well inside', { left: 200, right: 260 }, 0],
		['exactly the margin inside both edges', { left: 140, right: 360 }, 0],
		['past the right edge', { left: 380, right: 460 }, 100],
		['inside the right edge but under the margin', { left: 300, right: 390 }, 30],
		['past the left edge', { left: 50, right: 120 }, -90],
		['inside the left edge but under the margin', { left: 110, right: 180 }, -30],
		['wider than the list, which shows its start', { left: 20, right: 500 }, -120],
	])('gives the scroll for a tab %s', (_case, tab, expected) => {
		expect(revealScroll(SHOWN, tab, 40)).toBe(expected)
	})
})

describe('scrollEdges', () => {
	it.each([
		['at the start', 0, { back: false, forward: true }],
		['within a pixel of the start', 1, { back: false, forward: true }],
		['in the middle', 200, { back: true, forward: true }],
		['within a pixel of the end', 399, { back: true, forward: false }],
		['at the end', 400, { back: true, forward: false }],
	])('a list scrolled %s', (_case, scrollLeft, expected) => {
		expect(scrollEdges(sizedList(scrollLeft))).toEqual(expected)
	})
})

it('revealTab scrolls the list by what revealScroll gives', () => {
	const list = sizedList(50)
	box(list, 100, 400)
	const tab = list.querySelector('button') as Element
	box(tab, 380, 460)
	revealTab(list, tab)
	expect(list.scrollLeft).toBe(150)
})

it.each([
	['back, smoothly', 'back', false, { left: -150, behavior: 'smooth' }],
	['forward, smoothly', 'forward', false, { left: 150, behavior: 'smooth' }],
	['forward at once with reduced motion', 'forward', true, { left: 150, behavior: 'auto' }],
] as const)(
	'scrollTabs scrolls three quarters of the list %s',
	(_case, direction, reduced, expected) => {
		stubMedia(reduced)
		const list = sizedList(200)
		const scrollBy = vi.fn()
		list.scrollBy = scrollBy
		scrollTabs(list, direction)
		expect(scrollBy).toHaveBeenCalledWith(expected)
	},
)

describe('watchTabScroll', () => {
	let resized: (() => void)[] = []
	let observed: Element[] = []
	let stop = () => {}

	beforeEach(() => {
		resized = []
		observed = []
		vi.stubGlobal(
			'ResizeObserver',
			class {
				constructor(callback: () => void) {
					resized.push(callback)
				}
				disconnect() {
					resized = []
				}
				observe(target: Element) {
					observed.push(target)
				}
			},
		)
	})

	afterEach(() => {
		stop()
		vi.unstubAllGlobals()
	})

	it('reports the edges at once, on scroll, and on a resize of the list or a tab, and observes each tab', () => {
		const list = sizedList(0)
		const reports: ScrollEdges[] = []
		stop = watchTabScroll(list, (edges) => reports.push(edges))
		expect(reports).toEqual([{ back: false, forward: true }])
		expect(observed).toEqual([list, ...list.children])

		list.scrollLeft = 400
		list.dispatchEvent(new Event('scroll'))
		for (const callback of resized) callback()
		expect(reports.slice(1)).toEqual([
			{ back: true, forward: false },
			{ back: true, forward: false },
		])

		stop()
		list.dispatchEvent(new Event('scroll'))
		expect(reports).toHaveLength(3)
	})

	it('reveals a tab reached with the keyboard', () => {
		const list = sizedList(0)
		box(list, 100, 300)
		const tab = list.querySelectorAll('button')[1] as HTMLElement
		box(tab, 280, 360)
		stop = watchTabScroll(list, () => {})
		tab.focus()
		expect(list.scrollLeft).toBe(100)
	})
})
