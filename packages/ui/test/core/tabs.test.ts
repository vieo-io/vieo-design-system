import {
	closeClicked,
	closesOnAuxClick,
	focusSelectedTab,
	type TabBase,
	tabKey,
	tabsClass,
} from '../../src/core/tabs'

const TABS: TabBase[] = [
	{ value: 'pinned', label: 'Pinned', pinned: true },
	{ value: 'open', label: 'Open' },
	{ value: 'off', label: 'Off', disabled: true },
	{ value: 'last', label: 'Last' },
]

it.each([
	['ArrowRight skips a disabled tab', 'ArrowRight', 1, true, { select: 3 }],
	['ArrowLeft stops at the first tab', 'ArrowLeft', 0, true, { select: 0 }],
	['Home selects the first tab', 'Home', 3, false, { select: 0 }],
	['End selects the last tab', 'End', 0, false, { select: 3 }],
	['Delete closes the focused tab', 'Delete', 1, true, { close: 1 }],
	['Backspace closes the focused tab', 'Backspace', 3, true, { close: 3 }],
	['Delete leaves a pinned tab', 'Delete', 0, true, undefined],
	['Delete does nothing where tabs do not close', 'Delete', 1, false, undefined],
	['another key does nothing', 'a', 1, true, undefined],
])('%s', (_name, key, focused, closes, expected) => {
	expect(tabKey(key, TABS, focused, closes)).toEqual(expected)
})

it.each([
	['Enter selects the focused tab', 'Enter', 1, { select: 1 }],
	['Space selects the focused tab', ' ', 3, { select: 3 }],
	['Enter leaves a disabled tab', 'Enter', 2, undefined],
])('with pressable tabs, %s', (_name, key, focused, expected) => {
	expect(tabKey(key, TABS, focused, true, true)).toEqual(expected)
})

it('Enter does nothing to a tab a button already presses', () => {
	expect(tabKey('Enter', TABS, 1, true)).toBeUndefined()
})

it.each([
	['the middle button closes an unpinned tab', 1, 'open', true, true],
	['the middle button leaves a pinned tab', 1, 'pinned', true, false],
	['the middle button does nothing where tabs do not close', 1, 'open', false, false],
	['the back button does nothing', 3, 'open', true, false],
] as const)('%s', (_name, button, value, closes, expected) => {
	const tab = TABS.find((each) => each.value === value) as TabBase
	expect(closesOnAuxClick(button, tab, closes)).toBe(expected)
})

it('no key selects anything when every tab is disabled', () => {
	expect(tabKey('Home', [{ value: 'a', label: 'A', disabled: true }], 0, false)).toBeUndefined()
})

it.each([
	['underline by default', undefined, false, 'vds-tabs vds-tabs--underline'],
	['pills', 'pills', false, 'vds-tabs vds-tabs--pills'],
	['unfocused pills', 'pills', true, 'vds-tabs vds-tabs--pills vds-tabs--unfocused'],
] as const)('a tab list takes its classes: %s', (_name, variant, unfocused, expected) => {
	expect(tabsClass(variant, unfocused)).toBe(expected)
})

it('a click on the close mark or its icon counts as a close, and one on the label does not', () => {
	document.body.innerHTML =
		'<button role="tab"><span class="vds-tabs__label">A</span><span class="vds-tabs__close"><svg><path></path></svg></span></button>'
	const at = (selector: string) => {
		const event = new MouseEvent('click', { bubbles: true })
		let clicked = false
		document.body.addEventListener('click', (seen) => (clicked = closeClicked(seen)), {
			once: true,
		})
		document.querySelector(selector)?.dispatchEvent(event)
		return clicked
	}
	expect(at('path')).toBe(true)
	expect(at('.vds-tabs__close')).toBe(true)
	expect(at('.vds-tabs__label')).toBe(false)
})

it('focusSelectedTab moves focus to the tab stop only once focus has fallen to the page', () => {
	document.body.innerHTML =
		'<input><div role="tablist"><button role="tab" tabindex="-1">A</button><button role="tab" tabindex="0">B</button></div>'
	const list = document.querySelector('[role=tablist]') as HTMLElement
	const field = document.querySelector('input') as HTMLElement
	field.focus()
	focusSelectedTab(list)
	expect(document.activeElement).toBe(field)
	field.blur()
	focusSelectedTab(list)
	expect(document.activeElement?.textContent).toBe('B')
})
