import { render } from '@solidjs/testing-library'
import { QueryClient } from '@tanstack/query-core'
import { createComponent, createSignal, flush } from 'solid-js'
import { expect, it, vi } from 'vitest'
import { type ObservedMutation, observeMutation } from '../../src/solid/observeMutation'
import { QueryClientProvider } from '../../src/solid/queryClient'

const settled = () => new Promise((resolve) => setTimeout(resolve))

it('reads the variables while pending, then the result, and calls back on success', async () => {
	const client = new QueryClient()
	let finish!: (value: string) => void
	const onSuccess = vi.fn()
	let result!: ObservedMutation<string, number>
	const view = render(() =>
		createComponent(QueryClientProvider, {
			client,
			get children() {
				result = observeMutation<string, number>(() => ({
					mutationFn: () =>
						new Promise<string>((resolve) => {
							finish = resolve
						}),
					onSuccess,
				}))
				return null
			},
		}),
	)
	await settled()
	expect(result.isPending).toBe(false)

	result.mutate(7)
	await settled()
	flush()
	expect([result.isPending, result.variables]).toEqual([true, 7])

	finish('done')
	await settled()
	flush()
	expect([result.isPending, result.data]).toEqual([false, 'done'])
	expect(onSuccess).toHaveBeenCalledOnce()
	view.unmount()
})

it('puts a failure in error, and calls onError', async () => {
	const client = new QueryClient()
	const onError = vi.fn()
	let result!: ObservedMutation<string, void>
	const view = render(() =>
		createComponent(QueryClientProvider, {
			client,
			get children() {
				result = observeMutation<string>(() => ({
					mutationFn: () => Promise.reject(new Error('refused')),
					onError,
				}))
				return null
			},
		}),
	)
	await settled()
	result.mutate()
	await settled()
	await settled()
	flush()
	expect(result.error?.message).toBe('refused')
	expect(onError).toHaveBeenCalledOnce()
	view.unmount()
})

it('runs the mutation its options name now, after they change', async () => {
	const client = new QueryClient()
	const [target, setTarget] = createSignal('first')
	const sent = vi.fn(async (to: string) => to)
	let result!: ObservedMutation<string, void>
	const view = render(() =>
		createComponent(QueryClientProvider, {
			client,
			get children() {
				result = observeMutation<string>(() => {
					const to = target()
					return { mutationFn: () => sent(to) }
				})
				return null
			},
		}),
	)
	await settled()
	setTarget('second')
	flush()
	result.mutate()
	await settled()
	expect(sent).toHaveBeenCalledWith('second')
	view.unmount()
})

it('mutateAsync answers with the result, and rejects with a failure', async () => {
	const client = new QueryClient()
	let result!: ObservedMutation<string, boolean>
	const view = render(() =>
		createComponent(QueryClientProvider, {
			client,
			get children() {
				result = observeMutation<string, boolean>(() => ({
					mutationFn: async (ok) => {
						if (!ok) throw new Error('refused')
						return 'done'
					},
				}))
				return null
			},
		}),
	)
	await settled()
	await expect(result.mutateAsync(true)).resolves.toBe('done')
	await expect(result.mutateAsync(false)).rejects.toThrow('refused')
	view.unmount()
})
