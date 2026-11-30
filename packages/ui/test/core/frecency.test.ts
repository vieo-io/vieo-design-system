import { describe, expect, it } from 'vitest'
import { byRank, frecency } from '../../src/core/frecency'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.UTC(2026, 10, 30)

describe('frecency', () => {
	it.each([
		['never opened', undefined, 0],
		['opened once today', { at: NOW }, 100],
		['opened three times four days ago', { at: NOW - 4 * DAY, opens: 3 }, 300],
		['opened twice ten days ago', { at: NOW - 10 * DAY, opens: 2 }, 140],
		['opened once a month ago', { at: NOW - 31 * DAY }, 50],
		['opened once two months ago', { at: NOW - 60 * DAY }, 30],
		['opened five times a year ago', { at: NOW - 365 * DAY, opens: 5 }, 50],
	])('%s', (_, item, worth) => {
		expect(frecency(item, NOW)).toBe(worth)
	})
})

describe('byRank', () => {
	it('orders by tier, then frecency, then the last change, keeping ties in place', () => {
		const ranks = [
			{ name: 'older', tier: 3, frecency: 0, updatedMs: 1 },
			{ name: 'opened', tier: 3, frecency: 100, updatedMs: 0 },
			{ name: 'exact', tier: 0, frecency: 0, updatedMs: 0 },
			{ name: 'newer', tier: 3, frecency: 0, updatedMs: 2 },
			{ name: 'tied', tier: 3, frecency: 0, updatedMs: 2 },
		]
		expect([...ranks].sort(byRank).map(({ name }) => name)).toEqual([
			'exact',
			'opened',
			'newer',
			'tied',
			'older',
		])
	})
})
