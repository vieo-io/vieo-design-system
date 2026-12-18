import { expect, type Page, test } from '@playwright/test'
import { LUCIDE_PATHS } from '../../../packages/ui/src/core/lucidePaths.js'

type IconNode = [tag: string, attributes: Record<string, string>]

// Drawn large, so a pixel of difference in the 24-unit box shows as several here.
const SIZE = 96

// Low enough that a missing dot, two units across and about 50 pixels here, fails.
const TOLERANCE = 8

const LUCIDE_ICONS = new URL(
	'../../../packages/ui/node_modules/lucide/dist/esm/icons/',
	import.meta.url,
)

async function lucideSvg(name: string): Promise<string> {
	const nodes: IconNode[] = (await import(new URL(`${name}.mjs`, LUCIDE_ICONS).href)).default
	const body = nodes
		.map(([tag, attributes]) => {
			const pairs = Object.entries(attributes).map(([key, value]) => `${key}="${value}"`)
			return `<${tag} ${pairs.join(' ')}/>`
		})
		.join('')
	return svg(body)
}

function pathSvg(d: string): string {
	return svg(`<path d="${d}"/>`)
}

/** Each icon's SVG at lucide's own stroke, so the comparison sees geometry alone. */
function svg(body: string): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
}

/** How many pixels differ by more than a quarter of their coverage between two SVGs drawn the same size. */
function differingPixels(page: Page, first: string, second: string): Promise<number> {
	return page.evaluate(
		async ({ first, second, size }) => {
			const draw = async (markup: string) => {
				const image = new Image()
				image.src = `data:image/svg+xml,${encodeURIComponent(markup)}`
				await image.decode()
				const canvas = new OffscreenCanvas(size, size)
				const context = canvas.getContext('2d')
				if (!context) throw new Error('No 2D canvas')
				context.drawImage(image, 0, 0)
				return context.getImageData(0, 0, size, size).data
			}
			const [a, b] = await Promise.all([draw(first), draw(second)])
			let count = 0
			for (let alpha = 3; alpha < a.length; alpha += 4) {
				if (Math.abs((a[alpha] ?? 0) - (b[alpha] ?? 0)) > 64) count++
			}
			return count
		},
		{ first, second, size: SIZE },
	)
}

test('each lucide icon in ui draws as lucide does, and a different icon does not', async ({
	page,
}) => {
	await page.setContent('<!doctype html><title>icons</title>')
	expect(
		await differingPixels(page, await lucideSvg('circle'), pathSvg(LUCIDE_PATHS.square)),
		'a circle against a square',
	).toBeGreaterThan(SIZE * 4)
	for (const [name, d] of Object.entries(LUCIDE_PATHS)) {
		expect
			.soft(await differingPixels(page, await lucideSvg(name), pathSvg(d)), name)
			.toBeLessThanOrEqual(TOLERANCE)
	}
})
