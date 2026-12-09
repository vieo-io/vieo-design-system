import { type Accessor, createEffect, createSignal } from 'solid-js'
import { type BuildWatch, watchBuild } from '../../core/update/build'
import { watchUpdateStatus } from '../../core/update/status'
import type { UpdateSource, UpdateStatus } from '../../core/update/types'

/** A hook's argument, as a value fixed for the component's life or an accessor it follows. */
type Followed<T> = T | (() => T)

function read<T>(value: Followed<T>): T {
	return typeof value === 'function' ? (value as () => T)() : value
}

/** The key of the build the server serves, while it is not the one this page loaded. */
export function useStaleBuild(build: Followed<BuildWatch>): Accessor<string | null> {
	const [stale, setStale] = createSignal<string | null>(null)
	createEffect(
		() => read(build),
		(watched) => {
			return watchBuild(watched, setStale)
		},
	)
	return stale
}

/**
 * The server's update, read at mount, then hourly while the page is in view and on `checkEvent`.
 * Null until it first answers, and always for a null source.
 */
export function useUpdateStatus(
	source: Followed<UpdateSource | null>,
	checkEvent: Followed<string>,
): [Accessor<UpdateStatus | null>, () => void] {
	const [status, setStatus] = createSignal<UpdateStatus | null>(null)
	let readNow = () => {}
	createEffect(
		() => ({ source: read(source), checkEvent: read(checkEvent) }),
		(now) => {
			readNow = () => {}
			if (!now.source) {
				setStatus(null)
				return
			}
			const watch = watchUpdateStatus(now.source, now.checkEvent, setStatus)
			readNow = watch.now
			return watch.stop
		},
	)
	return [status, () => readNow()]
}
