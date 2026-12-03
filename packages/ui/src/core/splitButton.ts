export type SplitButtonLook = {
	size?: 'md' | 'sm'
	variant?: 'primary' | 'secondary'
}

export function splitButtonClass({ size, variant }: SplitButtonLook, extra?: string): string {
	return [
		'vds-split-button',
		size === 'sm' ? 'vds-split-button--sm' : '',
		variant === 'primary' ? 'vds-split-button--primary' : '',
		extra ?? '',
	]
		.filter(Boolean)
		.join(' ')
}
