import { render, screen } from '@solidjs/testing-library'
import { describe, expect, it } from 'vitest'
import { Badge } from '../../src/solid/Badge'

describe('Badge', () => {
	it('takes a class beside its own, and a title', () => {
		render(() => (
			<Badge tone='accent' class='peer' title='On cj-desk-pc'>
				desk
			</Badge>
		))
		const badge = screen.getByText('desk')
		expect(badge.className).toBe('vds-badge vds-badge--accent peer')
		expect(badge.getAttribute('title')).toBe('On cj-desk-pc')
	})
})
