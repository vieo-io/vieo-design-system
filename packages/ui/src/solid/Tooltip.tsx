import type { Placement } from '@floating-ui/dom'
import { type JSX, Portal, Show } from '@solidjs/web'
import { createEffect, createSignal, createUniqueId, onSettled } from 'solid-js'
import { place, swallowNextClick } from '../core/layers'
import { hideOnMove, hoverDelay, pointerLeftTooltip } from '../core/tooltip'
import type { TriggerProps } from './trigger'

export type TooltipProps = {
	children: (props: TriggerProps) => JSX.Element
	/**
	 * Text, or a function drawing richer content, such as a folder path before a name. The trigger's accessible
	 * description is the text of whatever it draws.
	 */
	content: string | (() => JSX.Element)
	placement?: Placement
	/** Asked as the tooltip is about to open, which it does only on true. */
	when?: () => boolean
}

/** How long the pointer rests on a trigger before its tooltip shows. Keyboard focus shows it at once. */
const HOVER_DELAY_MS = 500

/** How long a finger holds a trigger before its tooltip shows. */
const LONG_PRESS_MS = 500

/** How long a tooltip shown by a held finger stays. */
const TOUCH_TIP_MS = 1500

/**
 * A short label shown on hover or keyboard focus, and on a touch screen after a long press, whose click then does
 * nothing. It shows at once just after another closed under the pointer. Escape, a scroll that moves the trigger, or
 * the window losing focus hides it.
 */
export function Tooltip(props: TooltipProps) {
	const id = createUniqueId()
	const [open, setOpen] = createSignal(false)
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	const [content, setContent] = createSignal<HTMLElement>()
	let timer: ReturnType<typeof setTimeout> | undefined
	let held = false
	const show = (delay: number) => {
		clearTimeout(timer)
		const reveal = () => setOpen(props.when?.() ?? true)
		if (delay) timer = setTimeout(reveal, delay)
		else reveal()
	}
	const hide = () => {
		clearTimeout(timer)
		setOpen(false)
	}
	const press = (event: PointerEvent) => {
		held = false
		if (event.pointerType !== 'touch') return
		clearTimeout(timer)
		timer = setTimeout(() => {
			held = true
			show(0)
			timer = setTimeout(hide, TOUCH_TIP_MS)
		}, LONG_PRESS_MS)
	}
	const release = () => {
		if (held) swallowNextClick()
		else clearTimeout(timer)
	}
	onSettled(() => () => clearTimeout(timer))
	createEffect(
		() => ({ open: open(), anchor: anchor(), content: content() }),
		(now) => {
			if (!now.open || !now.anchor || !now.content) return
			const stopPlacing = place(now.anchor, now.content, props.placement ?? 'top')
			const stopHiding = hideOnMove(now.anchor, hide)
			return () => {
				stopPlacing()
				stopHiding()
			}
		},
	)
	return (
		<>
			{props.children({
				ref: setAnchor,
				get 'aria-describedby'() {
					return open() ? id : undefined
				},
				onPointerEnter: (event) => {
					if (event.pointerType !== 'touch') show(hoverDelay(HOVER_DELAY_MS))
				},
				onPointerLeave: (event) => {
					// A finger lifts before the tooltip it held has had its moment.
					if (event.pointerType === 'touch') {
						if (!held) clearTimeout(timer)
						return
					}
					if (open()) pointerLeftTooltip()
					hide()
				},
				onPointerDown: press,
				onPointerUp: release,
				onPointerCancel: release,
				// A menu or dialog moving focus after a click or tap leaves it without :focus-visible.
				onFocus: (event) => {
					if ((event.currentTarget as Element).matches(':focus-visible')) show(0)
				},
				onBlur: hide,
				onKeyDown: (event) => {
					if (event.key === 'Escape') hide()
				},
			})}
			<Show when={open()}>
				<Portal>
					<div ref={setContent} id={id} class='vds-tooltip' role='tooltip'>
						{typeof props.content === 'function' ? props.content() : props.content}
					</div>
				</Portal>
			</Show>
		</>
	)
}
