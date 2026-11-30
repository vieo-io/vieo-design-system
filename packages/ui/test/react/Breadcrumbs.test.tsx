import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Breadcrumbs } from '../../src/react/Breadcrumbs'
import { START_SHAPE, shapeOf, TRAIL_SHAPE } from '../breadcrumbsShape'

afterEach(cleanup)

it('draws the trail every binding draws', () => {
	render(
		<Breadcrumbs
			className='page-trail'
			id='trail'
			label='Where you are'
			items={[
				{ label: 'Home', href: '/', iconOnly: true },
				{ label: 'Notes', title: 'Every note', onSelect: () => {}, leading: 'N' },
				{ label: 'Release notes for the autumn', id: 'current', trailing: 'Draft' },
			]}
		/>,
	)
	expect(shapeOf(screen.getByRole('navigation'))).toEqual(TRAIL_SHAPE)
})

it('an icon-only crumb that is the current page is named by its hidden label', () => {
	render(<Breadcrumbs label='Trail' items={[{ label: 'Home', iconOnly: true, leading: '⌂' }]} />)
	const current = screen.getByText('Home')
	expect(current.className).toBe('vds-breadcrumbs__label vds-breadcrumbs__label--hidden')
	expect(current.parentElement?.getAttribute('aria-current')).toBe('page')
	expect(current.parentElement?.hasAttribute('aria-label')).toBe(false)
})

it('a crumb with an action calls it when pressed', () => {
	const onSelect = vi.fn()
	render(<Breadcrumbs label='Trail' items={[{ label: 'Notes', onSelect }, { label: 'Page' }]} />)
	fireEvent.click(screen.getByRole('button', { name: 'Notes' }))
	expect(onSelect).toHaveBeenCalledOnce()
})

it('a trail naming the same page twice draws every crumb, with no key warning', () => {
	const error = vi.spyOn(console, 'error').mockImplementation(() => {})
	render(
		<Breadcrumbs
			label='Trail'
			items={[
				{ label: 'Notes', onSelect: () => {} },
				{ label: 'Notes', onSelect: () => {} },
				{ label: 'Page' },
			]}
		/>,
	)
	expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
		'Notes',
		'/Notes',
		'/Page',
	])
	expect(error).not.toHaveBeenCalled()
	error.mockRestore()
})

it('a mark that is 0 draws nothing, as in Solid', () => {
	render(<Breadcrumbs label='Trail' items={[{ label: 'Page', leading: 0, trailing: 0 }]} />)
	expect(screen.getByRole('navigation').textContent).toBe('Page')
})

it('draws its start first, with a separator before the first crumb', () => {
	render(
		<Breadcrumbs
			label='Trail'
			start={
				<button type='button' aria-label='Home'>
					⌂
				</button>
			}
			items={[{ label: 'Page' }]}
		/>,
	)
	expect(shapeOf(screen.getByRole('navigation'))).toEqual(START_SHAPE)
})
