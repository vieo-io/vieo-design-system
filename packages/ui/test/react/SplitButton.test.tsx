import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { type ComponentProps, cloneElement, type ReactElement, useState } from 'react'
import { Icon } from '../../src/react/Icon'
import { SplitButton } from '../../src/react/SplitButton'
import { SPLIT_SHAPE, shapeOf } from '../chromeShape'

afterEach(cleanup)

/** Opens on a press of its trigger, as a menu library's trigger does when it takes the caret as its child. */
function AppMenu({ trigger }: { trigger: ReactElement<ComponentProps<'button'>> }) {
	const [open, setOpen] = useState(false)
	return (
		<>
			{cloneElement(trigger, { onClick: () => setOpen(!open) })}
			{open ? <div role='menu' aria-label='Page types' /> : null}
		</>
	)
}

it('draws the split button every binding draws', () => {
	const { container } = render(
		<SplitButton
			className='sidebar-new'
			size='sm'
			variant='primary'
			icon={<Icon name='document-plus' />}
			label='New'
			menuLabel='More page types'
			menu={(caret) => caret}
			onClick={() => {}}
		/>,
	)
	expect(shapeOf(container.firstElementChild as Element)).toEqual(SPLIT_SHAPE)
})

it("the main part runs the usual action, and the caret opens the app's menu", () => {
	const onClick = vi.fn()
	render(
		<SplitButton
			label='New page'
			menuLabel='More page types'
			menu={(caret) => <AppMenu trigger={caret} />}
			onClick={onClick}
		/>,
	)
	fireEvent.click(screen.getByRole('button', { name: 'New page' }))
	expect(onClick).toHaveBeenCalledOnce()
	expect(screen.queryByRole('menu')).toBeNull()
	fireEvent.click(screen.getByRole('button', { name: 'More page types' }))
	expect(screen.getByRole('menu', { name: 'Page types' })).toBeTruthy()
	expect(onClick).toHaveBeenCalledOnce()
})

it('disabled turns off both parts', () => {
	render(
		<SplitButton
			disabled
			label='New page'
			menuLabel='More page types'
			menu={(caret) => caret}
			onClick={() => {}}
		/>,
	)
	expect(screen.getByRole('button', { name: 'New page' }).hasAttribute('disabled')).toBe(true)
	expect(screen.getByRole('button', { name: 'More page types' }).hasAttribute('disabled')).toBe(
		true,
	)
})
