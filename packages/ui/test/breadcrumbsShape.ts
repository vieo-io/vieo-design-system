/** Both bindings draw this trail from the same items, so the stylesheet styles them the same. */
export const TRAIL_SHAPE = [
	'nav#trail.vds-breadcrumbs.page-trail[aria-label=Where you are]',
	'ol.vds-breadcrumbs__list',
	'li.vds-breadcrumbs__item',
	'a.vds-breadcrumbs__crumb[href=/][title=Home]',
	'span.vds-breadcrumbs__label.vds-breadcrumbs__label--hidden',
	'li.vds-breadcrumbs__item',
	'span.vds-breadcrumbs__separator[aria-hidden=true]',
	'button.vds-breadcrumbs__crumb[title=Every note][type=button]',
	'span.vds-breadcrumbs__leading',
	'span.vds-breadcrumbs__label',
	'li.vds-breadcrumbs__item.vds-breadcrumbs__item--current',
	'span.vds-breadcrumbs__separator[aria-hidden=true]',
	'span#current.vds-breadcrumbs__crumb[aria-current=page][title=Release notes for the autumn]',
	'span.vds-breadcrumbs__label',
	'span.vds-breadcrumbs__trailing',
]

/** A trail with an app's own button in its first item, before the crumbs. */
export const START_SHAPE = [
	'nav.vds-breadcrumbs[aria-label=Trail]',
	'ol.vds-breadcrumbs__list',
	'li.vds-breadcrumbs__item',
	'button[aria-label=Home][type=button]',
	'li.vds-breadcrumbs__item.vds-breadcrumbs__item--current',
	'span.vds-breadcrumbs__separator[aria-hidden=true]',
	'span.vds-breadcrumbs__crumb[aria-current=page][title=Page]',
	'span.vds-breadcrumbs__label',
]

/** The trail's `nav` and each element under it, as its tag, id, classes, and the attributes a binding sets. */
export function shapeOf(nav: Element): string[] {
	return [nav, ...nav.querySelectorAll('*')].map(describe)
}

function describe(element: Element): string {
	const id = element.id ? `#${element.id}` : ''
	const classes = [...element.classList].map((name) => `.${name}`).join('')
	const attributes = ['aria-current', 'aria-hidden', 'aria-label', 'href', 'title', 'type']
		.filter((name) => element.hasAttribute(name))
		.map((name) => `[${name}=${element.getAttribute(name)}]`)
		.join('')
	return `${element.tagName.toLowerCase()}${id}${classes}${attributes}`
}
