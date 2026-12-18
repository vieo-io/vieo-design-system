import { render } from '@solidjs/testing-library'
import { QueryClient } from '@tanstack/query-core'
import { QueryClientProvider, useQueryClient } from '../../src/solid/queryClient'

test('the provider mounts its client while drawn, and gives it to what is drawn below', () => {
	const client = new QueryClient()
	const mount = vi.spyOn(client, 'mount')
	const unmount = vi.spyOn(client, 'unmount')
	let found: QueryClient | undefined
	const Reader = () => {
		found = useQueryClient()
		return null
	}
	const view = render(() => (
		<QueryClientProvider client={client}>
			<Reader />
		</QueryClientProvider>
	))
	expect(found).toBe(client)
	expect(mount).toHaveBeenCalledTimes(1)
	view.unmount()
	expect(unmount).toHaveBeenCalledTimes(1)
})
