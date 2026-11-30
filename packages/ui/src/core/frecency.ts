/** An item's opens on this device, and when the last one was. An entry with no count was opened once. */
export type Opened = { at: number; opens?: number }

/** One hit's place in a ranked list, each part as `nameRanker`, `frecency`, and the item's last change give it. */
export type Rank = {
	tier: number
	frecency: number
	updatedMs: number
}

/** Days since the last open, and what an open within that many days is worth. */
const AGES = [
	[4, 100],
	[14, 70],
	[31, 50],
	[90, 30],
] as const

const DAY = 24 * 60 * 60 * 1000

/** Name tier first, then frecency, then the last change. Entries equal on all three keep their order. */
export function byRank(left: Rank, right: Rank): number {
	return (
		left.tier - right.tier || right.frecency - left.frecency || right.updatedMs - left.updatedMs
	)
}

/** This device's opens of an item, each worth less the longer ago the last one was. */
export function frecency(item: Opened | undefined, now: number): number {
	if (!item) return 0
	const days = (now - item.at) / DAY
	const worth = AGES.find(([within]) => days <= within)?.[1] ?? 10
	return (item.opens ?? 1) * worth
}
