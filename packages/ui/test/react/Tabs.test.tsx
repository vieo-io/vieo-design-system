import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { PATHS } from '../../src/core/paths'
import { Icon } from '../../src/react/Icon'
import { type Tab, Tabs } from '../../src/react/Tabs'
import { PILLS_SHAPE, shapeOf } from '../chromeShape'

afterEach(cleanup)

const PILLS: Tab[] = [
	{ value: 'tracker', label: 'Tracker', icon: <Icon name='tracker' />, pinned: true },
	{ value: 'presents', label: 'Presents', icon: <Icon name='document' /> },
	{ value: 'recipes', label: 'Recipes', preview: true },
]

function ClosingPills() {
	const [open, setOpen] = useState(PILLS)
	const [value, setValue] = useState('presents')
	const close = (closed: string) => {
		setOpen(open.filter((tab) => tab.value !== closed))
		setValue('recipes')
	}
	return (
		<Tabs
			label='Open pages'
			variant='pills'
			tabs={open}
			value={value}
			panelId='pane'
			onChange={setValue}
			onClose={close}
		/>
	)
}

function Details() {
	const [value, setValue] = useState('one')
	return (
		<Tabs
			label='Details'
			tabs={[
				{ value: 'one', label: 'One' },
				{ value: 'two', label: 'Two', disabled: true },
				{ value: 'three', label: 'Three' },
			]}
			value={value}
			onChange={setValue}
		>
			<p>The {value} panel</p>
		</Tabs>
	)
}

function Pills({
	onChange = () => {},
	onClose = () => {},
}: {
	onChange?: (value: string) => void
	onClose?: (value: string) => void
}) {
	return (
		<Tabs
			label='Open pages'
			variant='pills'
			tabs={PILLS}
			value='presents'
			panelId='pane'
			onChange={onChange}
			onClose={onClose}
		/>
	)
}

it('draws the pills every binding draws', () => {
	const { container } = render(<Pills />)
	expect(shapeOf(container.firstElementChild as Element)).toEqual(PILLS_SHAPE)
})

it('arrow keys select the next enabled tab and move focus to it', () => {
	render(<Details />)
	const one = screen.getByRole('tab', { name: 'One' })
	act(() => one.focus())
	fireEvent.keyDown(one, { key: 'ArrowRight' })
	const three = screen.getByRole('tab', { name: 'Three' })
	expect(document.activeElement).toBe(three)
	expect(three.getAttribute('aria-selected')).toBe('true')
	expect(three.hasAttribute('title'), 'only a pill repeats its label as a title').toBe(false)
	expect(screen.getByRole('tabpanel', { name: 'Three' }).textContent).toBe('The three panel')
})

it('a click on the close mark closes the tab without selecting it, and a click elsewhere selects it', () => {
	const onChange = vi.fn()
	const onClose = vi.fn()
	render(<Pills onChange={onChange} onClose={onClose} />)
	const recipes = screen.getByRole('tab', { name: 'Recipes' })
	fireEvent.click(recipes.querySelector('.vds-tabs__close path') as Element)
	expect(onClose).toHaveBeenCalledWith('recipes')
	expect(onChange).not.toHaveBeenCalled()
	fireEvent.click(recipes.querySelector('.vds-tabs__label') as Element)
	expect(onChange).toHaveBeenCalledWith('recipes')
})

it('Delete closes the focused tab and focuses the tab the app selects next', () => {
	render(<ClosingPills />)
	const presents = screen.getByRole('tab', { name: 'Presents' })
	act(() => presents.focus())
	fireEvent.keyDown(presents, { key: 'Delete' })
	expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Recipes' }))
})

it('without panelId each tab controls the panel it draws, labelled by the selected tab', () => {
	render(
		<Tabs label='Details' tabs={PILLS} value='presents' onChange={() => {}}>
			<p>Panel</p>
		</Tabs>,
	)
	const panel = screen.getByRole('tabpanel', { name: 'Presents' })
	expect(screen.getByRole('tab', { name: 'Recipes' }).getAttribute('aria-controls')).toBe(
		panel.id,
	)
})

it('unfocused and className reach the root', () => {
	const { container } = render(
		<Tabs
			className='pane-tabs'
			label='Open pages'
			variant='pills'
			unfocused
			tabs={PILLS}
			value='presents'
			panelId='pane'
			onChange={() => {}}
		/>,
	)
	expect(container.firstElementChild?.className).toBe(
		'vds-tabs vds-tabs--pills vds-tabs--unfocused pane-tabs',
	)
})

it('a pinned tab without an icon keeps its label in view', () => {
	render(
		<Tabs
			label='Open pages'
			variant='pills'
			tabs={[{ value: 'notes', label: 'Notes', pinned: true }]}
			value='notes'
			panelId='pane'
			onChange={() => {}}
		/>,
	)
	expect(screen.getByText('Notes').className).toBe('vds-tabs__label')
})

it('the icon draws the path its name gives', () => {
	const { container } = render(<Icon name='close' />)
	expect(container.querySelector('path')?.getAttribute('d')).toBe(PATHS.close)
})

it('Delete closes the focused tab, but not a pinned one', () => {
	const onClose = vi.fn()
	render(<Pills onClose={onClose} />)
	fireEvent.keyDown(screen.getByRole('tab', { name: 'Tracker' }), { key: 'Delete' })
	expect(onClose).not.toHaveBeenCalled()
	fireEvent.keyDown(screen.getByRole('tab', { name: 'Presents' }), { key: 'Delete' })
	expect(onClose).toHaveBeenCalledWith('presents')
})

it("with panelId the tabs control the app's panel and draw none of their own", () => {
	render(<Pills />)
	expect(screen.queryByRole('tabpanel')).toBeNull()
	expect(screen.getByRole('tab', { name: 'Presents' }).getAttribute('aria-controls')).toBe('pane')
})
