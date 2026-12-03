import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Breadcrumbs } from '../../src/react/Breadcrumbs'
import { Toolbar } from '../../src/react/Toolbar'

afterEach(cleanup)

it('draws the toolbar classes in order, with its trail before its heading', () => {
	render(
		<Toolbar
			className='page-bar'
			label='Page'
			title='Release notes'
			subtitle='Page'
			leading={<button type='button'>Back</button>}
			trail={<Breadcrumbs label='Where you are' items={[{ label: 'Notes', href: '/' }]} />}
		>
			<button type='button'>Share</button>
		</Toolbar>,
	)
	const toolbar = screen.getByRole('toolbar', { name: 'Page' })
	expect(toolbar.className).toBe('vds-toolbar page-bar')
	expect([...toolbar.children].map((child) => child.className)).toEqual([
		'vds-toolbar__leading',
		'vds-toolbar__title',
		'vds-toolbar__actions',
	])
	expect(
		[...(toolbar.querySelector('.vds-toolbar__title')?.children ?? [])].map(
			(child) => child.tagName,
		),
	).toEqual(['NAV', 'H1', 'SPAN'])
})

it('arrow keys move between toolbar buttons, and the toolbar is one tab stop', () => {
	render(
		<>
			<Toolbar label='Page' leading={<button type='button'>Back</button>}>
				<button type='button'>Share</button>
				<button type='button' disabled>
					Locked
				</button>
				<button type='button'>More</button>
			</Toolbar>
			<button type='button'>After</button>
		</>,
	)
	const [back, share, more] = ['Back', 'Share', 'More'].map((name) =>
		screen.getByRole('button', { name }),
	)
	const stops = screen
		.getAllByRole('button')
		.filter((button) => button.tabIndex >= 0 && !button.hasAttribute('disabled'))
	expect(stops.map((button) => button.textContent)).toEqual(['Back', 'After'])

	act(() => back?.focus())
	fireEvent.keyDown(back as HTMLElement, { key: 'ArrowRight' })
	expect(document.activeElement).toBe(share)
	fireEvent.keyDown(share as HTMLElement, { key: 'ArrowRight' })
	expect(document.activeElement, 'skips the disabled button').toBe(more)
	fireEvent.keyDown(more as HTMLElement, { key: 'Home' })
	expect(document.activeElement).toBe(back)
	fireEvent.keyDown(back as HTMLElement, { key: 'End' })
	expect(more?.tabIndex, 'the last focused button is the tab stop').toBe(0)
	expect(back?.tabIndex).toBe(-1)
})
