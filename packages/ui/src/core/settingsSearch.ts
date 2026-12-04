import { matchWords, normalise, words } from './search.js'

/**
 * One setting an app's search can find: a row in a section of its settings, or with `secondary`, a section itself.
 * `id` names the row the search opens, as `settingAnchor(id)`.
 */
export type SettingItem<Section extends string = string, Id extends string = string> = {
	id: Id
	title: string
	section: Section
	sectionTitle: string
	hint?: string
	terms?: readonly string[]
	secondary?: boolean
}

/**
 * The items every word of `query` appears in, best first: a title that is the query, then one starting with it, then
 * one containing it, then one holding every word, then the rest. Secondary items go last, and ties keep list order.
 * An empty query finds nothing.
 */
export function searchSettings<Item extends SettingItem>(
	items: readonly Item[],
	query: string,
	limit = Number.POSITIVE_INFINITY,
): Item[] {
	const wanted = words(query)
	if (!wanted.length) return []
	const phrase = wanted.join(' ')
	const ranked = items.flatMap((item, order) => {
		const fields = [item.title, item.sectionTitle, item.hint ?? '', ...(item.terms ?? [])]
		if (!matchWords(query, fields)) return []
		return [{ item, order, rank: titleRank(normalise(item.title), phrase, wanted) }]
	})
	ranked.sort(
		(a, b) =>
			Number(a.item.secondary ?? false) - Number(b.item.secondary ?? false) ||
			b.rank - a.rank ||
			a.order - b.order,
	)
	return ranked.slice(0, limit).map(({ item }) => item)
}

/** The element id of the row that shows the setting `id`. */
export function settingAnchor(id: string): string {
	return `setting-${id}`
}

function titleRank(title: string, phrase: string, wanted: string[]): number {
	if (title === phrase) return 5
	if (title.startsWith(phrase)) return 4
	if (title.includes(phrase)) return 3
	if (wanted.every((word) => title.includes(word))) return 2
	return 1
}

/**
 * Focuses the search box on `/` pressed anywhere but a text field, with no Ctrl, Meta, or Alt held.
 * Returns a function that stops listening.
 */
export function focusOnSlash(box: () => HTMLElement | null | undefined): () => void {
	const onKeyDown = (event: KeyboardEvent) => {
		const modified = event.ctrlKey || event.metaKey || event.altKey
		if (event.key !== '/' || modified || holdsText(document.activeElement)) return
		event.preventDefault()
		box()?.focus()
	}
	document.addEventListener('keydown', onKeyDown)
	return () => document.removeEventListener('keydown', onKeyDown)
}

/** Whether a key pressed in `element` is the person's typing: a text field, a select, or editable content. */
export function holdsText(element: Element | null): boolean {
	if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true
	if (element instanceof HTMLInputElement)
		return !['button', 'checkbox', 'radio', 'range', 'submit'].includes(element.type)
	return element instanceof HTMLElement && element.isContentEditable
}
