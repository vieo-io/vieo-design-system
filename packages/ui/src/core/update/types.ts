/** What an app's server says to a request to update itself. */
export type StartAnswer = 'started' | 'running' | 'current' | { refused: string }

/** How the server's last update went, kept across the restart it causes. */
export type UpdateOutcome = {
	state: 'current' | 'failed' | 'replaced' | 'running'
	exit: number | null
	output: string
	from: string | null
	to: string | null
	/** Null for an outcome only the service manager reported. */
	at: number | null
}

/** An app's own update endpoint. */
export type UpdateSource = {
	/** Rejects when the server cannot be reached, as while it restarts. */
	read: () => Promise<UpdateStatus>
	start: (target: string) => Promise<StartAnswer>
}

/** Each app's server reports its update in its own shape, and its {@link UpdateSource} maps it to this one. */
export type UpdateStatus = {
	installed: string | null
	/** The newest release the server's package source has, or null without one, as for a checkout or a failed read. */
	latest: string | null
	newer: boolean
	running: boolean
	/** Whether this viewer may start an update. */
	mayStart: boolean
	/** How many things end when the server restarts, such as open terminals. */
	blockers: number
	last: UpdateOutcome | null
}
