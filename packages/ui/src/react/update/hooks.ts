import { useCallback, useEffect, useRef, useState } from 'react'
import { type BuildWatch, hourlyInView, watchForNewBuild } from '../../core/update/build.js'
import type { UpdateSource, UpdateStatus } from '../../core/update/types.js'

/** The key of the build the server serves, while it is not the one this page loaded. */
export function useStaleBuild(build: BuildWatch): string | null {
	const [stale, setStale] = useState<string | null>(null)
	const { loaded, read, checkEvent, channel } = build
	useEffect(() => {
		if (!loaded) return
		return watchForNewBuild({
			loaded,
			onStale: setStale,
			read,
			checkEvent,
			channel:
				channel && typeof BroadcastChannel === 'function'
					? new BroadcastChannel(channel)
					: undefined,
		})
	}, [loaded, read, checkEvent, channel])
	return stale
}

/**
 * The server's update, read at mount, then hourly while the page is in view and on `checkEvent`.
 * Null until it first answers, and always for a null source.
 */
export function useUpdateStatus(
	source: UpdateSource | null,
	checkEvent: string,
): [UpdateStatus | null, () => void] {
	const [status, setStatus] = useState<UpdateStatus | null>(null)
	const readNow = useRef(() => {})
	const readAgain = useCallback(() => readNow.current(), [])
	useEffect(() => {
		if (!source) {
			setStatus(null)
			return
		}
		let current = true
		function read(): void {
			source?.read().then(
				(next) => {
					if (current) setStatus(next)
				},
				() => undefined,
			)
		}
		readNow.current = read
		read()
		const schedule = hourlyInView(read, checkEvent)
		return () => {
			current = false
			schedule.stop()
		}
	}, [source, checkEvent])
	return [status, readAgain]
}
