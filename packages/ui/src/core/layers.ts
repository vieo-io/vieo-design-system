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

export function isTopDialog(dialog: object): boolean {
	return DIALOGS.at(-1) === dialog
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

/** Puts `dialog` on top of the stack until the returned cleanup runs. */
export function pushDialog(dialog: object): () => void {
	DIALOGS.push(dialog)
	return () => {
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

function withinLayers(target: Node, layers: (Element | undefined)[]): boolean {
	const seen = new Set<Element>()
	const queue = layers.filter((layer) => layer !== undefined)
	for (let layer = queue.pop(); layer; layer = queue.pop()) {
		if (seen.has(layer)) continue

		seen.add(layer)
		if (layer.contains(target)) return true

		for (const trigger of layer.querySelectorAll("[aria-expanded='true'][aria-controls]"))
			for (const id of (trigger.getAttribute('aria-controls') ?? '').split(/\s+/)) {
				const opened = document.getElementById(id)
				if (opened) queue.push(opened)
			}
		for (const [opened, origin] of ORIGINS) if (layer.contains(origin)) queue.push(opened)
	}

	return false
}
