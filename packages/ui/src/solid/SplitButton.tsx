import { Show } from '@solidjs/web'
import { type SplitButtonLook, splitButtonClass } from '../core/splitButton'
import { Icon, type IconName } from './Icon'
import { Menu, type MenuItem } from './Menu'

export type SplitButtonProps = SplitButtonLook & {
	class?: string
	disabled?: boolean
	/** Before the label. */
	icon?: IconName
	/** The caret's menu: the other things the button can do. */
	items: MenuItem[]
	/** Says what a plain press does, such as "New page". */
	label: string
	/** Names the caret and its menu, such as "More page types". */
	menuLabel: string
	onClick: () => void
}

/** A button whose main part does the usual thing, with a narrow caret beside it opening a menu of the rest. */
export function SplitButton(props: SplitButtonProps) {
	return (
		<span class={splitButtonClass(props, props.class)}>
			<button
				type='button'
				class='vds-split-button__main'
				disabled={props.disabled}
				onClick={() => props.onClick()}
			>
				<Show when={props.icon}>
					{(name) => (
						<span class='vds-split-button__icon'>
							<Icon name={name()} />
						</span>
					)}
				</Show>
				{props.label}
			</button>
			<Menu
				label={props.menuLabel}
				items={props.items}
				placement='bottom-end'
				trigger={(trigger) => (
					<button
						{...trigger}
						type='button'
						class='vds-split-button__caret'
						aria-label={props.menuLabel}
						disabled={props.disabled}
					>
						<Icon name='chevron-down' />
					</button>
				)}
			/>
		</span>
	)
}
