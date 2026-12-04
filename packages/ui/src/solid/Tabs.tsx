import { Dynamic, For, type JSX, Show } from '@solidjs/web'
import { createEffect, createMemo, createSignal, createUniqueId, flush, omit } from 'solid-js'
import { aria } from '../core/aria'
import { rows } from '../core/roving'
import { revealTab, type ScrollEdges, scrollTabs, watchTabScroll } from '../core/tabScroll'
import {
	closeClicked,
	closesOnAuxClick,
	focusSelectedTab,
	type TabBase,
	type TabsVariant,
	tabKey,
	tabsClass,
} from '../core/tabs'
import { Icon, type IconName } from './Icon'
import { IconButton } from './IconButton'
import { Tooltip, type TooltipProps } from './Tooltip'
import type { TriggerProps } from './trigger'

export type Tab = TabBase & {
	/** Before the label, and all a pinned tab shows. */
	icon?: IconName
	/**
	 * Shown while the pointer rests on the tab's label, or on the icon of a pinned tab that shows only its icon. The
	 * tab is described by it while it shows.
	 */
	tooltip?: TooltipProps['content']
}

/** Attributes for a tab's element. `class` adds to the tab's own; the tab's role, id, tabindex, and ARIA stay the Tabs'. */
export type TabAttributes = Omit<
	JSX.HTMLAttributes<HTMLElement>,
	'children' | 'id' | 'ref' | 'role' | 'tabindex' | `aria-${string}`
> & { ref?: (element: HTMLElement) => void }

export type TabsProps = {
	/** The selected tab's panel, unless `panelId` names one the app draws itself. */
	children?: JSX.Element
	class?: string
	/**
	 * Draws each unpinned tab's close mark as a button named `Close <label>`, outside the tab order, so the tab itself is
	 * a `div`. Needs `onClose`.
	 */
	closeButtons?: boolean
	/** Names the tab list for assistive technology. */
	label: string
	onChange: (value: string) => void
	/**
	 * Draws a close mark on each unpinned tab, and lets Delete or Backspace on the focused tab, or a middle click on
	 * any, close it.
	 */
	onClose?: (value: string) => void
	panelId?: string
	ref?: (element: HTMLDivElement) => void
	/**
	 * Lets the list scroll sideways, with an arrow on each side that has more, named `Scroll <scrollLabel> back` and
	 * `forward`. The selected tab, and a tab reached with the keyboard, scroll into view.
	 */
	scrollLabel?: string
	/**
	 * Attributes for each tab's element, such as a ref, a class, or handlers of its own. Called once for each tab
	 * value, in a memo that tab owns, so what it creates for the tab goes with it. `tab` reads the tab's latest fields.
	 * A getter in the result updates that attribute alone, where a read made directly in the call calls it again.
	 */
	tabAttributes?: (tab: () => Tab) => TabAttributes
	tabs: Tab[]
	/** Drawn straight after the tabs, such as a button that opens a new one. */
	trailing?: () => JSX.Element
	/** With `pills`, quietens the selected pill, for the tabs of a pane that doesn't have focus. */
	unfocused?: boolean
	value: string
	/** `pills` draws each tab as a pill on the ground, for a pane's open pages. Defaults to `underline`. */
	variant?: TabsVariant
}

/**
 * A row of tabs over one panel. Arrow keys, Home, and End move between tabs and select as they go. With `onClose`,
 * a click on a tab's close mark, or Delete or Backspace on the focused tab, closes it.
 */
