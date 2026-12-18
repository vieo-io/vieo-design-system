import {
	type DefaultError,
	type InfiniteData,
	InfiniteQueryObserver,
	type InfiniteQueryObserverOptions,
	type InfiniteQueryObserverResult,
	type QueryKey,
	QueryObserver,
	type QueryObserverOptions,
	type QueryObserverResult,
} from '@tanstack/query-core'
import { createEffect, createMemo, createSignal, untrack } from 'solid-js'
import { useQueryClient } from './queryClient'

/**
 * A query whose `data` is undefined until the first answer, and whose failure sits in `error`.
 * Each field read is tracked.
 */
export function observeQuery<
	TQueryFnData,
	TData = TQueryFnData,
	TQueryKey extends QueryKey = QueryKey,
>(
	options: () => QueryObserverOptions<TQueryFnData, Error, TData, TQueryFnData, TQueryKey>,
): QueryObserverResult<TData> {
	return observe(
		QueryObserver,
		options as unknown as () => QueryObserverOptions,
	) as QueryObserverResult<TData>
}

/** `observeQuery` for a query read a page at a time. */
export function observeInfiniteQuery<
	TQueryFnData,
	TQueryKey extends QueryKey = QueryKey,
	TPageParam = unknown,
>(
	options: () => InfiniteQueryObserverOptions<
		TQueryFnData,
		DefaultError,
		InfiniteData<TQueryFnData, TPageParam>,
		TQueryKey,
		TPageParam
	>,
): InfiniteQueryObserverResult<InfiniteData<TQueryFnData, TPageParam>> {
	return observe(
		InfiniteQueryObserver as unknown as typeof QueryObserver,
		options as unknown as () => QueryObserverOptions,
	) as InfiniteQueryObserverResult<InfiniteData<TQueryFnData, TPageParam>>
}

function observe(
	Observer: typeof QueryObserver,
	options: () => QueryObserverOptions,
): QueryObserverResult {
	const client = useQueryClient()
	// Optimistic, so a query about to fetch reads as fetching from its first read.
	const defaulted = (next: QueryObserverOptions) => ({
		...client.defaultQueryOptions(next),
		_optimisticResults: 'optimistic' as const,
	})
	const first = defaulted(untrack(options))
	const observer = new Observer(client, first)
	const [box, setBox] = createSignal(
		{ value: observer.getOptimisticResult(first) },
		{ equals: (before, after) => Object.is(before.value, after.value) },
	)
	const update = (): void => {
		setBox({ value: observer.getCurrentResult() })
	}
	// A removed query never answers again, so its key's query is built afresh as soon as it is removed.
	const [removals, setRemovals] = createSignal(0)
	createEffect(
		() => {
			removals()
			return options()
		},
		(next) => {
			observer.setOptions(defaulted(next))
			update()
		},
	)
	// After the first draw, since subscribing can answer at once and starts the fetch.
	createEffect(
		() => undefined,
		() => {
			const unsubscribe = observer.subscribe(update)
			const unwatch = client.getQueryCache().subscribe((event) => {
				if (event.type === 'removed' && event.query === observer.getCurrentQuery())
					setRemovals((count) => count + 1)
			})
			return () => {
				unsubscribe()
				unwatch()
			}
		},
	)
	// Read for the options as they are now.
	// So a computation that sees a new key never sees the old key's result.
	const result = createMemo(() => {
		box()
		return observer.getOptimisticResult(defaulted(options()))
	})
	return new Proxy({} as QueryObserverResult, {
		get: (_, field) => result()[field as keyof QueryObserverResult],
	})
}
