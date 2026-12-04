import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { BuildWatch } from '../../core/update/build.js'
import { isPutOff, putOff } from '../../core/update/notNow.js'
import { type AppOffer, pickOffer } from '../../core/update/offer.js'
import {
	IDLE_FLOW,
	refreshPage,
	runToFollow,
	type ServerFlowState,
	serverFlow,
	type UpdateNoticeApp,
} from '../../core/update/serverFlow.js'
import type { UpdateSource, UpdateStatus } from '../../core/update/types.js'
import { Offer } from './Offer.js'

export type { UpdateNoticeApp }

export type ReactOffer = AppOffer<ReactNode>

type ServerFlow = ServerFlowState & { press: (status: UpdateStatus) => Promise<void> }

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
					onPress={() => void refreshPage(build, app)}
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

/** Holds {@link serverFlow}'s state, and follows a run found going once, from the status that showed it. */
function useServerFlow({
	source,
	status,
	readAgain,
	build,
	app,
}: Omit<UpdateNoticeProps, 'first' | 'last' | 'renderNotNow' | 'stale'>): ServerFlow {
	const [state, setState] = useState(IDLE_FLOW)
	const current = useRef(status)
	current.current = status
	const flow = serverFlow({
		source,
		build,
		app,
		readAgain,
		status: () => current.current,
		change: (change) => setState((was) => ({ ...was, ...change })),
	})
	const runningHere = runToFollow(status, state)
	// biome-ignore lint/correctness/useExhaustiveDependencies: a run found here is followed once, from the status that showed it.
	useEffect(() => {
		if (runningHere && status) void flow.follow(status)
	}, [runningHere])
	return { ...state, press: flow.press }
}
