import { autoUpdate, computePosition, flip, offset, type Placement, shift } from '@floating-ui/dom'

/** Open modal dialogs, oldest first, so only the top one answers Escape. */
const DIALOGS: object[] = []

/**
 * Calls `close` on a pointerdown outside `inside`. A layer opened from inside, such as a menu portalled to the body,
 * counts as inside, however deep, whatever drew it: the expanded trigger's `aria-controls` names it.
 */
export function closeOnOutside(
	inside: () => (Element | undefined)[],
	close: () => void,
): () => void {
	const onPointerDown = (event: PointerEvent) => {
		const target = event.target as Node | null
		if (target && withinLayers(target, inside())) return
		close()
	}
	document.addEventListener('pointerdown', onPointerDown, true)
	return () => document.removeEventListener('pointerdown', onPointerDown, true)
}

export function isTopDialog(dialog: object): boolean {
	return DIALOGS.at(-1) === dialog
}

/** Keeps `floating` beside `anchor` until the returned cleanup runs. */
export function place(anchor: Element, floating: HTMLElement, placement: Placement): () => void {
	return autoUpdate(anchor, floating, () => {
		void computePosition(anchor, floating, {
			placement,
			strategy: 'fixed',
			middleware: [offset(6), flip(), shift({ padding: 8 })],
		}).then(({ x, y }) => {
			floating.style.left = `${x}px`
			floating.style.top = `${y}px`
		})
	})
}

/** Puts `dialog` on top of the stack until the returned cleanup runs. */
export function pushDialog(dialog: object): () => void {
	DIALOGS.push(dialog)
	return () => {
		const at = DIALOGS.indexOf(dialog)
		if (at >= 0) DIALOGS.splice(at, 1)
	}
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
	}

	return false
}
