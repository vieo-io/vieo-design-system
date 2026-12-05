import { fireEvent, render, screen } from '@solidjs/testing-library'
import { flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { SettingRow } from '../../src/solid/SettingRow'
import { Switch } from '../../src/solid/Switch'
import { SettingTargetProvider } from '../../src/solid/settingsSearch'

describe('SettingRow', () => {
	it('names and describes the control it holds', () => {
		const onChange = vi.fn()
		render(() => (
			<SettingRow label='Serif for long text' hint='Notes and transcripts in a serif.'>
				{(ids) => <Switch checked={false} onChange={onChange} {...ids} />}
			</SettingRow>
		))
		const control = screen.getByRole('switch', { name: 'Serif for long text' })
		const hint = document.getElementById(control.getAttribute('aria-describedby') ?? '')
		expect(hint?.textContent).toBe('Notes and transcripts in a serif.')
		fireEvent.click(control)
		expect(onChange).toHaveBeenCalledWith(true)
	})

	it('a click on the label reaches the control', () => {
		const onChange = vi.fn()
		render(() => (
			<SettingRow label='Compact sidebar'>
				{(ids) => <Switch checked={false} onChange={onChange} {...ids} />}
			</SettingRow>
		))
		fireEvent.click(screen.getByText('Compact sidebar'))
		expect(onChange).toHaveBeenCalledWith(true)
	})

	it('a row with no hint leaves its control undescribed', () => {
		render(() => (
			<SettingRow label='Compact sidebar'>
				{(ids) => <Switch checked onChange={() => {}} {...ids} />}
			</SettingRow>
		))
		expect(screen.getByRole('switch').hasAttribute('aria-describedby')).toBe(false)
	})

	it('a row with a target is the one a settings search reveals', () => {
		vi.stubGlobal('matchMedia', () => ({ matches: false }))
		vi.stubGlobal(
			'ResizeObserver',
			class {
				disconnect() {}
				observe() {}
			},
		)
		Element.prototype.scrollIntoView = vi.fn()
		const onReached = vi.fn()
		render(() => (
			<SettingTargetProvider target='density' onReached={onReached}>
				<SettingRow label='Compact sidebar' target='compact'>
					{(ids) => <Switch checked onChange={() => {}} {...ids} />}
				</SettingRow>
				<SettingRow label='Density' target='density'>
					{(ids) => <Switch checked onChange={() => {}} {...ids} />}
				</SettingRow>
				<SettingRow label='No target'>
					{(ids) => <Switch checked onChange={() => {}} {...ids} />}
				</SettingRow>
			</SettingTargetProvider>
		))
		flush()
		expect(document.activeElement?.id).toBe('setting-density')
		expect(document.getElementById('setting-compact')).not.toBeNull()
		expect(document.querySelectorAll('.vds-setting[id]')).toHaveLength(2)
		expect(onReached).toHaveBeenCalledOnce()
		vi.unstubAllGlobals()
	})
})
