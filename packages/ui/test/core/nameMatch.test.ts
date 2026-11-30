import { describe, expect, it } from 'vitest'
import { compact, nameMatches, nameMatchMarks } from '../../src/core/nameMatch'

describe('compact', () => {
	it('drops case, accents, and punctuation', () => {
		expect(compact('Hi-Fi Café')).toBe('hificafe')
	})
})

describe('nameMatches', () => {
	it.each([
		['a joined compound', 'hifi', 'Hi-Fi', 'compound'],
		['a split compound', 'hi fi', 'HiFi', 'compound'],
		['the start of a compound', 'hif', 'Hi-Fi', 'compound'],
		['a word without its accent', 'cafe', 'Café list', 'compound'],
		['words in another order', 'notes hi fi', 'HiFi notes', 'compound'],
		['a compound and a word', 'hifi collection', 'Hi-Fi Collection', 'compound'],
		['a dropped letter', 'colection', 'Collection', 'slip'],
		['two swapped letters', 'noets', 'My notes', 'slip'],
		['two swapped letters in a four-letter word', 'cfae', 'Café', 'slip'],
		['a missing letter in a short word', 'nots', 'Notes', 'slip'],
		['two slips in a long word', 'colecton', 'Collection', 'slip'],
		['a slip beside a compound', 'hifi colection', 'Hi-Fi Collection', 'slip'],
		['the middle of a compound', 'ifi', 'Hi-Fi', undefined],
		['a slip in a word under four letters', 'hfi', 'Hi-Fi', undefined],
		['two slips in a six-letter word', 'notbok', 'Notebook', undefined],
		['one slip in a seven-letter word', 'notebok', 'Notebook', 'slip'],
		['two slips in a seven-letter word', 'notbokk', 'Notebook', undefined],
		['three slips in a long word', 'kolecton', 'Collection', undefined],
		['a word the name lacks', 'hifi budget', 'Hi-Fi Collection', undefined],
		['a slip in a ticket number', 'md2604', 'MD2603 notes', undefined],
		['a slip in a word with digits', 'hc2xmwkfu3jn', 'Chaos hc1xmwkfu3jx', undefined],
		['a split word over a slip in the next word', 'note book', 'Notebook Boak', 'compound'],
		['a slip across two query words', 'note boook', 'Notebook', undefined],
		['the initials of every word', 'ci2', 'Christmas Ideas 2025', 'initials'],
		['the initials of later words', 'ilt', 'Gift ideas list today', 'initials'],
		[
			'no initials of words that are not in a row',
			'cil',
			'Christmas gift ideas list',
			undefined,
		],
		['no initials from two letters', 'ci', 'Christmas Ideas', undefined],
		[
			'no initials that run from the title into its folders',
			'bop',
			'Budget\noverview/projects/Budget.md',
			undefined,
		],
		[
			'the initials of a title with a path',
			'bon',
			'Budget overview notes\nprojects/Budget overview notes.md',
			'initials',
		],
		['an empty query', '  ', 'Hi-Fi', undefined],
	])('finds %s', (_, query, name, kind) => {
		expect(nameMatches(query, name)).toBe(kind)
	})

	it('finds every word one edit away, and a long word with two edits three or more letters apart', () => {
		/** Each word one drop, insert, change, or swap from `word`, with where the edit was. */
		const edits = (word: string) =>
			[...word].flatMap((_, at) =>
				[
					word.slice(0, at) + word.slice(at + 1),
					`${word.slice(0, at)}x${word.slice(at)}`,
					`${word.slice(0, at)}x${word.slice(at + 1)}`,
					word.slice(0, at) +
						word.slice(at + 1, at + 2) +
						word.slice(at, at + 1) +
						word.slice(at + 2),
				].map((edit) => ({ edit, at })),
			)
		const once = ['cafe', 'notes', 'kestrel', 'notebook', 'collection'].flatMap((word) =>
			edits(word)
				.filter(({ edit }) => edit.length >= 4)
				.map(({ edit }) => [edit, word] as const),
		)
		const twice = edits('collection').flatMap((first) =>
			edits(first.edit)
				// Optimal string alignment can count two edits close together as three.
				.filter((second) => Math.abs(second.at - first.at) >= 3)
				.map((second) => [second.edit, 'collection'] as const),
		)
		const missed = [...once, ...twice].filter(([edit, word]) => !nameMatches(edit, word))
		expect(missed).toEqual([])
	})

	it('marks nothing in a name it does not match', () => {
		expect(nameMatchMarks('ifi', 'Hi-Fi')).toEqual([])
	})

	it('marks the letters a compound used', () => {
		expect(nameMatchMarks('hifi', 'Hi-Fi')).toEqual([
			[0, 2],
			[3, 5],
		])
	})

	it('marks the whole word a slip matched', () => {
		expect(nameMatchMarks('noets', 'My Notes')).toEqual([[3, 8]])
	})

	it('marks an accented letter where it sits in the name', () => {
		expect(nameMatchMarks('cafe', 'Le Café')).toEqual([[3, 7]])
	})

	it('marks an accent written as its own character with the letter it sits on', () => {
		expect(nameMatchMarks('cafe', 'Cafe\u0301 list')).toEqual([[0, 5]])
	})

	it('marks only the syllables matched in Hangul', () => {
		expect(nameMatchMarks('한국', '한국어 노트')).toEqual([[0, 2]])
	})
})
