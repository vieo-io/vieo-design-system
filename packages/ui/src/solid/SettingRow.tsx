import { type JSX, Show } from '@solidjs/web'
import { createUniqueId } from 'solid-js'
import { useSettingTarget } from './settingsSearch'

/** What the row's control must carry so the row's label and hint name and describe it. */
export type SettingControlProps = {
	'aria-describedby'?: string
	'aria-labelledby': string
	/** Lets a click on the label reach the control, as a native label's does. */
	id: string
}

export type SettingRowProps = {
	children: (props: SettingControlProps) => JSX.Element
	hint?: string
	/** Drawn after the label, such as a button that opens an explanation. It is no part of the control's name. */
	info?: JSX.Element
	label: string
	/** Puts the control under the label rather than beside it, for a wide control such as a text field. */
	stacked?: boolean
	/** The setting's id, which a settings search opens the row at. */
	target?: string
}

/** A setting: its label and hint on the left, its control on the right, wrapping when the row is narrow. */
export function SettingRow(props: SettingRowProps) {
	const id = createUniqueId()
	const anchor = useSettingTarget(() => props.target ?? '')
	return (
		<div
			ref={anchor.ref}
			id={props.target ? anchor.id : undefined}
			tabindex={props.target ? anchor.tabindex : undefined}
			class={['vds-setting', { 'vds-setting--stacked': props.stacked }]}
		>
			<div class='vds-setting__text'>
				<span class='vds-setting__heading'>
					<label id={`${id}-label`} for={`${id}-control`} class='vds-setting__label'>
						{props.label}
					</label>
					{props.info}
				</span>
				<Show when={props.hint}>
					<span id={`${id}-hint`} class='vds-setting__hint'>
						{props.hint}
					</span>
				</Show>
			</div>
			<div class='vds-setting__control'>
				{props.children({
					'aria-labelledby': `${id}-label`,
					id: `${id}-control`,
					get 'aria-describedby'() {
						return props.hint ? `${id}-hint` : undefined
					},
				})}
			</div>
		</div>
	)
}
