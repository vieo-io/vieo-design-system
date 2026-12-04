import { type BuildWatch, checkForNewBuild } from './build.js'
import { FOLLOW_FOR_MS, followUpdate, type UpdateEnd } from './follow.js'
import { reloadWhenServing } from './reload.js'
import type { UpdateSource, UpdateStatus } from './types.js'

export type UpdateNoticeApp = {
	whatsNew: string
	/** The storage key that remembers which offer Not now was pressed for. */
	notNowKey: string
	/** Asked before an update while the status has blockers. Resolves to whether to go ahead. */
	confirm?: (status: UpdateStatus) => Promise<boolean>
	/** Runs before each reload that follows a pressed update. Resolves to true when it took the page elsewhere itself. */
	afterUpdate?: () => Promise<boolean>
	reload?: () => void
}

/** Where the server's update stands on the card. A binding keeps it in its framework's state. */
export type ServerFlowState = {
	/** The status the update was started or found running from, offered from while it runs, since the restarted server offers it no longer. */
	taken: UpdateStatus | null
	step: string | null
	stopped: string | null
	/**
	 * A run that ended is not followed again from the read that showed it running, which stays until the next read
	 * lands, nor from a later read of the version it installed, since a server can go on reporting the run that long.
	 */
	endedOn: { read: UpdateStatus | null; installed: string | null }
}

export const IDLE_FLOW: ServerFlowState = {
	taken: null,
	step: null,
	stopped: null,
	endedOn: { read: null, installed: null },
}

/** Each is read when a step needs it, so a binding can pass getters over its props. */
type ServerFlowOptions = {
	source: UpdateSource | null
	build: BuildWatch
	app: UpdateNoticeApp
	/** Has the status read again, as once an update ends. */
	readAgain: () => void
	/** The status the card shows now. */
	status: () => UpdateStatus | null
	/** Merges `change` into the binding's {@link ServerFlowState}. */
	change: (change: Partial<ServerFlowState>) => void
}

export type ServerFlow = {
	/** Starts the update `offered` offers. Reloads once it ends in a newer build. */
	press: (offered: UpdateStatus) => Promise<void>
	/** Follows a run found going, without reloading at its end. */
	follow: (found: UpdateStatus) => Promise<void>
}

/** Starts the server's update on a press, or follows one found running, and says each step. Only a press reloads at the end. */
export function serverFlow(options: ServerFlowOptions): ServerFlow {
	const { change } = options

	async function reloadAfterUpdate(): Promise<void> {
		const tookPageElsewhere = await options.app.afterUpdate?.().catch(() => false)
		if (!tookPageElsewhere) await refreshPage(options.build, options.app)
	}

	async function servesNewerBuild(): Promise<boolean> {
		const served = await options.build.read().catch(() => null)
		return served !== null && served !== options.build.loaded
	}

	/** `installed` is null when nothing newer was installed. */
	function settle(installed: string | null): void {
		change({ endedOn: { read: options.status(), installed }, step: null, taken: null })
		options.readAgain()
	}

	async function ended(end: UpdateEnd | null, pressed: boolean): Promise<void> {
		if (!end) {
			change({
				step: null,
				stopped: `The server’s update hasn’t finished in ${FOLLOW_FOR_MS / 60_000} minutes.`,
			})
			return
		}
		const { progress } = end
		if (progress.kind === 'failed') {
			change({ step: null, stopped: `The server’s update stopped: ${progress.reason}` })
			return
		}
		const reloads = pressed && (progress.kind === 'updated' || (await servesNewerBuild()))
		if (!reloads) {
			settle(progress.kind === 'updated' ? progress.version : null)
			checkForNewBuild(options.build.checkEvent, options.build.channel)
			return
		}
		await reloadAfterUpdate()
	}

	async function follow(before: UpdateStatus, pressed: boolean): Promise<void> {
		const { source } = options
		if (!source) return
		change({ taken: before, stopped: null, step: 'Updating the server…' })
		const end = await followUpdate(source, before, {
			away: () => change({ step: 'Restarting…' }),
		})
		await ended(end, pressed)
	}

	async function press(offered: UpdateStatus): Promise<void> {
		const { source, app } = options
		if (!source || !offered.latest) return
		if (offered.blockers > 0 && app.confirm && !(await app.confirm(offered))) return
		change({ taken: offered, stopped: null, step: 'Updating the server…' })
		let answer: Awaited<ReturnType<UpdateSource['start']>>
		try {
			answer = await source.start(offered.latest)
		} catch (error) {
			answer = { refused: errorText(error) }
		}
		if (typeof answer === 'object') {
			change({ step: null, stopped: `The server didn’t start its update: ${answer.refused}` })
			return
		}
		if (answer === 'current') {
			if (await servesNewerBuild()) await reloadAfterUpdate()
			else settle(null)
			return
		}
		await follow(offered, true)
	}

	return { press, follow: (found) => follow(found, false) }
}

/** Whether `status` shows a run this viewer may start, which the card is neither following nor has seen end. */
export function runToFollow(status: UpdateStatus | null, state: ServerFlowState): boolean {
	const followedAlready =
		status === state.endedOn.read ||
		(state.endedOn.installed !== null && status?.installed === state.endedOn.installed)
	return status?.running === true && status.mayStart && state.taken === null && !followedAlready
}

/** Reloads into the build the server serves, once it serves one other than this page's. */
export function refreshPage(
	build: BuildWatch,
	app: Pick<UpdateNoticeApp, 'reload'>,
): Promise<void> {
	return reloadWhenServing({ ...build, reload: app.reload ?? (() => location.reload()) })
}

function errorText(error: unknown): string {
	return error instanceof Error ? error.message : String(error)
}
