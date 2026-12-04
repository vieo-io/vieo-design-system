import { Show } from '@solidjs/web'
import { Badge, Icon, IconButton, Tree, type TreeNode } from '@vieo-io/ui'

/** Where a page sits, shown as its row's title. */
export type PagePath = { path: string }

export const PAGES: TreeNode<PagePath>[] = [
	{
		id: 'notes',
		label: 'Notes',
		icon: 'folder',
		children: [
			{
				id: 'direction',
				label: 'Design direction',
				icon: 'document',
				data: { path: 'Notes/Design direction.md' },
			},
			{
				id: 'plans',
				label: 'Plans',
				icon: 'document',
				end: '12',
				data: { path: 'Notes/Plans' },
			},
			{
				id: 'calls',
				label: 'Calls',
				icon: 'folder',
				children: [{ id: 'standup', label: 'Standup', icon: 'document' }],
			},
		],
	},
	{ id: 'tracker', label: 'Tracker', icon: 'tracker', end: '4' },
	{
		id: 'shared',
		label: 'Shared with Ada',
		icon: 'folder',
		iconClass: 'frame-shared-icon',
		expandable: true,
		trailing: <Badge>Shared</Badge>,
	},
	{ id: 'vault', label: 'Vault', icon: 'lock', disabled: true },
	{ id: 'transcripts', label: 'Transcripts', icon: 'mic' },
	{ id: 'settings', label: 'Settings', icon: 'settings' },
]

export const CHATS: TreeNode[] = [
	{
		id: 'provider-lanes',
		label: 'Fix the provider lanes test',
		meta: <Worktree name='llt-provider-lanes-test' />,
		end: <ChatEnd time='2m' agent='sparkle' />,
		unread: true,
	},
	{
		id: 'glow-and-rows',
		label: 'The gradient and the sidebar row',
		meta: <Worktree name='vieo-design-system-glow-and-rows' />,
		end: <ChatEnd time='1h' agent='code' />,
	},
	{
		id: 'drawer-clip',
		label: "Work out why the drawer clips the last row's actions on a phone",
		meta: <Worktree name='vieo-design-system' />,
		end: <ChatEnd time='Tue' agent='sparkle' />,
	},
]

/**
 * The Pages tree as an app's sidebar draws it: a row's path as its title, a folder that loads its pages once open, a
 * page that can't be opened, and, while `naming`, a row naming a new folder at the top.
 */
export function PagesTree(props: {
	current: string
	expanded: string[]
	naming: boolean
	onExpandedChange: (id: string, open: boolean) => void
	onNamed: () => void
	onOpen: (node: TreeNode<PagePath>) => void
}) {
	return (
		<Tree<PagePath>
			label='Pages'
			nodes={PAGES}
			expanded={props.expanded}
			onExpandedChange={props.onExpandedChange}
			current={props.current}
			onOpen={props.onOpen}
			rowProps={(node) => ({
				get title() {
					return node().data?.path
				},
			})}
			before={(parent) => (
				<Show when={props.naming && parent === undefined}>
					{/* biome-ignore lint/a11y/useFocusableInteractive: its field takes focus, and the row stays out of the tree's arrow keys. */}
					<div
						role='treeitem'
						aria-level={1}
						aria-selected='false'
						class='frame-naming'
						tabindex='-1'
					>
						<input
							aria-label='New folder name'
							placeholder='New folder'
							onKeyDown={(event) => {
								if (event.key === 'Enter' || event.key === 'Escape') props.onNamed()
							}}
						/>
					</div>
				</Show>
			)}
			actions={() => (
				<IconButton
					icon='more-horizontal'
					label='Page actions'
					variant='ghost'
					size='sm'
					tabindex='-1'
				/>
			)}
		/>
	)
}

/** The page and the folders above it, outermost first, or nothing when no page has the id. */
export function pathTo(nodes: TreeNode[], id: string): TreeNode[] {
	for (const node of nodes) {
		if (node.id === id) return [node]
		const below = pathTo(node.children ?? [], id)
		if (below.length) return [node, ...below]
	}
	return []
}

function ChatEnd(props: { time: string; agent: 'code' | 'sparkle' }) {
	return (
		<>
			<span>{props.time}</span>
			<Icon name={props.agent} size='var(--icon-size-sm)' />
		</>
	)
}

function Worktree(props: { name: string }) {
	return (
		<>
			<Icon name='folder' size='var(--icon-size-sm)' />
			{props.name}
		</>
	)
}
