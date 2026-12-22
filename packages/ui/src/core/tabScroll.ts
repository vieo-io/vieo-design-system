/** Whether a sideways-scrolling list has more to show before and after what is in view. */
export type ScrollEdges = { back: boolean; forward: boolean }

/** A box's left and right edges, in viewport pixels. */
export type Span = { left: number; right: number }

/** How far a revealed tab sits inside the list's edge, so the arrow drawn there leaves it clear. */
const REVEAL_MARGIN = 40

/** How much of the list's width one press of an arrow scrolls. */
const SCROLL_SHARE = 0.75

/** Scrolls `list` sideways so `tab` sits at least the reveal margin inside it. */
export function revealTab(list: Element, tab: Element): void {
	list.scrollLeft += revealScroll(
		list.getBoundingClientRect(),
		tab.getBoundingClientRect(),
		REVEAL_MARGIN,
	)
}

/**
 * How far to scroll a list that shows `shown` so `tab` sits at least `margin` inside it. A tab wider than the list
 * shows its start.
 */
export function revealScroll(shown: Span, tab: Span, margin: number): number {
	if (tab.left < shown.left + margin) return tab.left - shown.left - margin
	if (tab.right > shown.right - margin) return tab.right - shown.right + margin
	return 0
}

/** Whether `list` has more to show on each side. A pixel's slack allows for fractional scroll positions. */
export function scrollEdges(list: Element): ScrollEdges {
	return {
		back: list.scrollLeft > 1,
		forward: list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
	}
}

/** Scrolls `list` most of its width towards `direction`, smoothly unless the person prefers reduced motion. */
export function scrollTabs(list: Element, direction: keyof ScrollEdges): void {
	const distance = list.clientWidth * SCROLL_SHARE
	list.scrollBy({
		left: direction === 'back' ? -distance : distance,
		behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
	})
}

/**
 * Reports `list`'s edges to `onEdges` now and whenever it scrolls, resizes, or a tab in it does, and reveals a tab
 * reached with the keyboard. Runs until the returned cleanup does.
 */
export function watchTabScroll(
	list: HTMLElement,
	onEdges: (edges: ScrollEdges) => void,
): () => void {
	const measure = () => onEdges(scrollEdges(list))
	// The list stops growing once it fills its row, so a tab that grows changes the edges without it.
	const resizes = new ResizeObserver(measure)
	const observeTabs = () => {
		for (const tab of list.children) resizes.observe(tab)
		measure()
	}
	const added = new MutationObserver(observeTabs)
	const revealFocused = ({ target }: FocusEvent) => {
		if (!(target instanceof Element)) return
		const tab = target.closest("[role='tab']")
		if (tab && list.contains(tab) && target.matches(':focus-visible')) revealTab(list, tab)
	}
	resizes.observe(list)
	added.observe(list, { childList: true })
	list.addEventListener('scroll', measure, { passive: true })
	list.addEventListener('focusin', revealFocused)
	observeTabs()
	return () => {
		resizes.disconnect()
		added.disconnect()
		list.removeEventListener('scroll', measure)
		list.removeEventListener('focusin', revealFocused)
	}
}
