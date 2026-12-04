import type { autocompletion, Completion, CompletionSection } from '@codemirror/autocomplete'
import { EditorView } from '@codemirror/view'
import { type IconName, iconElement } from '../core/icon.js'

export type MenuCompletion = Completion & {
	/** A quiet note at the row's end, such as the Markdown a block writes. */
	hint?: string
	vdsIcon?: IconName
}

type CompletionConfig = NonNullable<Parameters<typeof autocompletion>[0]>

/**
 * The part of `autocompletion()`'s config that draws its list as a `vds-menu`, with a completion's `vdsIcon` before its
 * label and its `hint` after it. Spread it into the config, and add `menuTheme` beside it.
 */
export const menuAutocompletion = {
	tooltipClass: () => 'vds-menu',
	optionClass: () => 'vds-menu__item',
	icons: false,
	addToOptions: [
		{ render: (completion: MenuCompletion) => iconFor(completion.vdsIcon), position: 20 },
		{ render: (completion: MenuCompletion) => hintElement(completion.hint), position: 90 },
	],
} satisfies CompletionConfig

/**
 * Repeats `menu.css`'s and `popover.css`'s values where CodeMirror's base theme would win: the border, the background,
 * the font, the row and heading padding, and the selected row. It also moves the scroll from the tooltip to its list,
 * which CodeMirror scrolls to the selected row.
 */
export const menuTheme: ReturnType<typeof EditorView.theme> = EditorView.theme({
	'.cm-tooltip.vds-menu': {
		maxHeight: 'none',
		overflow: 'visible',
		border: '1px solid var(--border)',
		background: 'var(--raised)',
		color: 'var(--text)',
		fontFamily: 'var(--font-family-ui)',
	},
	'.cm-tooltip.vds-menu > ul': {
		minWidth: '0',
		maxHeight: 'var(--vds-menu-max-height)',
		fontFamily: 'inherit',
	},
	'.cm-tooltip.vds-menu > ul > li.vds-menu__item': {
		padding: '0 var(--space-2)',
		lineHeight: 'inherit',
	},
	'.cm-tooltip.vds-menu > ul > li.vds-menu__item[aria-selected]': {
		background: 'var(--bg-hover)',
		color: 'var(--text)',
	},
	'.cm-tooltip.vds-menu > ul > li.vds-menu__section': {
		padding: 'var(--space-1) var(--space-2)',
		lineHeight: 'inherit',
		cursor: 'default',
	},
	'.vds-menu .cm-completionLabel': {
		minWidth: '0',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	'.vds-menu .cm-completionMatchedText': {
		textDecoration: 'none',
		fontWeight: '600',
	},
	'.vds-menu .cm-completionDetail': {
		minWidth: '0',
		marginLeft: '0',
		overflow: 'hidden',
		color: 'var(--muted)',
		fontSize: 'var(--font-xs)',
		fontStyle: 'normal',
		textOverflow: 'ellipsis',
	},
})

/**
 * Ranks each named section by where its first completion comes, and gives it a `vds-menu__section` heading, unless the
 * section already has a rank or a heading of its own. CodeMirror otherwise sorts the sections by name, and draws a
 * completion with no section above them all.
 */
export function menuSections<T extends Completion>(completions: readonly T[]): T[] {
	const sections = new Map<string, CompletionSection>()
	return completions.map((completion) => {
		if (completion.section === undefined) return completion
		const given =
			typeof completion.section === 'string'
				? { name: completion.section }
				: completion.section
		let section = sections.get(given.name)
		if (!section) {
			section = { rank: sections.size, header: sectionHeader, ...given }
			sections.set(given.name, section)
		}

		return { ...completion, section }
	})
}

function hintElement(hint: string | undefined): HTMLElement | null {
	if (!hint) return null
	const element = document.createElement('span')
	element.className = 'vds-menu__hint'
	element.textContent = hint
	return element
}

function iconFor(name: IconName | undefined): SVGSVGElement | null {
	return name ? iconElement(name) : null
}

function sectionHeader(section: CompletionSection): HTMLElement {
	const header = document.createElement('li')
	header.className = 'vds-menu__section'
	header.setAttribute('role', 'presentation')
	header.textContent = section.name
	return header
}
