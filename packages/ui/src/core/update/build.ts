/**
 * How a page finds the build its server serves.
 * A build key names one build of the web app, such as the time it was built, and differs between any two builds.
 */
export type BuildWatch = {
	/** The key of the build this page loaded, or null outside a built bundle, which is never stale. */
	loaded: string | null
	/** Resolves to the key of the build the server serves now, or null when it cannot be read. */
	read: () => Promise<string | null>
	/** Dispatched on `window` to check now rather than within the hour. */
	checkEvent: string
	/** A `BroadcastChannel` on which other tabs of the app ask for a check. */
	channel?: string
}

type Events = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>

type Page = Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'>

type Schedule = { now: () => void; stop: () => void }

type WatchOptions = {
	loaded: string
	onStale: (served: string | null) => void
	read: () => Promise<string | null>
	checkEvent: string
	channel?: Pick<BroadcastChannel, 'addEventListener' | 'close'>
	online?: () => boolean
	page?: Page
	/** Where `checkEvent` and failed module loads arrive. */
	events?: Events
}

const CHECK_EVERY = 60 * 60_000

/** Asks this tab, and with `channel` the app's other open tabs, to look for a new build now. */
export function checkForNewBuild(checkEvent: string, channel?: string): void {
	window.dispatchEvent(new Event(checkEvent))
	if (!channel || typeof BroadcastChannel !== 'function') return
	const open = new BroadcastChannel(channel)
	open.postMessage('check')
	open.close()
}

/** The JSON at `path`, read past every cache, or null when it cannot be read. */
export async function fetchJson(path: string): Promise<unknown> {
	try {
		const response = await fetch(path, { cache: 'no-store' })
		return response.ok ? await response.json() : null
	} catch {
		return null
	}
}

/**
 * Runs `check` hourly while the page is in view, and on `checkEvent`.
 * A check due while the page is hidden runs when it is shown again, as does one an hour after the last.
 */
export function hourlyInView(
	check: () => void,
	checkEvent: string,
	page: Page = document,
	events: Events = window,
): Schedule {
	let checkedAt = Date.now()
	let missed = false
	function now(): void {
		missed = page.visibilityState === 'hidden'
		if (missed) return
		checkedAt = Date.now()
		check()
	}
	function shown(): void {
		if (missed || Date.now() - checkedAt >= CHECK_EVERY) now()
	}
	const timer = setInterval(now, CHECK_EVERY)
	page.addEventListener('visibilitychange', shown)
	events.addEventListener(checkEvent, now)
	return {
		now,
		stop() {
			clearInterval(timer)
			page.removeEventListener('visibilitychange', shown)
			events.removeEventListener(checkEvent, now)
		},
	}
}

/**
 * Calls `onStale` with each new build the server serves, or with null once it serves `loaded` again.
 * Checks on {@link hourlyInView}'s schedule, and when another tab asks on `channel`.
 * A module that fails to load triggers a check, since a newer build can have replaced it.
 * A build that cannot be read counts as no change, so being offline cannot raise it.
 */
export function watchForNewBuild({
	loaded,
	onStale,
	read,
	checkEvent,
	channel,
	online = () => navigator.onLine !== false,
	page = document,
	events = window,
}: WatchOptions): () => void {
	let stopped = false
	let reported = loaded
	async function check(): Promise<void> {
		if (!online()) return
		const latest = await read()
		if (stopped || !latest || latest === reported) return
		reported = latest
		onStale(latest === loaded ? null : latest)
	}
	const schedule = hourlyInView(() => void check(), checkEvent, page, events)
	function rejected(event: Event): void {
		if (isModuleFailure(event)) schedule.now()
	}
	events.addEventListener('unhandledrejection', rejected)
	events.addEventListener('vite:preloadError', schedule.now)
	channel?.addEventListener('message', schedule.now)
	return () => {
		stopped = true
		schedule.stop()
		events.removeEventListener('unhandledrejection', rejected)
		events.removeEventListener('vite:preloadError', schedule.now)
		channel?.close()
	}
}

/**
 * {@link watchForNewBuild} over `build`, with its channel opened where the browser has `BroadcastChannel`.
 * Watches nothing outside a built bundle. Returns a function that stops watching.
 */
export function watchBuild(
	build: BuildWatch,
	onStale: (served: string | null) => void,
): () => void {
	const { loaded, read, checkEvent, channel } = build
	if (!loaded) return () => {}
	return watchForNewBuild({
		loaded,
		onStale,
		read,
		checkEvent,
		channel:
			channel && typeof BroadcastChannel === 'function'
				? new BroadcastChannel(channel)
				: undefined,
	})
}

/** A dynamic import whose file is gone, as when the server has replaced the bundle this page came from. */
function isModuleFailure(event: Event): boolean {
	const reason = 'reason' in event ? event.reason : null
	return (
		reason instanceof TypeError &&
		/dynamically imported module|Importing a module script failed/.test(reason.message)
	)
}
