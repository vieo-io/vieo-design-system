import type { UpdateStatus } from './types.js'

/** An offer an app adds around the two the package makes, such as a restart into a replaced desktop app. */
export type AppOffer<Node = unknown> = { key: string; node: Node }

/** What the card offers. The key names the offer and its version, so Not now puts off only that one. */
export type Offer<Node = unknown> =
	| { kind: 'app'; key: string; offer: AppOffer<Node> }
	| { kind: 'refresh'; key: string }
	| { kind: 'server'; key: string; status: UpdateStatus }

type OfferInput<Node> = {
	first?: AppOffer<Node> | null
	last?: AppOffer<Node> | null
	server: UpdateStatus | null
	stale: string | null
}

/**
 * The first that holds: the app's first offer, the server's update, a refresh into the build the server serves, then
 * the app's last offer.
 * The server's update shows only to a viewer who may start one, while a newer release waits or one runs.
 */
export function pickOffer<Node>({
	first,
	last,
	server,
	stale,
}: OfferInput<Node>): Offer<Node> | null {
	if (first) return { kind: 'app', key: first.key, offer: first }
	if (server && offersServerUpdate(server))
		return { kind: 'server', key: `server:${server.latest}`, status: server }
	if (stale) return { kind: 'refresh', key: `refresh:${stale}` }
	if (last) return { kind: 'app', key: last.key, offer: last }
	return null
}

function offersServerUpdate(status: UpdateStatus): boolean {
	return status.mayStart && (status.running || (status.newer && status.latest !== null))
}
