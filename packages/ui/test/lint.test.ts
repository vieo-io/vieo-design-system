import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const REPOSITORY = resolve(__dirname, '../../..')

/** Biome's output for `source`, linted under the repository's own config. */
function lint(source: string): { failed: boolean; output: string } {
	const folder = mkdtempSync(join(tmpdir(), 'vds-lint-'))
	try {
		writeFileSync(join(folder, 'effects.tsx'), source)
		const run = spawnSync(
			join(REPOSITORY, 'node_modules/.bin/biome'),
			['lint', `--config-path=${join(REPOSITORY, 'biome.json')}`, 'effects.tsx'],
			{ cwd: folder, encoding: 'utf8' },
		)
		return { failed: run.status !== 0, output: run.stdout + run.stderr }
	} finally {
		rmSync(folder, { recursive: true, force: true })
	}
}

describe('the effect callback lint', () => {
	it.each([
		['an expression-bodied createEffect', 'createEffect(() => 1, (at) => go(at))'],
		[
			'an expression-bodied createEffect with options',
			'createEffect(() => 1, (at) => go(at), { name: "x" })',
		],
		['an expression-bodied createRenderEffect', 'createRenderEffect(() => 1, (at) => go(at))'],
		['an expression-bodied createTrackedEffect', 'createTrackedEffect(() => go())'],
		['an expression-bodied onSettled', 'onSettled(() => go())'],
		['an async arrow', 'createEffect(() => 1, async (at) => {\n\tawait go(at)\n})'],
		['an async function', 'onSettled(async function () {\n\tawait go()\n})'],
	])('%s callback fails lint', (_name, call) => {
		const { failed, output } = lint(`${call}\n`)
		expect(failed).toBe(true)
		expect(output).toContain("An effect callback's return value is its cleanup")
	})

	it.each([
		['a block body', 'createEffect(() => 1, (at) => {\n\tgo(at)\n})'],
		['a block body returning a cleanup', 'onSettled(() => {\n\treturn go()\n})'],
		['an arrow returning a cleanup', 'createEffect(() => 1, (at) => () => go(at))'],
		['the compute function', 'createEffect(() => read(), (at) => {\n\tgo(at)\n})'],
	])('%s passes lint', (_name, call) => {
		const { failed, output } = lint(`${call}\n`)
		expect(failed, output).toBe(false)
	})
})
