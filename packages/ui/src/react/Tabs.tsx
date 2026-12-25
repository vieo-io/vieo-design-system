import {
	type KeyboardEvent,
	type MouseEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
} from 'react'
import { rows } from '../core/roving.js'
import {
	closeClicked,
	focusSelectedTab,
	type TabBase,
	type TabsVariant,
	tabKey,
	tabsClass,
} from '../core/tabs.js'
import { Icon } from './Icon.js'

export type Tab = TabBase & {
	/** Before the label, and all a pinned tab shows. */
	icon?: ReactNode
}

export type TabsProps = {
	/** The selected tab's panel, unless `panelId` names one the app draws itself. */
	children?: ReactNode
	className?: string
	/** Names the tab list for assistive technology. */
	label: string
	onChange: (value: string) => void
	/** Draws a close mark on each unpinned tab, and lets Delete or Backspace close the focused tab. */
	onClose?: (value: string) => void
	panelId?: string
	tabs: readonly Tab[]
	/** With `pills`, quietens the selected pill, for the tabs of a pane that doesn't have focus. */
	unfocused?: boolean
	value: string
	/**
	 * `pills` draws each tab as a pill on the ground, for a pane's open pages. `chips` draws a filter over a list as
	 * rounded grey chips, the chosen one the darkest. Defaults to `underline`.
	 */
	variant?: TabsVariant
}

/**
 * A row of tabs over one panel. Arrow keys, Home, and End move between tabs and select as they go. With `onClose`,
 * a click on a tab's close mark, or Delete or Backspace on the focused tab, closes it.
 */
export function Tabs({
	children,
	className,
	label,
	onChange,
	onClose,
	panelId,
	tabs,
	unfocused,
	value,
	variant,
}: TabsProps) {
	const id = useId()
	const list = useRef<HTMLDivElement>(null)
	const closedByKey = useRef(false)
	useEffect(() => {
		if (!closedByKey.current) return
		closedByKey.current = false
		focusSelectedTab(list.current)
	})
	const panel = panelId ?? `${id}-panel`
	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const elements = rows(list.current ?? undefined, 'tab')
		const focused = elements.indexOf(event.target as HTMLElement)
		const action = tabKey(event.key, tabs, focused, onClose !== undefined)
		if (!action) return
		event.preventDefault()
		if ('close' in action) {
			const tab = tabs[action.close]
			if (!tab) return
			closedByKey.current = true
			onClose?.(tab.value)
			return
		}

		const tab = tabs[action.select]
		if (!tab) return
		elements[action.select]?.focus()
		onChange(tab.value)
	}
	const onClick = (event: MouseEvent, tab: Tab) => {
		if (onClose && closeClicked(event.nativeEvent)) onClose(tab.value)
		else onChange(tab.value)
	}
	const tabList = (
		<div
			ref={list}
			className='vds-tabs__list'
			role='tablist'
			aria-label={label}
			onKeyDown={onKeyDown}
		>
			{tabs.map((tab) => (
				<button
					key={tab.value}
					type='button'
					id={`${id}-tab-${tab.value}`}
					className={tabClass(tab)}
					role='tab'
					title={variant === 'pills' ? tab.label : undefined}
					aria-selected={tab.value === value}
					aria-controls={panel}
					tabIndex={tab.value === value ? 0 : -1}
					disabled={tab.disabled}
					onClick={(event) => onClick(event, tab)}
				>
					{tab.icon ? <span className='vds-tabs__icon'>{tab.icon}</span> : null}
					<span
						className={
							tab.pinned && tab.icon
								? 'vds-tabs__label vds-tabs__label--hidden'
								: 'vds-tabs__label'
						}
					>
						{tab.label}
					</span>
					{onClose && !tab.pinned ? <CloseMark /> : null}
				</button>
			))}
		</div>
	)
	const root = tabsClass(variant, unfocused)
	return (
		<div className={className ? `${root} ${className}` : root}>
			{variant === 'pills' ? <div className='vds-tabs__bar'>{tabList}</div> : tabList}
			{panelId === undefined ? (
				<div
					id={panel}
					className='vds-tabs__panel'
					role='tabpanel'
					aria-labelledby={`${id}-tab-${value}`}
					// biome-ignore lint/a11y/noNoninteractiveTabindex: the WAI-ARIA tabs pattern makes the panel a tab stop, so a panel of plain text can be reached and scrolled.
					tabIndex={0}
				>
					{children}
				</div>
			) : null}
		</div>
	)
}

function CloseMark() {
	return (
		<span className='vds-tabs__close' aria-hidden='true'>
			<Icon name='close' />
		</span>
	)
}

function tabClass(tab: Tab): string {
	return [
		'vds-tabs__tab',
		tab.pinned ? 'vds-tabs__tab--pinned' : '',
		tab.preview ? 'vds-tabs__tab--preview' : '',
	]
		.filter(Boolean)
		.join(' ')
}
