import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { type Tab, Tabs } from '../../src/solid/Tabs'
import { PILLS_SHAPE, shapeOf } from '../chromeShape'

const PILLS: Tab[] = [
	{ value: 'tracker', label: 'Tracker', icon: 'tracker', pinned: true },
	{ value: 'presents', label: 'Presents', icon: 'document' },
	{ value: 'recipes', label: 'Recipes', preview: true },
]

describe('Tabs', () => {
	it('draws the pills every binding draws', () => {
		const { container } = render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				onClose={() => {}}
			/>
		))
		expect(shapeOf(container.firstElementChild as Element)).toEqual(PILLS_SHAPE)
	})

	it('arrow keys select the next enabled tab and move focus to it', () => {
		const [value, setValue] = createSignal('one')
		render(() => (
			<Tabs
				label='Details'
				tabs={[
					{ value: 'one', label: 'One' },
					{ value: 'two', label: 'Two', disabled: true },
					{ value: 'three', label: 'Three' },
				]}
				value={value()}
				onChange={setValue}
			>
				<p>Panel</p>
			</Tabs>
		))
		const one = screen.getByRole('tab', { name: 'One' })
		one.focus()
		fireEvent.keyDown(one, { key: 'ArrowRight' })
		flush()
		expect(value()).toBe('three')
		expect(one.hasAttribute('title'), 'only a pill repeats its label as a title').toBe(false)
		expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Three' }))
	})

	it('a pinned tab with an icon is named by its hidden label, and has no close mark', () => {
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				onClose={() => {}}
			/>
		))
		const pinned = screen.getByRole('tab', { name: 'Tracker' })
		expect(pinned.querySelector('.vds-tabs__close')).toBeNull()
	})

	it('a pinned tab without an icon keeps its label in view', () => {
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={[{ value: 'notes', label: 'Notes', pinned: true }]}
				value='notes'
				panelId='pane'
				onChange={() => {}}
			/>
		))
		expect(screen.getByText('Notes').className).toBe('vds-tabs__label')
	})

	it('a click on the close mark closes the tab without selecting it, and a click elsewhere selects it', () => {
		const onChange = vi.fn()
		const onClose = vi.fn()
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={onChange}
				onClose={onClose}
			/>
		))
		const recipes = screen.getByRole('tab', { name: 'Recipes' })
		fireEvent.click(recipes.querySelector('.vds-tabs__close') as Element)
		expect(onClose).toHaveBeenCalledWith('recipes')
		expect(onChange).not.toHaveBeenCalled()
		fireEvent.click(recipes.querySelector('.vds-tabs__label') as Element)
		expect(onChange).toHaveBeenCalledWith('recipes')
	})

	it('Delete closes the focused tab and focuses the tab the app selects next', () => {
		const [open, setOpen] = createSignal(PILLS)
		const [value, setValue] = createSignal('presents')
		const close = (closed: string) => {
			setOpen((tabs) => tabs.filter((tab) => tab.value !== closed))
			setValue('recipes')
		}
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={open()}
				value={value()}
				panelId='pane'
				onChange={setValue}
				onClose={close}
			/>
		))
		const presents = screen.getByRole('tab', { name: 'Presents' })
		presents.focus()
		fireEvent.keyDown(presents, { key: 'Delete' })
		expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Recipes' }))
	})

	it('Delete closes the focused tab, but not a pinned one', () => {
		const onClose = vi.fn()
		render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
				onClose={onClose}
			/>
		))
		fireEvent.keyDown(screen.getByRole('tab', { name: 'Tracker' }), { key: 'Delete' })
		expect(onClose).not.toHaveBeenCalled()
		fireEvent.keyDown(screen.getByRole('tab', { name: 'Presents' }), { key: 'Delete' })
		expect(onClose).toHaveBeenCalledWith('presents')
	})

	it("with panelId the tabs control the app's panel and draw none of their own", () => {
		render(() => (
			<Tabs
				label='Open pages'
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
			/>
		))
		expect(screen.queryByRole('tabpanel')).toBeNull()
		expect(screen.getByRole('tab', { name: 'Presents' }).getAttribute('aria-controls')).toBe(
			'pane',
		)
	})

	it('without panelId each tab controls the panel it draws, labelled by the selected tab', () => {
		render(() => (
			<Tabs label='Details' tabs={PILLS} value='presents' onChange={() => {}}>
				<p>Panel</p>
			</Tabs>
		))
		const panel = screen.getByRole('tabpanel', { name: 'Presents' })
		expect(screen.getByRole('tab', { name: 'Recipes' }).getAttribute('aria-controls')).toBe(
			panel.id,
		)
		expect(
			screen.getByRole('tab', { name: 'Recipes' }).querySelector('.vds-tabs__close'),
		).toBeNull()
	})

	it('an unfocused strip quietens its selected pill', () => {
		const { container } = render(() => (
			<Tabs
				label='Open pages'
				variant='pills'
				unfocused
				tabs={PILLS}
				value='presents'
				panelId='pane'
				onChange={() => {}}
			/>
		))
		expect(container.firstElementChild?.className).toBe(
			'vds-tabs vds-tabs--pills vds-tabs--unfocused',
		)
	})
})
