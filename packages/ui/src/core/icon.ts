import { PATHS } from './paths.js'

export type IconName = keyof typeof PATHS

const SVG = 'http://www.w3.org/2000/svg'

/** The Solid `Icon`'s SVG, built without a framework. */
export function iconElement(name: IconName): SVGSVGElement {
	const svg = document.createElementNS(SVG, 'svg')
	for (const [attribute, value] of Object.entries({
		class: 'vds-icon',
		viewBox: '0 0 24 24',
		fill: 'none',
		stroke: 'currentColor',
		'stroke-width': '1.7',
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round',
		'aria-hidden': 'true',
		'data-icon': name,
	}))
		svg.setAttribute(attribute, value)
	const path = svg.appendChild(document.createElementNS(SVG, 'path'))
	path.setAttribute('d', PATHS[name])
	return svg
}
