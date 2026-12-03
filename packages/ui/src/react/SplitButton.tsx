import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { type SplitButtonLook, splitButtonClass } from '../core/splitButton.js'
import { Icon } from './Icon.js'

export type SplitButtonProps = SplitButtonLook & {
	className?: string
	disabled?: boolean
	/** Before the label. */
	icon?: ReactNode
	/** Says what a plain press does, such as "New page". */
	label: string
	/**
	 * Wraps the caret in the app's own menu, which opens from it. The caret is a plain `button`, so a menu library's
	 * trigger can take it as its child and add its props and ref.
	 */
	menu: (caret: ReactElement<ComponentProps<'button'>>) => ReactNode
	/** Names the caret, such as "More page types". */
	menuLabel: string
	onClick: () => void
}

/** A button whose main part does the usual thing, with a narrow caret beside it opening a menu of the rest. */
export function SplitButton({
	className,
	disabled,
	icon,
	label,
	menu,
	menuLabel,
	onClick,
	size,
	variant,
}: SplitButtonProps) {
	return (
		<span className={splitButtonClass({ size, variant }, className)}>
			<button
				type='button'
				className='vds-split-button__main'
				disabled={disabled}
				onClick={onClick}
			>
				{icon ? <span className='vds-split-button__icon'>{icon}</span> : null}
				{label}
			</button>
			{menu(
				<button
					type='button'
					className='vds-split-button__caret'
					aria-label={menuLabel}
					disabled={disabled}
				>
					<Icon name='chevron-down' />
				</button>,
			)}
		</span>
	)
}
