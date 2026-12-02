import { describe, expect, it } from 'vitest'
import { nameRanker, rankByName } from '../../src/core/nameRank'

const SNIPPET_OPEN = '\uE000'
const SNIPPET_CLOSE = '\uE001'

const NOTE = 'todo/rapid-local-notes.md'

describe('nameRanker', () => {
	it.each([
		['a title and filename that both match', 'Rapid Local Notes', NOTE, 'rapid local notes', 0],
		['a title alone', 'rapid-local-notes', 'projects/rln/index.md', 'rapid local notes', 1],
		['a filename alone', 'Weekly plan', NOTE, 'rapid local notes', 1],
		['a whole filename', 'Weekly plan', NOTE, 'rapid-local-notes.md', 1],
		['a whole path', 'Weekly plan', NOTE, NOTE, 1],
		['a whole path without its extension', 'Weekly plan', NOTE, 'todo/rapid-local-notes', 1],
		[
			'a folder word by its prefix',
			'Rapid Local Notes',
			'todos/rapid-local-notes.md',
			'rapid local notes todo',
			2,
		],
		['the whole title and a folder', 'Rapid Local Notes', NOTE, 'rapid local notes todo', 2],
		[
			'a folder and the whole title',
			'Rapid Local Notes',
			'todo/old/rapid-local-notes.md',
			'todo rapid local notes',
			2,
		],
		['the title’s words in any order', 'Rapid Local Notes', NOTE, 'notes rapid local', 2],
		['the start of the title', 'MD-2603 Request traits', 'a.md', 'md-26', 3],
		['whole leading words', 'MD-2603 Request traits', 'a.md', 'MD-2603 req', 3],
		['words later in the title', 'MD-2603 Request traits', 'a.md', 'traits md', 4],
		[
			'words across the title and path',
			'Thursday notes',
			'projects/decomp/day.md',
			'decomp thursday',
			5,
		],
		['the path alone', 'Thursday', 'projects/decomp/day.md', 'decomp day', 5],
		['a repeated title word asked once', 'Notes notes', 'notes/a.md', 'notes', 3],
		['the path of a page with no title', '', 'projects/decomp/day.md', 'decomp', 5],
		['the middle of a word', 'MD-2603 Request traits', 'a.md', 'aits', 6],
		['a word neither has', 'MD-2603 Request traits', 'a.md', 'traits list', 6],
		['the file extension', 'Thursday', 'projects/decomp/day.md', 'md', 6],
		['an empty query', 'MD-2603 Request traits', 'a.md', '  ', 6],
		['a joined compound', 'Hi-Fi', 'a.md', 'hifi', 2],
		['a split compound', 'HiFi', 'a.md', 'hi fi', 2],
		['a joined compound at the start of the title', 'Hi-Fi Buying', 'a.md', 'hifi', 3],
		['a title without its accents', 'Café notes', 'a.md', 'cafe', 3],
		['a joined compound later in the title', 'Hi-Fi Collection', 'a.md', 'collection hifi', 4],
		['a compound folder', 'Amps', 'hi-fi/amps.md', 'hifi amps', 5],
		['a split compound out of order', 'HiFi Log', 'a.md', 'log hi fi', 7],
		['a joined compound that starts inside a word', 'Sushi-Fish', 'a.md', 'hifi', 6],
		['a slip', 'Collection', 'a.md', 'colection', 8],
		['initials', 'Christmas Ideas 2025', 'a.md', 'ci2', 7],
		['a page with no title', '', 'projects/decomp/day.md', 'list', 6],
	])('scores %s', (_, title, path, query, expected) => {
		expect(nameRanker(query)(title, path)).toBe(expected)
	})
})

describe('rankByName', () => {
	it('ranks a text match by name alone when no snippet mark is given', () => {
		const hits = [
			{ title: 'Shopping list', path: 'shopping.md' },
			{ title: 'Notes', path: 'notes.md', snippet: `${SNIPPET_OPEN}list${SNIPPET_CLOSE}` },
		]
		expect(rankByName([...hits].reverse(), 'list').map((hit) => hit.title)).toEqual([
			'Shopping list',
			'Notes',
		])
	})

	it('keeps a hit its text matched above one found only by its initials, though its title is a slip', () => {
		const hits = [
			{
				title: 'Hifo',
				path: 'a.md',
				snippet: `${SNIPPET_OPEN}hifi${SNIPPET_CLOSE}`,
			},
			{ title: 'Hot Iron Fire Ice', path: 'b.md', snippet: '' },
		]
		expect(rankByName(hits, 'hifi', SNIPPET_OPEN).map((hit) => hit.title)).toEqual([
			'Hifo',
			'Hot Iron Fire Ice',
		])
	})

	it('puts a joined compound above a page its text matched, and a slip below it', () => {
		const hits = [
			{ title: 'Hifo', path: 'a.md' },
			{
				title: 'Headphones',
				path: 'b.md',
				snippet: `${SNIPPET_OPEN}hifiman${SNIPPET_CLOSE}`,
			},
			{ title: 'Hi-Fi Buying', path: 'c.md' },
		]
		expect(rankByName(hits, 'hifi', SNIPPET_OPEN).map((hit) => hit.title)).toEqual([
			'Hi-Fi Buying',
			'Headphones',
			'Hifo',
		])
	})

	it('moves name matches up and keeps the order within each', () => {
		const hits = ['Standup', 'Ticket list', 'Retro', 'List of tickets'].map((title) => ({
			title,
			path: 'a.md',
		}))
		expect(rankByName(hits, 'list', SNIPPET_OPEN).map((hit) => hit.title)).toEqual([
			'List of tickets',
			'Ticket list',
			'Standup',
			'Retro',
		])
	})

	it('puts a note named by the query above pages that share its title or its words', () => {
		const hits = [
			{
				title: 'rapid-local-notes: feedback (todo new 25)',
				path: 'plans/feedback.md',
			},
			{ title: 'rapid-local-notes', path: 'projects/rln/index.md' },
			{ title: 'Rapid Local Notes', path: NOTE },
		]
		for (const query of ['rapid local notes', 'rapid local notes todo'])
			expect(rankByName(hits, query, SNIPPET_OPEN)[0]?.path).toBe(NOTE)
	})
})
