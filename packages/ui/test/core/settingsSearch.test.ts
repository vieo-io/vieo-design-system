import { type SettingItem, searchSettings, settingAnchor } from '../../src/core/settingsSearch'

const ITEMS: SettingItem[] = [
	{
		id: 'size-hint',
		title: 'Density',
		section: 'look',
		sectionTitle: 'Appearance',
		hint: 'Text size of lists',
	},
	{ id: 'text-size', title: 'Text size', section: 'look', sectionTitle: 'Appearance' },
	{ id: 'size', title: 'Size', section: 'look', sectionTitle: 'Appearance' },
	{ id: 'sizes-panel', title: 'Panel sizes', section: 'look', sectionTitle: 'Appearance' },
	{ id: 'size-limits', title: 'Size limits', section: 'look', sectionTitle: 'Appearance' },
	{
		id: 'look',
		title: 'Appearance',
		section: 'look',
		sectionTitle: 'Appearance',
		secondary: true,
		terms: ['size'],
	},
	{ id: 'cafe', title: 'Café mode', section: 'labs', sectionTitle: 'Labs' },
]

const ids = (items: SettingItem[]) => items.map((item) => item.id)

it('ranks an exact title over a prefix over a substring over a word in the hint', () => {
	expect(ids(searchSettings(ITEMS, 'size'))).toEqual([
		'size',
		'size-limits',
		'text-size',
		'sizes-panel',
		'size-hint',
		'look',
	])
})

it('ranks every word in the title above words found elsewhere', () => {
	expect(ids(searchSettings(ITEMS, 'size text'))).toEqual(['text-size', 'size-hint'])
})

it.each([
	[
		'an exact title over a prefix listed before it',
		'size',
		['Size limits', 'Size'],
		['Size', 'Size limits'],
	],
	[
		'the phrase in the title over its words apart',
		'text size',
		['Size of text', 'Big text size'],
		['Big text size', 'Size of text'],
	],
	[
		'the same rank whatever the case and spacing of the query',
		'  SIZE ',
		['Panel sizes', 'Size'],
		['Size', 'Panel sizes'],
	],
])('ranks %s', (_, query, titles, expected) => {
	const items = titles.map((title) => ({
		id: title,
		title,
		section: 'look',
		sectionTitle: 'Appearance',
	}))
	expect(ids(searchSettings(items, query))).toEqual(expected)
})

it('needs every word somewhere', () => {
	expect(ids(searchSettings(ITEMS, 'size labs'))).toEqual([])
})

it('folds accents and case', () => {
	expect(ids(searchSettings(ITEMS, 'CAFE'))).toEqual(['cafe'])
})

it('puts a secondary item after the rest, even with a better title', () => {
	expect(ids(searchSettings(ITEMS, 'appearance'))).toEqual([
		'size-hint',
		'text-size',
		'size',
		'sizes-panel',
		'size-limits',
		'look',
	])
})

it('is empty for an empty query', () => {
	expect(searchSettings(ITEMS, '  ')).toEqual([])
})

it('stops at the limit', () => {
	expect(ids(searchSettings(ITEMS, 'size', 2))).toEqual(['size', 'size-limits'])
})

it('anchors a setting at an element id of its own', () => {
	expect(settingAnchor('text-size')).toBe('setting-text-size')
})
