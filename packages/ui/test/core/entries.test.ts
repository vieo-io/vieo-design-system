import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const SRC = resolve(__dirname, '../../src')

/** Every bare package each entry's source reaches through its relative imports. */
function packagesReached(entry: string): Set<string> {
	const seen = new Set<string>()
	const packages = new Set<string>()
	const visit = (file: string) => {
		if (seen.has(file)) return
		seen.add(file)
		for (const [, from] of readFileSync(file, 'utf8').matchAll(
			/(?:from|import\(?) ?'([^']+)'/g,
		)) {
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

function sourceOf(specifier: string): string {
	const path = specifier.replace(/\.js$/, '')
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

// Node, which loads a dependency's built files in an app's tests, resolves a relative import only by its full name.
it.each(['core', 'react'])('every relative import in the %s entry names its .js file', (entry) => {
	const files = readdirSync(join(SRC, entry), { recursive: true, encoding: 'utf8' }).filter(
		(file) => /\.tsx?$/.test(file),
	)
	const bare = files.flatMap((file) =>
		[...readFileSync(join(SRC, entry, file), 'utf8').matchAll(/from '(\.[^']+)'/g)]
			.map(([, from]) => from)
			.filter((from) => !from?.endsWith('.js'))
			.map((from) => `${file}: ${from}`),
	)
	expect(bare).toEqual([])
})
