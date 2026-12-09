import { For, type JSX, Portal, Show } from '@solidjs/web'
import { createEffect, createSignal, createUniqueId, onFlush, untrack } from 'solid-js'
import { aria } from '../core/aria'
import { closeOnOutside, place, swallowNextClick } from '../core/layers'
import { first, moveFor, typeahead } from '../core/roving'
import { Icon } from './Icon'
import type { MenuItem } from './Menu'

/** A submenu that is open, and whether it opened from the keyboard or a press, which move focus into it. */
type OpenSubmenu = { at: number; focus: boolean }

/**
 * Calls `close` on a press outside the menu. A tap's click is swallowed as well, so a tap outside an open menu only
 * closes it, as a click on a page under a menu doesn't reach it on a phone.
 */
export function closeMenuOnOutside(
	inside: () => (Element | undefined)[],
	close: () => void,
): () => void {
	return closeOnOutside(inside, (event) => {
		if (event.pointerType === 'touch') swallowNextClick()
		close()
	})
}

/** Focuses the first enabled item as a menu opens. Reads `items` untracked, so a new list doesn't run the opening again. */
export function focusFirst(menu: HTMLElement, items: () => readonly MenuItem[]): void {
	menuElements(menu)[first(untrack(items))]?.focus()
}

/**
 * The open menu's list, and its keys. `close(true)` closes the whole menu and asks for focus back where it opened
 * from. A submenu's `back` closes it alone and puts focus back on its item.
 */
