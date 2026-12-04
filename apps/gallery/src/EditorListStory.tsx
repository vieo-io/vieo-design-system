import { autocompletion, type CompletionSource } from '@codemirror/autocomplete'
import { Compartment } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import {
	type MenuCompletion,
	menuAutocompletion,
	menuSections,
	menuTheme,
} from '@vieo-io/ui/codemirror'
import { createEffect, onSettled } from 'solid-js'

const BLOCKS: MenuCompletion[] = [
	{ label: 'Heading 1', section: 'Text', vdsIcon: 'heading', hint: '#' },
	{ label: 'Heading 2', section: 'Text', vdsIcon: 'heading', hint: '##' },
	{ label: 'Quote', section: 'Text', vdsIcon: 'quote', hint: '>' },
	{ label: 'Callout', section: 'Text', vdsIcon: 'callout', hint: '> [!NOTE]' },
	{ label: 'Bulleted list', section: 'Lists', vdsIcon: 'list-bullet', hint: '-' },
	{ label: 'Numbered list', section: 'Lists', vdsIcon: 'list-numbered', hint: '1.' },
	{ label: 'To-do list', section: 'Lists', vdsIcon: 'list-todo', hint: '- [ ]' },
	{ label: 'Page link', section: 'Insert', vdsIcon: 'document', hint: '[[' },
	{ label: 'Link', section: 'Insert', vdsIcon: 'link' },
	{ label: 'Image or video', section: 'Insert', vdsIcon: 'image' },
	{ label: 'Table', section: 'Insert', vdsIcon: 'table' },
	{ label: 'Divider', section: 'Insert', vdsIcon: 'divider', hint: '---' },
	{ label: 'Code block', section: 'Insert', vdsIcon: 'code', hint: '```' },
	{ label: 'Maths', section: 'Insert', vdsIcon: 'function', hint: '$$' },
	{ label: 'Diagram', section: 'Insert', vdsIcon: 'diagram' },
	{ label: 'Agent block', section: 'Agent', vdsIcon: 'sparkle' },
]

/** The field's look, in a theme because CodeMirror's base theme outranks a stylesheet's focus outline and font. */
const EDITOR_THEME = EditorView.theme({
	'&': {
		border: '1px solid var(--border-strong)',
		borderRadius: 'var(--radius-sm)',
		background: 'var(--surface)',
		color: 'var(--text)',
	},
	'&.cm-focused': {
		borderColor: 'var(--accent)',
		outline: 'none',
	},
	'.cm-scroller': { fontFamily: 'var(--font-family-prose)' },
	'.cm-content': { minHeight: '8rem', padding: 'var(--space-2) var(--space-3)' },
})

/**
 * A CodeMirror editor whose `/` list draws through `@vieo-io/ui/codemirror`. `dark` sets CodeMirror's dark flag, so the
 * list meets the base theme's dark rules.
 */
export function EditorListStory(props: { dark: boolean }) {
	let host: HTMLDivElement | undefined
	let view: EditorView | undefined
	const theme = new Compartment()
	createEffect(
		() => props.dark,
		(dark) => {
			if (view) {
				view.dispatch({ effects: theme.reconfigure(EditorView.darkTheme.of(dark)) })
				return
			}

			view = new EditorView({
				doc: 'Weekly plan\n\n',
				parent: host,
				extensions: [
					autocompletion({ ...menuAutocompletion, override: [slashSource] }),
					menuTheme,
					EDITOR_THEME,
					theme.of(EditorView.darkTheme.of(dark)),
					EditorView.lineWrapping,
					EditorView.contentAttributes.of({ 'aria-label': 'Note' }),
				],
			})
		},
	)
	onSettled(() => () => view?.destroy())
	return <div class='gallery-narrow' ref={host} />
}

/** Lists the blocks whose names hold what follows a `/` at a line's start, in their own order. */
const slashSource: CompletionSource = (context) => {
	const typed = context.matchBefore(/^\/\w*$/)
	if (!typed) return null
	const query = typed.text.slice(1).toLowerCase()
	return {
		from: typed.from,
		options: menuSections(
			BLOCKS.filter((block) => block.label.toLowerCase().includes(query)).map((block) => ({
				...block,
				apply: block.hint ? `${block.hint} ` : block.label,
			})),
		),
		filter: false,
	}
}
