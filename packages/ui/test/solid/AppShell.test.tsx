import { render, screen } from '@solidjs/testing-library'
import { describe, expect, it } from 'vitest'
import { AppShell } from '../../src/solid/AppShell'

describe('AppShell', () => {
	it('puts class on the shell and mainClass on the page', () => {
		const { container } = render(() => (
			<AppShell class='app' mainClass='app-page'>
				<p>Page</p>
			</AppShell>
		))
		expect(container.firstElementChild?.className).toBe('vds-app-shell app')
		expect(screen.getByRole('main').className).toBe('vds-app-shell__main app-page')
	})
})
