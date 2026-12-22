import type { Placement } from '@floating-ui/dom'
import { type JSX, Show } from '@solidjs/web'
import { omit } from 'solid-js'
import { Button, type ButtonProps } from './Button'
import type { IconName } from './Icon'
import { ariaKeys, isApple, Kbd } from './Kbd'
import { Tooltip } from './Tooltip'
import { mergeTriggers } from './trigger'

export type IconButtonProps = Omit<ButtonProps, 'children' | 'icon'> & {
	/** Drawn after the icon, such as an unread dot or a count. The label says what it means, since it isn't read. */
	badge?: JSX.Element
	icon: IconName
	/** The button's name, read by assistive technology and shown in its tooltip. */
	label: string
	/** Keys joined with `+`, such as `Mod+K`, shown in the tooltip and set as `aria-keyshortcuts`. */
	shortcut?: string
	/** Shows the label beside the icon while the toolbar it sits in has room, for an icon that isn't clear alone. */
	showLabel?: boolean
	/** What the tooltip says, where it should say more than the name, such as a shortcut. Defaults to `label`. */
	tooltip?: string
	tooltipPlacement?: Placement
}

/**
 * A button drawn as an icon, with its label in a tooltip. It has no outline or fill until hovered, unless `variant`
 * names one. With `showLabel` the label shows beside the icon until the toolbar narrows, and the tooltip opens only
 * once it has gone. It can be another component's trigger, such as a `Menu`'s, and keeps its tooltip.
 */
export function IconButton(props: IconButtonProps) {
	const rest = omit(
		props,
		'badge',
		'class',
		'label',
		'shortcut',
		'showLabel',
		'tooltip',
		'tooltipPlacement',
	)
	let label: HTMLSpanElement | undefined
	const collapsed = () =>
		!label || getComputedStyle(label).getPropertyValue('--vds-collapsed').trim() === '1'
	return (
		<Tooltip
			content={
				props.shortcut === undefined
					? (props.tooltip ?? props.label)
					: () => (
							<>
								{props.tooltip ?? props.label}
								<Kbd keys={props.shortcut ?? ''} />
							</>
						)
			}
			placement={props.tooltipPlacement ?? 'bottom'}
			when={() => !props.showLabel || collapsed()}
		>
			{(trigger) => (
				<Button
					{...mergeTriggers(rest, trigger)}
					variant={props.variant ?? 'ghost'}
					class={[
						props.showLabel ? 'vds-button--collapse' : 'vds-button--icon',
						props.class,
					]}
					aria-label={props.showLabel ? undefined : props.label}
					aria-keyshortcuts={
						props.shortcut === undefined
							? undefined
							: ariaKeys(props.shortcut, isApple())
					}
				>
					<Show when={props.showLabel}>
						<span ref={label} class='vds-button__label'>
							{props.label}
						</span>
					</Show>
					{props.badge}
				</Button>
			)}
		</Tooltip>
	)
}
