import { render } from '@solidjs/testing-library'
import type { QueryObserverResult } from '@tanstack/query-core'
import { QueryClient } from '@tanstack/query-core'
import { createComponent, createEffect, createSignal, flush, untrack } from 'solid-js'
import { afterEach, expect, it } from 'vitest'
import { observeQuery } from '../../src/solid/observeQuery'
import { QueryClientProvider } from '../../src/solid/queryClient'

type Settle = {
	resolve: (value: string) => void
	reject: (error: Error) => void
}

let client: QueryClient

/** Reads `key` through `observeQuery` in a provider, with a `queryFn` the test settles by hand. */
function observe(key: string) {
	client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
	const settle = new Map<string, Settle>()
	const [current, setCurrent] = createSignal(key)
	let result!: QueryObserverResult<string>
	const view = render(() =>
		createComponent(QueryClientProvider, {
			client,
			get children() {
				result = observeQuery(() => ({
					queryKey: [current()],
					queryFn: ({ queryKey }) =>
						new Promise<string>((resolve, reject) =>
							settle.set(String(queryKey[0]), { resolve, reject }),
						),
				}))
				return null
			},
		}),
	)
	return {
		result: () => result,
		settle: (name: string) => {
			const found = settle.get(name)
			if (!found) throw new Error(`Nothing fetched ${name}`)
			return found
		},
		setKey: setCurrent,
		dispose: view.unmount,
	}
}

const settled = () => new Promise((resolve) => setTimeout(resolve))

afterEach(() => client?.clear())

it('reads as loading from its first read when it is about to fetch, as useQuery does', () => {
	client = new QueryClient()
	let first: boolean | undefined
	const view = render(() =>
		createComponent(QueryClientProvider, {
			client,
			get children() {
				const result = observeQuery(() => ({
					queryKey: ['first'],
					queryFn: () => new Promise<string>(() => undefined),
				}))
				first = untrack(() => result.isLoading)
				return null
			},
		}),
	)

	expect(first).toBe(true)
	view.unmount()
})

it('reads undefined while the first answer is pending, then the answer', async () => {
	const query = observe('first')
	await settled()
	expect(query.result().data).toBeUndefined()
	expect(query.result().isPending).toBe(true)

	query.settle('first').resolve('answer')
	await settled()
	flush()

	expect(query.result().data).toBe('answer')
	query.dispose()
})

it('puts a failure in error rather than throwing it', async () => {
	const query = observe('failing')
	await settled()

	query.settle('failing').reject(new Error('offline'))
	await settled()
	flush()

	expect(query.result().data).toBeUndefined()
	expect(query.result().error?.message).toBe('offline')
	query.dispose()
})

it('follows new options to another query', async () => {
	const query = observe('first')
	await settled()
	query.settle('first').resolve('one')
	await settled()

	query.setKey('second')
	flush()
	await settled()
	query.settle('second').resolve('two')
	await settled()
	flush()

	expect(query.result().data).toBe('two')
	query.dispose()
})

it('reads a new key’s query in the flush that changes the key, as useQuery does', async () => {
	client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
	client.setQueryData(['first'], 'one')
	const [key, setKey] = createSignal('first')
	const seen: [string, string | undefined][] = []
	const view = render(() =>
		createComponent(QueryClientProvider, {
			client,
			get children() {
				const result = observeQuery(() => ({
					queryKey: [key()],
					queryFn: () => new Promise<string>(() => undefined),
				}))
				createEffect(
					() => [key(), result.data] as [string, string | undefined],
					(pair) => {
						seen.push(pair)
					},
				)
				return null
			},
		}),
	)
	await settled()
	setKey('second')
	flush()
	await settled()

	expect(seen).not.toContainEqual(['second', 'one'])
	expect(seen.at(-1)).toEqual(['second', undefined])
	view.unmount()
})

it('fetches its key again once its query is removed, rather than keep the removed answer', async () => {
	const query = observe('first')
	await settled()
	query.settle('first').resolve('opened')
	await settled()
	flush()

	client.removeQueries({ queryKey: ['first'] })
	await settled()
	flush()
	expect(query.result().data).toBeUndefined()

	query.settle('first').resolve('sealed')
	await settled()
	flush()
	expect(query.result().data).toBe('sealed')
	query.dispose()
})
