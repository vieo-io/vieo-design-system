import { LUCIDE_PATHS } from '../../src/core/lucidePaths'
import { OWN_PATHS } from '../../src/core/paths'

test("ui's own icons and those taken from lucide share no name", () => {
	expect(Object.keys(LUCIDE_PATHS).filter((name) => name in OWN_PATHS)).toEqual([])
})
