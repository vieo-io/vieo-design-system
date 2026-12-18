import { type JSX, render } from '@solidjs/web'

/**
 * Renders a Solid page into `root` in place of what it holds, such as the loading skeleton.
 * Solid's `render` alone appends.
 */
export function mountSolid(root: HTMLElement, page: () => JSX.Element): () => void {
	root.replaceChildren()
	return render(page, root)
}
