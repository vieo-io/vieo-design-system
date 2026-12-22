import { createSignal } from 'solid-js'

export type ResizerProps = {
	class?: string
	id?: string
	/** Names what it resizes, for assistive technology. */
	label: string
	max: number
	min: number
	onChange: (value: number) => void
	/** Called with the value a drag ended on, and after each key step or reset, for an app that saves it once. */
	onCommit?: (value: number) => void
	/** Called on a double-click in place of setting `reset`, for an app whose reset is no value at all. */
	onReset?: () => void
	/**
	 * How many pixels of drag move the value by one, for a value in another unit, such as a percentage of the panes.
	 * With it, a drag's value isn't rounded. Defaults to 1, in whole pixels.
	 */
	pixelsPerUnit?: number
	/** The value a double-click goes back to. */
	reset?: number
	/** How far an arrow key moves the value. Defaults to 16. */
	step?: number
	title?: string
	value: number
	/** Says the value in words, such as `256 pixels`, where the number alone is unclear. */
	valueText?: (value: number) => string
}

const STEP = 16

/**
 * A drag handle between two panes, as a focusable separator. Arrow keys step it, Home and End reach its limits,
 * and a double-click resets it. It has `data-dragging` while a drag is on.
 */
export function Resizer(props: ResizerProps) {
	const [dragging, setDragging] = createSignal(false)
	const clamp = (value: number) => {
		const within = Math.min(props.max, Math.max(props.min, value))
		return props.pixelsPerUnit === undefined ? Math.round(within) : within
	}
	const set = (value: number) => {
		props.onChange(value)
		props.onCommit?.(value)
	}
	const onKeyDown = (event: KeyboardEvent) => {
		const step = props.step ?? STEP
		const next = {
			ArrowLeft: props.value - step,
			ArrowDown: props.value - step,
			ArrowRight: props.value + step,
			ArrowUp: props.value + step,
			Home: props.min,
			End: props.max,
		}[event.key]
		if (next === undefined) return
		event.preventDefault()
		set(clamp(next))
	}
	const onDblClick = () => {
		if (props.onReset) props.onReset()
		else if (props.reset !== undefined) set(clamp(props.reset))
	}
	const onPointerDown = (event: PointerEvent) => {
		if (event.button !== 0) return
		event.preventDefault()
		const handle = event.currentTarget as HTMLElement
		const [startX, startValue] = [event.clientX, props.value]
		const perUnit = props.pixelsPerUnit ?? 1
		let value = startValue
		handle.setPointerCapture(event.pointerId)
		setDragging(true)
		const onMove = (move: PointerEvent) => {
			value = clamp(startValue + (move.clientX - startX) / perUnit)
			props.onChange(value)
		}
		const onUp = () => {
			handle.removeEventListener('pointermove', onMove)
			handle.removeEventListener('pointerup', onUp)
			handle.removeEventListener('pointercancel', onUp)
			setDragging(false)
			if (value !== startValue) props.onCommit?.(value)
		}
		handle.addEventListener('pointermove', onMove)
		handle.addEventListener('pointerup', onUp)
		handle.addEventListener('pointercancel', onUp)
	}
	return (
		// biome-ignore lint/a11y/useSemanticElements: a window splitter is a separator with a value and a tab stop, which an <hr> doesn't announce.
		<div
			id={props.id}
			class={['vds-resizer', props.class]}
			role='separator'
			title={props.title}
			aria-label={props.label}
			aria-orientation='vertical'
			aria-valuenow={props.value}
			aria-valuemin={props.min}
			aria-valuemax={props.max}
			aria-valuetext={props.valueText?.(props.value)}
			data-dragging={dragging() ? '' : undefined}
			tabindex='0'
			onKeyDown={onKeyDown}
			onPointerDown={onPointerDown}
			onDblClick={onDblClick}
		/>
	)
}