export function MenuList(props: {
	back?: () => void
	class?: string
	close: (refocus: boolean) => void
	footer?: JSX.Element
	header?: JSX.Element
	id?: string
	items: MenuItem[]
	label: string
	ref: (element: HTMLElement) => void
}) {
	const id = createUniqueId()
	let outer: HTMLDivElement | undefined
	let list: HTMLDivElement | undefined
	const [submenu, setSubmenu] = createSignal<OpenSubmenu>()
	const [submenuElement, setSubmenuElement] = createSignal<HTMLElement>()
	const elements = () => menuElements(list)
	const focused = () => elements().indexOf(document.activeElement as HTMLElement)
	const closeSubmenu = () => {
		const open = submenu()
		setSubmenu(undefined)
		if (open) elements()[open.at]?.focus()
	}
	const choose = (item: MenuItem, at: number) => {
		if (item.disabled) return
		if (item.items) {
			setSubmenu({ at, focus: true })
			return
		}
		if (!item.keepOpen) onFlush(() => props.close(true))
		item.onSelect?.()
	}
	const hover = (item: MenuItem, at: number) => {
		if (submenu()?.at === at) return
		if (submenuElement()?.contains(document.activeElement)) elements()[at]?.focus()
		setSubmenu(item.items && !item.disabled ? { at, focus: false } : undefined)
	}
	createEffect(
		() => ({ open: submenu(), element: submenuElement() }),
		({ open, element }) => {
			const anchor = open && elements()[open.at]
			if (!open || !element || !anchor) return
			const stopPlacing = place(anchor, element, 'right-start')
			if (open.focus) focusFirst(element, () => props.items[open.at]?.items ?? [])
			return stopPlacing
		},
	)
	const onKeyDown = (event: KeyboardEvent) => {
		const target = event.target as Node
		// A submenu is portalled, but its keys still bubble here through the component tree.
		if (!outer?.contains(target)) return
		if (event.key === 'Escape') {
			event.preventDefault()
			if (props.back) props.back()
			else props.close(true)
			return
		}
		if (!list?.contains(target)) return
		if (event.key === 'Tab') {
			props.close(false)
			return
		}
		const at = focused()
		const item = props.items[at]
		if (event.key === 'ArrowLeft' && props.back) {
			event.preventDefault()
			props.back()
			return
		}
		const opens = event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight'
		if (opens && item && (event.key !== 'ArrowRight' || item.items)) {
			event.preventDefault()
			choose(item, at)
			return
		}
		const move = moveFor(event.key, props.items, at)
		if (move !== undefined) {
			event.preventDefault()
			elements()[move]?.focus()
			return
		}
		if (event.key.length === 1 && /\S/.test(event.key)) {
			const next = typeahead(props.items, at, event.key)
			if (next >= 0) elements()[next]?.focus()
		}
	}
	const menuItem = (item: MenuItem) => {
		const at = () => props.items.indexOf(item)
		const opened = () => submenu()?.at === at()
		return (
			<>
				<Show when={item.separator}>
					<hr class='vds-menu__separator' />
				</Show>
				{/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-checked is set only where the role is menuitemradio or menuitemcheckbox. */}
				<button
					type='button'
					class={[
						'vds-menu__item',
						{
							'vds-menu__item--danger': item.danger,
							'vds-menu__item--current': item.current,
						},
					]}
					role={itemRole(item)}
					tabindex='-1'
					title={item.title}
					aria-checked={marked(item) === undefined ? undefined : aria(marked(item))}
					aria-current={item.current ? 'true' : undefined}
					aria-disabled={aria(item.disabled)}
					aria-haspopup={item.items ? 'menu' : undefined}
					aria-expanded={item.items ? aria(opened()) : undefined}
					aria-controls={opened() ? `${id}-submenu` : undefined}
					onClick={() => choose(item, at())}
					onPointerEnter={() => hover(item, at())}
				>
					{item.leading?.() ?? (
						<Show when={item.icon}>{(name) => <Icon name={name()} />}</Show>
					)}
					<Show when={item.description} fallback={item.label}>
						<span class='vds-menu__lines'>
							<span>{item.label}</span>
							<span class='vds-menu__description'>{item.description}</span>
						</span>
					</Show>
					<Show when={marked(item)}>
						<Icon class='vds-menu__check' name='check' />
					</Show>
					<Show when={item.items}>
						<Icon class='vds-menu__more' name='chevron-right' />
					</Show>
				</button>
			</>
		)
	}
	const items = () => (
		<For each={runs(props.items)}>
			{(run) => (
				<Show when={run.section} fallback={<For each={run.items}>{menuItem}</For>}>
					{(section) => (
						// biome-ignore lint/a11y/useSemanticElements: a menu's groups take role group; a fieldset isn't allowed in one.
						<div class='vds-menu__group' role='group' aria-label={section()}>
							<div class='vds-menu__section' aria-hidden='true'>
								{section()}
							</div>
							<For each={run.items}>{menuItem}</For>
						</div>
					)}
				</Show>
			)}
		</For>
	)
	// Drawn inside this menu, since a portal's events bubble from where it is drawn, and delegated handlers only run
	// for events that reach the app's root.
	const submenuPortal = () => (
		<Show when={submenu()}>
			{(open) => (
				<Portal>
					<MenuList
						ref={setSubmenuElement}
						id={`${id}-submenu`}
						class={props.class}
						items={props.items[open().at]?.items ?? []}
						label={props.items[open().at]?.label ?? ''}
						close={props.close}
						back={closeSubmenu}
					/>
				</Portal>
			)}
		</Show>
	)
	const framed = () => props.header !== undefined || props.footer !== undefined
	const setOuter = (element: HTMLDivElement) => {
		outer = element
		props.ref(element)
	}
	const menu = (alone: boolean) => (
		<div
			ref={(element) => {
				list = element
				if (alone) setOuter(element)
			}}
			id={props.id}
			class={alone ? ['vds-menu', props.class] : 'vds-menu__items'}
			role='menu'
			aria-label={props.label}
			onKeyDown={alone ? onKeyDown : undefined}
		>
			{items()}
			{alone && submenuPortal()}
		</div>
	)
	return (
		<Show when={framed()} fallback={menu(true)}>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: Escape from the header or footer closes the menu as well. */}
			<div
				ref={setOuter}
				class={['vds-menu', 'vds-menu--framed', props.class]}
				onKeyDown={onKeyDown}
			>
				<Show when={props.header}>
					<div class='vds-menu__header'>{props.header}</div>
				</Show>
				{menu(false)}
				<Show when={props.footer}>
					<div class='vds-menu__footer'>{props.footer}</div>
				</Show>
				{submenuPortal()}
			</div>
		</Show>
	)
}

function itemRole(item: MenuItem): 'menuitem' | 'menuitemcheckbox' | 'menuitemradio' {
	if (item.toggled !== undefined) return 'menuitemcheckbox'
	if (item.checked !== undefined) return 'menuitemradio'
	return 'menuitem'
}

/** Whether a radio item is the one picked or a checkbox item is on, and `undefined` for any other item. */
function marked(item: MenuItem): boolean | undefined {
	return item.toggled ?? item.checked
}

function menuElements(menu: HTMLElement | undefined): HTMLElement[] {
	return menu
		? [
				...menu.querySelectorAll<HTMLElement>(
					"[role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox']",
				),
			]
		: []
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
