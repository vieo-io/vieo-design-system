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

beforeEach(() => {
	resized = []
	vi.stubGlobal(
		'ResizeObserver',
		class {
			constructor(callback: () => void) {
				resized.push(callback)
			}
			disconnect() {
				resized = []
			}
			observe() {}
		},
	)
})

afterEach(() => {
	document.body.innerHTML = ''
	vi.unstubAllGlobals()
	vi.useRealTimers()
})

it('opens closed details above the row, centres it smoothly, focuses it, and pulses it', () => {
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
	const report = () => {
		for (const callback of resized) callback()
	}
	report()
	expect(scrolls).toHaveLength(1)
	report()
	expect(scrolls).toHaveLength(2)
	vi.advanceTimersByTime(1000)
	report()
	expect(scrolls).toHaveLength(2)
})
