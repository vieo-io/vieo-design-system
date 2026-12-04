import { For, type JSX, Show } from '@solidjs/web'
import { createMemo, createSignal, createUniqueId, omit } from 'solid-js'
import { aria } from '../core/aria'
import { moveFor, typeahead } from '../core/roving'
import { Icon, type IconName } from './Icon'

export type TreeNode<T = unknown> = {
	children?: TreeNode<T>[]
	/** The app's own record for the node, handed back to `rowProps`, `actions`, and `onOpen`. */
	data?: T
	/** Can't be opened, and type-ahead passes over it. Arrow keys still reach it. */
	disabled?: boolean
	/**
	 * At the row's end in muted text, such as a count.
	 * Several children stack, end-aligned, such as a time over an icon.
	 */
	end?: JSX.Element
	/** Makes the node a folder whatever its children, such as one whose children load once it opens. */
	expandable?: boolean
	icon?: IconName
	iconClass?: string
	id: string
	label: string
	/** A second line under the label, such as where a chat runs. It joins the row's name, after the label. */
	meta?: JSX.Element
	/**
	 * Beside the label, such as badges. Its text joins the row's name after the label, since a row's name has to hold the
	 * text it shows, so it holds text and icons, never a control.
	 */
	trailing?: JSX.Element
	/** Sets the label, and the end's first child, strong in the text colour, and describes the row as Unread. */
	unread?: boolean
}

export type TreeProps<T = unknown> = {
	/** Buttons at the row's end, shown on hover and focus, and always on a touch screen. A click there opens nothing. */
	actions?: (node: TreeNode<T>) => JSX.Element
	/**
	 * Drawn first in the tree, with no parent at level 1, and first in each open folder's group, such as a row for
	 * naming a new folder.
	 */
	before?: (parentId: string | undefined, level: number) => JSX.Element | undefined
	/** The id of the open page, marked `aria-current`. */
	current?: string
	/** The `aria-current` the current row takes. Defaults to `page`; `true` suits a picker. */
	currentKind?: 'page' | 'true'
	expanded: readonly string[]
	/** Names the tree for assistive technology. */
	label: string
	nodes: TreeNode<T>[]
	/** `deep` is set by an Alt-click, asking to open or close everything inside as well. */
	onExpandedChange: (id: string, open: boolean, how?: { deep: boolean }) => void
	/** A row was chosen, by click, Enter, or Space. */
	onOpen: (node: TreeNode<T>) => void
	/**
	 * Attributes for each row's element, such as a ref, a class, or handlers of its own, which run as well as the
	 * tree's. Called once for each node id, in a memo that row owns, so what it creates for the row goes with it.
	 * `node` reads the node's latest fields. A getter in the result updates that attribute alone, where a read made
	 * directly in the call calls it again.
	 */
	rowProps?: (node: () => TreeNode<T>) => TreeRowAttributes
}

/** Attributes for a tree row. `class` adds to the row's own; its id, role, tabindex, style, and ARIA stay the tree's. */
export type TreeRowAttributes = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children' | 'id' | 'ref' | 'role' | 'style' | 'tabindex' | `aria-${string}`
> & { ref?: (element: HTMLElement) => void }

/** A visible row, in the order a person reads them. */
type Visible<T> = { node: TreeNode<T>; parent?: string }

/**
 * Navigation as a WAI-ARIA tree. Up and Down move through the visible rows, Right opens a folder or enters it, Left
 * closes one or goes to its parent, Home and End reach either end, and a letter moves to the next row starting with it.
 * A closed folder's children aren't rendered. Alt-click on a folder, or its twisty, opens or closes it deeply.
 */
