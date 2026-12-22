import { fireEvent, render, screen } from '@solidjs/testing-library'
import { flush } from 'solid-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Tooltip } from '../../src/solid/Tooltip'

function renderTooltip() {
	render(() => (
		<Tooltip content='Save the note'>{(trigger) => <button {...trigger}>Save</button>}</Tooltip>
	))
	return screen.getByRole('button', { name: 'Save' })
}

describe('Tooltip', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	it('a tooltip opens on keyboard focus as well as hover', () => {
		vi.useFakeTimers()
		const button = renderTooltip()
		button.focus()
		flush()
		const tooltip = screen.getByRole('tooltip')
		expect(tooltip.textContent).toBe('Save the note')
		expect(button.getAttribute('aria-describedby')).toBe(tooltip.id)

		button.blur()
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()

		fireEvent.pointerEnter(button)
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.getByRole('tooltip')).toBeTruthy()
	})

	it('a focus that is not from the keyboard, as a menu moving focus after a tap, opens nothing', () => {
		const button = renderTooltip()
		const matches = button.matches.bind(button)
		vi.spyOn(button, 'matches').mockImplementation(
			(selector: string) => selector !== ':focus-visible' && matches(selector),
		)
		button.focus()
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()
	})

	it("records the side it lands on and the trigger's centre, for its arrow", async () => {
		const button = renderTooltip()
		button.getBoundingClientRect = () => new DOMRect(100, 200, 40, 30)
		button.focus()
		flush()
		const tooltip = screen.getByRole('tooltip')
		await vi.waitFor(() => expect(tooltip.dataset.side).toBe('top'))
		const left = Number.parseFloat(tooltip.style.left)
		expect(tooltip.style.getPropertyValue('--vds-anchor-x')).toBe(`${120 - left}px`)
	})

	it('escape hides it', () => {
		const button = renderTooltip()
		button.focus()
		flush()
		fireEvent.keyDown(button, { key: 'Escape' })
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()
	})

	it('a tooltip whose when() is false stays shut on hover', () => {
		vi.useFakeTimers()
		render(() => (
			<Tooltip content='Share' when={() => false}>
				{(trigger) => <button {...trigger}>Share</button>}
			</Tooltip>
		))
		fireEvent.pointerEnter(screen.getByRole('button', { name: 'Share' }))
		vi.advanceTimersByTime(2000)
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()
	})

	it('draws rich content from a function, and the trigger is described by its text', () => {
		render(() => (
			<Tooltip
				content={() => (
					<>
						<span class='vds-tooltip__muted'>Notes / Plans /</span>{' '}
						<strong>Weekly plan</strong>
					</>
				)}
			>
				{(trigger) => <button {...trigger}>Weekly plan</button>}
			</Tooltip>
		))
		const button = screen.getByRole('button', { name: 'Weekly plan' })
		button.focus()
		flush()
		const tooltip = screen.getByRole('tooltip')
		expect(tooltip.querySelector('strong')?.textContent).toBe('Weekly plan')
		expect(button.getAttribute('aria-describedby')).toBe(tooltip.id)
		expect(tooltip.textContent).toBe('Notes / Plans / Weekly plan')
	})
})

describe('Tooltip on touch', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	function renderClickable() {
		const onClick = vi.fn()
		render(() => (
			<Tooltip content='Save the note'>
				{(trigger) => (
					<button {...trigger} type='button' onClick={onClick}>
						Save
					</button>
				)}
			</Tooltip>
		))
		return { button: screen.getByRole('button', { name: 'Save' }), onClick }
	}

	it('a 500 ms hold shows it for a moment, and the click that ends the hold does nothing', () => {
		vi.useFakeTimers()
		const { button, onClick } = renderClickable()
		fireEvent.pointerEnter(button, { pointerType: 'touch' })
		fireEvent.pointerDown(button, { pointerType: 'touch' })
		vi.advanceTimersByTime(499)
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()
		vi.advanceTimersByTime(1)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Save the note')

		fireEvent.pointerUp(button, { pointerType: 'touch' })
		fireEvent.pointerLeave(button, { pointerType: 'touch' })
		fireEvent.click(button)
		flush()
		expect(onClick).not.toHaveBeenCalled()
		expect(screen.getByRole('tooltip'), 'lifting the finger leaves it showing').toBeTruthy()
		vi.advanceTimersByTime(1500)
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()

		fireEvent.click(button)
		expect(onClick, 'the next click goes through').toHaveBeenCalledTimes(1)
	})

	it('a tap shows nothing and clicks', () => {
		vi.useFakeTimers()
		const { button, onClick } = renderClickable()
		fireEvent.pointerEnter(button, { pointerType: 'touch' })
		fireEvent.pointerDown(button, { pointerType: 'touch' })
		vi.advanceTimersByTime(100)
		fireEvent.pointerUp(button, { pointerType: 'touch' })
		fireEvent.pointerLeave(button, { pointerType: 'touch' })
		fireEvent.click(button)
		vi.advanceTimersByTime(2000)
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()
		expect(onClick).toHaveBeenCalledTimes(1)
	})
})

describe('Tooltip warm-up', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	function renderPair() {
		render(() => (
			<>
				<Tooltip content='Bold'>{(trigger) => <button {...trigger}>B</button>}</Tooltip>
				<Tooltip content='Italic'>{(trigger) => <button {...trigger}>I</button>}</Tooltip>
			</>
		))
		return [
			screen.getByRole('button', { name: 'B' }),
			screen.getByRole('button', { name: 'I' }),
		]
	}

	it('within 300 ms of the pointer leaving a shown tooltip, the next one shows at once', () => {
		vi.useFakeTimers()
		const [bold, italic] = renderPair() as [HTMLElement, HTMLElement]
		fireEvent.pointerEnter(bold)
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Bold')
		fireEvent.pointerLeave(bold)
		vi.advanceTimersByTime(200)
		fireEvent.pointerEnter(italic)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Italic')

		fireEvent.pointerLeave(italic)
		vi.advanceTimersByTime(300)
		fireEvent.pointerEnter(bold)
		flush()
		expect(screen.queryByRole('tooltip'), 'cold again after 300 ms').toBeNull()
		vi.advanceTimersByTime(500)
		flush()
		expect(screen.getByRole('tooltip').textContent).toBe('Bold')
	})

	it('a tooltip that never showed leaves the next one its delay', () => {
		vi.useFakeTimers()
		const [bold, italic] = renderPair() as [HTMLElement, HTMLElement]
		fireEvent.pointerEnter(bold)
		vi.advanceTimersByTime(200)
		fireEvent.pointerLeave(bold)
		fireEvent.pointerEnter(italic)
		flush()
		expect(screen.queryByRole('tooltip')).toBeNull()
	})
})

describe('Tooltip hiding', () => {
	it.each([
		['the page scrolls', () => fireEvent.scroll(window), true],
		['a box around the trigger scrolls', () => fireEvent.scroll(document.body), true],
		['the window loses focus', () => fireEvent(window, new Event('blur')), true],
		['a box elsewhere scrolls', () => fireEvent.scroll(screen.getByTestId('elsewhere')), false],
	])('hides when %s', (_case, move, hides) => {
		render(() => (
			<>
				<div data-testid='elsewhere' />
				<Tooltip content='Save the note'>
					{(trigger) => <button {...trigger}>Save</button>}
				</Tooltip>
			</>
		))
		screen.getByRole('button', { name: 'Save' }).focus()
		flush()
		move()
		flush()
		expect(screen.queryByRole('tooltip') === null).toBe(hides)
	})
})
