import { type JSX, Show } from '@solidjs/web'
import { onSettled } from 'solid-js'
import { rovingToolbar } from '../core/toolbar'

export type ToolbarProps = {
	/** The trailing actions, an overflow menu's trigger last. */
	children?: JSX.Element
	class?: string
	/** Names the toolbar for assistive technology. */
	label: string
	/** Before the title, such as a back or a sidebar button. */
	leading?: JSX.Element
	/** Beside the title in muted text, such as what kind of page it is. */
	subtitle?: string
	title?: string
	/** Before the title, such as `Breadcrumbs` leading to the page. */
	trail?: JSX.Element
}

/**
 * A page's header bar: leading controls, a title, and trailing actions. It is one tab stop, and arrow keys, Home,
 * and End move between its controls, as in the WAI-ARIA toolbar pattern.
 */
export function Toolbar(props: ToolbarProps) {
	let root: HTMLDivElement | undefined
	onSettled(() => {
		if (root) return rovingToolbar(root)
	})
	return (
		<div
			ref={root}
			class={['vds-toolbar', props.class]}
			role='toolbar'
			aria-label={props.label}
		>
			<Show when={props.leading}>
				<div class='vds-toolbar__leading'>{props.leading}</div>
			</Show>
			<div class='vds-toolbar__title'>
				{props.trail}
				<Show when={props.title}>
					<h1 class='vds-toolbar__heading'>{props.title}</h1>
				</Show>
				<Show when={props.subtitle}>
					<span class='vds-toolbar__subtitle'>{props.subtitle}</span>
				</Show>
			</div>
			<div class='vds-toolbar__actions'>{props.children}</div>
		</div>
	)
}
