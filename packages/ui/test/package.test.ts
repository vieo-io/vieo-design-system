import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, normalize, relative, resolve } from 'node:path'

type Manifest = {
	exports: Record<string, string | Record<string, string>>
	files: string[]
}

const PACKAGE = resolve(__dirname, '..')

/** Fails unless the file at `path`, relative to the package, exists and `npm pack` takes it by the manifest's `files`. */
function expectShipped(path: string) {
	expect(existsSync(join(PACKAGE, path)), path).toBe(true)
	const shipped = readManifest().files.some((entry) =>
		new RegExp(`^${entry.replaceAll('.', '\\.').replaceAll('*', '[^/]*')}(/|$)`).test(path),
	)
	expect(shipped, path).toBe(true)
}

function exportTargets(): string[] {
	return Object.values(readManifest().exports).flatMap((target) =>
		typeof target === 'string' ? [normalize(target)] : Object.values(target).map(normalize),
	)
}

function readManifest(): Manifest {
	return JSON.parse(readFileSync(join(PACKAGE, 'package.json'), 'utf8'))
}

test.each(exportTargets())('the export %s names a file the package ships', (target) => {
	expectShipped(target)
})

test('every font the stylesheet loads ships in the package', () => {
	const stylesheet = join(PACKAGE, 'fonts/fonts.css')
	const urls = [...readFileSync(stylesheet, 'utf8').matchAll(/url\("([^"]+)"\)/g)].map(
		([, url]) => url ?? '',
	)
	expect(urls).toEqual(['./fonts/geist.woff2', './fonts/geist-mono.woff2'])
	for (const url of urls) expectShipped(relative(PACKAGE, join(dirname(stylesheet), url)))
})

test.each(['fonts/OFL-geist.txt', 'fonts/OFL-geist-mono.txt', 'fonts/sources.json'])(
	'the package ships the fonts’ %s',
	(file) => {
		expectShipped(file)
	},
)

test('the tokens entry imports nothing', () => {
	const entry = readFileSync(join(PACKAGE, 'tokens/dist/index.js'), 'utf8')
	expect(entry).not.toMatch(/\bimport\b|\bfrom\s*['"]|\brequire\(/)
})
