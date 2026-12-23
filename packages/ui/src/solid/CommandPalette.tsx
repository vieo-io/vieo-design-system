import { For, type JSX, Show } from '@solidjs/web'
import { createEffect, createMemo, createSignal, createUniqueId } from 'solid-js'
import { aria } from '../core/aria'
import { first, moveFor, rows } from '../core/roving'
import { matchWords } from '../core/search'
import { Icon, type IconName } from './Icon'

export type Command = {
	/** Listed but skipped by the arrow keys, and does nothing when chosen. */
	disabled?: boolean
	/** The heading the command is listed under. Groups keep the order they first appear in. */
	group?: string
	/** Shown at the row's end, such as a shortcut. */
	hint?: string
	icon?: IconName
	id: string
	/** Words that match the command without being shown. */
	keywords?: string[]
	label: string
	/** Given the Enter or the click that chose it, so a modifier can change what it does. */
	onSelect: (event: KeyboardEvent | MouseEvent) => void
}

export type CommandPaletteProps<C extends Command = Command> = {
	/** The highlighted command's id. Given, the palette reports moves through `onActiveChange` and leaves them to it. */
	active?: string
	commands: C[]
	/** Shown when nothing matches. An empty string shows nothing. */
	emptyText?: string
	/** Whether the palette matches the query itself. Turned off, it lists `commands` as given. */
	filter?: boolean
	/** Put on the search field. */
	inputId?: string
	/** Names the search field for assistive technology. */
	label: string
	/** Put on the list of results. */
	listId?: string
	/** Shows `loadingText` in place of the empty state, for results still to come. */
	loading?: boolean
	loadingText?: string
	onActiveChange?: (id: string) => void
	onClose?: () => void
	/** Runs before the palette's own keys. A handler that calls `preventDefault` takes the key over. */
	onKeyDown?: (event: KeyboardEvent) => void
	onQueryChange?: (query: string) => void
	placeholder?: string
	/** Draws a command's row in place of its icon, label, and hint. */
	row?: (command: C) => JSX.Element
}

type Group<C extends Command> = { name: string | undefined; rows: { command: C; index: number }[] }

/**
 * A search field over a list of commands, in the combobox pattern: focus stays in the field, arrow
 * keys move the highlighted command, and Enter runs it. Every word typed must appear in a command's
 * label or keywords, unless `filter` is off.
 */
