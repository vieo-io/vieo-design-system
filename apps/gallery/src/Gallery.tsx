import { For, type JSX } from '@solidjs/web'
import {
	Badge,
	Button,
	type Command,
	CommandPalette,
	Dialog,
	EmptyState,
	Icon,
	IconButton,
	iconNames,
	Listbox,
	Menu,
	type MenuItem,
	Popover,
	SegmentedControl,
	SplitButton,
	Tooltip,
} from '@vieo-io/ui'
import { createSignal } from 'solid-js'
import { EditorListStory } from './EditorListStory'
import { applyLook, isDark, lookFromUrl } from './look'
import { SettingsSearchStory } from './SettingsSearchStory'
import { TabsStory } from './TabsStory'
import { Toolbar } from './Toolbar'

const COMMANDS: Command[] = [
	{
		id: 'new',
		label: 'New note',
		group: 'Notes',
		icon: 'document-plus',
		hint: 'Ctrl N',
		onSelect: () => {},
	},
	{ id: 'open', label: 'Open recent', group: 'Notes', icon: 'document', onSelect: () => {} },
	{
		id: 'search',
		label: 'Search everything',
		group: 'Notes',
		icon: 'search',
		hint: 'Ctrl K',
		onSelect: () => {},
	},
	{
		id: 'theme',
		label: 'Switch theme',
		group: 'View',
		icon: 'eye',
		keywords: ['dark', 'light'],
		onSelect: () => {},
	},
	{
		id: 'sync',
		label: 'Sync now',
		group: 'View',
		icon: 'redo',
		disabled: true,
		onSelect: () => {},
	},
]

const FOLDERS: MenuItem[] = [
	{ label: 'Inbox', icon: 'inbox', onSelect: () => {} },
	{ label: 'Projects', icon: 'folder', onSelect: () => {} },
	{ label: 'Plans', icon: 'folder', onSelect: () => {} },
]

const OPTIONS = [
	{ value: 'inbox', label: 'Inbox', description: 'Notes nobody has filed yet' },
	{ value: 'projects', label: 'Projects' },
	{ value: 'archive', label: 'Archive', description: 'Read only', disabled: true },
	{ value: 'bin', label: 'Bin' },
]

const PAGE_KINDS: MenuItem[] = [
	{ label: 'Folder', icon: 'folder', onSelect: () => {} },
	{ label: 'Log', icon: 'log', onSelect: () => {} },
	{ label: 'Canvas', icon: 'canvas', onSelect: () => {} },
	{ label: 'Collection', icon: 'collection', onSelect: () => {} },
]

const WORKSPACES: MenuItem[] = [
	{ label: 'Personal notes', section: 'Your workspaces', checked: true, onSelect: () => {} },
	{ label: 'Archive', section: 'Your workspaces', checked: false, onSelect: () => {} },
	{
		label: 'Launch plan',
		description: 'Shared by Ada',
		section: 'Shared with you',
		checked: false,
		onSelect: () => {},
	},
	{ label: 'Show archived', toggled: true, separator: true, keepOpen: true, onSelect: () => {} },
]

