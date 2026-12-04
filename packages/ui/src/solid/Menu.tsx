import type { Placement } from '@floating-ui/dom'
import { For, type JSX, Portal, Show } from '@solidjs/web'
import { createEffect, createSignal, createUniqueId, onFlush } from 'solid-js'
import { aria } from '../core/aria'
import { closeOnOutside, openedFrom, place, placeAt } from '../core/layers'
import { first, moveFor, typeahead } from '../core/roving'
import { Icon, type IconName } from './Icon'
import type { TriggerProps } from './trigger'

export type ContextMenuProps = {
	/** Where the menu is open, in client coordinates, or `undefined` while it is closed. */
	at: MenuPoint | undefined
	class?: string
	items: MenuItem[]
	/** Names the menu for assistive technology. */
	label: string
	/** Asks the app to close the menu by setting `at` to `undefined`. The menu stays open until it does. */
	onClose: () => void
}

export type MenuItem = {
	/** Makes the item one of a set the person picks one of, and says whether it is the one picked. */
	checked?: boolean
	/** Marks the item for where the person already is, such as the open app. */
	current?: boolean
	danger?: boolean
	/** A second, quieter line under the label. */
	description?: string
	disabled?: boolean
	icon?: IconName
	label: string
	/** Drawn before the label in place of an icon. */
	leading?: () => JSX.Element
	onSelect: () => void
	/** The heading of the item's group. Neighbouring items with the same section share one heading. */
	section?: string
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
	items: MenuItem[]
	/** Names the menu for assistive technology. */
	label: string
	placement?: Placement
	trigger: (props: TriggerProps) => JSX.Element
}

/**
 * A `Menu` the app opens at a point, such as where the pointer right-clicked, and closes. Its keys, typeahead, and
 * closing are a `Menu`'s, and Escape and a choice return focus to wherever it was as the menu opened. A new `at`
 * while open moves the menu there.
 */
export function ContextMenu(props: ContextMenuProps) {
	const [content, setContent] = createSignal<HTMLElement>()
	let returnTo: HTMLElement | undefined
	const close = (refocus: boolean) => {
		props.onClose()
		if (refocus) returnTo?.focus()
	}
	createEffect(
		() => ({ at: props.at, content: content() }),
		(now) => {
			if (!now.at || !now.content) return
			const menu = now.content
			const focus = document.activeElement
			if (focus instanceof HTMLElement && !menu.contains(focus)) returnTo = focus
			const origin = now.at.target
			const stopPlacing = placeAt(now.at, menu)
			const stopOpening = origin instanceof Element ? openedFrom(menu, origin) : () => {}
			const stopListening = closeOnOutside(
				() => [menu],
				() => close(false),
			)
			focusFirst(menu, props.items)
			return () => {
				stopPlacing()
				stopOpening()
				stopListening()
			}
		},
	)
	return (
		<Show when={props.at}>
			<Portal>
				<MenuList
					ref={setContent}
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
	const id = createUniqueId()
	const [open, setOpen] = createSignal(false)
	const [anchor, setAnchor] = createSignal<HTMLElement>()
	const [content, setContent] = createSignal<HTMLElement>()
	const close = (refocus: boolean) => {
		setOpen(false)
		if (refocus) anchor()?.focus()
	}
	createEffect(
		() => ({ open: open(), anchor: anchor(), content: content() }),
		(now) => {
			if (!now.open || !now.anchor || !now.content) return
			const stopPlacing = place(now.anchor, now.content, props.placement ?? 'bottom-start')
			const stopListening = closeOnOutside(
				() => [now.anchor, now.content],
				() => close(false),
			)
			focusFirst(now.content, props.items)
			return () => {
				stopPlacing()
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
				'aria-controls': id,
				onClick: () => setOpen((was) => !was),
				onKeyDown: onTriggerKeyDown,
			})}
			<Show when={open()}>
				<Portal>
					<MenuList
						ref={setContent}
						id={id}
						class={props.class}
						items={props.items}
						label={props.label}
						close={close}
					/>
				</Portal>
			</Show>
		</>
	)
}

