import {
	autoUpdate,
	computePosition,
	flip,
	offset,
	type Placement,
	type ReferenceElement,
	shift,
} from '@floating-ui/dom'

/** How long after a touch lands the click that ends its tap may arrive. */
const TAP_CLICK_MS = 1000

/** Open modal dialogs, oldest first, so only the top one answers Escape. */
const DIALOGS: object[] = []

/** Each open layer that no trigger names, mapped to the element it opened from. */
const ORIGINS = new Map<Element, Element>()

/** Where a menu rises from the bottom edge as a sheet, as a dialog does. */
const PHONE = '(max-width: 639.98px)'

/** Calls `close` on an Escape that no layer inside has answered by preventing its default. */
export function closeOnEscape(event: KeyboardEvent, close: () => void): void {
	if (event.key !== 'Escape' || event.defaultPrevented) return
	event.preventDefault()
	close()
}

/**
 * Calls `close` on a pointerdown outside `inside`. A layer opened from inside, such as a menu portalled to the body,
 * counts as inside, however deep, whatever drew it: the expanded trigger's `aria-controls` names it, or `openedFrom`
 * recorded an origin inside.
 */
export function closeOnOutside(
	inside: () => (Element | undefined)[],
	close: (event: PointerEvent) => void,
): () => void {
	const onPointerDown = (event: PointerEvent) => {
		const target = event.target as Node | null
		if (target && withinLayers(target, inside())) return
		close(event)
	}
	document.addEventListener('pointerdown', onPointerDown, true)
	return () => document.removeEventListener('pointerdown', onPointerDown, true)
}

/**
 * Calls `close` when the page moves under a layer opened at a point: a wheel turned or a touch moved outside it, or a
 * resized window. A scroll alone leaves it open, since the app may scroll for reasons of its own.
 */
export function closeOnPan(layer: Element, close: () => void): () => void {
	const outside = (event: Event) => {
		if (!(event.target instanceof Node && withinLayers(event.target, [layer]))) close()
	}
	const options = { capture: true, passive: true }
	window.addEventListener('wheel', outside, options)
	window.addEventListener('touchmove', outside, options)
	window.addEventListener('resize', close)
	return () => {
		window.removeEventListener('wheel', outside, options)
		window.removeEventListener('touchmove', outside, options)
		window.removeEventListener('resize', close)
	}
}

/**
 * Records that `layer` opened from `origin`, for a layer with no trigger to name it, such as a menu opened where the
 * pointer right-clicked. Until the returned cleanup runs, a layer that holds `origin` counts `layer` as inside it.
 */
export function openedFrom(layer: Element, origin: Element): () => void {
	ORIGINS.set(layer, origin)
	return () => {
		if (ORIGINS.get(layer) === origin) ORIGINS.delete(layer)
	}
}

/**
 * Keeps `floating` beside `anchor` until the returned cleanup runs. Sets `data-side` to the side it lands on, and
 * `--vds-anchor-x` and `--vds-anchor-y` to the anchor's centre measured from its own corner, for an arrow.
 */
export function place(anchor: Element, floating: HTMLElement, placement: Placement): () => void {
	return follow(anchor, floating, placement, 6)
}

/** Keeps `floating` at the client point `x`, `y`, as a menu opened there, until the returned cleanup runs. */
export function placeAt(point: { x: number; y: number }, floating: HTMLElement): () => void {
	const at = { getBoundingClientRect: () => new DOMRect(point.x, point.y, 0, 0) }
	return follow(at, floating, 'bottom-start', 0)
}

/**
 * Keeps a menu beside `anchor` as `place` does, or on a phone shows it as a sheet from the bottom edge, marked
 * `data-sheet`, until the returned cleanup runs. It changes between the two as the window crosses the phone's width.
 */
export function placeMenu(anchor: Element, menu: HTMLElement, placement: Placement): () => void {
	return sheetOnPhone(menu, () => place(anchor, menu, placement))
}

/** Keeps a menu at a client point as `placeAt` does, or on a phone shows it as a sheet, as `placeMenu` does. */
export function placeMenuAt(point: { x: number; y: number }, menu: HTMLElement): () => void {
	return sheetOnPhone(menu, () => placeAt(point, menu))
}

