import { Dynamic, For, type JSX, Show } from '@solidjs/web'
import { type CrumbBase, crumbElement } from '../core/breadcrumbs'

export type BreadcrumbItem = CrumbBase & {
	/** Before the label, such as an avatar or an icon. */
	leading?: JSX.Element
	/** After the label, such as a mark saying what kind of page it is. */
	trailing?: JSX.Element
}

export type BreadcrumbsProps = {
	class?: string
	id?: string
	/** The last item is the current page. */
	items: BreadcrumbItem[]
	/** Names the trail for assistive technology. */
	label: string
	/** The trail's first item, before the crumbs, such as an app's own Home button. */
	start?: JSX.Element
}

/** A trail of pages leading to the current one. The current one is cut short first when the trail runs out of room. */
export function Breadcrumbs(props: BreadcrumbsProps) {
	const isCurrent = (index: number) => index === props.items.length - 1
	return (
		<nav class={['vds-breadcrumbs', props.class]} id={props.id} aria-label={props.label}>
			<ol class='vds-breadcrumbs__list'>
				<Show when={props.start}>
					<li class='vds-breadcrumbs__item'>{props.start}</li>
				</Show>
				<For each={props.items}>
					{(item, index) => (
						<li
							class={[
								'vds-breadcrumbs__item',
								{ 'vds-breadcrumbs__item--current': isCurrent(index()) },
							]}
						>
							<Show when={index() > 0 || props.start}>
								<span class='vds-breadcrumbs__separator' aria-hidden='true'>
									/
								</span>
							</Show>
							<Crumb item={item} current={isCurrent(index())} />
						</li>
					)}
				</For>
			</ol>
		</nav>
	)
}

function Crumb(props: { current: boolean; item: BreadcrumbItem }) {
	return (
		<Dynamic
			component={crumbElement(props.item)}
			class='vds-breadcrumbs__crumb'
			id={props.item.id}
			href={props.item.href}
			type={crumbElement(props.item) === 'button' ? 'button' : undefined}
			title={props.item.title ?? props.item.label}
			aria-label={props.item.iconOnly ? props.item.label : undefined}
			aria-current={props.current ? 'page' : undefined}
			onClick={props.item.onSelect}
		>
			<Show when={props.item.leading}>
				<span class='vds-breadcrumbs__leading'>{props.item.leading}</span>
			</Show>
			<Show when={!props.item.iconOnly}>
				<span class='vds-breadcrumbs__label'>{props.item.label}</span>
			</Show>
			<Show when={props.item.trailing}>
				<span class='vds-breadcrumbs__trailing'>{props.item.trailing}</span>
			</Show>
		</Dynamic>
	)
}
