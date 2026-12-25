import { describe, expect, it } from 'vitest'
import {
	isCloseKey,
	isStale,
	selectedValue,
	stepKey,
	steppedTo,
	wrapsTo,
} from '../../src/core/paletteSelection'

describe('selectedValue', () => {
	it('picks the top entry when nothing was chosen', () => {
		expect(selectedValue(['page:a.md', 'page:b.md'], null, 'a')).toBe('page:a.md')
	})

	it.each([
		{ name: 'the same list', values: ['page:a.md', 'page:b.md'] },
		{ name: 'another order', values: ['page:b.md', 'page:a.md'] },
		{
			name: 'a longer list',
			values: ['page:c.md', 'page:a.md', 'page:b.md'],
		},
	])('keeps a choice when its query comes back with $name', ({ values }) => {
		const chosen = { value: 'page:b.md', query: 'a' }
		expect(selectedValue(values, chosen, 'a')).toBe('page:b.md')
	})

	it('drops a choice its query no longer lists', () => {
		const chosen = { value: 'page:b.md', query: 'a' }
		expect(selectedValue(['page:c.md', 'page:a.md'], chosen, 'a')).toBe('page:c.md')
	})

	it('drops a choice made for another query', () => {
		const chosen = { value: 'page:b.md', query: 'a' }
		expect(selectedValue(['page:a.md', 'page:b.md'], chosen, 'ab')).toBe('page:a.md')
	})

	it('selects nothing in an empty list', () => {
		expect(selectedValue([], null, '')).toBe('')
	})
})

describe('isStale', () => {
	const settled = {
		typed: 'kestrel',
		query: 'kestrel',
		hasData: true,
		placeholder: false,
		failed: false,
	}

	it.each([
		['the box differs from the debounced query', { query: 'kest' }],
		['the data is the previous query’s', { placeholder: true }],
		['the first results are on their way', { hasData: false }],
	])('is stale while %s', (_name, change) => {
		expect(isStale({ ...settled, ...change })).toBe(true)
	})

	it('is settled once the results for the typed query are in', () => {
		expect(isStale(settled)).toBe(false)
	})

	it('settles on a failed search, so a held Enter is let go', () => {
		expect(isStale({ ...settled, hasData: false, failed: true })).toBe(false)
	})

	it('is settled on an empty query, which shows recents without a search', () => {
		expect(isStale({ ...settled, typed: '', query: '', hasData: false })).toBe(false)
	})
})

describe('isCloseKey', () => {
	const plain = { ctrlKey: false, metaKey: false, altKey: false }

	it.each([
		['Ctrl-K', { ...plain, key: 'k', ctrlKey: true }],
		['Cmd-K', { ...plain, key: 'k', metaKey: true }],
		['Ctrl-Shift-K', { ...plain, key: 'K', ctrlKey: true }],
	])('takes %s', (_name, event) => {
		expect(isCloseKey(event)).toBe(true)
	})

	it.each([
		['a typed k', { ...plain, key: 'k' }],
		['Ctrl-Alt-K', { ...plain, key: 'k', ctrlKey: true, altKey: true }],
		['Ctrl-P', { ...plain, key: 'p', ctrlKey: true }],
	])('leaves %s alone', (_name, event) => {
		expect(isCloseKey(event)).toBe(false)
	})
})

describe('wrapsTo', () => {
	const values = ['a', 'b', 'c']

	it.each([
		['ArrowUp from the top goes to the bottom', 'a', 'ArrowUp', 'c'],
		['ArrowDown from the bottom goes to the top', 'c', 'ArrowDown', 'a'],
		['ArrowUp from the middle is left to the list', 'b', 'ArrowUp', undefined],
		['ArrowDown from the top is left to the list', 'a', 'ArrowDown', undefined],
		['Home at the top is left to the list', 'a', 'Home', undefined],
	])('%s', (_name, selected, key, expected) => {
		expect(wrapsTo(values, selected, key)).toBe(expected)
	})

	it('an empty list wraps nowhere', () => {
		expect(wrapsTo([], '', 'ArrowUp')).toBeUndefined()
		expect(wrapsTo([], '', 'ArrowDown')).toBeUndefined()
	})
})

describe('stepKey', () => {
	it.each([
		['Ctrl+N steps down', { key: 'n', ctrlKey: true }, 'ArrowDown'],
		['Ctrl+J steps down', { key: 'j', ctrlKey: true }, 'ArrowDown'],
		['Ctrl+P steps up', { key: 'p', ctrlKey: true }, 'ArrowUp'],
		['N alone is typing', { key: 'n', ctrlKey: false }, undefined],
		['Ctrl+K is left to close the palette', { key: 'k', ctrlKey: true }, undefined],
	])('%s', (_, event, expected) => {
		expect(stepKey({ altKey: false, metaKey: false, ...event })).toBe(expected)
	})
})

describe('steppedTo', () => {
	const values = ['a', 'b', 'c']

	it.each([
		['down from the middle', 'b', 'ArrowDown', 'c'],
		['up from the middle', 'b', 'ArrowUp', 'a'],
		['down from the bottom, round to the top', 'c', 'ArrowDown', 'a'],
		['up from the top, round to the bottom', 'a', 'ArrowUp', 'c'],
	] as const)('%s', (_, selected, key, expected) => {
		expect(steppedTo(values, selected, key)).toBe(expected)
	})
})
