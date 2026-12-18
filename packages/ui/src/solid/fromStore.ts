import { type Accessor, createSignal, onCleanup } from 'solid-js'

/**
 * Reads a store through its `subscribe` and `getSnapshot` pair.
 * The accessor stops listening when its owner is disposed.
 */
export function fromStore<T>(
	subscribe: (listener: () => void) => () => void,
	getSnapshot: () => T,
): Accessor<T> {
	// Boxed, because Solid takes a function passed to a signal for a computation.
	const [box, setBox] = createSignal(
		{ value: getSnapshot() },
		{ equals: (before, after) => Object.is(before.value, after.value) },
	)
	onCleanup(subscribe(() => setBox({ value: getSnapshot() })))
	return () => box().value
}
