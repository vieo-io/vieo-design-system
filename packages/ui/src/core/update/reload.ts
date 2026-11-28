type ReloadOptions = {
	loaded: string | null
	read: () => Promise<string | null>
	reload: () => void
	wait?: (ms: number) => Promise<void>
}

/** About 100 seconds of reads: one, two, and four seconds apart, then eight seconds apart. */
const READS = 15

/**
 * Reloads once the server serves a build other than `loaded`, so the reload cannot come back to the old one.
 * Reloads anyway once the reads run out.
 */
export async function reloadWhenServing({
	loaded,
	read,
	reload,
	wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: ReloadOptions): Promise<void> {
	for (let attempt = 0; attempt < READS; attempt++) {
		const served = await read().catch(() => null)
		if (served !== null && served !== loaded) break
		if (attempt < READS - 1) await wait(Math.min(1000 * 2 ** attempt, 8000))
	}
	reload()
}
