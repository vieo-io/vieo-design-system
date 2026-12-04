import { cleanup, fireEvent, render, screen } from '@solidjs/testing-library'
import { flush } from 'solid-js'
import { afterEach, beforeEach, expect, it, type Mock, vi } from 'vitest'
import type { BuildWatch } from '../../../src/core/update/build'
import type { StartAnswer, UpdateSource, UpdateStatus } from '../../../src/core/update/types'
import { useStaleBuild, useUpdateStatus } from '../../../src/solid/update/hooks'
import { UpdateNotice, type UpdateNoticeApp } from '../../../src/solid/update/UpdateNotice'
import { shapeOf, UPDATE_CARD_SHAPE } from '../../chromeShape'
import { status } from '../../core/update/testStatus'

type Server = {
	/** What the server answers; a test changes it as the update goes on. */
	now: UpdateStatus | Error
	served: string
	answer: StartAnswer | Error
	source: UpdateSource
}

const CHECK = 'test:check-build'

const FOUND_NOTHING = {
	state: 'current',
	exit: 0,
	output: '',
	from: '0.2.31',
	to: '0.2.31',
	at: 9,
} as const

const LOADED = 'build-1'

const BUILD: BuildWatch = {
	loaded: LOADED,
	read: async () => server.served,
	checkEvent: CHECK,
}

let reload: Mock<() => void>
let server: Server

function Card(props: { app: UpdateNoticeApp }) {
	const stale = useStaleBuild(BUILD)
	const [current, readAgain] = useUpdateStatus(server.source, CHECK)
	return (
		<UpdateNotice
			source={server.source}
			status={current()}
			readAgain={readAgain}
			build={BUILD}
			stale={stale()}
			app={props.app}
		/>
	)
}

function card(): HTMLElement {
	return screen.getByRole('status', { hidden: true })
}

async function drawn(app: Partial<UpdateNoticeApp> = {}): Promise<void> {
	render(() => <Card app={{ whatsNew: '#about', notNowKey: 'test:not-now', reload, ...app }} />)
	await settle(0)
}

function press(): void {
	fireEvent.click(screen.getByRole('button', { name: 'Refresh to update' }))
	flush()
}

/** Has each read take a moment, as a real request does, so its answer lands after the render it was asked from. */
function readsTakeAMoment(): void {
	const read = server.source.read
	server.source.read = vi.fn(async () => {
		await new Promise((resolve) => setTimeout(resolve, 2))
		return read()
	})
}

/** The server comes back on 0.2.32 with the build that goes with it. */
function restartedOnNewVersion(): void {
	server.now = status({ installed: '0.2.32', newer: false })
	server.served = 'build-2'
}

/** Moves the clock on, letting the answers due in that time reach the card. */
async function settle(ms: number): Promise<void> {
	await vi.advanceTimersByTimeAsync(ms)
	flush()
}

function shown(visibility: DocumentVisibilityState): void {
	Object.defineProperty(document, 'visibilityState', { value: visibility, configurable: true })
	document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
	vi.useFakeTimers()
	localStorage.clear()
	reload = vi.fn<() => void>()
	server = {
		now: status(),
		served: LOADED,
		answer: 'started',
		source: { read: vi.fn(), start: vi.fn() },
	}
	server.source = {
		read: vi.fn(async () => {
			if (server.now instanceof Error) throw server.now
			return server.now
		}),
		start: vi.fn(async () => {
			if (server.answer instanceof Error) throw server.answer
			if (server.answer === 'started')
				server.now = { ...(server.now as UpdateStatus), running: true }
			return server.answer
		}),
	}
})

afterEach(() => {
	vi.useRealTimers()
})

it('one press updates the server, follows it, and reloads once into the new build', async () => {
	await drawn()
	expect(card().textContent).toContain('New version ready')
	press()
	await settle(0)
	expect(card().textContent).toBe('Updating the server…')
	server.now = new TypeError('Failed to fetch')
	await settle(2000)
	expect(card().textContent).toBe('Restarting…')
	restartedOnNewVersion()
	await settle(2000)
	expect(server.source.start).toHaveBeenCalledExactlyOnceWith('0.2.32')
	expect(reload).toHaveBeenCalledOnce()
})

it('a press answered running follows that run and reloads once it ends', async () => {
	server.answer = 'running'
	await drawn()
	press()
	await settle(0)
	expect(card().textContent).toBe('Updating the server…')
	restartedOnNewVersion()
	await settle(2000)
	expect(reload).toHaveBeenCalledOnce()
})

it('a page that loads mid-run shows Updating, follows, then offers the refresh without reloading', async () => {
	server.now = status({ running: true })
	await drawn()
	expect(card().textContent).toBe('Updating the server…')
	restartedOnNewVersion()
	await settle(2000)
	await settle(0)
	expect(reload).not.toHaveBeenCalled()
	expect(card().textContent).toContain('New version ready')
	press()
	await settle(0)
	expect(server.source.start).not.toHaveBeenCalled()
	expect(reload).toHaveBeenCalledOnce()
})

