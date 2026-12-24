import { For, Show } from '@solidjs/web'
import { aria } from '../core/aria'
import { first, moveFor, rows } from '../core/roving'
import { Icon, type IconName } from './Icon'
import { Tooltip } from './Tooltip'
import type { TriggerProps } from './trigger'

export type SegmentedControlProps = {
	class?: string
	id?: string
	/** Names the group for assistive technology. */
	label: string
	onChange: (value: string) => void
	options: SegmentedOption[]
	value: string
}

export type SegmentedOption = {
	/** How many things the option holds, drawn muted after the label. An `iconOnly` option leaves it out. */
	count?: number
	/** A second, smaller line under the label, such as what the option inherits. */
	detail?: string
	disabled?: boolean
	icon?: IconName
	/** Draws the icon alone, with the label as the option's accessible name and its tooltip. */
	iconOnly?: boolean
	label: string
	/** Colours the option while it is chosen. */
	tone?: 'success' | 'danger'
	value: string
}

/**
 * A row of mutually exclusive options, as a radio group. The chosen option is the one tab stop, and
 * arrow keys, Home, and End choose the next enabled option as they move.
 */
export function SegmentedControl(props: SegmentedControlProps) {
	let group: HTMLDivElement | undefined
	const tabStop = () => {
		const chosen = props.options.findIndex(
			(option) => option.value === props.value && !option.disabled,
		)
		return chosen >= 0 ? chosen : first(props.options)
	}
	const onKeyDown = (event: KeyboardEvent) => {
		const from = props.options.findIndex((option) => option.value === props.value)
		const move =
			moveFor(event.key, props.options, from, 'horizontal') ??
			moveFor(event.key, props.options, from, 'vertical')
		const option = move === undefined ? undefined : props.options[move]
		if (move === undefined || !option) return
		event.preventDefault()
		rows(group, 'radio')[move]?.focus()
		if (option.value !== props.value) props.onChange(option.value)
	}
	return (
		<div
			ref={group}
			id={props.id}
			class={['vds-segmented', props.class]}
			role='radiogroup'
			aria-label={props.label}
			onKeyDown={onKeyDown}
		>
			<For each={props.options}>
				{(option, index) => {
					const radio = (trigger?: TriggerProps) => (
						// biome-ignore lint/a11y/useSemanticElements: a segment is a button styled as one of a row, and the group handles the arrow keys.
						<button
							{...trigger}
							type='button'
							class={[
								'vds-segmented__option',
								{
									'vds-segmented__option--detail':
										Boolean(option.detail) && !option.iconOnly,
									'vds-segmented__option--icon': option.iconOnly,
								},
							]}
							data-tone={option.tone}
							role='radio'
							aria-checked={aria(option.value === props.value)}
							aria-label={option.iconOnly ? option.label : undefined}
							tabindex={index() === tabStop() ? '0' : '-1'}
							disabled={option.disabled}
							onClick={() => props.onChange(option.value)}
						>
							<Show when={option.icon}>
								{(name) => <Icon name={name()} size='var(--icon-size-sm)' />}
							</Show>
							<Show when={!option.iconOnly}>
								<Show when={option.detail} fallback={option.label}>
									<span class='vds-segmented__text'>
										{option.label}
										<span class='vds-segmented__detail'>{option.detail}</span>
									</span>
								</Show>
								<Show when={option.count !== undefined}>
									{' '}
									<span class='vds-segmented__count'>{option.count}</span>
								</Show>
							</Show>
						</button>
					)
					return (
						<Show when={option.iconOnly} fallback={radio()}>
							<Tooltip content={option.label} placement='bottom'>
								{radio}
							</Tooltip>
						</Show>
					)
				}}
			</For>
		</div>
	)
}