/**
 * Puts a modal dialog on top of the stack until the returned cleanup runs, and calls `close` on an Escape from outside
 * `panel` while it is there, before any field out there answers the key, as a terminal would. Focus reaches a dialog two
 * frames after it opens, and a click can leave it on the page. A menu or popover open from the panel gets the key in the
 * dialog's place. The caller puts `closeOnEscape` on the panel, for an Escape from inside it.
 */
export function openDialog(panel: () => Element | undefined, close: () => void): () => void {
	const dialog = {}
	DIALOGS.push(dialog)
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape' || DIALOGS.at(-1) !== dialog) return

		const [own, ...opened] = openLayers([panel()])
		if ([own, ...opened].some((layer) => layer?.contains(event.target as Node))) return

		event.stopPropagation()
		const top = opened.findLast((layer) => !own?.contains(layer))
		if (!top) {
			closeOnEscape(event, close)
			return
		}

		event.preventDefault()
		top.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
		)
	}
	document.addEventListener('keydown', onKeyDown, true)
	return () => {
		document.removeEventListener('keydown', onKeyDown, true)
		const at = DIALOGS.indexOf(dialog)
		if (at >= 0) DIALOGS.splice(at, 1)
	}
}

/**
 * Stops the next click, which ends the tap whose touch just closed a layer, so that tap only closes it. The next press,
 * or a second passing, disarms it, for a tap that sends no click.
 */
export function swallowNextClick(): void {
	const swallow = (event: Event) => {
		event.preventDefault()
		event.stopPropagation()
		disarm()
	}
	const disarm = () => {
		clearTimeout(timer)
		window.removeEventListener('click', swallow, true)
		window.removeEventListener('pointerdown', disarm, true)
	}
	const timer = setTimeout(disarm, TAP_CLICK_MS)
	window.addEventListener('click', swallow, true)
	window.addEventListener('pointerdown', disarm, true)
}

function follow(
	anchor: ReferenceElement,
	floating: HTMLElement,
	placement: Placement,
	gap: number,
): () => void {
	return autoUpdate(anchor, floating, () => {
		void computePosition(anchor, floating, {
			placement,
			strategy: 'fixed',
			middleware: [offset(gap), flip(), shift({ padding: 8 })],
		}).then(({ x, y, placement: placed }) => {
			const box = anchor.getBoundingClientRect()
			floating.style.left = `${x}px`
			floating.style.top = `${y}px`
			floating.dataset.side = placed.split('-')[0]
			floating.style.setProperty('--vds-anchor-x', `${box.left + box.width / 2 - x}px`)
			floating.style.setProperty('--vds-anchor-y', `${box.top + box.height / 2 - y}px`)
		})
	})
}

/** `layers`, then each layer opened from inside them, however deep, a layer after the one it opened from. */
function openLayers(layers: (Element | undefined)[]): Element[] {
	const found = new Set<Element>()
	const queue = layers.filter((layer) => layer !== undefined)
	for (let layer = queue.shift(); layer; layer = queue.shift()) {
		if (found.has(layer)) continue

		found.add(layer)
		for (const trigger of layer.querySelectorAll("[aria-expanded='true'][aria-controls]"))
			for (const id of (trigger.getAttribute('aria-controls') ?? '').split(/\s+/)) {
				const opened = document.getElementById(id)
				if (opened) queue.push(opened)
			}
		for (const [opened, origin] of ORIGINS) if (layer.contains(origin)) queue.push(opened)
	}

	return [...found]
}

function sheetOnPhone(menu: HTMLElement, placeBeside: () => () => void): () => void {
	const phone = window.matchMedia(PHONE)
	let stop = () => {}
	const apply = () => {
		stop()
		if (!phone.matches) {
			stop = placeBeside()
			return
		}

		menu.dataset.sheet = ''
		menu.style.removeProperty('left')
		menu.style.removeProperty('top')
		stop = () => delete menu.dataset.sheet
	}
	apply()
	phone.addEventListener('change', apply)
	return () => {
		phone.removeEventListener('change', apply)
		stop()
	}
}

function withinLayers(target: Node, layers: (Element | undefined)[]): boolean {
	return openLayers(layers).some((layer) => layer.contains(target))
}
