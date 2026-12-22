export type KbdProps = {
	/** Keys joined with `+`, such as `Mod+K`. */
	keys: string
}

/** A keyboard shortcut as the person's platform writes it. */
export function Kbd(props: KbdProps) {
	return <kbd class='vds-kbd'>{shortcutLabel(props.keys, isApple())}</kbd>
}

/** `Mod+Shift+K` as `⌘⇧K` on Apple platforms and `Ctrl+Shift+K` elsewhere. */
export function shortcutLabel(keys: string, apple: boolean): string {
	const names: Record<string, [string, string]> = {
		mod: ['⌘', 'Ctrl'],
		shift: ['⇧', 'Shift'],
		alt: ['⌥', 'Alt'],
		ctrl: ['⌃', 'Ctrl'],
	}
	const parts = keys
		.split('+')
		.map((key) => names[key.toLowerCase()]?.[apple ? 0 : 1] ?? keyName(key))
	return parts.join(apple ? '' : '+')
}

/** `Mod+Shift+K` as `aria-keyshortcuts` names it: `Meta+Shift+K` on Apple platforms and `Control+Shift+K` elsewhere. */
export function ariaKeys(keys: string, apple: boolean): string {
	const names: Record<string, string> = {
		mod: apple ? 'Meta' : 'Control',
		ctrl: 'Control',
		shift: 'Shift',
		alt: 'Alt',
	}
	return keys
		.split('+')
		.map((key) => names[key.toLowerCase()] ?? keyName(key))
		.join('+')
}

export function isApple(): boolean {
	return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
}

function keyName(key: string): string {
	return key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1)
}
