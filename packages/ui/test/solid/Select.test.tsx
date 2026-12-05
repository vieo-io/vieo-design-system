import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { Select } from '../../src/solid/Select'

const OPTIONS = [
	{ value: 'classic', label: 'Classic' },
	{ value: 'vieo', label: 'Vieo' },
]

describe('Select', () => {
	it('shows the chosen value on first render, and reports a new choice', () => {
		const onChange = vi.fn()
		render(() => (
			<Select aria-label='Design' value='vieo' onChange={onChange} options={OPTIONS} />
		))
		const select = screen.getByRole('combobox', { name: 'Design' }) as HTMLSelectElement
		expect(select.value).toBe('vieo')
		select.value = 'classic'
		fireEvent.change(select)
		expect(onChange).toHaveBeenCalledWith('classic')
	})

	it('keeps showing its value when a choice is refused', () => {
		render(() => (
			<Select aria-label='Design' value='vieo' onChange={() => undefined} options={OPTIONS} />
		))
		const select = screen.getByRole('combobox', { name: 'Design' }) as HTMLSelectElement
		select.value = 'classic'
		fireEvent.change(select)
		flush()
		expect(select.value).toBe('vieo')
	})

	it('shows a choice that is taken', () => {
		const [value, setValue] = createSignal('vieo')
		render(() => (
			<Select aria-label='Design' value={value()} onChange={setValue} options={OPTIONS} />
		))
		const select = screen.getByRole('combobox', { name: 'Design' }) as HTMLSelectElement
		select.value = 'classic'
		fireEvent.change(select)
		flush()
		expect(select.value).toBe('classic')
	})
})
