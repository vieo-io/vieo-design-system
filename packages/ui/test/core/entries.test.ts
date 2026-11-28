import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const SRC = resolve(__dirname, '../../src')

/** Every bare package each entry's source reaches through its relative imports. */
function packagesReached(entry: string): Set<string> {
	const seen = new Set<string>()
	const packages = new Set<string>()
	const visit = (file: string) => {
		if (seen.has(file)) return
		seen.add(file)
		for (const [, from] of readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)) {
			if (!from) continue
			if (from.startsWith('.')) visit(sourceOf(join(dirname(file), from)))
			else
				packages.add(
					from
						.split('/')
						.slice(0, from.startsWith('@') ? 2 : 1)
						.join('/'),
				)
		}
	}
	visit(sourceOf(join(SRC, entry)))
	return packages
}

function sourceOf(path: string): string {
	for (const candidate of [`${path}.ts`, `${path}.tsx`, join(path, 'index.ts')]) {
		try {
			readFileSync(candidate)
			return candidate
		} catch {}
	}
	throw new Error(`No source for ${path}`)
}

it.each([
	['core', ['solid-js', '@solidjs/web', 'react']],
	['react', ['solid-js', '@solidjs/web']],
	['solid', ['react']],
])('the %s entry reaches none of %j', (entry, forbidden) => {
	const reached = packagesReached(entry)
	expect(forbidden.filter((name) => reached.has(name))).toEqual([])
})
