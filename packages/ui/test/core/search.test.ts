import { matchWords, normalise } from '../../src/core/search'

describe('normalise', () => {
	it.each([
		['case', 'Text Size', 'text size'],
		['accents', 'Café Crème', 'cafe creme'],
		['runs of spaces', '  text \t size ', 'text size'],
		['compatibility forms', 'ﬁle Ｓｉｚｅ', 'file size'],
	])('folds %s', (_, text, expected) => {
		expect(normalise(text)).toBe(expected)
	})
})

describe('matchWords', () => {
	it.each([
		['every word in one field', 'text size', ['Text size'], true],
		['words spread over the fields', 'size appearance', ['Text size', 'Appearance'], true],
		['a word in no field', 'text colour', ['Text size'], false],
		['an accent the query leaves out', 'cafe', ['Café'], true],
		['an empty query', '   ', ['Anything'], true],
	])('%s: %s', (_, query, fields, expected) => {
		expect(matchWords(query, fields)).toBe(expected)
	})
})
