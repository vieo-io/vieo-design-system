import { createFocusTrap } from '@solid-primitives/focus'
import { type JSX, Portal, Show } from '@solidjs/web'
import { createEffect, createSignal, createUniqueId } from 'solid-js'
import { closeOnEscape, openDialog } from '../core/layers'
import { IconButton } from './IconButton'

export type DialogProps = {
	children: JSX.Element
	/** On the dialog's panel. */
	class?: string
	/** Draws a close button beside the title, with this name. */
	closeLabel?: string
	description?: string
	/** On the dialog's panel. */
	id?: string
	onOpenChange: (open: boolean) => void
	open: boolean
	/** An `alertdialog` asks for a decision, so a click outside leaves it open. */
	role?: 'dialog' | 'alertdialog'
	title: string
}

/**
 * A modal dialog. Escape or a click on the backdrop closes the top dialog only, focus stays inside
 * while it's open, and focus goes back to whatever had it before the dialog opened.
 */
export function Dialog(props: DialogProps) {
	const id = createUniqueId()
	const [panel, setPanel] = createSignal<HTMLElement>()
	const close = () => props.onOpenChange(false)
	createFocusTrap({ element: panel, enabled: () => props.open })
	createEffect(
		() => props.open,
		(open) => {
			if (open) return openDialog(panel, close)
		},
	)
	const title = () => (
		<h2 id={`${id}-title`} class='vds-dialog__title'>
			{props.title}
		</h2>
	)
	return (
		<Show when={props.open}>
			<Portal>
				<div
					class='vds-dialog-backdrop'
					onPointerDown={() => props.role !== 'alertdialog' && close()}
				/>
				{/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useAriaPropsSupportedByRole: the role is dialog or alertdialog, which Biome can't read from an expression. */}
				<div
					ref={setPanel}
					id={props.id}
					class={['vds-dialog', props.class]}
					role={props.role ?? 'dialog'}
					aria-modal='true'
					aria-labelledby={`${id}-title`}
					aria-describedby={props.description ? `${id}-description` : undefined}
					tabindex='-1'
					onKeyDown={(event) => closeOnEscape(event, close)}
				>
					<Show when={props.closeLabel} fallback={title()}>
						{(label) => (
							<header class='vds-dialog__header'>
								{title()}
								<IconButton
									variant='ghost'
									size='sm'
									icon='close'
									label={label()}
									onClick={close}
								/>
							</header>
						)}
					</Show>
					<Show when={props.description}>
						<p id={`${id}-description`} class='vds-dialog__description'>
							{props.description}
						</p>
					</Show>
					{props.children}
				</div>
			</Portal>
		</Show>
	)
}
