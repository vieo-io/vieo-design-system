/** A crumb in a trail, apart from the marks each binding draws beside its label. */
export type CrumbBase = {
	/** Set on the crumb's element. */
	id?: string
	/** The crumb's name, and its accessible name when `iconOnly` hides it. */
	label: string
	/** Hides the label and shows `leading`, such as a Home icon. */
	iconOnly?: boolean
	/** The hover text. Defaults to the label, which an ellipsis may have cut short. */
	title?: string
} & ({ href: string; onSelect?: never } | { href?: never; onSelect?: () => void })

export function crumbElement(crumb: CrumbBase): 'a' | 'button' | 'span' {
	if (crumb.href !== undefined) return 'a'
	if (crumb.onSelect) return 'button'
	return 'span'
}
