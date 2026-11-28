import { expect, it } from 'vitest'
import { isPutOff, putOff } from '../../../src/core/update/notNow'

const KEY = 'test:update-not-now'

function memory(): Storage {
	const values = new Map<string, string>()
	return {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => void values.set(key, value),
		removeItem: (key) => void values.delete(key),
		clear: () => values.clear(),
		key: () => null,
		length: 0,
	}
}

it('puts off only the offer it was given', () => {
	const storage = memory()
	putOff(KEY, 'server:0.2.32', storage)
	expect(isPutOff(KEY, 'server:0.2.32', storage)).toBe(true)
	expect(isPutOff(KEY, 'server:0.2.33', storage)).toBe(false)
	expect(isPutOff(KEY, 'refresh:2026-11-20T10:00:00Z', storage)).toBe(false)
	expect(isPutOff('another app', 'server:0.2.32', storage)).toBe(false)
})

it('reads nothing as put off when storage throws', () => {
	const broken = {
		...memory(),
		getItem: () => {
			throw new Error('blocked')
		},
		setItem: () => {
			throw new Error('blocked')
		},
	}
	expect(() => putOff(KEY, 'server:1', broken)).not.toThrow()
	expect(isPutOff(KEY, 'server:1', broken)).toBe(false)
})