export function Tree<T = unknown>(props: TreeProps<T>) {
	const id = createUniqueId()
	const [focused, setFocused] = createSignal<string>()
	const folder = (node: TreeNode<T>) => Boolean(node.expandable || node.children?.length)
	const open = (node: TreeNode<T>) => folder(node) && props.expanded.includes(node.id)
	const visible = createMemo(() => {
		const rows: Visible<T>[] = []
		const walk = (nodes: TreeNode<T>[], parent?: string) => {
			for (const node of nodes) {
				rows.push({ node, parent })
				if (open(node)) walk(node.children ?? [], node.id)
			}
		}
		walk(props.nodes)
		return rows
	})
	const stop = createMemo(() => {
		const ids = visible().map(({ node }) => node.id)
		return (
			[focused(), props.current].find((candidate) => candidate && ids.includes(candidate)) ??
			ids[0]
		)
	})
	// Node ids are the app's, and may hold spaces, which would split an `aria-labelledby` list.
	const rowId = (node: string) => `${id}-${encodeURIComponent(node)}`
	const rowAt = (target: EventTarget | null) => {
		const element = target instanceof Element ? target.closest("[role='treeitem']") : null
		return visible().find(({ node }) => element?.id === rowId(node.id))
	}
	const focus = (node: string) => {
		setFocused(node)
		document.getElementById(rowId(node))?.focus()
	}
	const choose = (node: TreeNode<T>) => {
		if (!node.disabled) props.onOpen(node)
	}
	const onKeyDown = (event: KeyboardEvent) => {
		const rows = visible()
		const at = rows.findIndex(({ node }) => rowId(node.id) === (event.target as HTMLElement).id)
		const row = rows[at]
		if (!row) return
		const { node, parent } = row
		const handled = () => event.preventDefault()
		if (event.key === 'ArrowRight' && folder(node)) {
			handled()
			if (!open(node)) props.onExpandedChange(node.id, true)
			else if (node.children?.[0]) focus(node.children[0].id)
			return
		}
		if (event.key === 'ArrowLeft') {
			handled()
			if (open(node)) props.onExpandedChange(node.id, false)
			else if (parent) focus(parent)
			return
		}
		if (event.key === 'Enter' || event.key === ' ') {
			handled()
			choose(node)
			return
		}
		const typed = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
		const items = rows.map(({ node }) => ({
			disabled: typed && Boolean(node.disabled),
			label: node.label,
		}))
		const move = typed ? typeahead(items, at, event.key) : moveFor(event.key, items, at)
		if (move === undefined || move < 0) return
		handled()
		const target = rows[move]
		if (target) focus(target.node.id)
	}
	const onClick = (event: MouseEvent) => {
		const row = rowAt(event.target)
		const target = event.target as Element
		if (!row || target.closest('.vds-tree__actions')) return
		const { node } = row
		if (folder(node) && (event.altKey || target.closest('.vds-tree__twisty'))) {
			props.onExpandedChange(node.id, !open(node), { deep: event.altKey })
			return
		}
		focus(node.id)
		choose(node)
	}
	const onFocusIn = (event: FocusEvent) => {
		const row = rowAt(event.target)
		if (row && event.target === document.getElementById(rowId(row.node.id)))
			setFocused(row.node.id)
	}
	const before = (parent: string | undefined, level: number) => props.before?.(parent, level)
	/**
	 * A treeitem is the row alone, and owns its children's group through `aria-owns`, so its name and its
	 * visible text stay the row's own.
	 * Trailing content, a meta line, and a count join the name after a space, which the text has too.
	 */
	const Row = (rowProps: { node: () => TreeNode<T>; level: number }) => {
		const node = rowProps.node
		const itemId = () => rowId(node().id)
		const attributes = createMemo(() => props.rowProps?.(node) ?? {})
		const labelledBy = () =>
			[
				`${itemId()}-label`,
				node().trailing && `${itemId()}-trailing`,
				node().meta && `${itemId()}-meta`,
				node().end && `${itemId()}-end`,
			]
				.filter(Boolean)
				.join(' ')
		const label = () => (
			<span id={`${itemId()}-label`} class='vds-tree__label'>
				{node().label}
			</span>
		)
		return (
			<div class='vds-tree__branch' role='none'>
				{/* biome-ignore lint/a11y/useFocusableInteractive: tabindex is set below, as the tree's roving tab stop. */}
				<div
					{...omit(attributes(), 'class')}
					id={itemId()}
					class={['vds-tree__item', attributes().class]}
					role='treeitem'
					aria-labelledby={labelledBy()}
					aria-describedby={node().unread ? `${itemId()}-unread` : undefined}
					aria-level={rowProps.level}
					aria-expanded={folder(node()) ? aria(open(node())) : undefined}
					aria-owns={open(node()) ? `${itemId()}-group` : undefined}
					aria-current={
						node().id === props.current ? (props.currentKind ?? 'page') : undefined
					}
					aria-disabled={node().disabled ? 'true' : undefined}
					data-unread={node().unread ? '' : undefined}
					tabindex={stop() === node().id ? '0' : '-1'}
					style={{ '--vds-tree-depth': rowProps.level - 1 }}
				>
					<span class='vds-tree__twisty' aria-hidden='true'>
						<Show when={folder(node())}>
							<Icon
								name={open(node()) ? 'chevron-down' : 'chevron-right'}
								size='var(--vds-tree-twisty-size, var(--icon-size-sm))'
							/>
						</Show>
					</span>
					<Show when={node().icon}>
						{(name) => (
							<Icon name={name()} class={['vds-tree__icon', node().iconClass]} />
						)}
					</Show>
					<span class='vds-tree__text'>
						<Show when={node().trailing} fallback={label()}>
							<span class='vds-tree__line'>
								{label()}{' '}
								<span id={`${itemId()}-trailing`} class='vds-tree__trailing'>
									{node().trailing}
								</span>
							</span>
						</Show>
						<Show when={node().meta}>
							{' '}
							<span id={`${itemId()}-meta`} class='vds-tree__meta'>
								{node().meta}
							</span>
						</Show>
					</span>
					<Show when={node().unread}>
						<span id={`${itemId()}-unread`} hidden>
							Unread
						</span>
					</Show>
					<Show when={node().end}>
						{' '}
						<span id={`${itemId()}-end`} class='vds-tree__end'>
							{node().end}
						</span>
					</Show>
					<Show when={props.actions}>
						{(actions) => <span class='vds-tree__actions'>{actions()(node())}</span>}
					</Show>
				</div>
				<Show when={open(node())}>
					{/* biome-ignore lint/a11y/useSemanticElements: a tree's group is a role, and a fieldset would draw a form group. */}
					<div id={`${itemId()}-group`} class='vds-tree__group' role='group'>
						{before(node().id, rowProps.level + 1)}
						<For each={node().children ?? []} keyed={(child: TreeNode<T>) => child.id}>
							{(child: () => TreeNode<T>) => (
								<Row node={child} level={rowProps.level + 1} />
							)}
						</For>
					</div>
				</Show>
			</div>
		)
	}
	return (
		<div
			class='vds-tree'
			role='tree'
			aria-label={props.label}
			onKeyDown={onKeyDown}
			onClick={onClick}
			onFocusIn={onFocusIn}
		>
			{before(undefined, 1)}
			<For each={props.nodes} keyed={(node: TreeNode<T>) => node.id}>
				{(node: () => TreeNode<T>) => <Row node={node} level={1} />}
			</For>
		</div>
	)
}
