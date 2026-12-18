import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { type IconNode, toPath } from './toPath.ts'

const LUCIDE = 'lucide/dist/esm/icons'

const OUTPUT = fileURLToPath(new URL('../src/core/lucidePaths.ts', import.meta.url))

const names: string[] = JSON.parse(
	readFileSync(fileURLToPath(new URL('lucide.json', import.meta.url)), 'utf8'),
)
const { version } = JSON.parse(
	readFileSync(fileURLToPath(import.meta.resolve('lucide/package.json')), 'utf8'),
)
const entries = await Promise.all(
	names.map(async (name) => {
		const nodes: IconNode[] = (await import(`${LUCIDE}/${name}.mjs`)).default
		return `\t'${name}': '${toPath(nodes)}',`
	}),
)
writeFileSync(
	OUTPUT,
	[
		`// Written by icons/build.ts from lucide ${version}, under the licences in LICENSE-lucide. Edit icons/lucide.json instead.`,
		'',
		'/** The lucide icons ui draws, each joined into one path in the same 24-unit box. */',
		'export const LUCIDE_PATHS = {',
		...entries,
		'} as const',
		'',
	].join('\n'),
)
execFileSync('pnpm', ['exec', 'biome', 'format', '--write', OUTPUT], { stdio: 'ignore' })
