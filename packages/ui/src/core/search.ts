/** `text` lowercased, with its accents and runs of whitespace folded, so "Café  Crème" reads as "cafe creme". */
export function normalise(text: string): string {
	return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Whether every word of `query` appears somewhere in `fields`. An empty query matches everything. */
export function matchWords(query: string, fields: readonly string[]): boolean {
	const text = normalise(fields.join(' '))
	return words(query).every((word) => text.includes(word))
}

/** The words of `query`, normalised. */
export function words(query: string): string[] {
	return normalise(query).split(' ').filter(Boolean)
}
