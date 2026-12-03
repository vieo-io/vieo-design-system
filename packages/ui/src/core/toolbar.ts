import { moveFor } from './roving.js'

const CONTROLS = 'button, a[href], input, select, textarea, [role="button"], [role="switch"]'

/** Fields whose arrow keys move within them, which the toolbar leaves alone. */
const TEXT_ENTRY = 'input:not([type="button"], [type="checkbox"], [type="radio"]), textarea, select'

/**
 * Makes `root` one tab stop whose arrow keys, Home, and End move between its controls, as in the WAI-ARIA toolbar
 * pattern. The stop is the last control focused, and moves on when that control is disabled or removed.
 * Returns a function that stops it.
 */
export function rovingToolbar(root: HTMLElement): () => void {
	let current: HTMLElement | undefined
	const controls = () => [...root.querySelectorAll<HTMLElement>(CONTROLS)]
	const enabled = (control: HTMLElement) =>
		!control.hasAttribute('disabled') && control.getAttribute('aria-disabled') !== 'true'
	const applyStops = () => {
		const all = controls()
		if (!current || !all.includes(current) || !enabled(current)) current = all.find(enabled)
		for (const control of all) control.tabIndex = control === current ? 0 : -1
	}
	const onFocusIn = (event: FocusEvent) => {
		const target = event.target as HTMLElement
		if (!controls().includes(target)) return
		current = target
		applyStops()
	}
	const onKeyDown = (event: KeyboardEvent) => {
		const target = event.target as HTMLElement
		if (target.matches(TEXT_ENTRY)) return
		const all = controls()
		const move = moveFor(
			event.key,
			all.map((control) => ({ disabled: !enabled(control) })),
			all.indexOf(target),
			'horizontal',
		)
		if (move === undefined) return
		event.preventDefault()
		all[move]?.focus()
	}
	applyStops()
	const observer = new MutationObserver(applyStops)
	observer.observe(root, {
		attributes: true,
		attributeFilter: ['disabled', 'aria-disabled'],
		childList: true,
		subtree: true,
	})
	root.addEventListener('focusin', onFocusIn)
	root.addEventListener('keydown', onKeyDown)
	return () => {
		observer.disconnect()
		root.removeEventListener('focusin', onFocusIn)
		root.removeEventListener('keydown', onKeyDown)
	}
}
