import { afterEach, describe, expect, it, vi } from 'vitest'
import { closeOnOutside, openedFrom } from '../../src/core/layers'

/** Draws `markup` in the body and returns a finder for its `data-name` elements. */
function layers(markup: string): (name: string) => HTMLElement {
	document.body.innerHTML = markup
	return (name) => {
		const element = document.body.querySelector<HTMLElement>(`[data-name="${name}"]`)
		if (!element) throw new Error(`No element named ${name}`)
		return element
	}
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
		const named = layers(markup)
		const close = vi.fn()
		stop = closeOnOutside(() => [named('popover')], close)

		named('target').dispatchEvent(new Event('pointerdown', { bubbles: true }))

		expect(close).toHaveBeenCalledTimes(closes ? 1 : 0)
	})

	it('counts a layer opened from inside by openedFrom as inside, until its cleanup runs', () => {
		const named = layers(
			`<div data-name="popover"><button data-name="row">Row</button></div>
			 <div data-name="menu"><button data-name="target">Rename</button></div>`,
		)
		const close = vi.fn()
		stop = closeOnOutside(() => [named('popover')], close)
		const forget = openedFrom(named('menu'), named('row'))
		const press = () =>
			named('target').dispatchEvent(new Event('pointerdown', { bubbles: true }))

		press()
		expect(close).not.toHaveBeenCalled()

		forget()
		press()
		expect(close).toHaveBeenCalledTimes(1)
	})
})
