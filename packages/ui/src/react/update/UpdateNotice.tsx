import { type ReactNode, useEffect, useRef, useState } from 'react'
import { type BuildWatch, checkForNewBuild } from '../../core/update/build.js'
import { FOLLOW_FOR_MS, followUpdate, type UpdateEnd } from '../../core/update/follow.js'
import { isPutOff, putOff } from '../../core/update/notNow.js'
import { type AppOffer, pickOffer } from '../../core/update/offer.js'
import { reloadWhenServing } from '../../core/update/reload.js'
import type { UpdateSource, UpdateStatus } from '../../core/update/types.js'
import { Offer } from './Offer.js'

export type ReactOffer = AppOffer<ReactNode>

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

type ServerFlow = {
	/** The status the update was started or found running from, offered from while it runs, since the restarted server offers it no longer. */
	taken: UpdateStatus | null
	step: string | null
	stopped: string | null
	press: (status: UpdateStatus) => Promise<void>
}

type UpdateNoticeProps = {
	/** Null for a viewer who is only ever offered the page's refresh. */
	source: UpdateSource | null
	status: UpdateStatus | null
	/** Has the status read again, as once an update ends. */
	readAgain: () => void
	build: BuildWatch
	/** From {@link useStaleBuild}. */
	stale: string | null
	app: UpdateNoticeApp
	first?: ReactOffer | null
	last?: ReactOffer | null
	/** Draws the Not now button in place of the package's own. */
	renderNotNow?: (press: () => void) => ReactNode
}

/**
 * Pins one card for whatever is newer, in the order {@link pickOffer} gives.
 * One press of Refresh to update on the server's update updates the server, follows it, and reloads once into the new
 * build. A viewer who may update the server and finds an update already running follows it, then is offered the refresh.
 */
export function UpdateNotice({
	source,
	status,
	readAgain,
	build,
	stale,
	app,
	first,
	last,
	renderNotNow,
}: UpdateNoticeProps) {
	const flow = useServerFlow({ source, status, readAgain, build, app })
	const [putOffNow, setPutOffNow] = useState<string | null>(null)
	const offer = pickOffer({ first, last, server: flow.taken ?? status, stale })
	const key = offer?.key ?? ''
	const hidden = !offer || putOffNow === key || isPutOff(app.notNowKey, key)
	const reload = app.reload ?? (() => location.reload())
	function notNow(): void {
		putOff(app.notNowKey, key)
		setPutOffNow(key)
	}
	function content(): ReactNode {
		if (offer?.kind === 'app') return offer.offer.node
		if (offer?.kind === 'refresh')
			return (
				<Offer
					text='New version ready'
					whatsNew={app.whatsNew}
					id='update-reload'
					label='Refresh to update'
					onPress={() => void reloadWhenServing({ ...build, reload })}
				/>
			)
		if (offer?.kind !== 'server') return null
		if (flow.step) return <span>{flow.step}</span>
		const { status: offered } = offer
		return (
			<Offer
				text={flow.stopped ?? 'New version ready'}
				whatsNew={app.whatsNew}
				id='update-reload'
				label='Refresh to update'
				onPress={() => void flow.press(offered)}
			/>
		)
	}
	return (
		<div className='vieo-update-notice' id='update-notice' role='status' hidden={hidden}>
			{content()}
			{renderNotNow ? renderNotNow(notNow) : <NotNow onPress={notNow} />}
		</div>
	)
}

function errorText(error: unknown): string {
	return error instanceof Error ? error.message : String(error)
}

function NotNow({ onPress }: { onPress: () => void }) {
	return (
		<button
			type='button'
			className='vieo-update-not-now'
			id='update-not-now'
			aria-label='Not now'
			title='Not now'
			onClick={onPress}
		>
			<svg viewBox='0 0 24 24' aria-hidden='true'>
				<path d='M18 6 6 18M6 6l12 12' />
			</svg>
		</button>
	)
}

/** Starts the server's update on a press, or follows one found running, and says each step. Only a press reloads at the end. */
function useServerFlow({
	source,
	status,
	readAgain,
	build,
	app,
}: Omit<UpdateNoticeProps, 'first' | 'last' | 'renderNotNow' | 'stale'>): ServerFlow {
	const [taken, setTaken] = useState<UpdateStatus | null>(null)
	const [step, setStep] = useState<string | null>(null)
	const [stopped, setStopped] = useState<string | null>(null)
	// A run that ended is not followed again from the read that showed it running, which stays until the next read
	// lands, nor from a later read of the version it installed, since a server can go on reporting the run that long.
	const [endedOn, setEndedOn] = useState<{ read: UpdateStatus | null; installed: string | null }>(
		{
			read: null,
			installed: null,
		},
	)
	const current = useRef(status)
	current.current = status
	const reload = app.reload ?? (() => location.reload())

	async function reloadAfterUpdate(): Promise<void> {
		const tookPageElsewhere = await app.afterUpdate?.().catch(() => false)
		if (!tookPageElsewhere) await reloadWhenServing({ ...build, reload })
	}

	async function servesNewerBuild(): Promise<boolean> {
		const served = await build.read().catch(() => null)
		return served !== null && served !== build.loaded
	}

	/** `installed` is null when nothing newer was installed. */
	function settle(installed: string | null): void {
		setEndedOn({ read: current.current, installed })
		setStep(null)
		setTaken(null)
		readAgain()
	}

	async function ended(end: UpdateEnd | null, pressed: boolean): Promise<void> {
		if (!end) {
			setStep(null)
			setStopped(`The server’s update hasn’t finished in ${FOLLOW_FOR_MS / 60_000} minutes.`)
			return
		}
		const { progress } = end
		if (progress.kind === 'failed') {
			setStep(null)
			setStopped(`The server’s update stopped: ${progress.reason}`)
			return
		}
		const reloads = pressed && (progress.kind === 'updated' || (await servesNewerBuild()))
		if (!reloads) {
			settle(progress.kind === 'updated' ? progress.version : null)
			checkForNewBuild(build.checkEvent, build.channel)
			return
		}
		await reloadAfterUpdate()
	}

	async function follow(before: UpdateStatus, pressed: boolean): Promise<void> {
		if (!source) return
		setTaken(before)
		setStopped(null)
		setStep('Updating the server…')
		const end = await followUpdate(source, before, { away: () => setStep('Restarting…') })
		await ended(end, pressed)
	}

	async function press(offered: UpdateStatus): Promise<void> {
		if (!source || !offered.latest) return
		if (offered.blockers > 0 && app.confirm && !(await app.confirm(offered))) return
		setTaken(offered)
		setStopped(null)
		setStep('Updating the server…')
		let answer: Awaited<ReturnType<UpdateSource['start']>>
		try {
			answer = await source.start(offered.latest)
		} catch (error) {
			answer = { refused: errorText(error) }
		}
		if (typeof answer === 'object') {
			setStep(null)
			setStopped(`The server didn’t start its update: ${answer.refused}`)
			return
		}
		if (answer === 'current') {
			if (await servesNewerBuild()) await reloadAfterUpdate()
			else settle(null)
			return
		}
		await follow(offered, true)
	}

	const followedAlready =
		status === endedOn.read ||
		(endedOn.installed !== null && status?.installed === endedOn.installed)
	const runningHere =
		status?.running === true && status.mayStart && taken === null && !followedAlready
	// biome-ignore lint/correctness/useExhaustiveDependencies: a run found here is followed once, from the status that showed it.
	useEffect(() => {
		if (runningHere && status) void follow(status, false)
	}, [runningHere])

	return { taken, step, stopped, press }
}
