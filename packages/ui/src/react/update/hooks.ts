import { useCallback, useEffect, useRef, useState } from 'react'
import { type BuildWatch, watchBuild } from '../../core/update/build.js'
import { watchUpdateStatus } from '../../core/update/status.js'
import type { UpdateSource, UpdateStatus } from '../../core/update/types.js'

/** The key of the build the server serves, while it is not the one this page loaded. */
export function useStaleBuild(build: BuildWatch): string | null {
	const [stale, setStale] = useState<string | null>(null)
	const { loaded, read, checkEvent, channel } = build
	useEffect(
		() => watchBuild({ loaded, read, checkEvent, channel }, setStale),
		[loaded, read, checkEvent, channel],
	)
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
		const watch = watchUpdateStatus(source, checkEvent, setStatus)
		readNow.current = watch.now
		return watch.stop
	}, [source, checkEvent])
	return [status, readAgain]
}
