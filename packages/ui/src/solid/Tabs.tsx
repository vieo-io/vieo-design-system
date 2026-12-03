import { For, type JSX, Show } from '@solidjs/web'
import { createUniqueId, flush } from 'solid-js'
import { aria } from '../core/aria'
import { rows } from '../core/roving'
import {
	closeClicked,
	focusSelectedTab,
	type TabBase,
	type TabsVariant,
	tabKey,
	tabsClass,
} from '../core/tabs'
import { Icon, type IconName } from './Icon'

export type Tab = TabBase & {
	/** Before the label, and all a pinned tab shows. */
	icon?: IconName
}

export type TabsProps = {
	/** The selected tab's panel, unless `panelId` names one the app draws itself. */
	children?: JSX.Element
	/** Names the tab list for assistive technology. */
	label: string
	onChange: (value: string) => void
	/** Draws a close mark on each unpinned tab, and lets Delete or Backspace close the focused tab. */
	onClose?: (value: string) => void
	panelId?: string
	tabs: Tab[]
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
	let list: HTMLDivElement | undefined
	const panel = () => props.panelId ?? `${id}-panel`
	const onKeyDown = (event: KeyboardEvent) => {
		const focused = rows(list, 'tab').indexOf(event.target as HTMLElement)
		const action = tabKey(event.key, props.tabs, focused, props.onClose !== undefined)
		if (!action) return
		event.preventDefault()
		if ('close' in action) {
			const tab = props.tabs[action.close]
			if (!tab) return
			props.onClose?.(tab.value)
			flush()
			focusSelectedTab(list)
			return
		}

		const tab = props.tabs[action.select]
		if (!tab) return
		rows(list, 'tab')[action.select]?.focus()
		props.onChange(tab.value)
	}
	const onClick = (event: MouseEvent, tab: Tab) => {
		if (props.onClose && closeClicked(event)) props.onClose(tab.value)
		else props.onChange(tab.value)
	}
	return (
		<div class={tabsClass(props.variant, props.unfocused)}>
			<div
				ref={list}
				class='vds-tabs__list'
				role='tablist'
				aria-label={props.label}
				onKeyDown={onKeyDown}
			>
				<For each={props.tabs}>
					{(tab) => (
						<button
							type='button'
							id={`${id}-tab-${tab.value}`}
							class={[
								'vds-tabs__tab',
								{
									'vds-tabs__tab--pinned': tab.pinned,
									'vds-tabs__tab--preview': tab.preview,
								},
							]}
							role='tab'
							title={props.variant === 'pills' ? tab.label : undefined}
							aria-selected={aria(tab.value === props.value)}
							aria-controls={panel()}
							tabindex={tab.value === props.value ? '0' : '-1'}
							disabled={tab.disabled}
							onClick={(event) => onClick(event, tab)}
						>
							<Show when={tab.icon}>
								{(name) => (
									<span class='vds-tabs__icon'>
										<Icon name={name()} />
									</span>
								)}
							</Show>
							<span
								class={[
									'vds-tabs__label',
									{ 'vds-tabs__label--hidden': Boolean(tab.pinned && tab.icon) },
								]}
							>
								{tab.label}
							</span>
							<Show when={props.onClose && !tab.pinned}>
								<span class='vds-tabs__close' aria-hidden='true'>
									<Icon name='close' />
								</span>
							</Show>
						</button>
					)}
				</For>
			</div>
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
