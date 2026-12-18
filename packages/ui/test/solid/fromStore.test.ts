import { createEffect, createRoot, flush } from 'solid-js'
import { expect, it, vi } from 'vitest'
import { fromStore } from '../../src/solid/fromStore'

function counterStore() {
	let value = 1
	const listeners = new Set<() => void>()
	const unsubscribe = vi.fn()
	return {
		set(next: number) {
			value = next
			for (const listener of listeners) listener()
		},
		subscribe(listener: () => void) {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
				unsubscribe()
			}
		},
		getSnapshot: () => value,
		unsubscribe,
	}
}

it('an accessor from fromStore follows the store, and stops listening when its owner is disposed', () => {
	const store = counterStore()
	const seen: number[] = []
	const dispose = createRoot((dispose) => {
		const count = fromStore(store.subscribe, store.getSnapshot)
		createEffect(count, (value) => {
			seen.push(value)
		})
		return dispose
	})
	flush()
	store.set(2)
	flush()
	store.set(2)
	flush()
	dispose()
	store.set(3)
	flush()

	expect(seen).toEqual([1, 2])
	expect(store.unsubscribe).toHaveBeenCalledTimes(1)
})
