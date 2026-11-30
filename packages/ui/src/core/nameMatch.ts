import { allowedSlips, slipClues, slipsFrom } from './slipsFrom.js'

/**
 * How a query matched a name: `slip` when a query word needed a typing slip, as `colection` does for `Collection`.
 * `initials` when each query word is the first letters of a run of three or more of the title's words, as `ci2` is for
 * `Christmas Ideas 2025`. `compound` otherwise, which includes words joined, split, or without accents: `hifi` finds
 * `Hi-Fi`, and `hi fi` finds `HiFi`.
 */
export type NameMatch = 'compound' | 'initials' | 'slip'

/**
 * A name's words, those words joined, where each starts in the joined form, and their first letters, as `nameWords`
 * splits it.
 */
export type NameWords = {
	words: string[]
	joined: string
	starts: number[]
	initials: string
}

/** Where a group of query words matched: from a word start, or a whole word by a slip. */
type Fit = { word: number; length: number; slip: boolean }

/** A name word's letters, compacted, each with the span of the name it came from. */
type Letter = { letter: string; from: number; to: number }

/** Whether a name word is within the slips a query word allows. */
type Near = (word: string, candidate: string) => boolean

/** The fewest letters read as initials, since nearly every long path holds any two in a row. */
const FEWEST_INITIALS = 3

/** How many names `keptNameWords` keeps split, enough for every name in a large workspace. */
const KEPT_NAMES = 50_000

/** Each name `keptNameWords` has split, since a search splits every name again for each keystroke. */
const SPLIT_NAMES = new Map<string, NameWords>()

/** Lower case, with accents dropped and only letters and digits kept. */
export function compact(text: string): string {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]/gu, '')
}

/**
 * Whether `word`, already compacted and three letters or more, is the first letters of a run of the words whose first
 * letters are `initials`.
 */
export function isInitials(word: string, initials: string): boolean {
	return initials.includes(word) && [...word].length >= FEWEST_INITIALS
}

/**
 * Matches each query word, or a run of them written together, from the start of a name word, or every query word as
 * initials, by `isInitials`.
 * Words may be joined or split across the match, so it can begin in one name word and end in the next.
 * A query word of 4 to 7 letters may be one edit from a name word, and one of 8 or more two, unless it has a digit.
 * Build it once per query and call it for each name.
 */
export function nameMatcher(query: string): (name: string | NameWords) => NameMatch | undefined {
	const asked = queryWords(query)
	const possible = nameCouldMatch(query)
	const near = slipsWithin()
	return (name) => {
		const split = typeof name === 'string' ? keptNameWords(name) : name
		if (asked.length && asked.every((word) => isInitials(word, split.initials)))
			return 'initials'
		if (!possible(split.joined)) return undefined
		const fits = fitQuery(asked, split, near)
		if (!fits) return undefined
		return fits.some((fit) => fit.slip) ? 'slip' : 'compound'
	}
}

/** `nameMatcher` for a single name. */
export function nameMatches(query: string, name: string): NameMatch | undefined {
	return nameMatcher(query)(name)
}

/** Where `query` matched `name`, as `[from, to)` offsets, or none when it does not match. */
export function nameMatchMarks(query: string, name: string): Array<[number, number]> {
	const letters = nameLetters(name)
	const fits = fitQuery(
		queryWords(query),
		splitName(letters.map((word) => word.map((letter) => letter.letter).join(''))),
		slipsWithin(),
	)
	if (!fits) return []
	const spans = fits
		.flatMap((fit) => {
			// A character can compact to several letters, as a Hangul syllable does to its jamo.
			let left = fit.length
			return letters
				.slice(fit.word)
				.flat()
				.filter((letter) => {
					const taken = left > 0
					left -= [...letter.letter].length
					return taken
				})
				.map((letter) => [letter.from, letter.to] as [number, number])
		})
		.sort((left, right) => left[0] - right[0])
	const marks: Array<[number, number]> = []
	for (const [from, to] of spans) {
		const last = marks.at(-1)
		if (last && from <= last[1]) last[1] = Math.max(last[1], to)
		else marks.push([from, to])
	}
	return marks
}

/**
 * The name's words, compacted, split wherever a character is neither a letter, a digit, nor an accent.
 * A name written as its title, a line break, and its path takes its initials from the title alone.
 */
export function nameWords(name: string): NameWords {
	const [title = '', ...path] = name.split('\n')
	const titleWords = compactWords(title)
	return splitName([...titleWords, ...compactWords(path.join('\n'))], titleWords.length)
}

