import { describe, expect, it, vi } from 'vitest'
import { mergeTriggers } from '../../src/solid/trigger'

describe('mergeTriggers', () => {
	it("runs both sources' refs and handlers, the first's first, and lets the second win elsewhere", () => {
		const calls: string[] = []
		const merged = mergeTriggers(
			{
				ref: () => calls.push('menu ref'),
				onKeyDown: () => calls.push('menu keys'),
				onClick: () => calls.push('menu click'),
				'aria-label': 'Menu',
			},
			{
				ref: [() => calls.push('tooltip ref'), () => calls.push('second ref')],
				onKeyDown: [(data: string) => calls.push(`tooltip keys ${data}`), 'bound'],
				onFocus: () => calls.push('tooltip focus'),
				'aria-label': 'Tooltip',
			},
		)
		// The merged type intersects each pair of handler types, so each is called as the element would call it.
		const call = (handler: unknown, event: unknown) =>
			(handler as (event: unknown) => void)(event)
		call(merged.ref, document.createElement('button'))
		call(merged.onKeyDown, new Event('keydown'))
		call(merged.onClick, new MouseEvent('click'))
		call(merged.onFocus, new FocusEvent('focus'))
		expect(calls).toEqual([
			'menu ref',
			'tooltip ref',
			'second ref',
			'menu keys',
			'tooltip keys bound',
			'menu click',
			'tooltip focus',
		])
		expect(merged['aria-label']).toBe('Tooltip')
	})

	it('reads each handler as it runs, so one that changes later is the one called', () => {
		const later = vi.fn()
		const first: { onClick?: () => void } = { onClick: () => {} }
		const merged = mergeTriggers(first, { onClick: () => {} })
		first.onClick = later
		merged.onClick?.()
		expect(later).toHaveBeenCalledTimes(1)
	})
})
