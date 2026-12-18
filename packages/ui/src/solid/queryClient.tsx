import type { JSX } from '@solidjs/web'
import type { QueryClient } from '@tanstack/query-core'
import { createContext, onCleanup, untrack, useContext } from 'solid-js'

export type QueryClientProviderProps = {
	/** Read once: the provider keeps the client it was drawn with. */
	client: QueryClient
	children?: JSX.Element
}

const QueryClientContext = createContext<QueryClient>()

/**
 * Gives `observeQuery` and `observeMutation` below it their client.
 * While drawn, the client follows the window's focus and connection.
 */
export function QueryClientProvider(props: QueryClientProviderProps) {
	const client = untrack(() => props.client)
	client.mount()
	onCleanup(() => client.unmount())
	return <QueryClientContext value={client}>{props.children}</QueryClientContext>
}

/** The client the nearest `QueryClientProvider` gives. */
export function useQueryClient(): QueryClient {
	return useContext(QueryClientContext)
}
