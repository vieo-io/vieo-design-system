import { cleanup, render } from '@testing-library/react'
import { PULSE } from '../../src/core/reveal'
import { SettingTargetProvider, useSettingTarget } from '../../src/react/settingsSearch'

function Row({ id }: { id: string }) {
	return <div {...useSettingTarget(id)}>{id}</div>
}

beforeEach(() => {
	vi.stubGlobal('matchMedia', () => ({ matches: false }))
	vi.stubGlobal(
		'ResizeObserver',
		class {
			disconnect() {}
			observe() {}
		},
	)
	Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
	cleanup()
	vi.unstubAllGlobals()
})

it('reveals only the row whose id is the target, then reports it reached', () => {
	const onReached = vi.fn()
	const { container } = render(
		<SettingTargetProvider target='text-size' onReached={onReached}>
			<Row id='density' />
			<Row id='text-size' />
		</SettingTargetProvider>,
	)
	const row = container.querySelector('#setting-text-size')
	expect(document.activeElement).toBe(row)
	expect(row?.classList.contains(PULSE)).toBe(true)
	expect(container.querySelector('#setting-density')?.classList.contains(PULSE)).toBe(false)
	expect(onReached).toHaveBeenCalledOnce()
})

it('reveals nothing with no target', () => {
	const onReached = vi.fn()
	const { container } = render(
		<SettingTargetProvider target={undefined} onReached={onReached}>
			<Row id='text-size' />
		</SettingTargetProvider>,
	)
	expect(container.querySelector(`.${PULSE}`)).toBeNull()
	expect(onReached).not.toHaveBeenCalled()
})

it('gives a row outside any provider its anchor and nothing more', () => {
	const { container } = render(<Row id='text-size' />)
	expect(container.querySelector('#setting-text-size')?.getAttribute('tabindex')).toBe('-1')
})