export function Gallery() {
	const [look, setLook] = createSignal(lookFromUrl())
	const [viewMode, setViewMode] = createSignal('list')
	const [folder, setFolder] = createSignal('inbox')
	const [dialogOpen, setDialogOpen] = createSignal(false)
	const changeLook = (next: ReturnType<typeof lookFromUrl>) => {
		applyLook(next)
		setLook(next)
	}
	applyLook(lookFromUrl())
	return (
		<>
			<Toolbar look={look()} onChange={changeLook} />
			<main class='gallery'>
				<Section name='button' title='Button'>
					<div class='gallery-row'>
						<Button variant='primary'>Save</Button>
						<Button>Cancel</Button>
						<Button variant='ghost'>
							<Icon name='plus' />
							Add page
						</Button>
						<Button variant='danger'>Delete</Button>
						<Button disabled>Disabled</Button>
						<Button variant='primary' disabled>
							Publish
						</Button>
						<Button variant='danger' disabled>
							Remove
						</Button>
					</div>
					<div class='gallery-row'>
						<Button variant='primary' size='sm'>
							Save
						</Button>
						<Button size='sm'>Cancel</Button>
						<Button size='sm' variant='ghost'>
							<Icon name='more-horizontal' />
							More
						</Button>
					</div>
					<div class='gallery-row'>
						<IconButton icon='search' label='Search' shortcut='Mod+K' variant='ghost' />
						<IconButton
							icon='inbox'
							label='Inbox, 3 unread'
							variant='ghost'
							badge={<span class='gallery-dot' />}
						/>
						<Badge tone='accent' class='gallery-peer' title='On the desk PC'>
							desk
						</Badge>
					</div>
				</Section>
				<Section name='icon' title='Icon'>
					<ul class='gallery-icons'>
						<For each={iconNames()}>
							{(name) => (
								<li>
									<Icon name={name} />
									<span>{name}</span>
								</li>
							)}
						</For>
					</ul>
				</Section>
				<Section name='tabs' title='Tabs'>
					<TabsStory />
				</Section>
				<Section name='split-button' title='Split button'>
					<div class='gallery-row'>
						<SplitButton
							icon='document-plus'
							label='New page'
							menuLabel='More page types'
							items={PAGE_KINDS}
							onClick={() => {}}
						/>
						<SplitButton
							size='sm'
							icon='document-plus'
							label='New'
							menuLabel='More page types, small'
							items={PAGE_KINDS}
							onClick={() => {}}
						/>
						<SplitButton
							variant='primary'
							icon='document-plus'
							label='New page'
							menuLabel='More page types, primary'
							items={PAGE_KINDS}
							onClick={() => {}}
						/>
						<SplitButton
							disabled
							icon='document-plus'
							label='Read only'
							menuLabel='More page types, read only'
							items={PAGE_KINDS}
							onClick={() => {}}
						/>
					</div>
				</Section>
				<Section name='listbox' title='Listbox'>
					<div class='gallery-narrow'>
						<Listbox
							label='Folder'
							options={OPTIONS}
							value={folder()}
							onChange={setFolder}
						/>
					</div>
				</Section>
				<Section name='palette' title='Command palette'>
					<div class='gallery-narrow'>
						<CommandPalette
							label='Commands'
							placeholder='Type a command'
							commands={COMMANDS}
						/>
					</div>
				</Section>
				<Section name='settings-search' title='Settings search'>
					<SettingsSearchStory />
				</Section>
				<Section name='overlays' title='Menu, popover, tooltip, and dialog'>
					<div class='gallery-row'>
						<Menu
							label='Page actions'
							items={[
								{ label: 'Rename', icon: 'write', onSelect: () => {} },
								{ label: 'Duplicate', icon: 'copy', onSelect: () => {} },
								{ label: 'Move to', icon: 'folder', items: FOLDERS },
								{
									label: 'Move to archive',
									icon: 'archive',
									disabled: true,
									title: 'The archive is read only',
									onSelect: () => {},
								},
								{
									label: 'Delete',
									icon: 'trash',
									danger: true,
									separator: true,
									onSelect: () => {},
								},
							]}
							trigger={(trigger) => (
								<Button {...trigger}>
									Page actions
									<Icon name='chevron-down' />
								</Button>
							)}
						/>
						<Menu
							label='Workspaces'
							items={WORKSPACES}
							footer='Switching keeps this page open'
							trigger={(trigger) => (
								<Button {...trigger} icon='folder'>
									Workspaces
									<Icon name='chevron-down' />
								</Button>
							)}
						/>
						<Menu
							id='gallery-view-menu'
							label='View'
							items={[
								{
									id: 'gallery-view-mode',
									label: 'Sidebar',
									icon: 'sidebar',
									control: () => (
										<SegmentedControl
											label='Sidebar'
											value={viewMode()}
											onChange={setViewMode}
											options={[
												{
													value: 'list',
													label: 'List',
													icon: 'rows-2',
													iconOnly: true,
												},
												{
													value: 'projects',
													label: 'By project',
													icon: 'folder',
													iconOnly: true,
												},
											]}
										/>
									),
								},
								{
									id: 'gallery-open-history',
									label: 'Finished chats',
									icon: 'archive',
									separator: true,
									onSelect: () => {},
								},
								{ label: 'Statistics', icon: 'chart-column', onSelect: () => {} },
							]}
							trigger={(trigger) => (
								<Button {...trigger}>
									View
									<Icon name='chevron-down' />
								</Button>
							)}
						/>
						<Popover
							label='Share'
							trigger={(trigger) => <Button {...trigger}>Share</Button>}
						>
							<div class='gallery-popover'>
								<p class='gallery-text'>Anyone with the link can read this page.</p>
								<Button size='sm' variant='primary'>
									Copy link
								</Button>
							</div>
						</Popover>
						<Tooltip content='Add to favourites'>
							{(trigger) => (
								<Button {...trigger} variant='ghost' aria-label='Favourite'>
									<Icon name='star' />
								</Button>
							)}
						</Tooltip>
						<Tooltip
							placement='bottom-start'
							content={() => (
								<>
									<span class='vds-tooltip__muted'>Home / Plans / </span>
									<strong>Weekly plan</strong>
								</>
							)}
						>
							{(trigger) => (
								<Button {...trigger} variant='ghost' icon='calendar'>
									Weekly plan
								</Button>
							)}
						</Tooltip>
						<Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
					</div>
					<Dialog
						title='Delete this page?'
						closeLabel='Close'
						description='It moves to the bin, where it stays for 30 days.'
						open={dialogOpen()}
						onOpenChange={setDialogOpen}
					>
						<div class='gallery-actions'>
							<Button onClick={() => setDialogOpen(false)}>Cancel</Button>
							<Button variant='danger' onClick={() => setDialogOpen(false)}>
								Delete
							</Button>
						</div>
					</Dialog>
				</Section>
				<Section name='empty-state' title='Empty, error, and loading states'>
					<div class='gallery-row gallery-states'>
						<EmptyState
							icon='inbox'
							title='No chats yet'
							description='Start one and it shows here.'
						/>
						<EmptyState
							kind='error'
							title='The chats did not load'
							description='The server did not answer.'
							details='GET /api/sessions 502 Bad Gateway'
							onRetry={() => {}}
						/>
						<EmptyState
							kind='loading'
							title='Loading chats'
							slowAfter={2000}
							onRetry={() => {}}
						/>
					</div>
				</Section>
				<Section name='editor-list' title='Editor list'>
					<EditorListStory dark={isDark(look())} />
				</Section>
			</main>
		</>
	)
}

function Section(props: { children: JSX.Element; name: string; title: string }) {
	return (
		<section
			class='gallery-section'
			data-component={props.name}
			aria-labelledby={`${props.name}-title`}
		>
			<h2 id={`${props.name}-title`}>{props.title}</h2>
			{props.children}
		</section>
	)
}
