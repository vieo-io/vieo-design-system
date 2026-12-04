import { moveFor } from './roving.js'

export type TabBase = {
	disabled?: boolean
	label: string
	/** Has no close mark, and draws only its icon when it has one. */
	pinned?: boolean
	/** Sets the label in italics, for a tab the next page opened replaces. */
	preview?: boolean
	value: string
}

export type TabsVariant = 'underline' | 'pills'

/** Whether a press of a mouse button other than the main one closes `tab`. The middle button closes an unpinned tab. */
export function closesOnAuxClick(button: number, tab: TabBase, closes: boolean): boolean {
	return closes && button === 1 && !tab.pinned
}

export function closeClicked(event: Event): boolean {
	return event.target instanceof Element && event.target.closest('.vds-tabs__close') !== null
}

/**
 * Focuses the selected tab, once a closed tab has taken focus with it to the page. Focus anywhere else stays where it
 * is.
 */
export function focusSelectedTab(list: HTMLElement | null | undefined): void {
	const focus = document.activeElement
	const focusElsewhere = focus !== null && focus !== document.body
	if (!list || focusElsewhere) return
	list.querySelector<HTMLElement>('[role="tab"][tabindex="0"]')?.focus()
}

/**
 * What a key pressed on a tab does: select a tab, close the focused one, or nothing. Delete and Backspace
 * close only when the list closes tabs, and never a pinned tab. With `pressable`, for a tab that isn't a `<button>`,
 * Enter and Space select the focused tab.
 */
export function tabKey(
	key: string,
	tabs: readonly TabBase[],
	focused: number,
	closes: boolean,
	pressable = false,
): { select: number } | { close: number } | undefined {
	const tab = tabs[focused]
	if (key === 'Delete' || key === 'Backspace')
		return closes && tab && !tab.pinned ? { close: focused } : undefined

	if (key === 'Enter' || key === ' ')
		return pressable && tab && !tab.disabled ? { select: focused } : undefined

	const move = moveFor(key, tabs, focused, 'horizontal')
	return move === undefined || move < 0 ? undefined : { select: move }
}

export function tabsClass(variant: TabsVariant = 'underline', unfocused = false): string {
	return ['vds-tabs', `vds-tabs--${variant}`, unfocused ? 'vds-tabs--unfocused' : '']
		.filter(Boolean)
		.join(' ')
}
