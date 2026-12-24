import type { Placement } from '@floating-ui/dom'
import { type JSX, Portal, Show } from '@solidjs/web'
import { createEffect, createSignal, createUniqueId } from 'solid-js'
import { aria } from '../core/aria'
import { closeOnPan, openedFrom, placeMenu, placeMenuAt } from '../core/layers'
import type { IconName } from './Icon'
import { closeMenuOnOutside, focusFirst, MenuList } from './MenuList'
import type { TriggerProps } from './trigger'

export type ContextMenuProps = {
	/** Where the menu is open, in client coordinates, or `undefined` while it is closed. */
	at: MenuPoint | undefined
	class?: string
	/** On the menu's list. */
	id?: string
	items: MenuItem[]
	/** Names the menu for assistive technology. */
	label: string
	/** Asks the app to close the menu by setting `at` to `undefined`. The menu stays open until it does. */
	onClose: () => void
	/** Whether Escape and a choice put focus back where it was. Defaults to true. */
	returnFocus?: boolean
}

export type MenuItem = {
	/** Makes the item one of a set the person picks one of, and says whether it is the one picked. */
	checked?: boolean
	/**
	 * Draws the row as a control, such as a `SegmentedControl`, after its label and icon, in place of an item to choose.
	 * The row is a menu item named by the label. Up and Down move into and out of the control, and its other keys and
	 * clicks are its own, leaving the menu open.
	 */
	control?: () => JSX.Element
	/** Marks the item for where the person already is, such as the open app. */
	current?: boolean
	danger?: boolean
	/** A second, quieter line under the label. */
	description?: string
	disabled?: boolean
	icon?: IconName
	/** On the item's row. */
	id?: string
	/**
	 * A submenu, which opens beside the item on hover, a press, Enter, or the Right arrow, and closes on Escape or the
	 * Left arrow. The item has no `onSelect` of its own.
	 */
	items?: MenuItem[]
	/** Leaves the menu open after the item runs, such as for one of several toggles. */
	keepOpen?: boolean
	label: string
	/** Drawn before the label in place of an icon. */
	leading?: () => JSX.Element
	onSelect?: () => void
	/** The heading of the item's group. Neighbouring items with the same section share one heading. */
	section?: string
	/** Draws a rule above the item, parting it from the ones before. */
	separator?: boolean
	/** Draws the item in the success colour, for the one that completes the work the menu is about. */
	success?: boolean
	/** Shown on hover, such as why the item is disabled. */
	title?: string
	/** Makes the item one the person turns on and off by itself, and says whether it is on. */
	toggled?: boolean
}

/** A client point to open a `ContextMenu` at, and what was under it. A `MouseEvent` is one. */
export type MenuPoint = {
	x: number
	y: number
	/**
	 * What the pointer was on. A layer holding it, such as a `Popover`, counts the menu as inside, so a click in the
	 * menu leaves that layer open.
	 */
	target?: EventTarget | null
}

export type MenuProps = {
	class?: string
	/** Under the items, outside the menu's keys, such as a hint. */
	footer?: JSX.Element
	/** Above the items, outside the menu's keys, such as a field that filters them. */
	header?: JSX.Element
	/** On the menu's list, which the trigger's `aria-controls` names. */
	id?: string
	items: MenuItem[]
	/** Names the menu for assistive technology. */
	label: string
	/** Whether the menu is open, for an app that opens it itself. With it, the menu asks through `onOpenChange`. */
	open?: boolean
	onOpenChange?: (open: boolean) => void
	placement?: Placement
	/** Whether Escape and a choice put focus back on the trigger. Defaults to true. */
	returnFocus?: boolean
	trigger: (props: TriggerProps) => JSX.Element
}

/**
 * A `Menu` the app opens at a point, such as where the pointer right-clicked, and closes. Its keys, typeahead, and
 * closing are a `Menu`'s, and Escape and a choice return focus to wherever it was as the menu opened. A new `at`
 * while open moves the menu there. A wheel or a touch moving the page, or a window resize, closes it, since the point
 * it opened at has moved.
 */
export function ContextMenu(props: ContextMenuProps) {
	const [content, setContent] = createSignal<HTMLElement>()
	let returnTo: HTMLElement | undefined
	const close = (refocus: boolean) => {
		props.onClose()
		if (refocus && (props.returnFocus ?? true)) returnTo?.focus()
	}
	createEffect(
		() => ({ at: props.at, content: content() }),
		(now) => {
			if (!now.at || !now.content) return
			const menu = now.content
			const focus = document.activeElement
			if (focus instanceof HTMLElement && !menu.contains(focus)) returnTo = focus
			const origin = now.at.target
			const stopPlacing = placeMenuAt(now.at, menu)
			const stopOpening = origin instanceof Element ? openedFrom(menu, origin) : () => {}
			const stopListening = closeMenuOnOutside(
				() => [menu],
				() => close(false),
			)
			const stopPanning = closeOnPan(menu, () => close(false))
			focusFirst(menu, () => props.items)
			return () => {
				stopPlacing()
				stopOpening()
				stopListening()
				stopPanning()
			}
		},
	)
	return (
		<Show when={props.at}>
			<Portal>
				<MenuList
					ref={setContent}
					id={props.id}
					class={props.class}
					items={props.items}
					label={props.label}
					close={close}
				/>
			</Portal>
		</Show>
	)
}

/**
 * A menu of actions. Arrow keys, Home, End, and a typed letter move between items; Enter or a click
 * runs one. Escape, Tab, and a click elsewhere close it, and Escape and a choice return focus to the
 * trigger.
 */
export function Menu(props: MenuProps) {
	const ownId = createUniqueId()
	const id = () => props.id ?? ownId
	const [ownOpen, setOwnOpen] = createSignal(false)
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	const [content, setContent] = createSignal<HTMLElement>()
	const open = () => props.open ?? ownOpen()
	const setOpen = (next: boolean) => {
		setOwnOpen(next)
		props.onOpenChange?.(next)
	}
	const close = (refocus: boolean) => {
		setOpen(false)
		if (refocus && (props.returnFocus ?? true)) anchor()?.focus()
	}
	createEffect(
		() => ({ open: open(), anchor: anchor(), content: content() }),
		(now) => {
			if (!now.open || !now.anchor || !now.content) return
			const stopPlacing = placeMenu(
				now.anchor,
				now.content,
				props.placement ?? 'bottom-start',
			)
			// The trigger names only the list, so a header or footer counts as inside through its origin.
			const stopOpening = openedFrom(now.content, now.anchor)
			const stopListening = closeMenuOnOutside(
				() => [now.anchor, now.content],
				() => close(false),
			)
			focusFirst(now.content, () => props.items)
			return () => {
				stopPlacing()
				stopOpening()
				stopListening()
			}
		},
	)
	const onTriggerKeyDown = (event: KeyboardEvent) => {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
		event.preventDefault()
		setOpen(true)
	}
	return (
		<>
			{props.trigger({
				ref: setAnchor,
				'aria-haspopup': 'menu',
				get 'aria-expanded'() {
					return aria(open())
				},
				get 'aria-controls'() {
					return id()
				},
				onClick: () => setOpen(!open()),
				onKeyDown: onTriggerKeyDown,
			})}
			<Show when={open()}>
				<Portal>
					<MenuList
						ref={setContent}
						id={id()}
						class={props.class}
						header={props.header}
						footer={props.footer}
						items={props.items}
						label={props.label}
						close={close}
					/>
				</Portal>
			</Show>
		</>
	)
}
