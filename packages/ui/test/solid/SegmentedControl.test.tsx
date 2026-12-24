import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { SegmentedControl } from '../../src/solid/SegmentedControl'

const OPTIONS = [
	{ value: 'a', label: 'A', disabled: true },
	{ value: 'b', label: 'B' },
	{ value: 'c', label: 'C' },
]

describe('SegmentedControl', () => {
	it('arrow keys select the next option and skip disabled ones', () => {
		const [value, setValue] = createSignal('system')
		render(() => (
			<SegmentedControl
				label='Theme'
				value={value()}
				onChange={setValue}
				options={[
					{ value: 'system', label: 'System' },
					{ value: 'light', label: 'Light', disabled: true },
					{ value: 'dark', label: 'Dark' },
				]}
			/>
		))
		const radio = (name: string) => screen.getByRole('radio', { name })
		const checked = () =>
			screen
				.getAllByRole('radio')
				.filter((option) => option.getAttribute('aria-checked') === 'true')
				.map((option) => option.textContent)
		expect(checked()).toEqual(['System'])
		expect(radio('System').getAttribute('tabindex')).toBe('0')

		radio('System').focus()
		fireEvent.keyDown(radio('System'), { key: 'ArrowRight' })
		flush()
		expect(checked()).toEqual(['Dark'])
		expect(document.activeElement).toBe(radio('Dark'))
		expect(radio('Dark').getAttribute('tabindex')).toBe('0')
		expect(radio('System').getAttribute('tabindex')).toBe('-1')

		fireEvent.keyDown(radio('Dark'), { key: 'ArrowLeft' })
		flush()
		expect(checked()).toEqual(['System'])

		fireEvent.keyDown(radio('System'), { key: 'End' })
		flush()
		expect(checked()).toEqual(['Dark'])
	})

	it('a click chooses an option, and Up moves back like Left', () => {
		const [value, setValue] = createSignal('b')
		render(() => (
			<SegmentedControl label='Theme' value={value()} onChange={setValue} options={OPTIONS} />
		))
		fireEvent.click(screen.getByRole('radio', { name: 'C' }))
		flush()
		expect(value()).toBe('c')
		fireEvent.keyDown(screen.getByRole('radio', { name: 'C' }), { key: 'ArrowUp' })
		flush()
		expect(value()).toBe('b')
	})

	it('a disabled value leaves the first enabled option as the tab stop', () => {
		render(() => (
			<SegmentedControl label='Theme' value='a' onChange={() => {}} options={OPTIONS} />
		))
		expect(screen.getByRole('radio', { name: 'B' }).getAttribute('tabindex')).toBe('0')
		expect(screen.getByRole('radio', { name: 'A' }).getAttribute('tabindex')).toBe('-1')
	})

	it('End on the last option reports no change', () => {
		const onChange = vi.fn()
		render(() => (
			<SegmentedControl label='Theme' value='c' onChange={onChange} options={OPTIONS} />
		))
		fireEvent.keyDown(screen.getByRole('radio', { name: 'C' }), { key: 'End' })
		expect(onChange).not.toHaveBeenCalled()
	})
})

describe('SegmentedControl parts', () => {
	it('an icon-only option draws its icon alone, with the label as its name and tooltip', () => {
		render(() => (
			<SegmentedControl
				label='Sidebar'
				value='list'
				onChange={() => {}}
				options={[
					{ value: 'list', label: 'List', icon: 'rows-2', iconOnly: true },
					{ value: 'projects', label: 'By project', icon: 'folder', iconOnly: true },
				]}
			/>
		))
		const projects = screen.getByRole('radio', { name: 'By project' })
		expect(projects.textContent).toBe('')
		expect(projects.querySelector('svg')?.dataset.icon).toBe('folder')
		expect(projects.classList.contains('vds-segmented__option--icon')).toBe(true)
		projects.focus()
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('By project')
	})

	it('draws an option’s detail under its label, and only for an option that has one', () => {
		render(() => (
			<SegmentedControl
				label='Tests'
				value=''
				onChange={() => {}}
				options={[
					{ value: '', label: 'Not set', detail: 'Every other folder: On' },
					{ value: 'on', label: 'On' },
				]}
			/>
		))
		const [unset, on] = screen.getAllByRole('radio')
		expect(unset?.querySelector('.vds-segmented__detail')?.textContent).toBe(
			'Every other folder: On',
		)
		expect(on?.textContent).toBe('On')
		expect(on?.children).toHaveLength(0)
	})

	it('draws an option’s count after its label, zero included, and nothing for an option without one', () => {
		render(() => (
			<SegmentedControl
				label='Start in'
				value='personal'
				onChange={() => {}}
				options={[
					{ value: 'personal', label: 'Personal', count: 3 },
					{ value: 'work', label: 'Work', count: 0 },
					{ value: 'chat', label: 'Chat' },
				]}
			/>
		))
		const counts = screen
			.getAllByRole('radio')
			.map((radio) => radio.querySelector('.vds-segmented__count')?.textContent)
		expect(counts).toEqual(['3', '0', undefined])
		expect(screen.getByRole('radio', { name: 'Personal 3' })).toBeTruthy()
	})

	it('marks only the options with a tone', () => {
		render(() => (
			<SegmentedControl
				label='Verdict'
				value='approve'
				onChange={() => {}}
				options={[
					{ value: 'comment', label: 'Comment' },
					{ value: 'approve', label: 'Approve', tone: 'success' },
					{ value: 'request_changes', label: 'Request changes', tone: 'danger' },
				]}
			/>
		))
		expect(screen.getAllByRole('radio').map((radio) => radio.dataset.tone)).toEqual([
			undefined,
			'success',
			'danger',
		])
	})

	it('puts an id and a class on the group', () => {
		render(() => (
			<SegmentedControl
				id='sidebar-mode'
				class='mode-choice'
				label='Sidebar'
				value='b'
				onChange={() => {}}
				options={OPTIONS}
			/>
		))
		const group = screen.getByRole('radiogroup', { name: 'Sidebar' })
		expect(group.id).toBe('sidebar-mode')
		expect(group.className).toBe('vds-segmented mode-choice')
	})
})
