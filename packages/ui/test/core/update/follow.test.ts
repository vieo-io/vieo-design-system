import { describe, expect, it, vi } from 'vitest'
import {
	FOLLOW_FOR_MS,
	followUpdate,
	type UpdateProgress,
	updateProgress,
} from '../../../src/core/update/follow'
import type { UpdateOutcome, UpdateSource, UpdateStatus } from '../../../src/core/update/types'
import { status } from './testStatus'

function outcome(change: Partial<UpdateOutcome>): UpdateOutcome {
	return { state: 'current', exit: 0, output: '', from: '0.2.31', to: '0.2.31', at: 5, ...change }
}

describe('updateProgress', () => {
	const before = status({ last: outcome({}) })

	it.each<[string, Partial<UpdateStatus>, UpdateProgress]>([
		['still running', { running: true }, { kind: 'waiting' }],
		[
			'a run still recording its outcome',
			{ last: outcome({ state: 'running', exit: null, at: 9 }) },
			{ kind: 'waiting' },
		],
		[
			'a server that reports no version',
			{ installed: null, running: true },
			{ kind: 'waiting' },
		],
		['the previous run, unchanged', { last: outcome({}) }, { kind: 'waiting' }],
		[
			'a replaced package before its restart',
			{ last: outcome({ state: 'replaced', at: 9, to: '0.2.32' }) },
			{ kind: 'waiting' },
		],
		['the restarted version', { installed: '0.2.32' }, { kind: 'updated', version: '0.2.32' }],
		[
			'the restarted version while the run that installed it finishes',
			{ installed: '0.2.32', running: true },
			{ kind: 'updated', version: '0.2.32' },
		],
		['a run that found nothing newer', { last: outcome({ at: 9 }) }, { kind: 'current' }],
		[
			'a failed run',
			{ last: outcome({ state: 'failed', exit: 100, output: 'E: no space', at: 9 }) },
			{ kind: 'failed', reason: 'E: no space' },
		],
		[
			'a failed run whose output runs to several lines, named by its last',
			{
				last: outcome({
					state: 'failed',
					exit: 100,
					output: 'Hit:1 https://example/deb stable InRelease\nE: Failed to fetch\n',
					at: 9,
				}),
			},
			{ kind: 'failed', reason: 'E: Failed to fetch' },
		],
		[
			'a failed run with no output',
			{ last: outcome({ state: 'failed', exit: 100, output: '', at: 9 }) },
			{ kind: 'failed', reason: 'exit 100' },
		],
		[
			'a failed run recorded at the same time as the run before it',
			{ last: outcome({ state: 'failed', exit: 1, at: 5 }) },
			{ kind: 'failed', reason: 'exit 1' },
		],
	])('%s', (_, now, progress) => {
		expect(updateProgress(before, status(now))).toEqual(progress)
	})
})

describe('followUpdate', () => {
	function server(answers: (UpdateStatus | Error)[]): UpdateSource {
		const read = vi.fn(async () => {
			const answer = answers.length > 1 ? answers.shift() : answers[0]
			if (answer instanceof Error || answer === undefined) throw answer
			return answer
		})
		return { read, start: vi.fn() }
	}

	it('follows a restart to the new version, saying each time the server is away', async () => {
		const away = vi.fn()
		const end = await followUpdate(
			server([
				status({ running: true }),
				new TypeError('Failed to fetch'),
				status({ installed: '0.2.32' }),
			]),
			status(),
			{ away, wait: async () => {} },
		)
		expect(end?.progress).toEqual({ kind: 'updated', version: '0.2.32' })
		expect(away).toHaveBeenCalledOnce()
	})

	it('gives up with null once the follow time has passed', async () => {
		let clock = 0
		const end = await followUpdate(server([status({ running: true })]), status(), {
			wait: async (ms) => {
				clock += ms
			},
			now: () => clock,
		})
		expect(end).toBeNull()
		expect(clock).toBeGreaterThanOrEqual(FOLLOW_FOR_MS)
	})
})
