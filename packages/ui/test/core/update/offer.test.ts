import { expect, it } from 'vitest'
import { pickOffer } from '../../../src/core/update/offer'
import { status } from './testStatus'

const RESTART = { key: 'restart:0.2.31', node: 'Restart' }
const INSTALL = { key: 'install:0.2.31', node: 'Update the app' }
const STALE = '2026-11-20T10:00:00Z'

it.each([
	[
		'the app’s first offer',
		{ first: RESTART, last: INSTALL, server: status(), stale: STALE },
		'restart:0.2.31',
	],
	['the server’s update', { last: INSTALL, server: status(), stale: STALE }, 'server:0.2.32'],
	['a refresh', { last: INSTALL, server: null, stale: STALE }, 'refresh:2026-11-20T10:00:00Z'],
	['the app’s last offer', { last: INSTALL, server: null, stale: null }, 'install:0.2.31'],
])('offers %s first, keyed by what it offers', (_, given, key) => {
	expect(pickOffer(given)?.key).toBe(key)
})

it.each([
	['a refresh when the page is stale', STALE, 'refresh'],
	['nothing when it is not', null, undefined],
])('a server release the viewer may not start offers %s', (_, stale, kind) => {
	expect(pickOffer({ server: status({ mayStart: false }), stale })?.kind).toBe(kind)
})

it('an update already running shows for a viewer who may start one', () => {
	const running = status({ running: true, newer: false })
	expect(pickOffer({ server: running, stale: null })?.kind).toBe('server')
	expect(pickOffer({ server: { ...running, mayStart: false }, stale: null })).toBeNull()
})

it('a newer release with no version named offers no server update', () => {
	expect(pickOffer({ server: status({ latest: null }), stale: null })).toBeNull()
})

it('offers nothing when nothing is newer', () => {
	expect(pickOffer({ server: status({ newer: false }), stale: null })).toBeNull()
})