it('a press while something ends on restart asks first, and a no starts nothing', async () => {
	server.now = status({ blockers: 2 })
	const confirm = vi.fn(async () => false)
	await drawn({ confirm })
	press()
	await settle(0)
	expect(confirm).toHaveBeenCalledOnce()
	expect(server.source.start).not.toHaveBeenCalled()
	expect(card().textContent).toContain('New version ready')
})

it('a press with nothing to end asks nothing', async () => {
	const confirm = vi.fn(async () => true)
	await drawn({ confirm })
	press()
	await settle(0)
	expect(confirm).not.toHaveBeenCalled()
	expect(server.source.start).toHaveBeenCalledOnce()
})

it.each<[string, StartAnswer | Error, string]>([
	['refused', { refused: 'Only the owner can update it' }, 'Only the owner can update it'],
	['unreachable', new Error('Failed to fetch'), 'Failed to fetch'],
])(
	'a start the server %s says why and offers Refresh to update again',
	async (_, answer, reason) => {
		server.answer = answer
		await drawn()
		press()
		await settle(0)
		expect(card().textContent).toContain(`The server didn’t start its update: ${reason}`)
		screen.getByRole('button', { name: 'Refresh to update' })
	},
)

it('an update that fails says why and offers Refresh to update again', async () => {
	await drawn()
	press()
	await settle(0)
	server.now = status({
		last: {
			state: 'failed',
			exit: 100,
			output: 'E: no space',
			from: '0.2.31',
			to: null,
			at: 9,
		},
	})
	await settle(2000)
	expect(card().textContent).toContain('The server’s update stopped: E: no space')
	expect(reload).not.toHaveBeenCalled()
	screen.getByRole('button', { name: 'Refresh to update' })
})

it('a press for a release the server already has reloads a stale page', async () => {
	server.answer = 'current'
	server.served = 'build-2'
	await drawn()
	press()
	await settle(0)
	expect(reload).toHaveBeenCalledOnce()
})

it('a press for a release the server already has runs the app’s step before it reloads', async () => {
	server.answer = 'current'
	server.served = 'build-2'
	const afterUpdate = vi.fn(async () => true)
	await drawn({ afterUpdate })
	press()
	await settle(0)
	expect(afterUpdate).toHaveBeenCalledOnce()
	expect(reload).not.toHaveBeenCalled()
})

it('a press for a release the server already has leaves a current page where it is', async () => {
	server.answer = 'current'
	await drawn()
	server.now = status({ installed: '0.2.32', newer: false })
	press()
	await settle(0)
	expect(reload).not.toHaveBeenCalled()
	expect(card().hidden).toBe(true)
})

it('Not now hides that release, and the next one shows again', async () => {
	await drawn()
	fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
	flush()
	expect(card().hidden).toBe(true)
	server.now = status({ latest: '0.2.33' })
	window.dispatchEvent(new Event(CHECK))
	await settle(0)
	expect(card().hidden).toBe(false)
})

it('a viewer who may not update the server is offered the page’s refresh only', async () => {
	server.now = status({ mayStart: false })
	server.served = 'build-2'
	await drawn()
	expect(card().hidden).toBe(true)
	window.dispatchEvent(new Event(CHECK))
	await settle(0)
	press()
	await settle(0)
	expect(server.source.start).not.toHaveBeenCalled()
	expect(reload).toHaveBeenCalledOnce()
})

it('runs the app’s step after an update, which can take the page elsewhere itself', async () => {
	const afterUpdate = vi.fn(async () => true)
	await drawn({ afterUpdate })
	press()
	await settle(0)
	restartedOnNewVersion()
	await settle(2000)
	expect(afterUpdate).toHaveBeenCalledOnce()
	expect(reload).not.toHaveBeenCalled()
})

it.each([
	['the server says the run is over', false],
	['the server still says it runs once the new version answers', true],
])(
	'a page that followed a run it found does not follow it again once %s',
	async (_, stillRunning) => {
		readsTakeAMoment()
		server.now = status({ running: true })
		await drawn()
		await settle(10)
		expect(card().textContent).toBe('Updating the server…')
		server.now = status({ installed: '0.2.32', newer: false, running: stillRunning })
		server.served = 'build-2'
		// A millisecond at a time, so each render lands between reads as it does in a browser.
		for (let ms = 0; ms < 2010; ms++) await settle(1)
		const reads = vi.mocked(server.source.read).mock.calls.length
		for (let ms = 0; ms < 6000; ms += 10) await settle(10)
		expect(vi.mocked(server.source.read).mock.calls.length).toBe(reads)
		expect(card().textContent).toContain('New version ready')
	},
)

