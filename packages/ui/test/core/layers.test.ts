import { afterEach, describe, expect, it, vi } from 'vitest'
import { closeOnOutside } from '../../src/core/layers'

/** A layer's content with a trigger in it that opens `controls`, and the layer it opens, portalled to the body. */
function layers(markup: string): Record<string, HTMLElement> {
	document.body.innerHTML = markup
	return Object.fromEntries(
		[...document.body.querySelectorAll<HTMLElement>('[data-name]')].map((element) => [
			element.dataset.name,
			element,
		]),
	)
}

describe('closeOnOutside', () => {
	let stop: () => void = () => undefined
	afterEach(() => {
		stop()
		document.body.innerHTML = ''
	})

	it.each([
		[
			'a layer the popover opened',
			`<div data-name="popover"><button aria-expanded="true" aria-controls="menu">More</button></div>
			 <div id="menu"><button data-name="target">Rename</button></div>`,
			false,
		],
		[
			'a layer that one opened in turn',
			`<div data-name="popover"><button aria-expanded="true" aria-controls="menu">More</button></div>
			 <div id="menu"><button aria-expanded="true" aria-controls="submenu">Move to</button></div>
			 <div id="submenu"><button data-name="target">Archive</button></div>`,
			false,
		],
		[
			'a layer opened by something outside the popover',
			`<div data-name="popover"><p>Inside</p></div>
			 <button aria-controls="menu">More</button>
			 <div id="menu"><button data-name="target">Rename</button></div>`,
			true,
		],
		[
			'a region a collapsed trigger in the popover controls',
			`<div data-name="popover"><button aria-expanded="false" aria-controls="sidebar">Sidebar</button></div>
			 <nav id="sidebar"><a data-name="target" href="#">Home</a></nav>`,
			true,
		],
		[
			'a trigger that names a layer that is not there',
			`<div data-name="popover"><button aria-expanded="true" aria-controls="gone">More</button></div>
			 <p data-name="target">Elsewhere</p>`,
			true,
		],
		[
			'two layers that name each other',
			`<div data-name="popover"><button aria-expanded="true" aria-controls="a">A</button></div>
			 <div id="a"><button aria-expanded="true" aria-controls="b">B</button></div>
			 <div id="b"><button aria-expanded="true" aria-controls="a">Back to A</button></div>
			 <p data-name="target">Elsewhere</p>`,
			true,
		],
	])('a pointerdown in %s', (_name, markup, closes) => {
		const { popover, target } = layers(markup)
		const close = vi.fn()
		stop = closeOnOutside(() => [popover], close)

		target!.dispatchEvent(new Event('pointerdown', { bubbles: true }))

		expect(close).toHaveBeenCalledTimes(closes ? 1 : 0)
	})
})
