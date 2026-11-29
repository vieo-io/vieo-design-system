# Fonts

The Vieo design's fonts, which `@vieo-io/ui` ships: Geist for the interface and Geist Mono for code, as Latin subsets
of the release in the `geist` npm package, with every OpenType feature kept. The Vieo design sets none of the features,
and `tnum`, `case`, and Geist's stylistic sets, such as the single-storey a in `ss02`, are there for whoever wants them.

```css
@import "@vieo-io/ui/fonts.css";
```

The faces are named `Geist` and `Geist Mono`, the names the Vieo design's
`--font-family-ui` and `--font-family-mono` ask for, so they take the place of any copy installed on the machine.

Each family's licence is the OFL text beside `fonts.css`. `sources.json` records where each file came from and the
version it was built from.

## Rebuilding

With Python's `fontTools` and `brotli` installed:

```sh
python3 -I scripts/build.py --download <an empty folder>
python3 -I scripts/build.py --check
```

The first fetches each source and licence, subsets them, and rewrites `fonts/`, `fonts.css`, the licences, and the
versions in `sources.json`. The second runs in `@vieo-io/ui`'s tests: every file `fonts.css` names exists, keeps the
features `sources.json` lists for it, and has its licence beside it.
