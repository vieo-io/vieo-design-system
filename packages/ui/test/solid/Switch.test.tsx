import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it } from 'vitest'
import { Switch } from '../../src/solid/Switch'

describe('Switch', () => {
	it('stays as it was when the change is refused', () => {
		render(() => <Switch aria-label='Sync' checked={false} onChange={() => undefined} />)
		const input = screen.getByRole('switch', { name: 'Sync' }) as HTMLInputElement
		fireEvent.click(input)
		flush()
		expect(input.checked).toBe(false)
	})

	it('turns when the change is taken', () => {
		const [on, setOn] = createSignal(false)
		render(() => <Switch aria-label='Sync' checked={on()} onChange={setOn} />)
		const input = screen.getByRole('switch', { name: 'Sync' }) as HTMLInputElement
		fireEvent.click(input)
		flush()
		expect(input.checked).toBe(true)
	})
})
