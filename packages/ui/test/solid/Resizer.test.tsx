import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { Resizer } from '../../src/solid/Resizer'

describe('Resizer', () => {
	it('arrow keys step the width within its limits, and Home and End reach them', () => {
		const [width, setWidth] = createSignal(256)
		render(() => (
			<Resizer
				label='Resize the sidebar'
				value={width()}
				min={220}
				max={300}
				reset={256}
				onChange={setWidth}
			/>
		))
		const handle = screen.getByRole('separator', { name: 'Resize the sidebar' })
		const press = (key: string) => {
			fireEvent.keyDown(handle, { key })
			flush()
		}
		expect(handle.getAttribute('aria-valuenow')).toBe('256')
		expect(handle.getAttribute('aria-valuemin')).toBe('220')
		expect(handle.getAttribute('aria-valuemax')).toBe('300')

		press('ArrowRight')
		expect(width()).toBe(272)
		press('ArrowRight')
		press('ArrowRight')
		expect(width(), 'clamped at the maximum').toBe(300)
		expect(handle.getAttribute('aria-valuenow')).toBe('300')
		press('ArrowLeft')
		expect(width()).toBe(284)
		press('Home')
		expect(width()).toBe(220)
		press('ArrowLeft')
		expect(width(), 'clamped at the minimum').toBe(220)
		press('End')
		expect(width()).toBe(300)

		fireEvent.dblClick(handle)
		flush()
		expect(width(), 'double-click resets').toBe(256)
	})

	it('a drag follows the pointer within the limits, and stops when the button comes up', () => {
		const [width, setWidth] = createSignal(256)
		render(() => (
			<Resizer
				label='Width'
				value={width()}
				min={220}
				max={300}
				reset={256}
				onChange={setWidth}
			/>
		))
		const handle = screen.getByRole('separator')
		handle.setPointerCapture = () => {}
		fireEvent.pointerDown(handle, { button: 0, clientX: 100, pointerId: 1 })
		fireEvent.pointerMove(handle, { clientX: 120.4 })
		flush()
		expect(width(), 'whole pixels').toBe(276)
		fireEvent.pointerMove(handle, { clientX: 400 })
		flush()
		expect(width()).toBe(300)
		fireEvent.pointerUp(handle)
		fireEvent.pointerMove(handle, { clientX: 0 })
		flush()
		expect(width()).toBe(300)
	})

	it('a secondary button does not start a drag', () => {
		const onChange = vi.fn()
		render(() => (
			<Resizer
				label='Width'
				value={256}
				min={220}
				max={300}
				reset={256}
				onChange={onChange}
			/>
		))
		const handle = screen.getByRole('separator')
		handle.setPointerCapture = () => {}
		fireEvent.pointerDown(handle, { button: 2, clientX: 100 })
		fireEvent.pointerMove(handle, { clientX: 140 })
		expect(onChange).not.toHaveBeenCalled()
	})

	it('an arrow key moves by the step it is given', () => {
		const onChange = vi.fn()
		render(() => (
			<Resizer
				label='Width'
				value={256}
				min={220}
				max={300}
				reset={256}
				step={4}
				onChange={onChange}
			/>
		))
		fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowUp' })
		expect(onChange).toHaveBeenCalledWith(260)
	})
})

describe('Resizer parts', () => {
	it('takes a class, and says its value in words through valueText', () => {
		render(() => (
			<Resizer
				class='pane-resizer'
				label='Resize the sidebar'
				value={256}
				min={200}
				max={400}
				reset={256}
				valueText={(value) => `${value} pixels`}
				onChange={() => {}}
			/>
		))
		const handle = screen.getByRole('separator', { name: 'Resize the sidebar' })
		expect(handle.className).toBe('vds-resizer pane-resizer')
		expect(handle.getAttribute('aria-valuetext')).toBe('256 pixels')
	})
})

