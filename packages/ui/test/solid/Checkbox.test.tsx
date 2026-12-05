import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { Checkbox } from '../../src/solid/Checkbox'

describe('Checkbox', () => {
	it('is named by its label and reports the new state', () => {
		const onChange = vi.fn()
		render(() => <Checkbox label='Agree' checked={false} onChange={onChange} />)
		fireEvent.click(screen.getByRole('checkbox', { name: 'Agree' }))
		expect(onChange).toHaveBeenCalledWith(true)
	})

	it('stays as it was when the change is refused', () => {
		render(() => <Checkbox label='Agree' checked={false} onChange={() => undefined} />)
		const input = screen.getByRole('checkbox', { name: 'Agree' }) as HTMLInputElement
		fireEvent.click(input)
		flush()
		expect(input.checked).toBe(false)
	})

	it('changes when the change is taken', () => {
		const [on, setOn] = createSignal(false)
		render(() => <Checkbox label='Agree' checked={on()} onChange={setOn} />)
		const input = screen.getByRole('checkbox', { name: 'Agree' }) as HTMLInputElement
		fireEvent.click(input)
		flush()
		expect(input.checked).toBe(true)
	})
})
