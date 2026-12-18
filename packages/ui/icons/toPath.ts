/** An SVG element as lucide lists it. */
export type IconNode = readonly [tag: string, attributes: Readonly<Record<string, string>>]

/**
 * One path `d` that draws every element of a lucide icon, for an `Icon` that draws a single path.
 * Each element becomes a sub-path that starts with an absolute move, so joining them moves nothing.
 */
export function toPath(nodes: readonly IconNode[]): string {
	return nodes.map(([tag, attributes]) => subPath(tag, attributes)).join('')
}

/**
 * `d` with its first move made absolute.
 * A leading `m` is absolute only at the start of a path, and the pairs after its first are relative lines.
 */
function absoluteStart(d: string): string {
	const match = /^\s*m\s*(-?[\d.]+)[\s,]*(-?[\d.]+)(.*)$/s.exec(d)
	if (!match) return d
	const [, x, y, rest] = match
	return /^\s*[-\d.]/.test(rest) ? `M${x} ${y}l${rest.trimStart()}` : `M${x} ${y}${rest}`
}

function numbers(attributes: Readonly<Record<string, string>>, ...names: string[]): number[] {
	return names.map((name) => Number(attributes[name] ?? 0))
}

function rect(attributes: Readonly<Record<string, string>>): string {
	const [x, y, width, height] = numbers(attributes, 'x', 'y', 'width', 'height')
	const rx = Number(attributes.rx ?? attributes.ry ?? 0)
	const ry = Number(attributes.ry ?? attributes.rx ?? 0)
	if (!rx) return `M${x} ${y}h${width}v${height}h${-width}Z`
	const across = width - 2 * rx
	const down = height - 2 * ry
	return (
		`M${x + rx} ${y}h${across}a${rx} ${ry} 0 0 1 ${rx} ${ry}v${down}` +
		`a${rx} ${ry} 0 0 1 ${-rx} ${ry}h${-across}a${rx} ${ry} 0 0 1 ${-rx} ${-ry}` +
		`v${-down}a${rx} ${ry} 0 0 1 ${rx} ${-ry}Z`
	)
}

function subPath(tag: string, attributes: Readonly<Record<string, string>>): string {
	switch (tag) {
		case 'path':
			return absoluteStart(attributes.d)
		case 'circle': {
			const [cx, cy, r] = numbers(attributes, 'cx', 'cy', 'r')
			return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
		}
		case 'line': {
			const [x1, y1, x2, y2] = numbers(attributes, 'x1', 'y1', 'x2', 'y2')
			return `M${x1} ${y1}L${x2} ${y2}`
		}
		case 'rect':
			return rect(attributes)
		default:
			throw new Error(`A lucide icon has a <${tag}>, which toPath can't draw.`)
	}
}
