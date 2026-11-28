import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { checkForNewBuild, watchForNewBuild } from '../../../src/core/update/build'

const CHECK = 'test:check-build'
const LOADED = '2026-10-25T09:00:00Z'
const NEWER = '2026-10-25T10:00:00Z'

let channel: EventTarget & { close: () => void }
let events: EventTarget
let online: boolean
let page: EventTarget & { visibilityState: DocumentVisibilityState }

beforeEach(() => {
	vi.useFakeTimers()
	events = new EventTarget()
	channel = Object.assign(new EventTarget(), { close: vi.fn() })
	online = true
	page = Object.assign(new EventTarget(), {
		visibilityState: 'visible' as DocumentVisibilityState,
	})
})

afterEach(() => vi.useRealTimers())

function watch(read: () => Promise<string | null>) {
	const onStale = vi.fn()
	const stop = watchForNewBuild({
		loaded: LOADED,
		onStale,
		read,
		checkEvent: CHECK,
		channel,
		online: () => online,
		page,
		events,
	})
	return Object.assign(onStale, { stop })
}

async function checkNow(): Promise<void> {
	events.dispatchEvent(new Event(CHECK))
	await vi.advanceTimersByTimeAsync(0)
}

it('raises nothing while the served build is the one loaded', async () => {
	const onStale = watch(async () => LOADED)
	await vi.advanceTimersByTimeAsync(3 * 60 * 60_000)
	expect(onStale).not.toHaveBeenCalled()
})

it('raises once for each build the server goes on to serve', async () => {
	const read = vi.fn(async () => NEWER)
	const onStale = watch(read)
	await vi.advanceTimersByTimeAsync(3 * 60 * 60_000)
	expect(onStale).toHaveBeenCalledExactlyOnceWith(NEWER)
	read.mockResolvedValue('2026-10-25T11:00:00Z')
	await vi.advanceTimersByTimeAsync(60 * 60_000)
	expect(onStale).toHaveBeenCalledTimes(2)
	expect(onStale).toHaveBeenLastCalledWith('2026-10-25T11:00:00Z')
})

it('reports null once the server serves the loaded build again', async () => {
	const read = vi.fn(async () => NEWER)
	const onStale = watch(read)
	await checkNow()
	read.mockResolvedValue(LOADED)
	await checkNow()
	expect(onStale).toHaveBeenLastCalledWith(null)
	expect(onStale).toHaveBeenCalledTimes(2)
})

it('checks at once when asked', async () => {
	const onStale = watch(async () => NEWER)
	await checkNow()
	expect(onStale).toHaveBeenCalledOnce()
})

it('checks at once when another tab asks on the channel', async () => {
	const onStale = watch(async () => NEWER)
	channel.dispatchEvent(new Event('message'))
	await vi.advanceTimersByTimeAsync(0)
	expect(onStale).toHaveBeenCalledOnce()
})

it('skips a hidden page, and checks when it is shown again after an hour', async () => {
	page.visibilityState = 'hidden'
	const onStale = watch(async () => NEWER)
	await vi.advanceTimersByTimeAsync(60 * 60_000)
	expect(onStale).not.toHaveBeenCalled()
	page.visibilityState = 'visible'
	page.dispatchEvent(new Event('visibilitychange'))
	await vi.advanceTimersByTimeAsync(0)
	expect(onStale).toHaveBeenCalledOnce()
})

it('a check asked for while the page is hidden runs once it is shown', async () => {
	const read = vi.fn(async () => null)
	watch(read)
	page.visibilityState = 'hidden'
	events.dispatchEvent(new Event(CHECK))
	await vi.advanceTimersByTimeAsync(0)
	expect(read).not.toHaveBeenCalled()
	page.visibilityState = 'visible'
	page.dispatchEvent(new Event('visibilitychange'))
	await vi.advanceTimersByTimeAsync(0)
	expect(read).toHaveBeenCalledOnce()
})

it('does not check when the page is shown again within the hour', async () => {
	const read = vi.fn(async () => null)
	watch(read)
	await vi.advanceTimersByTimeAsync(30 * 60_000)
	page.dispatchEvent(new Event('visibilitychange'))
	await vi.advanceTimersByTimeAsync(0)
	expect(read).not.toHaveBeenCalled()
})

it('counts the hour a page shown again waits from the last check', async () => {
	const read = vi.fn(async () => null)
	watch(read)
	await vi.advanceTimersByTimeAsync(90 * 60_000)
	page.dispatchEvent(new Event('visibilitychange'))
	await vi.advanceTimersByTimeAsync(0)
	expect(read).toHaveBeenCalledOnce()
})

it.each([
	['a build that cannot be read', true],
	['a check while offline', false],
])('counts %s as no change', async (_, isOnline) => {
	online = isOnline
	const onStale = watch(async () => (isOnline ? null : NEWER))
	await checkNow()
	expect(onStale).not.toHaveBeenCalled()
})

it('checks at once when a dynamic import fails, and not on other rejections', async () => {
	const read = vi.fn(async () => null)
	watch(read)
	const rejected = (reason: unknown) => Object.assign(new Event('unhandledrejection'), { reason })
	events.dispatchEvent(rejected(new Error('something else')))
	await vi.advanceTimersByTimeAsync(0)
	expect(read).not.toHaveBeenCalled()
	events.dispatchEvent(
		rejected(new TypeError('Failed to fetch dynamically imported module: x.js')),
	)
	await vi.advanceTimersByTimeAsync(0)
	expect(read).toHaveBeenCalledOnce()
	events.dispatchEvent(new Event('vite:preloadError'))
	await vi.advanceTimersByTimeAsync(0)
	expect(read).toHaveBeenCalledTimes(2)
})

it('raises once when two checks in flight both find a newer build', async () => {
	let answer = (_: string) => {}
	const read = vi.fn(() => new Promise<string | null>((resolve) => (answer = resolve)))
	const onStale = watch(read)
	events.dispatchEvent(new Event(CHECK))
	const firstAnswer = answer
	events.dispatchEvent(new Event(CHECK))
	firstAnswer(NEWER)
	answer(NEWER)
	await vi.advanceTimersByTimeAsync(0)
	expect(onStale).toHaveBeenCalledOnce()
})

it('stops checking and closes the channel once stopped', async () => {
	const read = vi.fn(async () => NEWER)
	const onStale = watch(read)
	onStale.stop()
	await checkNow()
	await vi.advanceTimersByTimeAsync(60 * 60_000)
	expect(read).not.toHaveBeenCalled()
	expect(channel.close).toHaveBeenCalled()
})

it('asks this tab with the event and the other tabs on the channel', () => {
	const tab = new EventTarget()
	const asked = vi.fn()
	tab.addEventListener(CHECK, asked)
	const posts: Array<[string, unknown]> = []
	const closed: string[] = []
	vi.stubGlobal('window', tab)
	vi.stubGlobal(
		'BroadcastChannel',
		class {
			constructor(readonly name: string) {}
			postMessage(message: unknown): void {
				posts.push([this.name, message])
			}
			close(): void {
				closed.push(this.name)
			}
		},
	)
	checkForNewBuild(CHECK, 'test:build')
	vi.unstubAllGlobals()
	expect(asked).toHaveBeenCalledOnce()
	expect(posts).toEqual([['test:build', 'check']])
	expect(closed).toEqual(['test:build'])
})
