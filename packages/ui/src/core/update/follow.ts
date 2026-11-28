import type { UpdateSource, UpdateStatus } from './types.js'

/** How an update ended, with the server's answer that showed it. */
export type UpdateEnd = {
	progress: Exclude<UpdateProgress, { kind: 'waiting' }>
	status: UpdateStatus
}

/** Where an update stands, from what the server answers while the page follows it. */
export type UpdateProgress =
	| { kind: 'waiting' }
	| { kind: 'updated'; version: string }
	| { kind: 'current' }
	| { kind: 'failed'; reason: string }

type FollowOptions = {
	/** Called each time the server doesn't answer, as while it restarts. */
	away?: () => void
	wait?: (ms: number) => Promise<void>
	now?: () => number
}

/** How long an update is followed before the card says it hasn't finished. */
export const FOLLOW_FOR_MS = 12 * 60_000

const POLL_MS = 2000

/**
 * Waits for the update `before` was read ahead of to end, polling `source`.
 * Resolves to null when the server hasn't answered with an end in {@link FOLLOW_FOR_MS}.
 */
export async function followUpdate(
	source: UpdateSource,
	before: UpdateStatus,
	{
		away,
		wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
		now = Date.now,
	}: FollowOptions = {},
): Promise<UpdateEnd | null> {
	const deadline = now() + FOLLOW_FOR_MS
	while (now() < deadline) {
		await wait(POLL_MS)
		let status: UpdateStatus
		try {
			status = await source.read()
		} catch {
			away?.()
			continue
		}
		const progress = updateProgress(before, status)
		if (progress.kind !== 'waiting') return { progress, status }
	}
	return null
}

/**
 * Compares the server's answer with the one from before the update: a new version, or a run that ended.
 * A new version counts as soon as the server reports it, even while the run that installed it is still finishing.
 */
export function updateProgress(before: UpdateStatus, now: UpdateStatus): UpdateProgress {
	if (now.installed !== null && now.installed !== before.installed)
		return { kind: 'updated', version: now.installed }
	const last = now.last
	if (now.running || !last || last.state === 'running' || last.state === 'replaced')
		return { kind: 'waiting' }
	const previousRun = last.at === before.last?.at && last.state === before.last?.state
	if (previousRun) return { kind: 'waiting' }
	return last.state === 'current'
		? { kind: 'current' }
		: { kind: 'failed', reason: lastLine(last.output) ?? `exit ${last.exit}` }
}

/** A package manager prints its error last, after the lines that led up to it. */
function lastLine(output: string): string | null {
	return (
		output
			.split('\n')
			.map((line) => line.trim())
			.findLast((line) => line !== '') ?? null
	)
}
