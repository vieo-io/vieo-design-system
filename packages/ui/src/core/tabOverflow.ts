import type { TabBase } from './tabs.js'

export type TabOverflow = {
	overflowRequired: boolean
	/** How many unpinned pills the strip draws. */
	displayCount: number
	/** How many go in the "+N" menu, which is the N. */
	overflowCount: number
}

/**
 * The pill sizes, and the width left for unpinned pills once pinned pills and whatever follows the list have theirs.
 */
export type TabRoom = TabSizes & { width: number }

/** The narrowest unpinned pill, the gap after each pill, and the "+N" button, in pixels. */
export type TabSizes = { min: number; gap: number; more: number }

/** How many pills fit at their narrowest in `containerWidth`, leaving room for the "+N" button once some don't. */
export function computeTabOverflow(
	tabCount: number,
	containerWidth: number,
	sizes: TabSizes,
): TabOverflow {
	const slotWidth = sizes.min + sizes.gap
	const overflowRequired = tabCount * slotWidth > containerWidth
	const displayCount = overflowRequired
		? Math.max(0, Math.floor((containerWidth - sizes.more) / slotWidth))
		: tabCount
	return { overflowRequired, displayCount, overflowCount: tabCount - displayCount }
}

/**
 * The room in a pill strip's bar, from `--vds-tab-min-width` and `--vds-tab-more-width` on `root` and the list's
 * gap. Undefined while the bar has no width, as while it is hidden.
 */
export function measureTabRoom(root: Element): TabRoom | undefined {
	const list = root.querySelector('.vds-tabs__list')
	const bar = list?.parentElement
	if (!list || !bar?.clientWidth) return undefined

	const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0
	let width = bar.clientWidth
	for (const child of bar.children) {
		if (child !== list && !child.classList.contains('vds-tabs__more'))
			width -= outerWidth(child)
	}

	for (const pinned of list.querySelectorAll('.vds-tabs__tab--pinned')) {
		width -= pinned.getBoundingClientRect().width + gap
	}

	return {
		width,
		gap,
		min: pixels(root, '--vds-tab-min-width'),
		more: pixels(root, '--vds-tab-more-width'),
	}
}

/**
 * Which tabs the strip draws, and which go in its "+N" menu. Pinned tabs always show. The selected tab always shows
 * too, in place of the last unpinned one that would have. Without a `room`, every tab shows.
 */
export function splitTabs<T extends TabBase>(
	tabs: readonly T[],
	value: string,
	room: TabRoom | undefined,
): { shown: T[]; hidden: T[] } {
	if (!room) return { shown: [...tabs], hidden: [] }

	const unpinned = tabs.filter((tab) => !tab.pinned)
	const { displayCount } = computeTabOverflow(unpinned.length, room.width, room)
	const kept = new Set(unpinned.slice(0, displayCount))
	const selected = unpinned.find((tab) => tab.value === value)
	if (selected && !kept.has(selected)) {
		const last = unpinned[displayCount - 1]
		if (last) kept.delete(last)
		kept.add(selected)
	}

	return {
		shown: tabs.filter((tab) => tab.pinned || kept.has(tab)),
		hidden: unpinned.filter((tab) => !kept.has(tab)),
	}
}

/**
 * Reports `root`'s room to `onRoom` now, and whenever its bar or anything in the bar or the list resizes, comes, or
 * goes. Runs until the returned cleanup does.
 */
export function watchTabRoom(
	root: Element,
	onRoom: (room: TabRoom | undefined) => void,
): () => void {
	const list = root.querySelector('.vds-tabs__list')
	const bar = list?.parentElement
	if (!list || !bar) return () => {}

	const measure = () => onRoom(measureTabRoom(root))
	const resizes = new ResizeObserver(measure)
	const observeChildren = () => {
		for (const child of [...bar.children, ...list.children]) resizes.observe(child)
		measure()
	}
	const changes = new MutationObserver(observeChildren)
	resizes.observe(bar)
	changes.observe(bar, { childList: true })
	changes.observe(list, { childList: true })
	observeChildren()
	return () => {
		resizes.disconnect()
		changes.disconnect()
	}
}

function outerWidth(element: Element): number {
	const style = getComputedStyle(element)
	const margins =
		(Number.parseFloat(style.marginLeft) || 0) + (Number.parseFloat(style.marginRight) || 0)
	return element.getBoundingClientRect().width + margins
}

function pixels(element: Element, property: string): number {
	return Number.parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0
}
