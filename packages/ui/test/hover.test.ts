import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const SOURCE = resolve(__dirname, '../src')

/** Each rule whose selector holds `:hover` outside an `@media (hover: hover)` block, as `file: selector`. */
function unguardedHovers(file: string, css: string): string[] {
	const found: string[] = []
	const open: string[] = []
	let prelude = ''
	for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
		if (char === '{') {
			open.push(prelude.trim())
			prelude = ''
		} else if (char === '}') {
			open.pop()
			prelude = ''
		} else if (char === ';') {
			prelude = ''
		} else {
			prelude += char
		}
		if (char !== '{') continue

		const selector = open.at(-1) ?? ''
		const guarded = open.some(
			(outer) => outer.startsWith('@media') && outer.includes('(hover: hover)'),
		)
		if (selector.includes(':hover') && !guarded) found.push(`${file}: ${selector}`)
	}
	return found
}

it('every :hover rule applies only where the pointer can hover, so a tapped control keeps no hover fill', () => {
	const files = readdirSync(SOURCE).filter((file) => file.endsWith('.css'))
	const found = files.flatMap((file) =>
		unguardedHovers(file, readFileSync(join(SOURCE, file), 'utf8')),
	)
	expect(found).toEqual([])
})

it('finds a :hover rule outside the hover media query, and none inside it', () => {
	const css = '.a:hover { color: red; }\n@media (hover: hover) { .b:hover { color: red; } }\n'
	expect(unguardedHovers('x.css', css)).toEqual(['x.css: .a:hover'])
})
