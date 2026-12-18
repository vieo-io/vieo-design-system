import {
	MutationObserver,
	type MutationObserverOptions,
	type MutationObserverResult,
} from '@tanstack/query-core'
import { createEffect, createSignal, untrack } from 'solid-js'
import { useQueryClient } from './queryClient'

/** A mutation's result, whose `mutate` returns nothing to catch. */
export type ObservedMutation<TData, TVariables> = Omit<
	MutationObserverResult<TData, Error, TVariables>,
	'mutate'
> & {
	mutate: (...args: MutateArguments<TData, TVariables>) => void
	mutateAsync: (...args: MutateArguments<TData, TVariables>) => Promise<TData>
}

type MutateArguments<TData, TVariables> = Parameters<
	MutationObserverResult<TData, Error, TVariables>['mutate']
>

/** A mutation whose fields are tracked as they are read. */
export function observeMutation<TData, TVariables = void>(
	options: () => MutationObserverOptions<TData, Error, TVariables>,
): ObservedMutation<TData, TVariables> {
	const client = useQueryClient()
	const observer = new MutationObserver(client, untrack(options))
	const [box, setBox] = createSignal(
		{ value: observer.getCurrentResult() },
		{ equals: (before, after) => Object.is(before.value, after.value) },
	)
	createEffect(options, (next) => {
		observer.setOptions(next)
	})
	createEffect(
		() => undefined,
		() => {
			const stop = observer.subscribe((result) => setBox({ value: result }))
			return () => {
				stop()
				observer.reset()
			}
		},
	)
	// A failure reaches `error` and the callbacks, and nobody holds the promise, so it is caught here.
	const mutate = (...[variables, callbacks]: MutateArguments<TData, TVariables>): void => {
		observer.mutate(variables as TVariables, callbacks).catch(() => undefined)
	}
	const mutateAsync = (
		...[variables, callbacks]: MutateArguments<TData, TVariables>
	): Promise<TData> => observer.mutate(variables as TVariables, callbacks)
	return new Proxy({} as ObservedMutation<TData, TVariables>, {
		get: (_, field) => {
			if (field === 'mutate') return mutate
			if (field === 'mutateAsync') return mutateAsync
			return box().value[field as keyof MutationObserverResult]
		},
	})
}
