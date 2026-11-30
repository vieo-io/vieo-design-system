import type { ReactNode } from 'react'
import { type CrumbBase, crumbElement } from '../core/breadcrumbs.js'

export type BreadcrumbItem = CrumbBase & {
	/** Before the label, such as an avatar or an icon. */
	leading?: ReactNode
	/** After the label, such as a mark saying what kind of page it is. */
	trailing?: ReactNode
}

export type BreadcrumbsProps = {
	className?: string
	id?: string
	/** The last item is the current page. */
	items: readonly BreadcrumbItem[]
	/** Names the trail for assistive technology. */
	label: string
	/** The trail's first item, before the crumbs, such as an app's own Home button. */
	start?: ReactNode
}

/** A trail of pages leading to the current one. The current one is cut short first when the trail runs out of room. */
export function Breadcrumbs({ className, id, items, label, start }: BreadcrumbsProps) {
	return (
		<nav
			className={className ? `vds-breadcrumbs ${className}` : 'vds-breadcrumbs'}
			id={id}
			aria-label={label}
		>
			<ol className='vds-breadcrumbs__list'>
				{start ? <li className='vds-breadcrumbs__item'>{start}</li> : null}
				{items.map((item, index) => {
					const current = index === items.length - 1
					return (
						<li
							// A trail can name the same page twice, so a crumb is keyed by its whole path.
							key={items
								.slice(0, index + 1)
								.map((crumb) => crumb.label)
								.join('\u0000')}
							className={
								current
									? 'vds-breadcrumbs__item vds-breadcrumbs__item--current'
									: 'vds-breadcrumbs__item'
							}
						>
							{index > 0 || start ? (
								<span className='vds-breadcrumbs__separator' aria-hidden='true'>
									/
								</span>
							) : null}
							<Crumb item={item} current={current} />
						</li>
					)
				})}
			</ol>
		</nav>
	)
}

function Crumb({ current, item }: { current: boolean; item: BreadcrumbItem }) {
	const Element = crumbElement(item)
	return (
		<Element
			className='vds-breadcrumbs__crumb'
			id={item.id}
			href={item.href}
			type={Element === 'button' ? 'button' : undefined}
			title={item.title ?? item.label}
			aria-current={current ? 'page' : undefined}
			onClick={item.onSelect}
		>
			{item.leading ? <span className='vds-breadcrumbs__leading'>{item.leading}</span> : null}
			<span
				className={
					item.iconOnly
						? 'vds-breadcrumbs__label vds-breadcrumbs__label--hidden'
						: 'vds-breadcrumbs__label'
				}
			>
				{item.label}
			</span>
			{item.trailing ? (
				<span className='vds-breadcrumbs__trailing'>{item.trailing}</span>
			) : null}
		</Element>
	)
}
