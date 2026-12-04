import { Show } from '@solidjs/web'
import { type SplitButtonLook, splitButtonClass } from '../core/splitButton'
import { Icon, type IconName } from './Icon'
import { Menu, type MenuItem } from './Menu'
import { Tooltip } from './Tooltip'
import { mergeTriggers } from './trigger'

export type SplitButtonProps = SplitButtonLook & {
	class?: string
	disabled?: boolean
	/** Before the label. */
	icon?: IconName
	/** The caret's menu: the other things the button can do. */
	items: MenuItem[]
	/** Says what a plain press does, such as "New page". */
	label: string
	/** Names the caret and its menu, such as "More page types", and shows as the caret's tooltip. */
	menuLabel: string
	onClick: () => void
	/** Whether Escape and a choice in the menu put focus back on the caret. Defaults to true. */
	returnFocus?: boolean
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
				returnFocus={props.returnFocus}
				trigger={(trigger) => (
					<Tooltip content={props.menuLabel} placement='bottom'>
						{(tip) => (
							<button
								{...mergeTriggers(trigger, tip)}
								type='button'
								class='vds-split-button__caret'
								aria-label={props.menuLabel}
								disabled={props.disabled}
							>
								<Icon name='chevron-down' />
							</button>
						)}
					</Tooltip>
				)}
			/>
		</span>
	)
}
