import { fireEvent, render, screen } from '@solidjs/testing-library'
import { flush } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EmptyState } from '../../src/solid/EmptyState'

describe('EmptyState', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	it('an empty state has no role, as before', () => {
		render(() => <EmptyState icon='inbox' title='No chats yet' description='Start one.' />)
		const state = screen.getByText('No chats yet').parentElement as HTMLElement
		expect(state.className).toBe('vds-empty')
		expect(state.hasAttribute('role')).toBe(false)
	})

	it('an error is an alert, with its details in a disclosure and a retry', () => {
		const onRetry = vi.fn()
		render(() => (
			<EmptyState
				kind='error'
				class='panel-state'
				title='The chats did not load'
				description='The server did not answer.'
				details='GET /api/sessions 502'
				onRetry={onRetry}
			/>
		))
		const alert = screen.getByRole('alert')
		expect(alert.className).toBe('vds-empty vds-empty--error panel-state')
		expect(alert.textContent).toContain('The server did not answer.')
		expect(alert.querySelector('svg')?.dataset.icon).toBe('circle-alert')
		const details = alert.querySelector('details') as HTMLDetailsElement
		expect(details.querySelector('summary')?.textContent).toBe('Details')
		expect(details.querySelector('code')?.textContent).toBe('GET /api/sessions 502')
		fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
		expect(onRetry).toHaveBeenCalledTimes(1)
	})

	it('loading shows nothing for 300 ms, then a spinner, and once slow says so and offers a retry', () => {
		vi.useFakeTimers()
		const onRetry = vi.fn()
		render(() => (
			<EmptyState kind='loading' title='Loading chats' slowAfter={5000} onRetry={onRetry} />
		))
		const status = screen.getByRole('status')
		expect(status.textContent).toBe('')
		vi.advanceTimersByTime(300)
		flush()
		expect(status.textContent).toBe('Loading chats')
		expect(status.querySelector('svg')?.dataset.icon).toBe('loader-circle')
		expect(screen.queryByRole('button')).toBeNull()

		vi.advanceTimersByTime(4700)
		flush()
		expect(status.textContent).toContain('This is taking longer than usual.')
		fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
		flush()
		expect(onRetry).toHaveBeenCalledTimes(1)
		expect(screen.queryByRole('button'), 'a retry waits again').toBeNull()
		expect(status.textContent).toBe('Loading chats')
		vi.advanceTimersByTime(5000)
		flush()
		expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
	})

	it('slow loading without onRetry says so and offers nothing, after 10 seconds by default', () => {
		vi.useFakeTimers()
		render(() => <EmptyState kind='loading' title='Loading' />)
		vi.advanceTimersByTime(9999)
		flush()
		expect(screen.getByRole('status').textContent).toBe('Loading')
		vi.advanceTimersByTime(1)
		flush()
		expect(screen.getByRole('status').textContent).toContain('taking longer')
		expect(screen.queryByRole('button')).toBeNull()
	})
})
