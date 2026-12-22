import type { JSX } from '@solidjs/web'
import { merge } from 'solid-js'

/** What a component's trigger element must carry. Spread it onto the element. */
export type TriggerProps = {
	'aria-controls'?: string
	'aria-describedby'?: string
	'aria-expanded'?: 'true' | 'false'
	'aria-haspopup'?: 'menu' | 'dialog'
	onBlur?: JSX.EventHandler<HTMLElement, FocusEvent>
	onClick?: JSX.EventHandler<HTMLElement, MouseEvent>
	onFocus?: JSX.EventHandler<HTMLElement, FocusEvent>
	onKeyDown?: JSX.EventHandler<HTMLElement, KeyboardEvent>
	onPointerCancel?: JSX.EventHandler<HTMLElement, PointerEvent>
	onPointerDown?: JSX.EventHandler<HTMLElement, PointerEvent>
	onPointerEnter?: JSX.EventHandler<HTMLElement, PointerEvent>
	onPointerLeave?: JSX.EventHandler<HTMLElement, PointerEvent>
	onPointerUp?: JSX.EventHandler<HTMLElement, PointerEvent>
	ref: (element: HTMLElement) => void
}

/**
 * `merge` for an element that is two components' trigger at once, such as a Menu's trigger with a tooltip of its own.
 * The second source wins, apart from a `ref` or an `on…` handler both sources set, where both run, the first's first.
 */
export function mergeTriggers<A extends object, B extends object>(first: A, second: B): A & B {
	const both: Record<string, unknown> = {}
	const firstKeys = new Set(Object.keys(first))
	for (const key of Object.keys(second)) {
		const joins = key === 'ref' || /^on[A-Z]/.test(key)
		if (!joins || !firstKeys.has(key)) continue
		both[key] = (...args: unknown[]) => {
			run(key, (first as Record<string, unknown>)[key], args)
			run(key, (second as Record<string, unknown>)[key], args)
		}
	}
	return merge(first, second, both) as A & B
}

/** Calls a handler or a ref as Solid would: a function, a bound `[handler, data]` pair, or an array of refs. */
function run(key: string, handler: unknown, args: unknown[]): void {
	if (typeof handler === 'function') {
		handler(...args)
		return
	}

	if (!Array.isArray(handler)) return
	if (key === 'ref') for (const ref of handler) run(key, ref, args)
	else if (typeof handler[0] === 'function') handler[0](handler[1], ...args)
}