export function Tabs(props: TabsProps) {
	const id = createUniqueId()
	const [list, setList] = createSignal<HTMLDivElement>()
	const panel = () => props.panelId ?? `${id}-panel`
	const tabAt = (target: EventTarget | null): Tab | undefined => {
		const element =
			target instanceof Element ? target.closest<HTMLElement>("[role='tab']") : null
		return element ? props.tabs[rows(list(), 'tab').indexOf(element)] : undefined
	}
	const onKeyDown = (event: KeyboardEvent) => {
		const focused = rows(list(), 'tab').indexOf(event.target as HTMLElement)
		const action = tabKey(
			event.key,
			props.tabs,
			focused,
			props.onClose !== undefined,
			props.closeButtons,
		)
		if (!action) return
		event.preventDefault()
		if ('close' in action) {
			const tab = props.tabs[action.close]
			if (!tab) return
			props.onClose?.(tab.value)
			flush()
			focusSelectedTab(list())
			return
		}

		const tab = props.tabs[action.select]
		if (!tab) return
		rows(list(), 'tab')[action.select]?.focus()
		props.onChange(tab.value)
	}
	const onClick = (event: MouseEvent) => {
		const tab = tabAt(event.target)
		if (!tab || tab.disabled) return
		if (props.onClose && closeClicked(event)) props.onClose(tab.value)
		else props.onChange(tab.value)
	}
	const onAuxClick = (event: MouseEvent) => {
		const tab = tabAt(event.target)
		if (tab && props.onClose && closesOnAuxClick(event.button, tab, true))
			props.onClose(tab.value)
	}
	// A middle press would otherwise start the browser's autoscroll, and its release paste the selection on Linux.
	const stopMiddleDefaults = (event: MouseEvent) => {
		if (props.onClose && event.button === 1 && tabAt(event.target)) event.preventDefault()
	}
	// Typed as the button it is by default. A div takes the same attributes apart from `type` and `disabled`.
	const tabTag = () => (props.closeButtons ? 'div' : 'button') as 'button'
	const tabElement = (
		tab: () => Tab,
		attributes: () => TabAttributes,
		trigger?: TriggerProps,
	) => (
		<Dynamic
			component={tabTag()}
			{...omit(attributes(), 'class')}
			type={props.closeButtons ? undefined : 'button'}
			id={`${id}-tab-${tab().value}`}
			class={[
				'vds-tabs__tab',
				{
					'vds-tabs__tab--pinned': tab().pinned,
					'vds-tabs__tab--preview': tab().preview,
				},
				attributes().class,
			]}
			role='tab'
			title={props.variant === 'pills' && !tab().tooltip ? tab().label : undefined}
			aria-selected={aria(tab().value === props.value)}
			aria-controls={panel()}
			aria-describedby={trigger?.['aria-describedby']}
			aria-disabled={props.closeButtons && tab().disabled ? 'true' : undefined}
			tabindex={tab().value === props.value ? '0' : '-1'}
			disabled={props.closeButtons ? undefined : tab().disabled}
		>
			<Show when={tab().icon}>
				{(name) => (
					<span
						class='vds-tabs__icon'
						{...hoverTarget(tab().pinned ? trigger : undefined)}
					>
						<Icon name={name()} />
					</span>
				)}
			</Show>
			<span
				class={[
					'vds-tabs__label',
					{ 'vds-tabs__label--hidden': Boolean(tab().pinned && tab().icon) },
				]}
				{...hoverTarget(tab().pinned && tab().icon ? undefined : trigger)}
			>
				{tab().label}
			</span>
			<Show when={props.onClose && !tab().pinned}>
				<Show when={props.closeButtons} fallback={closeMark()}>
					{closeButton(() => tab().label)}
				</Show>
			</Show>
		</Dynamic>
	)
	const tabList = () => (
		<div
			ref={setList}
			class='vds-tabs__list'
			role='tablist'
			aria-label={props.label}
			onKeyDown={onKeyDown}
			onClick={onClick}
			onAuxClick={onAuxClick}
			onMouseDown={stopMiddleDefaults}
			onMouseUp={stopMiddleDefaults}
		>
			<For each={props.tabs} keyed={(tab: Tab) => tab.value}>
				{(tab: () => Tab) => {
					const attributes = createMemo(() => props.tabAttributes?.(tab) ?? {})
					return (
						<Show when={tab().tooltip} fallback={tabElement(tab, attributes)}>
							{(content) => (
								<Tooltip content={content()} placement='bottom-start'>
									{(trigger) => tabElement(tab, attributes, trigger)}
								</Tooltip>
							)}
						</Show>
					)
				}}
			</For>
		</div>
	)
	return (
		<div ref={props.ref} class={[tabsClass(props.variant, props.unfocused), props.class]}>
			<Show
				when={props.scrollLabel !== undefined || props.trailing !== undefined}
				fallback={tabList()}
			>
				<div class='vds-tabs__bar'>
					<Show when={props.scrollLabel} fallback={tabList()}>
						{(label) => (
							<TabScroller label={label()} list={list()} value={props.value}>
								{tabList()}
							</TabScroller>
						)}
					</Show>
					{props.trailing?.()}
				</div>
			</Show>
			<Show when={props.panelId === undefined}>
				<div
					id={`${id}-panel`}
					class='vds-tabs__panel'
					role='tabpanel'
					aria-labelledby={`${id}-tab-${props.value}`}
					tabindex='0'
				>
					{props.children}
				</div>
			</Show>
		</div>
	)
}

function closeButton(label: () => string) {
	return (
		<Tooltip content={`Close ${label()}`} placement='bottom'>
			{(trigger) => (
				<button
					{...trigger}
					type='button'
					class='vds-tabs__close'
					aria-label={`Close ${label()}`}
					tabindex='-1'
				>
					<Icon name='close' />
				</button>
			)}
		</Tooltip>
	)
}

function closeMark() {
	return (
		<span class='vds-tabs__close' aria-hidden='true'>
			<Icon name='close' />
		</span>
	)
}

/** What makes an element open a tooltip on hover, without the focus and description its trigger also carries. */
function hoverTarget(trigger: TriggerProps | undefined): Partial<TriggerProps> {
	if (!trigger) return {}
	return {
		ref: trigger.ref,
		onPointerEnter: trigger.onPointerEnter,
		onPointerLeave: trigger.onPointerLeave,
	}
}

function sameEdges(a: ScrollEdges, b: ScrollEdges): boolean {
	return a.back === b.back && a.forward === b.forward
}

/** The list in a frame that scrolls sideways, with an arrow on each side that has more and a fade under it. */
function TabScroller(props: {
	children: JSX.Element
	label: string
	list: HTMLDivElement | undefined
	value: string
}) {
	const [edges, setEdges] = createSignal<ScrollEdges>(
		{ back: false, forward: false },
		{ equals: sameEdges },
	)
	let revealed: Element | null = null
	createEffect(
		() => props.list,
		(list) => (list ? watchTabScroll(list, setEdges) : undefined),
	)
	createEffect(
		() => ({ list: props.list, value: props.value }),
		({ list }) => {
			const selected = list?.querySelector("[role='tab'][aria-selected='true']")
			if (!list || !selected || selected === revealed) return
			revealed = selected
			revealTab(list, selected)
		},
	)
	const arrow = (direction: keyof ScrollEdges) => (
		<Show when={edges()[direction]}>
			<IconButton
				icon={direction === 'back' ? 'chevron-left' : 'chevron-right'}
				label={`Scroll ${props.label} ${direction}`}
				class={`vds-tabs__arrow vds-tabs__arrow--${direction}`}
				size='sm'
				tabindex='-1'
				onClick={() => {
					if (props.list) scrollTabs(props.list, direction)
				}}
			/>
		</Show>
	)
	return (
		<div
			class='vds-tabs__scroller'
			data-more-back={edges().back ? '' : undefined}
			data-more-forward={edges().forward ? '' : undefined}
		>
			{props.children}
			{arrow('back')}
			{arrow('forward')}
		</div>
	)
}
