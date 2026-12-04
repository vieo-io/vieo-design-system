import { afterEach, describe, expect, it, vi } from 'vitest'
import { closeOnOutside, closeOnPan, openedFrom, swallowNextClick } from '../../src/core/layers'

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

describe('closeOnPan', () => {
	let stop: () => void = () => undefined
	afterEach(() => {
		stop()
		document.body.innerHTML = ''
	})

	it.each([
		['a wheel turned outside', 'page', 'wheel', 1],
		['a wheel turned over the menu, which scrolls it', 'menu', 'wheel', 0],
		['a wheel turned over a submenu it opened', 'submenu', 'wheel', 0],
		['a touch moved outside', 'page', 'touchmove', 1],
		['a touch moved over the menu', 'menu', 'touchmove', 0],
		['a scroll of the page', 'page', 'scroll', 0],
	])('%s', (_case, where, type, closes) => {
		const named = layers(
			`<p data-name="page">Page</p>
			 <div data-name="menu"><button aria-expanded="true" aria-controls="submenu">Move to</button></div>
			 <div id="submenu"><button data-name="submenu">Archive</button></div>`,
		)
		const close = vi.fn()
		stop = closeOnPan(named('menu'), close)
		named(where).dispatchEvent(new Event(type, { bubbles: true }))
		expect(close).toHaveBeenCalledTimes(closes)
	})

	it('a resized window closes it, until its cleanup runs', () => {
		const named = layers('<div data-name="menu"></div>')
		const close = vi.fn()
		stop = closeOnPan(named('menu'), close)
		window.dispatchEvent(new Event('resize'))
		stop()
		window.dispatchEvent(new Event('resize'))
		named('menu').ownerDocument.body.dispatchEvent(new Event('wheel', { bubbles: true }))
		expect(close).toHaveBeenCalledTimes(1)
	})
})

describe('swallowNextClick', () => {
	afterEach(() => {
		vi.useRealTimers()
		document.body.innerHTML = ''
	})

	/** A button that counts the clicks that reach it. */
	function counted() {
		const named = layers('<button data-name="under">Under</button>')
		const onClick = vi.fn()
		named('under').addEventListener('click', onClick)
		return { under: named('under'), onClick }
	}

	it('stops the one click that ends the tap, and lets the next through', () => {
		const { under, onClick } = counted()
		swallowNextClick()
		const first = new MouseEvent('click', { bubbles: true, cancelable: true })
		under.dispatchEvent(first)
		under.click()
		expect(onClick).toHaveBeenCalledTimes(1)
		expect(first.defaultPrevented).toBe(true)
	})

	it.each([
		['the next press', () => window.dispatchEvent(new Event('pointerdown'))],
		['a second passing', () => vi.advanceTimersByTime(1000)],
	])('is disarmed by %s, for a tap that sent no click', (_case, disarm) => {
		vi.useFakeTimers()
		const { under, onClick } = counted()
		swallowNextClick()
		disarm()
		under.click()
		expect(onClick).toHaveBeenCalledTimes(1)
	})
})
