import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

type Manifest = {
	dependencies?: Record<string, string>
	peerDependencies: Record<string, string>
	peerDependenciesMeta: Record<string, { optional?: boolean }>
}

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

function packagesReachedByCoreOrReact(): Set<string> {
	return new Set([...packagesReached('core'), ...packagesReached('react')])
}

function readManifest(): Manifest {
	return JSON.parse(readFileSync(resolve(__dirname, '../../package.json'), 'utf8'))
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
	['codemirror', ['solid-js', '@solidjs/web', 'react']],
	['core', ['solid-js', '@solidjs/web', 'react']],
	['react', ['solid-js', '@solidjs/web']],
	['solid', ['react']],
])('the %s entry reaches none of %j', (entry, forbidden) => {
	const reached = packagesReached(entry)
	expect(forbidden.filter((name) => reached.has(name))).toEqual([])
})

// An app installs every dependency, whichever entry it imports.
it('every dependency is a package the core entry reaches', () => {
	const reached = packagesReached('core')
	expect(
		Object.keys(readManifest().dependencies ?? {}).filter((name) => !reached.has(name)),
	).toEqual([])
})

it.each(['codemirror', 'core', 'react', 'solid'])(
	'every package the %s entry reaches is a dependency or a peer',
	(entry) => {
		const { dependencies = {}, peerDependencies } = readManifest()
		const undeclared = [...packagesReached(entry)].filter(
			(name) => !(name in dependencies) && !(name in peerDependencies),
		)
		expect(undeclared).toEqual([])
	},
)

it('the core and React entries reach no peer but react', () => {
	const { peerDependencies } = readManifest()
	const peers = [...packagesReachedByCoreOrReact()].filter(
		(name) => name in peerDependencies && name !== 'react',
	)
	expect(peers).toEqual([])
})

it('every peer is optional', () => {
	const { peerDependencies, peerDependenciesMeta } = readManifest()
	expect(
		Object.keys(peerDependencies).filter((name) => !peerDependenciesMeta[name]?.optional),
	).toEqual([])
})

it('every peer is a package an entry reaches', () => {
	const reached = new Set(
		['codemirror', 'core', 'react', 'solid'].flatMap((entry) => [...packagesReached(entry)]),
	)
	expect(
		Object.keys(readManifest().peerDependencies).filter((name) => !reached.has(name)),
	).toEqual([])
})

// Node, which loads a dependency's built files in an app's tests, resolves a relative import only by its full name.
it.each(['codemirror', 'core', 'react'])(
	'every relative import in the %s entry names its .js file',
	(entry) => {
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
	},
)
