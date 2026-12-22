import type { Placement } from '@floating-ui/dom'
import { type JSX, Portal, Show } from '@solidjs/web'
import { createEffect, createSignal, createUniqueId } from 'solid-js'
import { aria } from '../core/aria'
import { closeOnOutside, place } from '../core/layers'
import type { TriggerProps } from './trigger'

export type PopoverProps = {
	children: JSX.Element
	/** On the panel. */
	class?: string
	/** Names the popover for assistive technology. */
	label: string
	/** Whether it is open, for an app that opens and closes it itself. With it, the popover asks through `onOpenChange`. */
	open?: boolean
	onOpenChange?: (open: boolean) => void
	placement?: Placement
	trigger: (props: TriggerProps) => JSX.Element
}

/**
 * Content that floats beside its trigger. A click on the trigger toggles it; Escape closes it and
 * returns focus to the trigger, and a click elsewhere closes it and leaves focus where the click put it.
 */
export function Popover(props: PopoverProps) {
	const id = createUniqueId()
	const [ownOpen, setOwnOpen] = createSignal(false)
	const open = () => props.open ?? ownOpen()
	const setOpen = (next: boolean) => {
		setOwnOpen(next)
		props.onOpenChange?.(next)
	}
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	const [content, setContent] = createSignal<HTMLElement>()
	createEffect(
		() => ({ open: open(), anchor: anchor(), content: content() }),
		(now) => {
			if (!now.open || !now.anchor || !now.content) return
			const stopPlacing = place(now.anchor, now.content, props.placement ?? 'bottom-start')
			const stopListening = closeOnOutside(
				() => [now.anchor, now.content],
				() => setOpen(false),
			)
			now.content.focus()
			return () => {
				stopPlacing()
				stopListening()
			}
		},
	)
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape') return
		event.preventDefault()
		setOpen(false)
		anchor()?.focus()
	}
	return (
		<>
			{props.trigger({
				ref: setAnchor,
				'aria-haspopup': 'dialog',
				get 'aria-expanded'() {
					return aria(open())
				},
				'aria-controls': id,
				onClick: () => setOpen(!open()),
			})}
			<Show when={open()}>
				<Portal>
					<div
						ref={setContent}
						id={id}
						class={['vds-popover', props.class]}
						role='dialog'
						aria-label={props.label}
						tabindex='-1'
						onKeyDown={onKeyDown}
					>
						{props.children}
					</div>
				</Portal>
			</Show>
		</>
	)
}