it('a page hidden when the run it followed ends offers the refresh once shown', async () => {
	server.now = status({ running: true })
	await drawn()
	shown('hidden')
	restartedOnNewVersion()
	await settle(2000)
	await settle(0)
	shown('visible')
	await settle(0)
	expect(card().hidden).toBe(false)
	expect(card().textContent).toContain('New version ready')
	delete (document as { visibilityState?: unknown }).visibilityState
})

it('an app step after an update that rejects still reloads into the new build', async () => {
	const afterUpdate = vi.fn(async () => {
		throw new Error('Failed to fetch')
	})
	await drawn({ afterUpdate })
	press()
	await settle(0)
	restartedOnNewVersion()
	await settle(2000)
	expect(reload).toHaveBeenCalledOnce()
})

it.each([
	['reloads once the server serves a newer build', 'build-2', 1],
	['stays where it is while the server serves this build', LOADED, 0],
])('a pressed update that finds nothing newer %s', async (_, served, reloads) => {
	await drawn()
	press()
	await settle(0)
	server.now = status({
		last: { state: 'current', exit: 0, output: '', from: '0.2.31', to: '0.2.31', at: 9 },
	})
	server.served = served
	await settle(2000)
	expect(reload).toHaveBeenCalledTimes(reloads)
})

it('an update with no end in 12 minutes says so and does not reload', async () => {
	await drawn()
	press()
	await settle(12 * 60_000 + 2000)
	expect(card().textContent).toContain('The server’s update hasn’t finished in 12 minutes.')
	expect(reload).not.toHaveBeenCalled()
	screen.getByRole('button', { name: 'Refresh to update' })
})

it('a press agreed to while something ends on restart starts the update', async () => {
	server.now = status({ blockers: 1 })
	const confirm = vi.fn(async () => true)
	await drawn({ confirm })
	press()
	await settle(0)
	expect(confirm).toHaveBeenCalledOnce()
	expect(server.source.start).toHaveBeenCalledExactlyOnceWith('0.2.32')
})

it('a run found by a viewer who may not update the server is not followed', async () => {
	server.now = status({ running: true, mayStart: false })
	await drawn()
	await settle(4000)
	expect(card().textContent).not.toContain('Updating the server…')
	expect(server.source.read).toHaveBeenCalledOnce()
})

it.each([
	[
		'a followed run that finds nothing newer',
		async () => {
			server.now = status({ running: true })
			await drawn()
			server.now = status({ last: FOUND_NOTHING })
			await settle(2000)
		},
	],
	[
		'a press the server answers current',
		async () => {
			server.answer = 'current'
			await drawn()
			press()
			await settle(0)
		},
	],
])(
	'after %s, a run another viewer starts on the same version is followed',
	async (_, foundNothing) => {
		await foundNothing()
		server.now = status({ running: true, last: FOUND_NOTHING })
		window.dispatchEvent(new Event(CHECK))
		await settle(0)
		expect(card().textContent).toBe('Updating the server…')
	},
)

it('a release put off stays hidden when the page loads again', async () => {
	await drawn()
	fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
	flush()
	cleanup()
	await drawn()
	expect(card().hidden).toBe(true)
})

it('draws the card every binding draws', async () => {
	await drawn()
	expect(shapeOf(card())).toEqual(UPDATE_CARD_SHAPE)
})

it('draws the app’s first offer ahead of the server’s, with the app’s own Not now', async () => {
	render(() => (
		<UpdateNotice
			source={server.source}
			status={status()}
			readAgain={() => {}}
			build={BUILD}
			stale={null}
			app={{ whatsNew: '#about', notNowKey: 'test:not-now', reload }}
			first={{ key: 'restart:2', node: <span>Restart to update</span> }}
			last={{ key: 'later', node: <span>Last</span> }}
			renderNotNow={(press) => (
				<button type='button' onClick={press}>
					Later
				</button>
			)}
		/>
	))
	flush()
	expect(card().textContent).toBe('Restart to updateLater')
	fireEvent.click(screen.getByRole('button', { name: 'Later' }))
	flush()
	expect(card().hidden).toBe(true)
	expect(localStorage.getItem('test:not-now')).toBe('restart:2')
})

it('stays on its step while a read between its polls finds the new version installed', async () => {
	await drawn()
	press()
	await settle(0)
	server.now = status({ installed: '0.2.32', newer: false })
	window.dispatchEvent(new Event(CHECK))
	await settle(0)
	expect(card().hidden).toBe(false)
	expect(card().textContent).toBe('Updating the server…')
})

it('stops reading the server once the card is gone', async () => {
	await drawn()
	cleanup()
	const reads = vi.mocked(server.source.read).mock.calls.length
	window.dispatchEvent(new Event(CHECK))
	await settle(0)
	expect(vi.mocked(server.source.read).mock.calls.length).toBe(reads)
})
