import { fireEvent, render, screen } from '@solidjs/testing-library'
import { createSignal } from 'solid-js'
import { describe, expect, it, vi } from 'vitest'
import { Breadcrumbs } from '../../src/solid/Breadcrumbs'
import { START_SHAPE, shapeOf, TRAIL_SHAPE } from '../breadcrumbsShape'
import { settle } from '../settle'

describe('Breadcrumbs', () => {
	it('draws the trail every binding draws', () => {
		render(() => (
			<Breadcrumbs
				class='page-trail'
				id='trail'
				label='Where you are'
				items={[
					{ label: 'Home', href: '/', iconOnly: true },
					{ label: 'Notes', title: 'Every note', onSelect: () => {}, leading: 'N' },
					{ label: 'Release notes for the autumn', id: 'current', trailing: 'Draft' },
				]}
			/>
		))
		expect(shapeOf(screen.getByRole('navigation'))).toEqual(TRAIL_SHAPE)
	})

	it('marks only the last crumb as the current page', () => {
		render(() => (
			<Breadcrumbs
				label='Trail'
				items={[
					{ label: 'One', onSelect: () => {} },
					{ label: 'Two', href: '/two' },
					{ label: 'Three' },
				]}
			/>
		))
		const current = [...document.querySelectorAll('[aria-current]')]
		expect(current.map((crumb) => crumb.textContent)).toEqual(['Three'])
	})

	it('an icon-only crumb that is the current page is named by its hidden label', () => {
		render(() => (
			<Breadcrumbs label='Trail' items={[{ label: 'Home', iconOnly: true, leading: '⌂' }]} />
		))
		const current = screen.getByText('Home')
		expect(current.className).toBe('vds-breadcrumbs__label vds-breadcrumbs__label--hidden')
		expect(current.parentElement?.getAttribute('aria-current')).toBe('page')
		expect(current.parentElement?.hasAttribute('aria-label')).toBe(false)
	})

	it('a crumb with an action calls it when pressed', () => {
		const onSelect = vi.fn()
		render(() => (
			<Breadcrumbs label='Trail' items={[{ label: 'Notes', onSelect }, { label: 'Page' }]} />
		))
		fireEvent.click(screen.getByRole('button', { name: 'Notes' }))
		expect(onSelect).toHaveBeenCalledOnce()
	})

	it('a trail of one crumb has no separator', () => {
		render(() => <Breadcrumbs label='Trail' items={[{ label: 'Page' }]} />)
		expect(document.querySelector('.vds-breadcrumbs__separator')).toBeNull()
	})

	it('the current crumb moves when the items change', async () => {
		const [items, setItems] = createSignal([
			{ label: 'Notes', onSelect: () => {} },
			{ label: 'Plans' },
		])
		render(() => <Breadcrumbs label='Trail' items={items()} />)
		setItems([
			{ label: 'Notes', onSelect: () => {} },
			{ label: 'Plans', onSelect: () => {} },
			{ label: 'Week 1' },
		])
		await settle()
		expect(document.querySelector('[aria-current]')?.textContent).toBe('Week 1')
		expect(screen.getAllByRole('button').map((crumb) => crumb.textContent)).toEqual([
			'Notes',
			'Plans',
		])
	})

	it('draws its start first, with a separator before the first crumb', () => {
		render(() => (
			<Breadcrumbs
				label='Trail'
				start={
					<button type='button' aria-label='Home'>
						⌂
					</button>
				}
				items={[{ label: 'Page' }]}
			/>
		))
		expect(shapeOf(screen.getByRole('navigation'))).toEqual(START_SHAPE)
	})
})
