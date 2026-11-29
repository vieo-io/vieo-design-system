import { describe, expect, it } from 'vitest'
import { type CrumbBase, crumbElement } from '../../src/core/breadcrumbs'

describe('crumbElement', () => {
	it.each<[string, CrumbBase, string]>([
		['an address', { label: 'Home', href: '/' }, 'a'],
		['an empty address', { label: 'Home', href: '' }, 'a'],
		['an action', { label: 'Notes', onSelect: () => {} }, 'button'],
		['neither', { label: 'Release notes' }, 'span'],
	])('a crumb with %s is drawn as %s', (_, crumb, element) => {
		expect(crumbElement(crumb)).toBe(element)
	})
})
