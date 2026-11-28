import { PULSE, revealSetting } from '../../src/core/reveal'

function row(): {
	details: HTMLDetailsElement
	element: HTMLElement
	scrolls: ScrollIntoViewOptions[]
} {
	document.body.innerHTML =
		'<details><summary>Alerts</summary><div id="row" tabindex="-1">Threshold</div></details>'
	const element = document.getElementById('row') as HTMLElement
	const scrolls: ScrollIntoViewOptions[] = []
	element.scrollIntoView = (options) => scrolls.push(options as ScrollIntoViewOptions)
	return { details: document.querySelector('details') as HTMLDetailsElement, element, scrolls }
}

let resized: (() => void)[] = []
let observed: Element[] = []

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

const report = () => {
	for (const callback of resized) callback()
}

afterEach(() => {
	document.body.innerHTML = ''
	vi.unstubAllGlobals()
	vi.useRealTimers()
})

it('opens closed details around the row, centres it smoothly, focuses it, and pulses it', () => {
	const { details, element, scrolls } = row()
	revealSetting(element, { reducedMotion: false })
	expect(details.open).toBe(true)
	expect(scrolls[0]).toEqual({ block: 'center', behavior: 'smooth' })
	expect(document.activeElement).toBe(element)
	expect(element.classList.contains(PULSE)).toBe(true)
})

it('jumps rather than scrolls under reduced motion', () => {
	const { element, scrolls } = row()
	revealSetting(element, { reducedMotion: true })
	expect(scrolls[0]).toEqual({ block: 'center', behavior: 'auto' })
})

it('drops the pulse when the animation ends or the row loses focus, and restarts it on a second reveal', () => {
	const { element } = row()
	revealSetting(element, { reducedMotion: false })
	element.dispatchEvent(new Event('animationend'))
	expect(element.classList.contains(PULSE)).toBe(false)
	revealSetting(element, { reducedMotion: false })
	expect(element.classList.contains(PULSE)).toBe(true)
	element.blur()
	expect(element.classList.contains(PULSE)).toBe(false)
})

it('centres the row again when the content above it grows, not for the size it starts with, and stops after a second', () => {
	vi.useFakeTimers()
	const { element, scrolls } = row()
	revealSetting(element, { reducedMotion: false })
	report()
	expect(scrolls).toHaveLength(1)
	report()
	expect(scrolls).toHaveLength(2)
	vi.advanceTimersByTime(1000)
	report()
	expect(scrolls).toHaveLength(2)
})

it('opens every closed details around the row, not only the nearest', () => {
	document.body.innerHTML =
		'<details id="outer"><summary>Alerts</summary><details id="inner"><summary>Limits</summary><div id="row" tabindex="-1">Threshold</div></details></details>'
	const element = document.getElementById('row') as HTMLElement
	element.scrollIntoView = () => {}
	revealSetting(element, { reducedMotion: false })
	expect(
		[...document.querySelectorAll('details')].map((details) => [details.id, details.open]),
	).toEqual([
		['outer', true],
		['inner', true],
	])
})

it('focuses the row without scrolling it', () => {
	const { element } = row()
	const focus = vi.spyOn(element, 'focus')
	revealSetting(element, { reducedMotion: false })
	expect(focus).toHaveBeenCalledWith({ preventScroll: true })
})

it.each([
	[
		"a scroller's content",
		'<div style="overflow-y: auto"><div id="content"><div id="row" tabindex="-1">Threshold</div></div></div>',
	],
	[
		'the parent when nothing scrolls',
		'<div id="content"><div id="row" tabindex="-1">Threshold</div></div>',
	],
])('watches %s for growth', (_, html) => {
	document.body.innerHTML = html
	const element = document.getElementById('row') as HTMLElement
	element.scrollIntoView = () => {}
	revealSetting(element, { reducedMotion: false })
	expect(observed).toEqual([document.getElementById('content')])
})

it('keeps centring the row until the second is up', () => {
	vi.useFakeTimers()
	const { element, scrolls } = row()
	revealSetting(element, { reducedMotion: false })
	report()
	vi.advanceTimersByTime(999)
	report()
	expect(scrolls).toHaveLength(2)
})

it.each([['keydown'], ['pointerdown'], ['touchmove'], ['wheel']])(
	'stops centring the row once the person takes over, by %s',
	(type) => {
		const { element, scrolls } = row()
		revealSetting(element, { reducedMotion: false })
		report()
		document.body.dispatchEvent(new Event(type, { bubbles: true }))
		report()
		expect(scrolls).toHaveLength(1)
	},
)