function focusFirst(menu: HTMLElement, items: readonly MenuItem[]): void {
	menuElements(menu)[first(items)]?.focus()
}

function menuElements(menu: HTMLElement | undefined): HTMLElement[] {
	return menu
		? [...menu.querySelectorAll<HTMLElement>("[role='menuitem'], [role='menuitemradio']")]
		: []
}

function menuItem(item: MenuItem, choose: (item: MenuItem) => void) {
	return (
		// biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-checked is set only where the role is menuitemradio.
		<button
			type='button'
			class={[
				'vds-menu__item',
				{
					'vds-menu__item--danger': item.danger,
					'vds-menu__item--current': item.current,
				},
			]}
			role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
			tabindex='-1'
			aria-checked={item.checked === undefined ? undefined : aria(item.checked)}
			aria-current={item.current ? 'true' : undefined}
			aria-disabled={aria(item.disabled)}
			onClick={() => choose(item)}
		>
			{item.leading?.() ?? <Show when={item.icon}>{(name) => <Icon name={name()} />}</Show>}
			<Show when={item.description} fallback={item.label}>
				<span class='vds-menu__lines'>
					<span>{item.label}</span>
					<span class='vds-menu__description'>{item.description}</span>
				</span>
			</Show>
			<Show when={item.checked}>
				<Icon class='vds-menu__check' name='check' />
			</Show>
		</button>
	)
}

/** The open menu's list, and its keys. `close(true)` asks for focus back where the menu opened from. */
function MenuList(props: {
	class?: string
	close: (refocus: boolean) => void
	id?: string
	items: MenuItem[]
	label: string
	ref: (element: HTMLElement) => void
}) {
	let menu: HTMLDivElement | undefined
	const elements = () => menuElements(menu)
	const focused = () => elements().indexOf(document.activeElement as HTMLElement)
	const choose = (item: MenuItem) => {
		if (item.disabled) return
		onFlush(() => props.close(true))
		item.onSelect()
	}
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Escape') {
			event.preventDefault()
			props.close(true)
			return
		}
		if (event.key === 'Tab') {
			props.close(false)
			return
		}
		const item = props.items[focused()]
		if ((event.key === 'Enter' || event.key === ' ') && item) {
			event.preventDefault()
			choose(item)
			return
		}
		const move = moveFor(event.key, props.items, focused())
		if (move !== undefined) {
			event.preventDefault()
			elements()[move]?.focus()
			return
		}
		if (event.key.length === 1 && /\S/.test(event.key)) {
			const at = typeahead(props.items, focused(), event.key)
			if (at >= 0) elements()[at]?.focus()
		}
	}
	return (
		<div
			ref={(element) => {
				menu = element
				props.ref(element)
			}}
			id={props.id}
			class={['vds-menu', props.class]}
			role='menu'
			aria-label={props.label}
			onKeyDown={onKeyDown}
		>
			<For each={runs(props.items)}>
				{(run) => (
					<Show
						when={run.section}
						fallback={<For each={run.items}>{(item) => menuItem(item, choose)}</For>}
					>
						{(section) => (
							// biome-ignore lint/a11y/useSemanticElements: a menu's groups take role group; a fieldset isn't allowed in one.
							<div class='vds-menu__group' role='group' aria-label={section()}>
								<div class='vds-menu__section' aria-hidden='true'>
									{section()}
								</div>
								<For each={run.items}>{(item) => menuItem(item, choose)}</For>
							</div>
						)}
					</Show>
				)}
			</For>
		</div>
	)
}

/** The items in order, in runs of neighbours that share a section. */
function runs(items: readonly MenuItem[]): { items: MenuItem[]; section?: string }[] {
	const result: { items: MenuItem[]; section?: string }[] = []
	for (const item of items) {
		const last = result.at(-1)
		if (last && last.section === item.section) last.items.push(item)
		else result.push({ items: [item], section: item.section })
	}

	return result
}
