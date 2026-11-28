import { expect, it, vi } from 'vitest'
import { reloadWhenServing } from '../../../src/core/update/reload'

it('waits for a build other than the loaded one', async () => {
	const read = vi
		.fn<() => Promise<string | null>>()
		.mockResolvedValueOnce('old')
		.mockRejectedValueOnce(new TypeError('Failed to fetch'))
		.mockResolvedValueOnce(null)
		.mockResolvedValue('new')
	const reload = vi.fn()
	const waited: number[] = []
	await reloadWhenServing({
		loaded: 'old',
		read,
		reload,
		wait: async (ms) => void waited.push(ms),
	})
	expect(reload).toHaveBeenCalledOnce()
	expect(read).toHaveBeenCalledTimes(4)
	expect(waited).toEqual([1000, 2000, 4000])
})

it('reloads after its last read even if nothing changed', async () => {
	const read = vi.fn(async () => 'old')
	const reload = vi.fn()
	let waitedMs = 0
	await reloadWhenServing({
		loaded: 'old',
		read,
		reload,
		wait: async (ms) => {
			waitedMs += ms
		},
	})
	expect(reload).toHaveBeenCalledOnce()
	expect(read).toHaveBeenCalledTimes(15)
	expect(waitedMs).toBe(1000 + 2000 + 4000 + 8000 * 11)
})
