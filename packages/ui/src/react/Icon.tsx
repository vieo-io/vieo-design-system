import { PATHS } from '../core/paths.js'

/**
 * An inline SVG icon in `currentColor`, hidden from assistive technology, as the Solid `Icon` draws it. Its size is
 * `--vds-icon-size`, or else `--icon-size`.
 */
export function Icon({ name }: { name: keyof typeof PATHS }) {
	return (
		<svg
			className='vds-icon'
			viewBox='0 0 24 24'
			fill='none'
			stroke='currentColor'
			strokeWidth='1.7'
			strokeLinecap='round'
			strokeLinejoin='round'
			aria-hidden='true'
		>
			<path d={PATHS[name]} />
		</svg>
	)
}