export function CommandPalette<C extends Command>(props: CommandPaletteProps<C>) {
	const id = createUniqueId()
	const [query, setQuery] = createSignal('')
	const results = createMemo(() =>
		props.filter === false ? props.commands : matching(props.commands, query()),
	)
	const groups = createMemo(() => grouped(results()))
	/** The results in the order they're shown, which the highlight's index counts in. */
	const shown = createMemo(() =>
		groups().flatMap((group) => group.rows.map((row) => row.command)),
	)
	const [own, setOwn] = createSignal<number>(() => first(shown()))
	const active = createMemo(() => {
		if (props.active === undefined) return own()
		const at = shown().findIndex((command) => command.id === props.active)
		return at >= 0 && !shown()[at]?.disabled ? at : first(shown())
	})
	const setActive = (at: number) => {
		const command = shown()[at]
		if (!command) return
		if (props.active === undefined) setOwn(at)
		props.onActiveChange?.(command.id)
	}
	/** Where the pointer last moved, so a list redrawn under a resting pointer keeps its highlight. */
	let pointer: { x: number; y: number } | undefined
	const onPointerMove = (event: PointerEvent, at: number) => {
		const moved =
			pointer !== undefined && (pointer.x !== event.clientX || pointer.y !== event.clientY)
		pointer = { x: event.clientX, y: event.clientY }
		if (moved && !shown()[at]?.disabled) setActive(at)
	}
	let list: HTMLDivElement | undefined
	createEffect(
		() => active(),
		(at) => {
			rows(list, 'option')[at]?.scrollIntoView?.({ block: 'nearest' })
		},
	)
	const run = (at: number, event: KeyboardEvent | MouseEvent) => {
		const command = shown()[at]
		if (command && !command.disabled) command.onSelect(event)
	}
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.isComposing || event.keyCode === 229) return
		props.onKeyDown?.(event)
		if (event.defaultPrevented) return
		if (event.key === 'Escape') {
			event.preventDefault()
			props.onClose?.()
			return
		}
		if (event.key === 'Enter') {
			event.preventDefault()
			run(active(), event)
			return
		}
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
		const move = moveFor(event.key, shown(), active())
		if (move === undefined || move < 0) return
		event.preventDefault()
		setActive(move)
	}
	const emptyText = () => props.emptyText ?? 'No matching commands'
	const listId = () => props.listId ?? `${id}-list`
	const optionId = (at: number) => `${id}-option-${at}`
	return (
		<div class='vds-palette'>
			<input
				id={props.inputId}
				class={['vds-palette__input', { 'vds-palette__input--empty': !results().length }]}
				type='text'
				role='combobox'
				aria-label={props.label}
				aria-expanded='true'
				aria-controls={listId()}
				aria-autocomplete='list'
				aria-activedescendant={active() >= 0 ? optionId(active()) : undefined}
				placeholder={props.placeholder}
				autocomplete='off'
				spellcheck={false}
				onInput={(event) => {
					setQuery(event.currentTarget.value)
					props.onQueryChange?.(event.currentTarget.value)
				}}
				onKeyDown={onKeyDown}
			/>
			<div
				ref={list}
				id={listId()}
				class='vds-palette__list'
				role='listbox'
				aria-label={props.label}
			>
				<For each={groups()}>
					{(group) => (
						// biome-ignore lint/a11y/useSemanticElements: a listbox's groups take role group; a fieldset isn't allowed in one.
						<div class='vds-palette__group' role='group' aria-label={group.name}>
							<Show when={group.name}>
								<div class='vds-palette__heading' aria-hidden='true'>
									{group.name}
								</div>
							</Show>
							<For each={group.rows}>
								{(row) => (
									// biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: in the combobox pattern focus stays in the field, which handles the keys.
									<div
										id={optionId(row.index)}
										class='vds-palette__option'
										role='option'
										aria-selected={aria(row.index === active())}
										aria-disabled={aria(row.command.disabled)}
										onPointerMove={(event) => onPointerMove(event, row.index)}
										onClick={(event) => run(row.index, event)}
									>
										{props.row ? (
											props.row(row.command)
										) : (
											<CommandRow command={row.command} />
										)}
									</div>
								)}
							</For>
						</div>
					)}
				</For>
			</div>
			<Show
				when={props.loading}
				fallback={
					<Show when={!results().length && emptyText()}>
						<p class='vds-palette__empty' role='status'>
							{emptyText()}
						</p>
					</Show>
				}
			>
				<p class='vds-palette__empty' role='status'>
					{props.loadingText ?? 'Searching…'}
				</p>
			</Show>
		</div>
	)
}

/** The commands in group order, each group in the order its commands were given. */
export function grouped<C extends Command>(commands: C[]): Group<C>[] {
	const groups = new Map<string | undefined, Group<C>>()
	for (const command of commands) {
		const group = groups.get(command.group) ?? { name: command.group, rows: [] }
		groups.set(command.group, group)
		group.rows.push({ command, index: -1 })
	}
	let index = 0
	for (const group of groups.values()) for (const row of group.rows) row.index = index++
	return [...groups.values()]
}

/** The commands whose label or keywords contain every word of the query, ignoring case and accents. */
export function matching<C extends Command>(commands: C[], query: string): C[] {
	return commands.filter((command) =>
		matchWords(query, [command.label, ...(command.keywords ?? [])]),
	)
}

function CommandRow(props: { command: Command }) {
	return (
		<>
			<Show when={props.command.icon}>{(name) => <Icon name={name()} />}</Show>
			<span class='vds-palette__label'>{props.command.label}</span>
			<Show when={props.command.hint}>
				<kbd class='vds-palette__hint'>{props.command.hint}</kbd>
			</Show>
		</>
	)
}