/**
 * The distinct letter pairs of a query word, and how many a name must hold to match it.
 * An edit, a swap included, breaks at most three of a word's pairs, so a word within `n` edits keeps all but `3n`.
 */
function bigramClues(word: string): { bigrams: string[]; needed: number } {
	const letters = [...word]
	const bigrams = [...new Set(letters.slice(1).map((letter, at) => letters[at] + letter))]
	return { bigrams, needed: bigrams.length - 3 * allowedSlips(word) }
}

function compactWords(text: string): string[] {
	return text
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean)
}

function fitGroup(group: string[], name: NameWords, near: Near): Fit | undefined {
	const joined = group.join('')
	const word = name.starts.findIndex((at) => name.joined.startsWith(joined, at))
	if (word >= 0) return { word, length: [...joined].length, slip: false }
	if (group.length > 1) return undefined
	if (!allowedSlips(joined)) return undefined
	const slipped = name.words.findIndex((candidate) => near(joined, candidate))
	const found = name.words[slipped]
	return found === undefined
		? undefined
		: { word: slipped, length: [...found].length, slip: true }
}

/** One way to match every query word, preferring a match without slips, or `undefined`. */
function fitQuery(asked: string[], name: NameWords, near: Near): Fit[] | undefined {
	if (!asked.length || !name.words.length) return undefined
	// fits[k] holds a way to match the first k query words.
	const fits: Array<Fit[] | undefined> = [[]]
	for (let end = 1; end <= asked.length; end++)
		for (let start = 0; start < end && !fits[end]; start++) {
			const before = fits[start]
			if (!before) continue
			const fit = fitGroup(asked.slice(start, end), name, near)
			if (fit) fits[end] = [...before, fit]
		}
	return fits[asked.length]
}

/** `nameWords`, kept for the names a matcher is handed as text. */
function keptNameWords(name: string): NameWords {
	const kept = SPLIT_NAMES.get(name)
	if (kept) return kept
	const split = nameWords(name)
	if (SPLIT_NAMES.size >= KEPT_NAMES) SPLIT_NAMES.clear()
	SPLIT_NAMES.set(name, split)
	return split
}

/**
 * Whether a name already passed through `compact` could match `query` at all, a quick check before the full match.
 * A name that holds every query word, as `nameFilter` asks, passes it too.
 */
function nameCouldMatch(query: string): (compacted: string) => boolean {
	const words = queryWords(query).map((word) => ({
		pieces: slipClues(word),
		...bigramClues(word),
	}))
	return (compacted) =>
		words.every(
			({ pieces, bigrams, needed }) =>
				pieces.some((piece) => compacted.includes(piece)) &&
				bigrams.filter((bigram) => compacted.includes(bigram)).length >= needed,
		)
}

/** `nameWords`, letter by letter, keeping where each letter sits in the name. */
function nameLetters(name: string): Letter[][] {
	const named: Letter[][] = []
	let word: Letter[] = []
	for (const { 0: character, index } of name.matchAll(/./gsu)) {
		const letter = compact(character)
		const isAccent = /^\p{M}$/u.test(character)
		const last = word.at(-1)
		if (letter) word.push({ letter, from: index, to: index + character.length })
		else if (isAccent && last) last.to = index + character.length
		else if (!isAccent && word.length) {
			named.push(word)
			word = []
		}
	}
	if (word.length) named.push(word)
	return named
}

function queryWords(query: string): string[] {
	return query.split(/\s+/).map(compact).filter(Boolean)
}

/** A `Near` that remembers each answer, since the same name words recur across thousands of paths. */
function slipsWithin(): Near {
	const known = new Map<
		string,
		{
			near: ((candidate: string) => boolean) | undefined
			answers: Map<string, boolean>
		}
	>()
	return (word, candidate) => {
		let asked = known.get(word)
		if (!asked) {
			asked = { near: slipsFrom(word), answers: new Map() }
			known.set(word, asked)
		}
		if (!asked.near) return false
		let near = asked.answers.get(candidate)
		if (near === undefined) {
			near = asked.near(candidate)
			asked.answers.set(candidate, near)
		}
		return near
	}
}

/** `words` with where each starts once joined, and the first letters of the first `titled` of them. */
function splitName(words: string[], titled = words.length): NameWords {
	const starts: number[] = []
	let length = 0
	for (const word of words) {
		starts.push(length)
		length += word.length
	}
	return {
		words,
		joined: words.join(''),
		starts,
		initials: words
			.slice(0, titled)
			.map((word) => [...word][0])
			.join(''),
	}
}
