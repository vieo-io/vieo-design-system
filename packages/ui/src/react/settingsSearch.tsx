import {
	createContext,
	type KeyboardEvent,
	type ReactNode,
	useContext,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from 'react'
import { revealSetting } from '../core/reveal.js'
import { type SettingItem, searchSettings, settingAnchor } from '../core/settingsSearch.js'

export type SettingsSearchProps<Item extends SettingItem> = {
	items: readonly Item[]
	/** Opens the item's section with `item.id` as the target, through the app's own router. */
	onOpen: (item: Item) => void
	label?: string
	placeholder?: string
	/** Shown in place of the results while the box is empty, usually the list of sections. */
	children?: ReactNode
}

type SettingTarget = { target: string | undefined; onReached: () => void }

const SettingTargetContext = createContext<SettingTarget>({
	target: undefined,
	onReached: () => {},
})

/**
 * A search box over an app's settings, with the matching settings listed under it while it holds text.
 * Up and Down move through them, Enter or a click opens one, Escape clears the box, and `/` focuses it from anywhere
 * but a text field.
 */
export function SettingsSearch<Item extends SettingItem>({
	items,
	onOpen,
	label = 'Search settings',
	placeholder = 'Search settings',
	children,
}: SettingsSearchProps<Item>) {
	const [query, setQuery] = useState('')
	const [active, setActive] = useState(0)
	const box = useRef<HTMLInputElement>(null)
	const list = useId()
	const results = useMemo(() => searchSettings(items, query), [items, query])
	const searching = query.trim() !== ''
	const activeId = searching && results.length ? `${list}-${active}` : undefined

	useEffect(() => {
		const focusOnSlash = (event: globalThis.KeyboardEvent) => {
			const modified = event.ctrlKey || event.metaKey || event.altKey
			if (event.key !== '/' || modified || holdsText(document.activeElement)) return
			event.preventDefault()
			box.current?.focus()
		}
		document.addEventListener('keydown', focusOnSlash)
		return () => document.removeEventListener('keydown', focusOnSlash)
	}, [])

	const open = (item: Item) => {
		setQuery('')
		setActive(0)
		onOpen(item)
	}

	const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === 'Escape' && query) {
			event.preventDefault()
			event.nativeEvent.stopImmediatePropagation()
			setQuery('')
			return
		}
		if (!results.length) return
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault()
			const step = event.key === 'ArrowDown' ? 1 : -1
			setActive(Math.min(results.length - 1, Math.max(0, active + step)))
		}
		const chosen = results[active]
		if (event.key === 'Enter' && chosen) {
			event.preventDefault()
			open(chosen)
		}
	}

	return (
		<div className='vds-settings-search'>
			<input
				ref={box}
				className='vds-settings-search__box'
				type='search'
				role='combobox'
				aria-label={label}
				aria-expanded={searching}
				aria-controls={list}
				aria-activedescendant={activeId}
				aria-autocomplete='list'
				placeholder={placeholder}
				value={query}
				onChange={(event) => {
					setQuery(event.target.value)
					setActive(0)
				}}
				onKeyDown={keyDown}
			/>
			{searching ? (
				<Results id={list} results={results} active={active} onOpen={open} />
			) : (
				children
			)}
		</div>
	)
}

/** Gives the row reached by a search its target, from the app's router, and clears it through `onReached`. */
export function SettingTargetProvider({
	target,
	onReached,
	children,
}: SettingTarget & { children: ReactNode }) {
	const value = useMemo(() => ({ target, onReached }), [target, onReached])
	return <SettingTargetContext.Provider value={value}>{children}</SettingTargetContext.Provider>
}

/**
 * The props a setting's row spreads to be found by a search: its anchor, and a ref that reveals the row once it
 * mounts while it is the target.
 */
export function useSettingTarget(id: string) {
	const { target, onReached } = useContext(SettingTargetContext)
	const [element, setElement] = useState<HTMLElement | null>(null)
	useEffect(() => {
		if (!element || target !== id) return
		revealSetting(element, {
			reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
		})
		onReached()
	}, [element, id, target, onReached])
	return { id: settingAnchor(id), ref: setElement, tabIndex: -1 }
}

function holdsText(element: Element | null): boolean {
	if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true
	if (element instanceof HTMLInputElement)
		return !['button', 'checkbox', 'radio', 'range', 'submit'].includes(element.type)
	return element instanceof HTMLElement && element.isContentEditable
}

function Results<Item extends SettingItem>({
	id,
	results,
	active,
	onOpen,
}: {
	id: string
	results: Item[]
	active: number
	onOpen: (item: Item) => void
}) {
	if (!results.length) {
		return (
			<p className='vds-settings-search__empty' role='status'>
				No settings found
			</p>
		)
	}
	return (
		<div className='vds-settings-search__results' id={id} role='listbox'>
			{results.map((item, index) => (
				// biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: in the combobox pattern focus stays in the field, which handles the keys.
				<div
					key={item.id}
					id={`${id}-${index}`}
					className='vds-settings-search__result'
					role='option'
					aria-selected={index === active}
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => onOpen(item)}
				>
					<span className='vds-settings-search__title'>{item.title}</span>
					<span className='vds-settings-search__section'>{item.sectionTitle}</span>
				</div>
			))}
		</div>
	)
}
