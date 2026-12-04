import { hourlyInView } from './build.js'
import type { UpdateSource, UpdateStatus } from './types.js'

type StatusWatch = {
	/** Reads the status again now. */
	now: () => void
	/** Stops reading, and drops any answer still on its way. */
	stop: () => void
}

/** Reads `source` now, then hourly while the page is in view and on `checkEvent`, passing each answer to `onStatus`. */
export function watchUpdateStatus(
	source: UpdateSource,
	checkEvent: string,
	onStatus: (status: UpdateStatus) => void,
): StatusWatch {
	let current = true
	function read(): void {
		source.read().then(
			(next) => {
				if (current) onStatus(next)
			},
			() => undefined,
		)
	}
	read()
	const schedule = hourlyInView(read, checkEvent)
	return {
		now: read,
		stop() {
			current = false
			schedule.stop()
		},
	}
}
