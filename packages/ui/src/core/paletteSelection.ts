/** The entry selected, and the query whose results it was selected from. */
export type Chosen = { value: string; query: string }

export type ListState = {
	/** The text in the box, trimmed. */
	typed: string
	/** The query the list is searching for, which trails `typed` by the debounce. */
	query: string
	hasData: boolean
	/** The data is the previous query's, kept on screen while this one loads. */
	placeholder: boolean
	failed: boolean
}

/** Mod-K inside the palette, which closes it. */
export function isCloseKey(event: {
	key: string
	ctrlKey: boolean
	metaKey: boolean
	altKey: boolean
}): boolean {
	return (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k'
}

/** True while the list on screen is not yet the one for the text in the box. */
export function isStale(state: ListState): boolean {
	if (state.typed !== state.query) return true
	if (!state.query || state.failed) return false
	return state.placeholder || !state.hasData
}

/** The value Enter opens: the one selected from this query's results while they still list it, else the first. */
export function selectedValue(
	values: readonly string[],
	chosen: Chosen | null,
	query: string,
): string {
	if (chosen?.query === query && values.includes(chosen.value)) return chosen.value
	return values[0] ?? ''
}

/** The arrow key that Ctrl+N or Ctrl+J (down) and Ctrl+P (up) stand for. */
export function stepKey(event: {
	key: string
	ctrlKey: boolean
	altKey: boolean
	metaKey: boolean
}): 'ArrowDown' | 'ArrowUp' | undefined {
	if (!event.ctrlKey || event.altKey || event.metaKey) return undefined
	const key = event.key.toLowerCase()
	if (key === 'n' || key === 'j') return 'ArrowDown'
	if (key === 'p') return 'ArrowUp'
	return undefined
}

/** The value one step from `selected`, round to the other end past either end. */
export function steppedTo(
	values: readonly string[],
	selected: string,
	key: 'ArrowDown' | 'ArrowUp',
): string | undefined {
	const wrapped = wrapsTo(values, selected, key)
	if (wrapped !== undefined) return wrapped
	return values[values.indexOf(selected) + (key === 'ArrowDown' ? 1 : -1)]
}

/** Where an arrow key past either end of the list moves the selection: round to the other end. */
export function wrapsTo(
	values: readonly string[],
	selected: string,
	key: string,
): string | undefined {
	const at = values.indexOf(selected)
	if (key === 'ArrowUp' && at === 0) return values.at(-1)
	if (key === 'ArrowDown' && at === values.length - 1) return values[0]
	return undefined
}
