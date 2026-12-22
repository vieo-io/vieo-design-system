import { createPresence } from '@solid-primitives/presence'
import { For, Show } from '@solidjs/web'
import { createEffect, createStore, onSettled } from 'solid-js'
import { Button } from './Button'
import { Icon } from './Icon'

export type ToastKind = 'info' | 'success' | 'error'

export type ToastOptions = {
	action?: { label: string; onAction: () => void }
	/** Milliseconds before it goes. Defaults to 4 seconds, or 8 with an action. */
	duration?: number
	/** On the toast's element, for a page or a test to find it by. */
	id?: string
	/** A toast with the same key replaces the one already showing, and `dismissToast` takes it. */
	key?: string
	kind?: ToastKind
	/** Stays until it's dismissed or its action runs. */
	pinned?: boolean
}

type Entry = Omit<ToastOptions, 'id'> & {
	elementId?: string
	id: number
	leaving: boolean
	message: string
}

const ACTION_DURATION_MS = 8000

const DEFAULT_DURATION_MS = 4000

/** How long a toast takes to fade out, and so how long it stays in the list after it's dismissed. */
const EXIT_MS = 160

const ICONS = { info: 'info', success: 'check', error: 'alert' } as const

const [toasts, setToasts] = createStore<{ list: Entry[] }>({ list: [] })

let nextId = 1

/** Removes a toast, by the id `toast` returned or by its `key`, fading it out first. */
export function dismissToast(idOrKey: number | string): void {
	const matches = (item: Entry) =>
		typeof idOrKey === 'number' ? item.id === idOrKey : item.key === idOrKey
	setToasts((state) => {
		for (const entry of state.list) if (matches(entry)) entry.leaving = true
	})
	setTimeout(() => {
		setToasts((state) => {
			state.list = state.list.filter((item) => !(matches(item) && item.leaving))
		})
	}, EXIT_MS)
}

/** Shows a message in the Toaster and returns its id. It never takes focus. */
export function toast(message: string, options: ToastOptions = {}): number {
	const id = nextId++
	setToasts((state) => {
		const kept = options.key
			? state.list.filter((item) => item.key !== options.key)
			: state.list
		const { id: elementId, ...rest } = options
		state.list = [...kept, { ...rest, elementId, id, leaving: false, message }]
	})
	return id
}

/**
 * Where toasts appear: a polite live region in the corner, newest last. Mount one near the root.
 * Hovering or focusing a toast pauses its timer.
 */
export function Toaster() {
	onSettled(
		() => () =>
			setToasts((state) => {
				state.list = []
			}),
	)
	return (
		<section class='vds-toaster' aria-label='Notifications' aria-live='polite'>
			<For each={toasts.list}>{(entry) => <ToastItem entry={entry} />}</For>
		</section>
	)
}

function ToastItem(props: { entry: Entry }) {
	const presence = createPresence(() => (props.entry.leaving ? undefined : props.entry), {
		transitionDuration: EXIT_MS,
		initialEnter: true,
	})
	let remaining = 0
	let startedAt = 0
	let timer: ReturnType<typeof setTimeout> | undefined
	let hovered = false
	let focused = false
	const start = (id: number) => {
		clearTimeout(timer)
		startedAt = Date.now()
		timer = setTimeout(() => dismissToast(id), remaining)
	}
	const resume = () => {
		if (hovered || focused || props.entry.pinned || props.entry.leaving) return
		start(props.entry.id)
	}
	const pause = () => {
		if (timer === undefined) return
		clearTimeout(timer)
		timer = undefined
		remaining -= Date.now() - startedAt
	}
	createEffect(
		() => ({
			id: props.entry.id,
			duration:
				props.entry.duration ??
				(props.entry.action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS),
			timed: !props.entry.pinned && !props.entry.leaving,
		}),
		({ id, duration, timed }) => {
			remaining = duration
			if (timed) start(id)
			return () => clearTimeout(timer)
		},
	)
	return (
		<Show when={presence.isMounted()}>
			<div
				id={props.entry.elementId}
				role='status'
				class={[
					'vds-toast',
					`vds-toast--${props.entry.kind ?? 'info'}`,
					{ 'vds-toast--visible': presence.isVisible() },
				]}
				onPointerEnter={() => {
					hovered = true
					pause()
				}}
				onPointerLeave={() => {
					hovered = false
					resume()
				}}
				onFocusIn={() => {
					focused = true
					pause()
				}}
				onFocusOut={(event) => {
					if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
					focused = false
					resume()
				}}
			>
				<Show when={props.entry.kind && props.entry.kind !== 'info'}>
					<Icon name={ICONS[props.entry.kind ?? 'info']} class='vds-toast__icon' />
				</Show>
				<span class='vds-toast__message'>{props.entry.message}</span>
				<Show when={props.entry.action}>
					{(action) => (
						<Button
							variant='ghost'
							size='sm'
							onClick={() => {
								action().onAction()
								dismissToast(props.entry.id)
							}}
						>
							{action().label}
						</Button>
					)}
				</Show>
				<Button
					variant='ghost'
					size='sm'
					class='vds-toast__dismiss'
					aria-label='Dismiss'
					onClick={() => dismissToast(props.entry.id)}
				>
					<Icon name='close' size='var(--icon-size-sm)' />
				</Button>
			</div>
		</Show>
	)
}
