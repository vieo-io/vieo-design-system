import { splitButtonClass } from '../../src/core/splitButton'

it.each([
	['the default size and look', {}, undefined, 'vds-split-button'],
	['small', { size: 'sm' }, undefined, 'vds-split-button vds-split-button--sm'],
	['medium, named', { size: 'md' }, undefined, 'vds-split-button'],
	['primary', { variant: 'primary' }, undefined, 'vds-split-button vds-split-button--primary'],
	['secondary, named', { variant: 'secondary' }, undefined, 'vds-split-button'],
	[
		'with an app class',
		{ size: 'sm' },
		'sidebar-new',
		'vds-split-button vds-split-button--sm sidebar-new',
	],
] as const)('a split button takes its classes: %s', (_name, look, extra, expected) => {
	expect(splitButtonClass(look, extra)).toBe(expected)
})
