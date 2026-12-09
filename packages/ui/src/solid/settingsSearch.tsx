import { For, type JSX, Show } from '@solidjs/web'
import {
	createContext,
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	onSettled,
	useContext,
} from 'solid-js'
import { aria } from '../core/aria'
import { revealSetting } from '../core/reveal'
import {
	focusOnSlash,
	type SettingItem,
	searchSettings,
	settingAnchor,
} from '../core/settingsSearch'

export type SettingsSearchProps<Item extends SettingItem> = {
	items: readonly Item[]
	/** Opens the item's section with `item.id` as the target, through the app's own router. */
	onOpen: (item: Item) => void
	label?: string
	placeholder?: string
	/** Shown in place of the results while the box is empty, usually the list of sections. */
	children?: JSX.Element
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
export function SettingsSearch<Item extends SettingItem>(props: SettingsSearchProps<Item>) {
	const list = createUniqueId()
	const [query, setQuery] = createSignal('')
	const [active, setActive] = createSignal(0)
	let box: HTMLInputElement | undefined
	const results = createMemo(() => searchSettings(props.items, query()))
	const searching = () => query().trim() !== ''
	const activeId = () => (searching() && results().length ? `${list}-${active()}` : undefined)

	onSettled(() => {
		return focusOnSlash(() => box)
	})

	const open = (item: Item) => {
		setQuery('')
		setActive(0)
		props.onOpen(item)
	}

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === 'Escape' && query()) {
			event.preventDefault()
			event.stopImmediatePropagation()
			setQuery('')
			return
		}
		const found = results()
		if (!found.length) return
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault()
			const step = event.key === 'ArrowDown' ? 1 : -1
			setActive(Math.min(found.length - 1, Math.max(0, active() + step)))
		}
		const chosen = found[active()]
		if (event.key === 'Enter' && chosen) {
			event.preventDefault()
			open(chosen)
		}
	}

	return (
		<div class='vds-settings-search'>
			<input
				ref={box}
				class='vds-settings-search__box'
				type='search'
				role='combobox'
				aria-label={props.label ?? 'Search settings'}
				aria-expanded={aria(searching())}
				aria-controls={list}
				aria-activedescendant={activeId()}
				aria-autocomplete='list'
				placeholder={props.placeholder ?? 'Search settings'}
				value={query()}
				onInput={(event) => {
					setQuery(event.currentTarget.value)
					setActive(0)
				}}
				onKeyDown={onKeyDown}
			/>
			<Show when={searching()} fallback={props.children}>
				<Results id={list} results={results()} active={active()} onOpen={open} />
			</Show>
		</div>
	)
}

/** Gives the row reached by a search its target, from the app's router, and clears it through `onReached`. */
export function SettingTargetProvider(props: SettingTarget & { children: JSX.Element }) {
	const value: SettingTarget = {
		get target() {
			return props.target
		},
		onReached: () => props.onReached(),
	}
	return <SettingTargetContext value={value}>{props.children}</SettingTargetContext>
}

/**
 * The props a setting's row spreads to be found by a search: its anchor, and a ref that reveals the row while it is
 * mounted and the target. A row whose id changes passes it as an accessor.
 */
export function useSettingTarget(id: string | (() => string)) {
	const context = useContext(SettingTargetContext)
	const [element, setElement] = createSignal<HTMLElement>()
	const current = () => (typeof id === 'function' ? id() : id)
	createEffect(
		() => ({ element: element(), reached: context.target === current() }),
		({ element, reached }) => {
			if (!element || !reached) return
			revealSetting(element, {
				reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
			})
			context.onReached()
		},
	)
	return {
		get id() {
			return settingAnchor(current())
		},
		ref: setElement,
		tabindex: -1,
	}
}

function Results<Item extends SettingItem>(props: {
	id: string
	results: Item[]
	active: number
	onOpen: (item: Item) => void
}) {
	return (
		<Show
			when={props.results.length}
			fallback={
				<p class='vds-settings-search__empty' role='status'>
					No settings found
				</p>
			}
		>
			<div class='vds-settings-search__results' id={props.id} role='listbox'>
				<For each={props.results}>
					{(item, index) => (
						// biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: in the combobox pattern focus stays in the field, which handles the keys.
						<div
							id={`${props.id}-${index()}`}
							class='vds-settings-search__result'
							role='option'
							aria-selected={aria(index() === props.active)}
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => props.onOpen(item)}
						>
							<span class='vds-settings-search__title'>{item.title}</span>
							<span class='vds-settings-search__section'>{item.sectionTitle}</span>
						</div>
					)}
				</For>
			</div>
		</Show>
	)
}
