import { type JSX, Match, Show, Switch } from '@solidjs/web'
import { createEffect, createMemo, createSignal } from 'solid-js'
import type { BuildWatch } from '../../core/update/build'
import { isPutOff, putOff } from '../../core/update/notNow'
import { type AppOffer, pickOffer } from '../../core/update/offer'
import {
	IDLE_FLOW,
	refreshPage,
	runToFollow,
	serverFlow,
	type UpdateNoticeApp,
} from '../../core/update/serverFlow'
import type { UpdateSource, UpdateStatus } from '../../core/update/types'
import { Offer } from './Offer'

export type { UpdateNoticeApp }

export type SolidOffer = AppOffer<JSX.Element>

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
	first?: SolidOffer | null
	last?: SolidOffer | null
	/** Draws the Not now button in place of the package's own. */
	renderNotNow?: (press: () => void) => JSX.Element
}

/**
 * Pins one card for whatever is newer, in the order {@link pickOffer} gives.
 * One press of Refresh to update on the server's update updates the server, follows it, and reloads once into the new
 * build. A viewer who may update the server and finds an update already running follows it, then is offered the refresh.
 */
export function UpdateNotice(props: UpdateNoticeProps) {
	const [flowState, setFlowState] = createSignal(IDLE_FLOW)
	const flow = serverFlow({
		get source() {
			return props.source
		},
		get build() {
			return props.build
		},
		get app() {
			return props.app
		},
		readAgain: () => props.readAgain(),
		status: () => props.status,
		change: (change) => setFlowState((was) => ({ ...was, ...change })),
	})
	// Following a run sets `taken`, so a run found here is followed once, from the status that showed it.
	const runFound = createMemo(() =>
		runToFollow(props.status, flowState()) ? props.status : null,
	)
	createEffect(runFound, (found) => {
		if (found) void flow.follow(found)
	})
	const [putOffNow, setPutOffNow] = createSignal<string | null>(null)
	const offer = createMemo(() =>
		pickOffer({
			first: props.first,
			last: props.last,
			server: flowState().taken ?? props.status,
			stale: props.stale,
		}),
	)
	const key = () => offer()?.key ?? ''
	const hidden = () => !offer() || putOffNow() === key() || isPutOff(props.app.notNowKey, key())
	const notNow = () => {
		putOff(props.app.notNowKey, key())
		setPutOffNow(key())
	}
	const appOffer = () => {
		const shown = offer()
		return shown?.kind === 'app' ? shown.offer : undefined
	}
	const serverOffer = () => {
		const shown = offer()
		return shown?.kind === 'server' ? shown.status : undefined
	}
	return (
		<div class='vieo-update-notice' id='update-notice' role='status' hidden={hidden()}>
			<Switch>
				<Match when={appOffer()}>{(app) => <>{app().node}</>}</Match>
				<Match when={offer()?.kind === 'refresh'}>
					<Offer
						text='New version ready'
						whatsNew={props.app.whatsNew}
						id='update-reload'
						label='Refresh to update'
						onPress={() => void refreshPage(props.build, props.app)}
					/>
				</Match>
				<Match when={serverOffer()}>
					{(offered) => (
						<Show
							when={flowState().step}
							fallback={
								<Offer
									text={flowState().stopped ?? 'New version ready'}
									whatsNew={props.app.whatsNew}
									id='update-reload'
									label='Refresh to update'
									onPress={() => void flow.press(offered())}
								/>
							}
						>
							{(step) => <span>{step()}</span>}
						</Show>
					)}
				</Match>
			</Switch>
			<Show when={props.renderNotNow} fallback={<NotNow onPress={notNow} />}>
				{(render) => <>{render()(notNow)}</>}
			</Show>
		</div>
	)
}

function NotNow(props: { onPress: () => void }) {
	return (
		<button
			type='button'
			class='vieo-update-not-now'
			id='update-not-now'
			aria-label='Not now'
			title='Not now'
			onClick={() => props.onPress()}
		>
			<svg viewBox='0 0 24 24' aria-hidden='true'>
				<path d='M18 6 6 18M6 6l12 12' />
			</svg>
		</button>
	)
}
