/** A word with a digit in it is usually a number or an ID, such as `MD2603`, where one slip names something else. */
export function allowedSlips(word: string): number {
	const length = [...word].length
	if (/\p{N}/u.test(word) || length < 4) return 0
	return length >= 8 ? 2 : 1
}

/**
 * Pieces of a query word, one of which a name must contain, with its words joined, to match the word.
 * An edit breaks at most two neighbouring pieces, a swap across their join, so a word within `n` edits keeps one of `2n + 1` whole.
 */
export function slipClues(word: string): string[] {
	const letters = [...word]
	const count = Math.min(allowedSlips(word) * 2 + 1, letters.length)
	const edge = (at: number) => Math.round((at * letters.length) / count)
	return Array.from({ length: count }, (_, at) => letters.slice(edge(at), edge(at + 1)).join(''))
}

/** Whether a name word is within the slips `word` allows, or `undefined` when it allows none. */
export function slipsFrom(word: string): ((candidate: string) => boolean) | undefined {
	const most = allowedSlips(word)
	if (!most) return undefined
	const letters = [...word].length
	const pieces = slipClues(word)
	return (candidate) => {
		// A word's letters number between half its UTF-16 length and all of it.
		const tooShort = candidate.length + most < letters
		const tooLong = Math.ceil(candidate.length / 2) - letters > most
		return (
			!tooShort &&
			!tooLong &&
			pieces.some((piece) => candidate.includes(piece)) &&
			editDistance(word, candidate, most) <= most
		)
	}
}

/** `row[at]`, which `editDistance` always fills. The fallback is for the type checker, and never wins a minimum. */
function cell(row: number[], at: number): number {
	return row[at] ?? Number.POSITIVE_INFINITY
}

/** Optimal string alignment distance, which counts a swap of two letters as one edit. Stops early past `most`. */
function editDistance(left: string, right: string, most: number): number {
	const a = [...left]
	const b = [...right]
	if (Math.abs(a.length - b.length) > most) return most + 1
	let older: number[] = []
	let previous = [0, ...b.map((_, at) => at + 1)]
	for (let row = 1; row <= a.length; row++) {
		const current = [row]
		let best = row
		for (let column = 1; column <= b.length; column++) {
			const cost = a[row - 1] === b[column - 1] ? 0 : 1
			let value = Math.min(
				cell(previous, column) + 1,
				cell(current, column - 1) + 1,
				cell(previous, column - 1) + cost,
			)
			const swapped =
				row > 1 &&
				column > 1 &&
				a[row - 1] === b[column - 2] &&
				a[row - 2] === b[column - 1]
			if (swapped) value = Math.min(value, cell(older, column - 2) + 1)
			current.push(value)
			best = Math.min(best, value)
		}
		if (best > most) return most + 1
		older = previous
		previous = current
	}
	return cell(previous, b.length)
}
