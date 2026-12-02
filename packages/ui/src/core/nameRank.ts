import { compact, type NameWords, nameMatcher, nameWords } from './nameMatch.js'

/**
 * A name as `nameFilter` and `nameRanker` read it. `heading` and `named` are the title's words and the title's and
 * path's words, each joined by spaces after a leading space, and `files` the path, with and without its extension and
 * its folders, as words joined by spaces. `compactHeading` and `compactNamed` are the same words compacted, each joined
 * from every word on.
 */
type PreparedName = {
	title: string
	lower: string
	words: NameWords
	titleWords: string[]
	folderWords: string[]
	heading: string
	named: string
	files: string[]
	compactHeading: string[]
	compactNamed: string[]
}

const COMPOUND = 7

/** How many names `nameFilter` and `nameRanker` keep prepared, enough for every name in a large workspace. */
const KEPT_NAMES = 50_000

const NO_MATCH = 6

/** Each name `nameFilter` and `nameRanker` have prepared, by its path, since a search reads every name again for each keystroke. */
const PREPARED = new Map<string, PreparedName>()

const SLIP = 8

/**
 * `nameRanker`'s tier for a hit, and no worse than tier 6 when its snippet holds `snippetOpen`, the mark a search puts
 * before a match in its text.
 */
export function hitRanker(
	query: string,
	snippetOpen?: string,
): (hit: { title: string; path: string; snippet?: string }) => number {
	const rank = nameRanker(query)
	return (hit) => {
		const match = rank(hit.title, hit.path)
		const foundByText =
			snippetOpen !== undefined && (hit.snippet?.includes(snippetOpen) ?? false)
		return foundByText ? Math.min(match, NO_MATCH) : match
	}
}

/**
 * Whether a page's title or path answers `query` at all: each query word is in it somewhere, or `nameMatcher` matches it.
 * Build it once per query, since a search calls it for every page.
 */
export function nameFilter(query: string): (title: string, path: string) => boolean {
	const asked = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
	const matcher = nameMatcher(query)
	return (title, path) => {
		if (!asked.length) return false
		const name = prepared(title, path)
		if (asked.every((word) => name.lower.includes(word))) return true
		return Boolean(matcher(name.words))
	}
}

/**
 * How well a page's name answers `query`, lower first. Build it once per query, since a search ranks every hit:
 *
 * - 0: its title and file both equal the query, the file by its name or whole path
 * - 1: one of them does
 * - 2: the query is the whole title, in any order, plus any words from the path
 * - 3: the title starts with the query
 * - 4: the title has every query word
 * - 5: the title and path between them have every query word
 * - 6: none of these
 * - 7: the title and path match by `nameMatches` some other way, such as by their initials
 * - 8: they match by `nameMatches` with a typing slip
 *
 * Tiers 3 to 5 match words by prefix, so `MD-26` finds `MD-2603`.
 * Tiers 2 to 5 also hold a name that matches once spaces, punctuation, and accents are taken out of both, so `hifi`
 * and `hi fi` rank `Hi-Fi Buying` in tier 3, as `hi-fi` does. A whole title matched that way is tier 2.
 * Tiers 7 and 8 guess at what was meant, so they rank below a page that matches by none of the others.
 */
export function nameRanker(query: string): (title: string, path: string) => number {
	const split = query
		.trim()
		.split(/\s+/)
		.map(words)
		.filter((w) => w.length)
	const asked = split.flat()
	const tokens = split.map((token) => ` ${token.join(' ')}`)
	const matcher = nameMatcher(query)
	return (title, path) =>
		tokens.length ? nameTier(title, path, tokens, asked, matcher) : NO_MATCH
}

/** `hits` in `hitRanker`'s tiers, keeping their order within a tier. */
export function rankByName<T extends { title: string; path: string; snippet?: string }>(
	hits: T[],
	query: string,
	snippetOpen?: string,
): T[] {
	const tier = hitRanker(query, snippetOpen)
	return hits
		.map((hit) => ({ hit, match: tier(hit) }))
		.sort((left, right) => left.match - right.match)
		.map(({ hit }) => hit)
}

/** Tiers 2 to 5 for the query's `tokens` and the name, each compacted, or none when they match in none of them. */
function compactTier(name: PreparedName, tokens: string[]): number | undefined {
	const asked = tokens.map(compact).filter(Boolean)
	const query = asked.join('')
	const [title = ''] = name.compactHeading
	if (title === query) return 2
	if (title.startsWith(query)) return 3
	const holds = (from: string[]) =>
		asked.every((word) => from.some((run) => run.startsWith(word)))
	if (holds(name.compactHeading)) return 4
	if (holds(name.compactNamed)) return 5
	return undefined
}

function isTitleAndFolders(heading: string[], folders: string[], asked: string[]): boolean {
	if (!heading.length) return false
	const rest = [...asked]
	for (const word of heading) {
		const at = rest.indexOf(word)
		if (at === -1) return false
		rest.splice(at, 1)
	}
	return rest.every((word) => folders.some((part) => part.startsWith(word)))
}

/** Each of `parts` compacted and joined from that word to the last, so a prefix of one starts at a word. */
function joinedFrom(parts: string[]): string[] {
	const compacted = parts.map(compact)
	return compacted.map((_, at) => compacted.slice(at).join(''))
}

function lastPart(path: string): string {
	return path.slice(path.lastIndexOf('/') + 1)
}

function nameTier(
	title: string,
	path: string,
	tokens: string[],
	asked: string[],
	matcher: ReturnType<typeof nameMatcher>,
): number {
	const name = prepared(title, path)
	const query = asked.join(' ')
	const exactTitle = name.heading === ` ${query}`
	const exactFile = name.files.includes(query)
	if (exactTitle && exactFile) return 0
	if (exactTitle || exactFile) return 1
	if (isTitleAndFolders(name.titleWords, name.folderWords, asked)) return 2
	if (name.heading.startsWith(` ${query}`)) return 3
	if (tokens.every((token) => name.heading.includes(token))) return 4
	if (tokens.every((token) => name.named.includes(token))) return 5
	const intent = matcher(name.words)
	if (!intent) return NO_MATCH
	if (intent === 'slip') return SLIP
	return compactTier(name, tokens) ?? COMPOUND
}

function prepared(title: string, path: string): PreparedName {
	const kept = PREPARED.get(path)
	if (kept?.title === title) return kept
	if (PREPARED.size >= KEPT_NAMES) PREPARED.clear()
	const location = withoutExtension(path)
	const titleWords = words(title)
	const folderWords = words(location)
	const name = {
		title,
		lower: `${path} ${title}`.toLowerCase(),
		words: nameWords(`${title}\n${location}`),
		titleWords,
		folderWords,
		heading: ` ${titleWords.join(' ')}`,
		named: ` ${[...titleWords, ...folderWords].join(' ')}`,
		files: [path, location, lastPart(path), lastPart(location)].map((file) =>
			words(file).join(' '),
		),
		compactHeading: joinedFrom(titleWords),
		compactNamed: joinedFrom([...titleWords, ...folderWords]),
	}
	PREPARED.set(path, name)
	return name
}

function withoutExtension(path: string): string {
	return path.replace(/\.[^./]+$/, '')
}

function words(text: string): string[] {
	return text
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean)
}
