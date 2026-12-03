import { type ReactNode, useEffect, useRef } from 'react'
import { rovingToolbar } from '../core/toolbar.js'

export type ToolbarProps = {
	/** The trailing actions, an overflow menu's trigger last. */
	children?: ReactNode
	className?: string
	/** Names the toolbar for assistive technology. */
	label: string
	/** Before the title, such as a back or a sidebar button. */
	leading?: ReactNode
	/** Beside the title in muted text, such as what kind of page it is. */
	subtitle?: string
	title?: string
	/** Before the title, such as `Breadcrumbs` leading to the page. */
	trail?: ReactNode
}

/**
 * A page's header bar: leading controls, a title, and trailing actions. It is one tab stop, and arrow keys, Home,
 * and End move between its controls, as in the WAI-ARIA toolbar pattern.
 */
export function Toolbar({
	children,
	className,
	label,
	leading,
	subtitle,
	title,
	trail,
}: ToolbarProps) {
	const root = useRef<HTMLDivElement>(null)
	useEffect(() => (root.current ? rovingToolbar(root.current) : undefined), [])
	return (
		<div
			ref={root}
			className={className ? `vds-toolbar ${className}` : 'vds-toolbar'}
			role='toolbar'
			aria-label={label}
		>
			{leading ? <div className='vds-toolbar__leading'>{leading}</div> : null}
			<div className='vds-toolbar__title'>
				{trail}
				{title ? <h1 className='vds-toolbar__heading'>{title}</h1> : null}
				{subtitle ? <span className='vds-toolbar__subtitle'>{subtitle}</span> : null}
			</div>
			<div className='vds-toolbar__actions'>{children}</div>
		</div>
	)
}
