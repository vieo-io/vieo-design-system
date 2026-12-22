import { type JSX, Show } from '@solidjs/web'
import { createEffect, createSignal, onSettled } from 'solid-js'
import { Button } from './Button'
import { Icon, type IconName } from './Icon'

export type EmptyStateProps = {
	/** An action, such as a button that makes the first item. */
	children?: JSX.Element
	class?: string
	description?: string
	/** Drawn as code under a Details disclosure, such as what the server answered. */
	details?: string
	/** Defaults to the kind's own: none for `empty`, `circle-alert` for `error`, a spinner for `loading`. */
	icon?: IconName
	/**
	 * `error` is announced as an alert. `loading` is a status that shows nothing for 300 ms, then a spinner, and after
	 * `slowAfter` says it is slow and offers `onRetry`. Defaults to `empty`.
	 */
	kind?: 'empty' | 'error' | 'loading'
	/** Draws a retry button, at once for `empty` and `error`, and once slow for `loading`. */
	onRetry?: () => void
	/** Defaults to "Try again". */
	retryLabel?: string
	/** Milliseconds before `loading` says it is slow. Defaults to 10 seconds. */
	slowAfter?: number
	title: string
}

/** Long enough that a quick load never flashes a spinner. */
const SHOW_AFTER_MS = 300

const SLOW_AFTER_MS = 10_000

const ROLES = { empty: undefined, error: 'alert', loading: 'status' } as const

/** What a list or page shows when it has nothing in it yet, couldn't load it, or is still loading it. */
export function EmptyState(props: EmptyStateProps) {
	const kind = () => props.kind ?? 'empty'
	return (
		<div
			class={[
				'vds-empty',
				{
					'vds-empty--error': kind() === 'error',
					'vds-empty--loading': kind() === 'loading',
				},
				props.class,
			]}
			role={ROLES[kind()]}
		>
			<Show
				when={kind() === 'loading'}
				fallback={
					<Content
						state={props}
						icon={props.icon ?? (kind() === 'error' ? 'circle-alert' : undefined)}
						retry={props.onRetry}
					/>
				}
			>
				<Loading state={props} />
			</Show>
		</div>
	)
}

function Loading(props: { state: EmptyStateProps }) {
	const [shown, setShown] = createSignal(false)
	const [slow, setSlow] = createSignal(false)
	const [tries, setTries] = createSignal(0)
	onSettled(() => {
		const timer = setTimeout(() => setShown(true), SHOW_AFTER_MS)
		return () => clearTimeout(timer)
	})
	createEffect(
		() => ({ tries: tries(), after: props.state.slowAfter ?? SLOW_AFTER_MS }),
		({ after }) => {
			const timer = setTimeout(() => setSlow(true), after)
			return () => clearTimeout(timer)
		},
	)
	const retry = () => {
		setSlow(false)
		setTries((count) => count + 1)
		props.state.onRetry?.()
	}
	return (
		<Show when={shown()}>
			<Content
				state={props.state}
				icon={props.state.icon ?? 'loader-circle'}
				spin={props.state.icon === undefined}
				note={slow() ? 'This is taking longer than usual.' : undefined}
				retry={slow() && props.state.onRetry ? retry : undefined}
			/>
		</Show>
	)
}

function Content(props: {
	icon: IconName | undefined
	note?: string
	retry: (() => void) | undefined
	spin?: boolean
	state: EmptyStateProps
}) {
	return (
		<>
			<Show when={props.icon}>
				{(name) => (
					<Icon
						name={name()}
						class={['vds-empty__icon', { 'vds-empty__icon--spin': props.spin }]}
						size='24px'
					/>
				)}
			</Show>
			<p class='vds-empty__title'>{props.state.title}</p>
			<Show when={props.state.description}>
				<p class='vds-empty__description'>{props.state.description}</p>
			</Show>
			<Show when={props.note}>
				<p class='vds-empty__description'>{props.note}</p>
			</Show>
			<Show when={props.state.details}>
				<details class='vds-empty__details'>
					<summary>Details</summary>
					<code>{props.state.details}</code>
				</details>
			</Show>
			<Show when={props.state.children || props.retry}>
				<div class='vds-empty__actions'>
					{props.state.children}
					<Show when={props.retry}>
						{(retry) => (
							<Button size='sm' icon='refresh' onClick={() => retry()()}>
								{props.state.retryLabel ?? 'Try again'}
							</Button>
						)}
					</Show>
				</div>
			</Show>
		</>
	)
}
