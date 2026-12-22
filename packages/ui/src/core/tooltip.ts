/** How soon after one tooltip closes under the pointer that the next shows at once, as the pointer crosses a row. */
const WARM_MS = 300

let leftAt = Number.NEGATIVE_INFINITY

/** `delay`, or none while the pointer has just left a tooltip it showed. A clock set back counts as cold. */
export function hoverDelay(delay: number): number {
	const since = Date.now() - leftAt
	return since >= 0 && since < WARM_MS ? 0 : delay
}

/** Records that a shown tooltip closed as the pointer left its trigger, which warms up the next. */
export function pointerLeftTooltip(): void {
	leftAt = Date.now()
}

/**
 * Calls `hide` when the window loses focus, or the page or a box holding `anchor` scrolls, which moves the trigger
 * from under the pointer. Runs until the returned cleanup does.
 */
export function hideOnMove(anchor: Element, hide: () => void): () => void {
	const onScroll = (event: Event) => {
		const box = event.target
		if (!(box instanceof Node) || box.contains(anchor)) hide()
	}
	window.addEventListener('scroll', onScroll, { capture: true, passive: true })
	window.addEventListener('blur', hide)
	return () => {
		window.removeEventListener('scroll', onScroll, { capture: true })
		window.removeEventListener('blur', hide)
	}
}
