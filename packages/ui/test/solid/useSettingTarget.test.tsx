import { render } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PULSE } from '../../src/core/reveal'
import { SettingTargetProvider, useSettingTarget } from '../../src/solid/settingsSearch'

function Row(props: { id: string }) {
	return <div {...useSettingTarget(props.id)}>{props.id}</div>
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
	vi.unstubAllGlobals()
})

it('reveals only the row whose id is the target, then reports it reached', () => {
	const onReached = vi.fn()
	const { container } = render(() => (
		<SettingTargetProvider target='text-size' onReached={onReached}>
			<Row id='density' />
			<Row id='text-size' />
		</SettingTargetProvider>
	))
	flush()
	const row = container.querySelector('#setting-text-size')
	expect(document.activeElement).toBe(row)
	expect(row?.classList.contains(PULSE)).toBe(true)
	expect(container.querySelector('#setting-density')?.classList.contains(PULSE)).toBe(false)
	expect(onReached).toHaveBeenCalledOnce()
})

it('reveals nothing with no target', () => {
	const onReached = vi.fn()
	const { container } = render(() => (
		<SettingTargetProvider target={undefined} onReached={onReached}>
			<Row id='text-size' />
		</SettingTargetProvider>
	))
	flush()
	expect(container.querySelector(`.${PULSE}`)).toBeNull()
	expect(onReached).not.toHaveBeenCalled()
})

it('gives a row outside any provider its anchor and nothing more', () => {
	const { container } = render(() => <Row id='text-size' />)
	flush()
	expect(container.querySelector('#setting-text-size')?.getAttribute('tabindex')).toBe('-1')
})

it('reveals a row that is already showing once it becomes the target', () => {
	const onReached = vi.fn()
	const [target, setTarget] = createSignal<string>()
	const { container } = render(() => (
		<SettingTargetProvider target={target()} onReached={onReached}>
			<Row id='text-size' />
		</SettingTargetProvider>
	))
	flush()
	setTarget('text-size')
	flush()
	expect(container.querySelector('#setting-text-size')?.classList.contains(PULSE)).toBe(true)
	expect(onReached).toHaveBeenCalledOnce()
})

it.each([
	['jumps to the row when motion is reduced', true, 'auto'],
	['scrolls to the row smoothly otherwise', false, 'smooth'],
])('%s', (_, reduced, behavior) => {
	vi.stubGlobal('matchMedia', (query: string) => ({
		matches: query === '(prefers-reduced-motion: reduce)' && reduced,
	}))
	render(() => (
		<SettingTargetProvider target='text-size' onReached={() => {}}>
			<Row id='text-size' />
		</SettingTargetProvider>
	))
	flush()
	expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior })
})
