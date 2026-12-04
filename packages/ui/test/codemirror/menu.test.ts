import {
	autocompletion,
	type CompletionSource,
	completionStatus,
	startCompletion,
} from '@codemirror/autocomplete'
import { EditorView } from '@codemirror/view'
import { render } from '@solidjs/testing-library'
import { afterEach, describe, expect, it } from 'vitest'
import {
	type MenuCompletion,
	menuAutocompletion,
	menuSections,
	menuTheme,
} from '../../src/codemirror'
import { Icon } from '../../src/solid/Icon'

const BLOCKS: MenuCompletion[] = [
	{ label: 'Heading 1', section: 'Text', vdsIcon: 'heading', hint: '#' },
	{ label: 'Quote', section: 'Text', vdsIcon: 'quote', hint: '>' },
	{ label: 'Bulleted list', section: 'Lists', vdsIcon: 'list-bullet', hint: '-' },
	{ label: 'To-do list', section: 'Lists', vdsIcon: 'list-todo', hint: '- [ ]' },
	{ label: 'Table', section: 'Insert', vdsIcon: 'table' },
	{ label: 'Divider', section: 'Insert', hint: '---' },
]

const ICON_LABEL_HINT = ['vds-icon', 'cm-completionLabel', 'vds-menu__hint']

let view: EditorView | undefined

afterEach(() => {
	view?.destroy()
	view = undefined
})

function attributes(element: Element | null | undefined): string[][] {
	return [...(element?.attributes ?? [])].map(({ name, value }) => [name, value]).sort()
}

function headings(list: HTMLElement): (string | null)[] {
	return [...list.querySelectorAll('.vds-menu__section')].map((header) => header.textContent)
}

function labels(list: HTMLElement): (string | null | undefined)[] {
	return options(list).map((row) => row.querySelector('.cm-completionLabel')?.textContent)
}

/** Opens the list with the options in the order given. */
async function openList(options: MenuCompletion[]): Promise<HTMLElement> {
	const source: CompletionSource = () => ({ from: 0, options, filter: false })
	view = new EditorView({
		doc: '/',
		selection: { anchor: 1 },
		parent: document.body,
		extensions: [
			autocompletion({ ...menuAutocompletion, override: [source], interactionDelay: 0 }),
			menuTheme,
		],
	})
	startCompletion(view)
	await expect.poll(() => view && completionStatus(view.state)).toBe('active')
	const list = document.querySelector<HTMLElement>('.cm-tooltip-autocomplete')
	if (!list) throw new Error('The list opened without a tooltip')
	return list
}

function options(list: HTMLElement): HTMLElement[] {
	return [...list.querySelectorAll<HTMLElement>('li[role=option]')]
}

describe('menuAutocompletion', () => {
	it('draws an autocomplete list as a vds-menu with an icon, a label, and a hint per row', async () => {
		const list = await openList(menuSections(BLOCKS))
		expect(list.classList).toContain('vds-menu')
		expect(
			options(list).map((row) => ({
				item: row.classList.contains('vds-menu__item'),
				parts: [...row.children].map((part) => part.getAttribute('class')),
				text: [...row.children].map((part) => part.textContent),
			})),
		).toEqual([
			{ item: true, parts: ICON_LABEL_HINT, text: ['', 'Heading 1', '#'] },
			{ item: true, parts: ICON_LABEL_HINT, text: ['', 'Quote', '>'] },
			{ item: true, parts: ICON_LABEL_HINT, text: ['', 'Bulleted list', '-'] },
			{ item: true, parts: ICON_LABEL_HINT, text: ['', 'To-do list', '- [ ]'] },
			{ item: true, parts: ['vds-icon', 'cm-completionLabel'], text: ['', 'Table'] },
			{
				item: true,
				parts: ['cm-completionLabel', 'vds-menu__hint'],
				text: ['Divider', '---'],
			},
		])
	})

	it('draws the svg the Icon component draws', async () => {
		const list = await openList(BLOCKS.slice(0, 1))
		const drawn = render(() => Icon({ name: 'heading' })).container.querySelector('svg')
		const svg = list.querySelector('svg')
		expect(attributes(svg)).toEqual(attributes(drawn))
		expect(attributes(svg?.querySelector('path'))).toEqual(
			attributes(drawn?.querySelector('path')),
		)
	})

	it('marks the selected row and moves it with the arrow keys', async () => {
		const list = await openList(menuSections(BLOCKS))
		const selected = () =>
			options(list)
				.filter((row) => row.getAttribute('aria-selected') === 'true')
				.map((row) => row.querySelector('.cm-completionLabel')?.textContent)
		expect(selected()).toEqual(['Heading 1'])
		view?.contentDOM.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
		)
		expect(selected()).toEqual(['Quote'])
	})
})

describe('menuSections', () => {
	it('draws a heading for each section, in the order the completions give', async () => {
		const list = await openList(menuSections(BLOCKS))
		expect(headings(list)).toEqual(['Text', 'Lists', 'Insert'])
		expect(
			[...list.querySelectorAll('.vds-menu__section')].map((header) =>
				header.getAttribute('role'),
			),
		).toEqual(['presentation', 'presentation', 'presentation'])
		expect(labels(list)).toEqual(BLOCKS.map((block) => block.label))
	})

	it('a section named again later joins its first group', async () => {
		const list = await openList(
			menuSections([
				{ label: 'Quote', section: 'Text' },
				{ label: 'Table', section: 'Insert' },
				{ label: 'Heading 1', section: 'Text' },
			]),
		)
		expect(headings(list)).toEqual(['Text', 'Insert'])
		expect(labels(list)).toEqual(['Quote', 'Heading 1', 'Table'])
	})

	it('keeps the rank and the heading a section already has', async () => {
		const header = () => Object.assign(document.createElement('li'), { className: 'own' })
		const list = await openList(
			menuSections([
				{ label: 'Quote', section: 'Text' },
				{ label: 'Agent block', section: { name: 'Agent', rank: -1, header } },
			]),
		)
		expect(labels(list)).toEqual(['Agent block', 'Quote'])
		expect(list.querySelectorAll('.own')).toHaveLength(1)
		expect(headings(list)).toEqual(['Text'])
	})
})
