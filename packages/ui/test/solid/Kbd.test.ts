import { describe, expect, it } from 'vitest'
import { ariaKeys, shortcutLabel } from '../../src/solid/Kbd'

describe('shortcutLabel', () => {
	it.each([
		['apple', true, 'Mod+Shift+K', '⌘⇧K'],
		['elsewhere', false, 'Mod+Shift+K', 'Ctrl+Shift+K'],
		['elsewhere, a bare letter', false, 'k', 'K'],
		['elsewhere, a named key', false, 'Mod+Enter', 'Ctrl+Enter'],
		['apple, a named key', true, 'Mod+escape', '⌘Escape'],
		['apple, Ctrl and Alt', true, 'Ctrl+Alt+K', '⌃⌥K'],
	])('writes the modifier as the platform does: %s', (_name, apple, keys, label) => {
		expect(shortcutLabel(keys, apple)).toBe(label)
	})
})

describe('ariaKeys', () => {
	it.each([
		['apple', true, 'Mod+Shift+K', 'Meta+Shift+K'],
		['elsewhere', false, 'Mod+Shift+K', 'Control+Shift+K'],
		['Ctrl anywhere', true, 'Ctrl+Alt+k', 'Control+Alt+K'],
		['a named key', false, 'Mod+enter', 'Control+Enter'],
	])('writes the keys as aria-keyshortcuts names them: %s', (_name, apple, keys, aria) => {
		expect(ariaKeys(keys, apple)).toBe(aria)
	})
})
