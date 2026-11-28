import type { UpdateStatus } from '../../../src/core/update/types'

/** A server on 0.2.31 whose package source has 0.2.32, for a viewer who may update it. */
export function status(change: Partial<UpdateStatus> = {}): UpdateStatus {
	return {
		installed: '0.2.31',
		latest: '0.2.32',
		newer: true,
		running: false,
		mayStart: true,
		blockers: 0,
		last: null,
		...change,
	}
}
