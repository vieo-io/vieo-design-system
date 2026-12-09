/** Both bindings draw these pills from their tests' matching `PILLS`, so the stylesheet styles them the same. */
export const PILLS_SHAPE = [
	'div.vds-tabs.vds-tabs--pills',
	'div.vds-tabs__bar',
	'div.vds-tabs__list[role=tablist][aria-label=Open pages]',
	'button.vds-tabs__tab.vds-tabs__tab--pinned[role=tab][aria-selected=false][tabindex=-1][title=Tracker][type=button]',
	'span.vds-tabs__icon',
	'svg.vds-icon[aria-hidden=true]',
	'path',
	'span.vds-tabs__label.vds-tabs__label--hidden',
	'button.vds-tabs__tab[role=tab][aria-selected=true][tabindex=0][title=Presents][type=button]',
	'span.vds-tabs__icon',
	'svg.vds-icon[aria-hidden=true]',
	'path',
	'span.vds-tabs__label',
	'span.vds-tabs__close[aria-hidden=true]',
	'svg.vds-icon[aria-hidden=true]',
	'path',
	'button.vds-tabs__tab.vds-tabs__tab--preview[role=tab][aria-selected=false][tabindex=-1][title=Recipes][type=button]',
	'span.vds-tabs__label',
	'span.vds-tabs__close[aria-hidden=true]',
	'svg.vds-icon[aria-hidden=true]',
	'path',
]

/** Both bindings draw this small primary split button, apart from the attributes each one's menu adds to the caret. */
export const SPLIT_SHAPE = [
	'span.vds-split-button.vds-split-button--sm.vds-split-button--primary.sidebar-new',
	'button.vds-split-button__main[type=button]',
	'span.vds-split-button__icon',
	'svg.vds-icon[aria-hidden=true]',
	'path',
	'button.vds-split-button__caret[aria-label=More page types][type=button]',
	'svg.vds-icon[aria-hidden=true]',
	'path',
]

/** Both bindings draw this settings search holding "text", over the settings in their tests' `ITEMS`. */
export const SETTINGS_SEARCH_SHAPE = [
	'div.vds-settings-search',
	'input.vds-settings-search__box[role=combobox][aria-label=Search settings][type=search]',
	'div.vds-settings-search__results[role=listbox]',
	'div.vds-settings-search__result[role=option][aria-selected=true]',
	'span.vds-settings-search__title',
	'span.vds-settings-search__section',
	'div.vds-settings-search__result[role=option][aria-selected=false]',
	'span.vds-settings-search__title',
	'span.vds-settings-search__section',
]

/** Both bindings draw this card offering the server's update. */
export const UPDATE_CARD_SHAPE = [
	'div.vieo-update-notice[role=status]',
	'span',
	'a',
	'button.primary.vieo-update-action[type=button]',
	'button.vieo-update-not-now[aria-label=Not now][title=Not now][type=button]',
	'svg[aria-hidden=true]',
	'path',
]

/** `root` and each element under it, as its tag, its classes, and those of its attributes that both bindings set alike. */
export function shapeOf(root: Element): string[] {
	return [root, ...root.querySelectorAll('*')].map(describe)
}

function describe(element: Element): string {
	const classes = [...element.classList].map((name) => `.${name}`).join('')
	const attributes = [
		'role',
		'aria-selected',
		'aria-hidden',
		'aria-label',
		'tabindex',
		'title',
		'type',
	]
		.filter((name) => element.hasAttribute(name))
		.map((name) => `[${name}=${element.getAttribute(name)}]`)
		.join('')
	return `${element.tagName.toLowerCase()}${classes}${attributes}`
}
