/** The class a revealed row takes while it pulses. The stylesheet animates it. */
export const PULSE = 'vds-setting-pulse'

/** Input that means the person has taken over the page, by pointer, touch, wheel, or keyboard. */
const HAND_SCROLLS = ['keydown', 'pointerdown', 'touchmove', 'wheel']

/** How long a revealed row stays centred while rows above it draw. */
const SETTLE_MS = 1000

/**
 * Brings a setting's row into view: opens any closed `<details>` around it, centres it, focuses it, and pulses it.
 * Rows that draw late above it move it, so it is centred again whenever the content grows, for a second or until the
 * person clicks, touches, scrolls, or presses a key.
 */
export function revealSetting(
	element: HTMLElement,
	{ reducedMotion }: { reducedMotion: boolean },
): void {
	for (let parent = element.parentElement; parent; parent = parent.parentElement) {
		if (parent instanceof HTMLDetailsElement) parent.open = true
	}
	const scroll = () =>
		element.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })
	scroll()
	scrollWhileSettling(element, scroll)
	element.focus({ preventScroll: true })
	pulse(element)
}

function pulse(element: HTMLElement): void {
	element.classList.remove(PULSE)
	// Reading the layout restarts the animation when the class goes back on.
	void element.offsetWidth
	element.classList.add(PULSE)
	const end = () => {
		element.classList.remove(PULSE)
		element.removeEventListener('animationend', end)
		element.removeEventListener('blur', end)
	}
	element.addEventListener('animationend', end)
	element.addEventListener('blur', end)
}

function scrollerOf(element: HTMLElement): HTMLElement | null {
	for (let parent = element.parentElement; parent; parent = parent.parentElement) {
		if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
	}
	return null
}

function scrollWhileSettling(element: HTMLElement, scroll: () => void): void {
	const content = scrollerOf(element)?.firstElementChild ?? element.parentElement
	if (!content) return
	let first = true
	const resized = new ResizeObserver(() => {
		// An observer reports the size it starts with, which needs no second scroll.
		if (first) first = false
		else scroll()
	})
	resized.observe(content)
	const stop = () => {
		resized.disconnect()
		clearTimeout(timer)
		for (const type of HAND_SCROLLS) removeEventListener(type, stop, true)
	}
	const timer = setTimeout(stop, SETTLE_MS)
	for (const type of HAND_SCROLLS) addEventListener(type, stop, true)
}