describe('Resizer for an app that saves', () => {
	it('commits once on pointer up, and marks itself while dragging', () => {
		const [width, setWidth] = createSignal(256)
		const onCommit = vi.fn()
		render(() => (
			<Resizer
				label='Width'
				value={width()}
				min={220}
				max={300}
				reset={256}
				onChange={setWidth}
				onCommit={onCommit}
			/>
		))
		const handle = screen.getByRole('separator')
		handle.setPointerCapture = () => {}
		expect(handle.hasAttribute('data-dragging')).toBe(false)
		fireEvent.pointerDown(handle, { button: 0, clientX: 100, pointerId: 1 })
		flush()
		expect(handle.hasAttribute('data-dragging')).toBe(true)
		fireEvent.pointerMove(handle, { clientX: 110 })
		fireEvent.pointerMove(handle, { clientX: 120 })
		flush()
		expect(onCommit).not.toHaveBeenCalled()
		fireEvent.pointerUp(handle)
		flush()
		expect(onCommit).toHaveBeenCalledExactlyOnceWith(276)
		expect(handle.hasAttribute('data-dragging')).toBe(false)
	})

	it('commits after a key step and a reset, and not after a press that moved nothing', () => {
		const [width, setWidth] = createSignal(256)
		const onCommit = vi.fn()
		render(() => (
			<Resizer
				label='Width'
				value={width()}
				min={220}
				max={300}
				reset={240}
				onChange={setWidth}
				onCommit={onCommit}
			/>
		))
		const handle = screen.getByRole('separator')
		handle.setPointerCapture = () => {}
		fireEvent.keyDown(handle, { key: 'ArrowLeft' })
		flush()
		expect(onCommit).toHaveBeenLastCalledWith(240)
		fireEvent.keyDown(handle, { key: 'End' })
		flush()
		expect(onCommit).toHaveBeenLastCalledWith(300)
		fireEvent.dblClick(handle)
		flush()
		expect(onCommit).toHaveBeenLastCalledWith(240)
		fireEvent.pointerDown(handle, { button: 0, clientX: 100, pointerId: 1 })
		fireEvent.pointerUp(handle)
		expect(onCommit).toHaveBeenCalledTimes(3)
	})

	it('with onReset, a double-click asks the app to reset rather than setting a value', () => {
		const onChange = vi.fn()
		const onCommit = vi.fn()
		const onReset = vi.fn()
		render(() => (
			<Resizer
				label='Width'
				value={300}
				min={240}
				max={600}
				onChange={onChange}
				onCommit={onCommit}
				onReset={onReset}
			/>
		))
		fireEvent.dblClick(screen.getByRole('separator'))
		expect(onReset).toHaveBeenCalledTimes(1)
		expect(onChange).not.toHaveBeenCalled()
		expect(onCommit).not.toHaveBeenCalled()
	})

	it('moves in units of pixelsPerUnit, unrounded, such as a percentage of the panes', () => {
		const [ratio, setRatio] = createSignal(50)
		render(() => (
			<Resizer
				label='Resize the panes'
				value={ratio()}
				min={20}
				max={80}
				step={5}
				pixelsPerUnit={8}
				onChange={setRatio}
			/>
		))
		const handle = screen.getByRole('separator')
		handle.setPointerCapture = () => {}
		fireEvent.pointerDown(handle, { button: 0, clientX: 400, pointerId: 1 })
		fireEvent.pointerMove(handle, { clientX: 602 })
		flush()
		expect(ratio()).toBe(75.25)
		expect(handle.getAttribute('aria-valuenow')).toBe('75.25')
		fireEvent.pointerUp(handle)
		fireEvent.keyDown(handle, { key: 'ArrowRight' })
		flush()
		expect(ratio()).toBe(80)
	})

	it('passes id and title through', () => {
		render(() => (
			<Resizer
				id='sidebar-resize'
				title='Drag to resize. Double-click resets.'
				label='Sidebar width'
				value={256}
				min={240}
				max={600}
				onChange={() => {}}
			/>
		))
		const handle = screen.getByRole('separator', { name: 'Sidebar width' })
		expect(handle.id).toBe('sidebar-resize')
		expect(handle.title).toBe('Drag to resize. Double-click resets.')
	})
})
