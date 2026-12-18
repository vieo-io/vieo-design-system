import { expect, it } from 'vitest'
import { mountSolid } from '../../src/solid/mountSolid'

it('a Solid page mounted into the root takes the place of the loading skeleton', () => {
	const root = document.createElement('div')
	root.innerHTML = '<div class="loading-shell">Loading</div>'
	document.body.append(root)

	const dispose = mountSolid(root, () => <main>Account</main>)

	expect(root.innerHTML).toBe('<main>Account</main>')
	dispose()
	root.remove()
})
